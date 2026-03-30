import asyncio
import math
import re
from collections import Counter
from datetime import datetime
from typing import Any
from urllib.parse import parse_qs, urljoin, urlparse

import aiohttp
from bs4 import BeautifulSoup
from sqlalchemy import delete, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import University
from app.db.models_graduate_analytics import GraduateSpecialty, GraduateSpecialtyInstitution
from app.schemas.graduate_analytics import (
    GraduateAnalyticsChartItem,
    GraduateAnalyticsFiltersResponse,
    GraduateAnalyticsInstitutionRow,
    GraduateAnalyticsOption,
    GraduateAnalyticsRelatedSpecialty,
    GraduateAnalyticsSummary,
    GraduateSpecialtyDetailResponse,
    GraduateSpecialtyListItem,
    GraduateSpecialtyListResponse,
)

REQUEST_TIMEOUT = aiohttp.ClientTimeout(total=45)
REQUEST_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (compatible; UniversityDataHub/2.0; +https://example.com)',
    'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
}
MAX_CONCURRENT_REQUESTS = 12
SPECIALTY_DIRECTORY_PAGES = {
    'university': 'https://www.vipusknik.kz/specialties/university/directions',
    'college': 'https://www.vipusknik.kz/specialties/college/directions',
}


def normalize_whitespace(text: str | None) -> str:
    return re.sub(r'\s+', ' ', text or '').strip()


def normalize_url(value: str | None) -> str | None:
    if not value:
        return None
    value = value.strip().rstrip('.,;)')
    if value.startswith('//'):
        value = f'https:{value}'
    if value.startswith('www.'):
        return f'https://{value}'
    if not urlparse(value).scheme:
        return f'https://{value}'
    return value


def normalize_lookup(text: str | None) -> str:
    return re.sub(r'[^0-9a-zа-яёқңғүұөһі]+', '', (text or '').lower())


def normalize_name_key(name: str | None) -> str:
    normalized = normalize_lookup(name)
    return normalized.replace('университет', 'универ').replace('колледж', 'колл')


def unique_preserve(values: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for value in values:
        if not value or value in seen:
            continue
        seen.add(value)
        result.append(value)
    return result


def resolve_institution_kind(university: University) -> str:
    history_json = dict(university.history_json or {})
    sync_meta = dict(history_json.get('sync_meta') or {})
    return sync_meta.get('institution_kind') or 'university'


def excerpt_text(text: str | None, limit: int = 240) -> str | None:
    normalized = normalize_whitespace(text)
    if not normalized:
        return None
    if len(normalized) <= limit:
        return normalized
    clipped = normalized[:limit].rsplit(' ', 1)[0].strip()
    return f'{clipped}...'


def average_int(values: list[int]) -> int | None:
    if not values:
        return None
    return int(round(sum(values) / len(values)))


def average_float(values: list[float]) -> float | None:
    if not values:
        return None
    return round(sum(values) / len(values), 1)


def extract_career_outlook(text: str | None) -> str | None:
    normalized = normalize_whitespace(text)
    if not normalized:
        return None
    sentences = [
        normalize_whitespace(chunk)
        for chunk in re.split(r'(?<=[.!?])\s+', normalized)
        if normalize_whitespace(chunk)
    ]
    picks: list[str] = []
    for sentence in sentences:
        lowered = sentence.lower()
        if any(token in lowered for token in ('выпускник', 'выпускники', 'карьер', 'могут работать', 'готовит специалистов', 'мансап', 'career', 'graduate')):
            picks.append(sentence)
        if len(picks) == 2:
            break
    if picks:
        return ' '.join(picks)
    return excerpt_text(normalized, limit=320)


class GraduateAnalyticsService:
    @classmethod
    async def get_filters(cls, db: AsyncSession) -> GraduateAnalyticsFiltersResponse:
        total_specialties = await db.scalar(select(func.count(GraduateSpecialty.id))) or 0

        level_rows = await db.execute(
            select(GraduateSpecialty.education_level, func.count(GraduateSpecialty.id))
            .group_by(GraduateSpecialty.education_level)
            .order_by(GraduateSpecialty.education_level.asc())
        )
        direction_rows = await db.execute(
            select(GraduateSpecialty.direction_key, GraduateSpecialty.direction_name, func.count(GraduateSpecialty.id))
            .where(GraduateSpecialty.direction_key.is_not(None))
            .group_by(GraduateSpecialty.direction_key, GraduateSpecialty.direction_name)
            .order_by(GraduateSpecialty.direction_name.asc(), GraduateSpecialty.direction_key.asc())
        )

        education_levels = [
            GraduateAnalyticsOption(
                slug=level,
                label='University' if level == 'university' else 'College',
                count=count,
            )
            for level, count in level_rows.all()
        ]
        directions = [
            GraduateAnalyticsOption(slug=direction_key, label=direction_name or direction_key, count=count)
            for direction_key, direction_name, count in direction_rows.all()
        ]

        return GraduateAnalyticsFiltersResponse(
            total_specialties=total_specialties,
            education_levels=education_levels,
            directions=directions,
        )

    @classmethod
    async def list_specialties(
        cls,
        db: AsyncSession,
        query: str | None = None,
        education_level: str | None = None,
        direction_key: str | None = None,
        page: int = 1,
        per_page: int = 24,
    ) -> GraduateSpecialtyListResponse:
        page = max(page, 1)
        per_page = max(1, min(per_page, 100))
        conditions = cls._build_filters(query=query, education_level=education_level, direction_key=direction_key)

        total = await db.scalar(select(func.count(GraduateSpecialty.id)).where(*conditions)) or 0
        result = await db.execute(
            select(GraduateSpecialty)
            .where(*conditions)
            .order_by(GraduateSpecialty.institutions_count.desc(), GraduateSpecialty.name_ru.asc())
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
        items = result.scalars().all()
        total_pages = math.ceil(total / per_page) if total else 0

        return GraduateSpecialtyListResponse(
            items=[
                GraduateSpecialtyListItem(
                    slug=item.slug,
                    name=item.name_ru,
                    name_ru=item.name_ru,
                    education_level=item.education_level,
                    direction_key=item.direction_key,
                    direction_slug=item.direction_slug,
                    direction_name=item.direction_name,
                    summary=item.summary,
                    career_outlook=item.career_outlook,
                    institutions_count=item.institutions_count or 0,
                    cities_count=item.cities_count or 0,
                    matched_institutions_count=item.matched_institutions_count or 0,
                    average_employment_rate=item.average_employment_rate,
                    average_students_count=item.average_students_count,
                )
                for item in items
            ],
            total=total,
            page=page,
            per_page=per_page,
            total_pages=total_pages,
        )

    @classmethod
    async def get_specialty_detail(cls, db: AsyncSession, slug: str) -> GraduateSpecialtyDetailResponse:
        result = await db.execute(
            select(GraduateSpecialty)
            .options(selectinload(GraduateSpecialty.institutions))
            .where(GraduateSpecialty.slug == slug)
        )
        specialty = result.scalar_one_or_none()
        if not specialty:
            raise ValueError('Specialty not found')

        institutions = sorted(
            specialty.institutions,
            key=lambda item: (
                item.employment_rate_snapshot is None,
                -(item.employment_rate_snapshot or -1),
                -(item.total_students_snapshot or -1),
                item.institution_name.lower(),
            ),
        )

        city_counter = Counter(row.institution_city for row in institutions if row.institution_city)
        employment_values = [row.employment_rate_snapshot for row in institutions if row.employment_rate_snapshot is not None]
        student_values = [row.total_students_snapshot for row in institutions if row.total_students_snapshot is not None]
        top_city = city_counter.most_common(1)[0][0] if city_counter else None

        related_result = await db.execute(
            select(GraduateSpecialty)
            .where(GraduateSpecialty.direction_key == specialty.direction_key, GraduateSpecialty.id != specialty.id)
            .order_by(GraduateSpecialty.institutions_count.desc(), GraduateSpecialty.name_ru.asc())
            .limit(6)
        )
        related = related_result.scalars().all()

        return GraduateSpecialtyDetailResponse(
            slug=specialty.slug,
            name=specialty.name_ru,
            name_ru=specialty.name_ru,
            education_level=specialty.education_level,
            direction_key=specialty.direction_key,
            direction_slug=specialty.direction_slug,
            direction_name=specialty.direction_name,
            summary=specialty.summary,
            description=specialty.description,
            career_outlook=specialty.career_outlook,
            source_url=specialty.source_url,
            institutions_source_url=specialty.institutions_source_url,
            last_synced_at=specialty.last_synced_at,
            metrics=GraduateAnalyticsSummary(
                institutions_count=specialty.institutions_count or len(institutions),
                cities_count=specialty.cities_count or len(city_counter),
                matched_institutions_count=specialty.matched_institutions_count or 0,
                average_employment_rate=specialty.average_employment_rate,
                average_students_count=specialty.average_students_count,
                top_city=top_city,
                highest_employment_rate=max(employment_values) if employment_values else None,
                largest_student_body=max(student_values) if student_values else None,
            ),
            city_distribution=[
                GraduateAnalyticsChartItem(label=city, value=count)
                for city, count in city_counter.most_common(10)
            ],
            employment_leaders=[
                GraduateAnalyticsChartItem(label=row.institution_name, value=round(row.employment_rate_snapshot, 1))
                for row in institutions
                if row.employment_rate_snapshot is not None
            ][:10],
            student_distribution=[
                GraduateAnalyticsChartItem(label=row.institution_name, value=row.total_students_snapshot)
                for row in sorted(
                    [item for item in institutions if item.total_students_snapshot is not None],
                    key=lambda item: (-(item.total_students_snapshot or 0), item.institution_name.lower()),
                )[:10]
            ],
            institutions=[
                GraduateAnalyticsInstitutionRow(
                    institution_name=row.institution_name,
                    institution_city=row.institution_city,
                    institution_kind=row.institution_kind,
                    source_record_url=row.source_record_url,
                    source_logo_url=row.source_logo_url,
                    website=row.website_snapshot,
                    total_students=row.total_students_snapshot,
                    employment_rate=row.employment_rate_snapshot,
                    rating=row.rating_snapshot,
                    programs_count=row.programs_count_snapshot,
                )
                for row in institutions
            ],
            related_specialties=[
                GraduateAnalyticsRelatedSpecialty(
                    slug=item.slug,
                    name=item.name_ru,
                    education_level=item.education_level,
                    institutions_count=item.institutions_count or 0,
                )
                for item in related
            ],
        )

    @classmethod
    def _build_filters(
        cls,
        query: str | None,
        education_level: str | None,
        direction_key: str | None,
    ) -> list[Any]:
        conditions: list[Any] = []
        if query:
            normalized_query = f'%{query.strip()}%'
            conditions.append(
                or_(
                    GraduateSpecialty.name_ru.ilike(normalized_query),
                    GraduateSpecialty.summary.ilike(normalized_query),
                    GraduateSpecialty.direction_name.ilike(normalized_query),
                )
            )
        if education_level:
            conditions.append(GraduateSpecialty.education_level == education_level)
        if direction_key:
            conditions.append(GraduateSpecialty.direction_key == direction_key)
        return conditions

    @classmethod
    async def _fetch_html(cls, session: aiohttp.ClientSession, url: str) -> str:
        async with session.get(url, allow_redirects=True) as response:
            response.raise_for_status()
            return await response.text()

    @classmethod
    async def _gather(cls, tasks: list[Any]) -> list[Any]:
        semaphore = asyncio.Semaphore(MAX_CONCURRENT_REQUESTS)

        async def run(factory):
            async with semaphore:
                return await factory()

        return await asyncio.gather(*[run(task) for task in tasks])

    @classmethod
    async def sync_dataset(cls, db: AsyncSession, limit: int | None = None) -> dict[str, int]:
        started_at = datetime.utcnow()
        limit_note = limit if limit is not None else 'all'
        print(f"[graduate-sync] started at {started_at.isoformat()}Z with limit={limit_note}")

        university_lookup = await cls._load_universities(db)

        async with aiohttp.ClientSession(headers=REQUEST_HEADERS, timeout=REQUEST_TIMEOUT) as session:
            seeds = await cls._load_direction_seeds(session)
            specialties = await cls._load_specialties(session, seeds, limit=limit)

        specialties = cls.enrich_with_local_snapshots(specialties, university_lookup)

        await db.execute(delete(GraduateSpecialtyInstitution))
        await db.execute(delete(GraduateSpecialty))

        specialty_rows = 0
        institution_rows = 0
        matched_rows = 0

        for specialty_payload in specialties:
            specialty = GraduateSpecialty(
                slug=specialty_payload['slug'],
                source_slug=specialty_payload['source_slug'],
                source_specialty_id=specialty_payload.get('source_specialty_id'),
                name_ru=specialty_payload['name_ru'],
                education_level=specialty_payload['education_level'],
                direction_key=specialty_payload.get('direction_key'),
                direction_slug=specialty_payload.get('direction_slug'),
                direction_name=specialty_payload.get('direction_name'),
                summary=specialty_payload.get('summary'),
                description=specialty_payload.get('description'),
                career_outlook=specialty_payload.get('career_outlook'),
                source_url=specialty_payload['source_url'],
                institutions_source_url=specialty_payload.get('institutions_source_url'),
                institutions_count=specialty_payload.get('institutions_count', 0),
                cities_count=specialty_payload.get('cities_count', 0),
                matched_institutions_count=specialty_payload.get('matched_institutions_count', 0),
                average_employment_rate=specialty_payload.get('average_employment_rate'),
                average_students_count=specialty_payload.get('average_students_count'),
                last_synced_at=datetime.utcnow(),
            )
            db.add(specialty)
            await db.flush()
            specialty_rows += 1

            for institution_payload in specialty_payload.get('institutions', []):
                db.add(
                    GraduateSpecialtyInstitution(
                        specialty_id=specialty.id,
                        university_id=institution_payload.get('university_id'),
                        institution_name=institution_payload['institution_name'],
                        institution_city=institution_payload.get('institution_city'),
                        institution_kind=institution_payload.get('institution_kind'),
                        source_record_url=institution_payload.get('source_record_url'),
                        source_logo_url=institution_payload.get('source_logo_url'),
                        website_snapshot=institution_payload.get('website_snapshot'),
                        total_students_snapshot=institution_payload.get('total_students_snapshot'),
                        employment_rate_snapshot=institution_payload.get('employment_rate_snapshot'),
                        rating_snapshot=institution_payload.get('rating_snapshot'),
                        programs_count_snapshot=institution_payload.get('programs_count_snapshot'),
                    )
                )
                institution_rows += 1
                if institution_payload.get('university_id'):
                    matched_rows += 1

        await db.commit()
        finished_at = datetime.utcnow()
        duration_seconds = (finished_at - started_at).total_seconds()
        print(
            "[graduate-sync] finished at "
            f"{finished_at.isoformat()}Z in {duration_seconds:.1f}s: "
            f"specialties={specialty_rows}, institutions={institution_rows}, matched={matched_rows}"
        )
        return {
            'specialties': specialty_rows,
            'institutions': institution_rows,
            'matched_institutions': matched_rows,
        }

    @classmethod
    async def _load_universities(cls, db: AsyncSession) -> dict[str, Any]:
        result = await db.execute(
            select(University)
            .options(selectinload(University.programs))
            .order_by(University.name_ru.asc())
        )
        universities = result.scalars().unique().all()

        by_name_city: dict[str, University] = {}
        by_name: dict[str, list[University]] = {}
        for university in universities:
            name_key = normalize_name_key(university.name_ru)
            city_key = normalize_lookup(university.city)
            if name_key and city_key:
                by_name_city[f'{name_key}|{city_key}'] = university
            by_name.setdefault(name_key, []).append(university)

        return {
            'by_name_city': by_name_city,
            'by_name': by_name,
        }

    @classmethod
    async def _load_direction_seeds(cls, session: aiohttp.ClientSession) -> list[dict[str, str]]:
        seeds: list[dict[str, str]] = []
        for education_level, url in SPECIALTY_DIRECTORY_PAGES.items():
            html = await cls._fetch_html(session, url)
            soup = BeautifulSoup(html, 'html.parser')
            seen: set[str] = set()
            for anchor in soup.select('a[href*="/specialties/directions/"]'):
                href = normalize_url(urljoin(url, anchor.get('href', '').strip()))
                if not href or '/specialties/directions/' not in href:
                    continue
                direction_slug = href.rstrip('/').rsplit('/', 1)[-1]
                if direction_slug in seen:
                    continue
                seen.add(direction_slug)
                direction_name = normalize_whitespace(anchor.get_text(' ', strip=True))
                if not direction_name:
                    continue
                seeds.append(
                    {
                        'education_level': education_level,
                        'direction_slug': direction_slug,
                        'direction_key': f'{education_level}:{direction_slug}',
                        'direction_name': direction_name,
                        'direction_url': href,
                    }
                )
        return seeds

    @classmethod
    async def _load_specialties(
        cls,
        session: aiohttp.ClientSession,
        seeds: list[dict[str, str]],
        limit: int | None,
    ) -> list[dict[str, Any]]:
        direction_pages = await cls._gather(
            [lambda seed=seed: cls._load_specialty_stubs_for_direction(session, seed) for seed in seeds]
        )

        specialty_stubs: dict[str, dict[str, Any]] = {}
        for items in direction_pages:
            for item in items:
                specialty_stubs.setdefault(item['slug'], item)

        ordered_stubs = sorted(
            specialty_stubs.values(),
            key=lambda item: (item['education_level'], item['direction_name'].lower(), item['name_ru'].lower()),
        )
        if limit:
            ordered_stubs = ordered_stubs[:limit]

        details = await cls._gather(
            [lambda item=item: cls._load_specialty_detail(session, item) for item in ordered_stubs]
        )
        return [item for item in details if item]

    @classmethod
    async def _load_specialty_stubs_for_direction(
        cls,
        session: aiohttp.ClientSession,
        seed: dict[str, str],
    ) -> list[dict[str, Any]]:
        html = await cls._fetch_html(session, seed['direction_url'])
        soup = BeautifulSoup(html, 'html.parser')
        items: list[dict[str, Any]] = []
        seen: set[str] = set()

        for anchor in soup.select('a[href]'):
            href = normalize_url(urljoin(seed['direction_url'], anchor.get('href', '').strip()))
            if not href or '/specialties/' not in href:
                continue
            if '/specialties/directions/' in href or href.endswith('/specialties') or '/specialties/university/directions' in href or '/specialties/college/directions' in href:
                continue
            slug = href.rstrip('/').rsplit('/', 1)[-1]
            public_slug = f"{seed['education_level']}-{slug}"
            if public_slug in seen:
                continue
            seen.add(public_slug)
            name = normalize_whitespace(anchor.get_text(' ', strip=True))
            if not name:
                continue
            items.append(
                {
                    'slug': public_slug,
                    'source_slug': slug,
                    'name_ru': name,
                    'education_level': seed['education_level'],
                    'direction_key': seed['direction_key'],
                    'direction_slug': seed['direction_slug'],
                    'direction_name': seed['direction_name'],
                    'source_url': href,
                }
            )
        return items

    @classmethod
    async def _load_specialty_detail(
        cls,
        session: aiohttp.ClientSession,
        stub: dict[str, Any],
    ) -> dict[str, Any] | None:
        try:
            html = await cls._fetch_html(session, stub['source_url'])
        except Exception:
            return None

        soup = BeautifulSoup(html, 'html.parser')
        heading = soup.select_one('h1')
        page_title = normalize_whitespace(soup.title.get_text(' ', strip=True)) if soup.title else ''
        title_prefix = page_title.split('|', 1)[0].strip() if page_title else ''
        name_ru = normalize_whitespace(heading.get_text(' ', strip=True)) if heading else title_prefix or stub['name_ru']

        article = soup.select_one('article')
        paragraphs = []
        if article:
            for paragraph in article.select('p'):
                text = normalize_whitespace(paragraph.get_text(' ', strip=True))
                if text:
                    paragraphs.append(text)
        if not paragraphs and article:
            article_text = normalize_whitespace(article.get_text(' ', strip=True))
            if article_text:
                paragraphs.append(article_text)

        description = ' '.join(paragraphs) if paragraphs else None
        summary = excerpt_text(description)
        career_outlook = extract_career_outlook(description)

        institutions_source_url = None
        for anchor in soup.select('a[href]'):
            href = normalize_url(urljoin(stub['source_url'], anchor.get('href', '').strip()))
            text = normalize_whitespace(anchor.get_text(' ', strip=True)).lower()
            if not href:
                continue
            if 'specialty=' in href and any(token in text for token in ('где учиться', 'қайда оқу', 'where to study')):
                institutions_source_url = href
                break

        source_specialty_id = None
        if institutions_source_url:
            raw_specialty_id = parse_qs(urlparse(institutions_source_url).query).get('specialty', [None])[0]
            if raw_specialty_id and str(raw_specialty_id).isdigit():
                source_specialty_id = int(raw_specialty_id)

        institutions = []
        if institutions_source_url:
            try:
                institutions = await cls._load_specialty_institutions(session, institutions_source_url, stub['education_level'])
            except Exception:
                institutions = []

        return {
            'slug': stub['slug'],
            'source_slug': stub['source_slug'],
            'source_specialty_id': source_specialty_id,
            'name_ru': name_ru,
            'education_level': stub['education_level'],
            'direction_key': stub['direction_key'],
            'direction_slug': stub['direction_slug'],
            'direction_name': stub['direction_name'],
            'summary': summary,
            'description': description,
            'career_outlook': career_outlook,
            'source_url': stub['source_url'],
            'institutions_source_url': institutions_source_url,
            'institutions': institutions,
        }

    @classmethod
    async def _load_specialty_institutions(
        cls,
        session: aiohttp.ClientSession,
        page_url: str,
        education_level: str,
    ) -> list[dict[str, Any]]:
        html = await cls._fetch_html(session, page_url)
        soup = BeautifulSoup(html, 'html.parser')
        path_marker = f'/institutions/{education_level}/'
        items: list[dict[str, Any]] = []
        seen: set[str] = set()

        cards = soup.select('.carousel-cell')
        if not cards:
            cards = soup.select('div')

        for card in cards:
            links = [
                normalize_url(urljoin(page_url, anchor.get('href', '').strip()))
                for anchor in card.select('a[href]')
            ]
            detail_links = [link for link in links if link and path_marker in link]
            if not detail_links:
                continue

            detail_url = detail_links[0]
            if detail_url in seen:
                continue

            name_candidates = [
                normalize_whitespace(anchor.get_text(' ', strip=True))
                for anchor in card.select('a[href]')
                if normalize_url(urljoin(page_url, anchor.get('href', '').strip())) == detail_url
            ]
            name = max((value for value in name_candidates if value), key=len, default='')
            if not name:
                continue

            card_text = normalize_whitespace(card.get_text(' ', strip=True))
            city_match = re.search(r'(?:город|қала|city)\s*:\s*([^|]+?)(?:\s{2,}|$)', card_text, flags=re.I)
            city = normalize_whitespace(city_match.group(1)) if city_match else None
            logo = None
            image = card.select_one('img[src]')
            if image:
                logo = normalize_url(urljoin(page_url, image.get('src', '').strip()))

            seen.add(detail_url)
            items.append(
                {
                    'institution_name': name,
                    'institution_city': city,
                    'institution_kind': education_level,
                    'source_record_url': detail_url,
                    'source_logo_url': logo,
                }
            )

        return items

    @classmethod
    def enrich_with_local_snapshots(
        cls,
        specialties: list[dict[str, Any]],
        lookup: dict[str, Any],
    ) -> list[dict[str, Any]]:
        for specialty in specialties:
            enriched_institutions: list[dict[str, Any]] = []
            for institution in specialty.get('institutions', []):
                matched = cls._find_existing_university(institution, lookup['by_name_city'], lookup['by_name'])
                institution_payload = {
                    **institution,
                    'university_id': matched.id if matched else None,
                    'website_snapshot': matched.website if matched else None,
                    'total_students_snapshot': matched.total_students if matched else None,
                    'employment_rate_snapshot': matched.employment_rate if matched else None,
                    'rating_snapshot': matched.rating if matched else None,
                    'programs_count_snapshot': len(matched.programs) if matched else None,
                    'institution_kind': resolve_institution_kind(matched) if matched else institution.get('institution_kind'),
                }
                enriched_institutions.append(institution_payload)

            city_counter = Counter(item['institution_city'] for item in enriched_institutions if item.get('institution_city'))
            employment_values = [item['employment_rate_snapshot'] for item in enriched_institutions if item.get('employment_rate_snapshot') is not None]
            student_values = [item['total_students_snapshot'] for item in enriched_institutions if item.get('total_students_snapshot') is not None]

            specialty['institutions'] = enriched_institutions
            specialty['institutions_count'] = len(enriched_institutions)
            specialty['cities_count'] = len(city_counter)
            specialty['matched_institutions_count'] = sum(1 for item in enriched_institutions if item.get('university_id'))
            specialty['average_employment_rate'] = average_float(employment_values)
            specialty['average_students_count'] = average_int(student_values)

        return specialties

    @classmethod
    def _find_existing_university(
        cls,
        institution: dict[str, Any],
        by_name_city: dict[str, University],
        by_name: dict[str, list[University]],
    ) -> University | None:
        name_key = normalize_name_key(institution.get('institution_name'))
        city_key = normalize_lookup(institution.get('institution_city'))
        if name_key and city_key and f'{name_key}|{city_key}' in by_name_city:
            return by_name_city[f'{name_key}|{city_key}']
        candidates = by_name.get(name_key) or []
        if len(candidates) == 1:
            return candidates[0]
        return None
