import asyncio
import re
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urljoin, urlparse

import aiohttp
from bs4 import BeautifulSoup
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.services.ai_service import AIService

from app.db.models import DegreeType, Dormitory, Grant, Program, University
from scripts.sync_official_institutions import normalize_url, normalize_whitespace
PROGRAM_KEYWORDS = [
    'program', 'programme', 'specialt', 'education program', 'образователь', 'специальност',
    'бакалавр', 'магист', 'докторант', 'undergraduate', 'postgraduate', 'major',
]
TUITION_KEYWORDS = [
    'tuition', 'fee', 'fees', 'cost', 'price', 'стоим', 'оплат', 'тенге', 'kzt', 'тг',
]
GRANT_KEYWORDS = [
    'grant', 'scholarship', 'stipend', 'грант', 'стипенд', 'бюджет', 'скидк',
]
DORMITORY_KEYWORDS = [
    'dorm', 'housing', 'residence', 'общежит', 'жатақ', 'campus life',
]

ABOUT_KEYWORDS = [
    'about', 'о нас', 'об университете', 'университет туралы', 'біз туралы', 
    'цифры', 'факты', 'statistics', 'статистика', 'history', 'история', 'facts'
]

AMENITY_KEYWORDS = {
    'has_wifi': ['wifi', 'wi-fi', 'вайфай', 'wi fi'],
    'has_kitchen': ['kitchen', 'кухн'],
    'has_laundry': ['laundry', 'прачеч'],
    'has_gym': ['gym', 'спортзал', 'fitness', 'тренаж'],
}
GENERIC_PROGRAM_LINES = {
    'подробнее', 'read more', 'more', 'learn more', 'контакты', 'contacts', 'admission',
    'қабылдау', 'postupay', 'home', 'главная', 'faq', 'news', 'жаңалықтар',
}
PROGRAM_EXCLUDE_KEYWORDS = TUITION_KEYWORDS + GRANT_KEYWORDS + DORMITORY_KEYWORDS + [
    'contact', 'email', 'phone', 'новост', 'request', 'заявк', 'calendar', 'event',
]
MAX_CANDIDATE_PAGES = 10
MAX_PROGRAM_ROWS = 16


def get_history_json(university: University) -> dict[str, Any]:
    return dict(university.history_json or {})


def get_sync_meta(university: University) -> dict[str, Any]:
    return dict(get_history_json(university).get('sync_meta') or {})


def get_etl_meta(university: University) -> dict[str, Any]:
    return dict(get_history_json(university).get('etl_meta') or {})


def get_institution_kind(university: University) -> str:
    return get_sync_meta(university).get('institution_kind') or 'university'


def same_domain(base_url: str, candidate_url: str) -> bool:
    base_host = urlparse(base_url).netloc.lower().removeprefix('www.')
    candidate_host = urlparse(candidate_url).netloc.lower().removeprefix('www.')
    return bool(base_host) and (candidate_host == base_host or candidate_host.endswith(f'.{base_host}'))


def looks_like_download(url: str) -> bool:
    lowered = url.lower()
    return any(lowered.endswith(ext) for ext in ('.pdf', '.doc', '.docx', '.xls', '.xlsx', '.zip', '.rar'))


def keyword_score(text: str, keywords: list[str]) -> int:
    lowered = text.lower()
    return sum(1 for keyword in keywords if keyword in lowered)


def parse_html_text(html: str) -> tuple[str, str]:
    soup = BeautifulSoup(html, 'html.parser')
    title = normalize_whitespace(soup.title.get_text(' ', strip=True)) if soup.title else ''
    for tag in soup(['script', 'style', 'noscript']):
        tag.decompose()
    text = normalize_whitespace(soup.get_text('\n', strip=True))
    return title, text


def extract_candidate_links(html: str, base_url: str) -> list[str]:
    soup = BeautifulSoup(html, 'html.parser')
    candidates: list[tuple[int, str]] = []
    seen: set[str] = set()

    for anchor in soup.select('a[href]'):
        href = normalize_url(urljoin(base_url, anchor.get('href', '').strip()))
        if not href or href in seen or looks_like_download(href):
            continue
        if not same_domain(base_url, href):
            continue

        text = normalize_whitespace(anchor.get_text(' ', strip=True))
        signature = f'{text} {href}'
        score = (
            keyword_score(signature, PROGRAM_KEYWORDS) * 4
            + keyword_score(signature, TUITION_KEYWORDS) * 3
            + keyword_score(signature, GRANT_KEYWORDS) * 3
            + keyword_score(signature, DORMITORY_KEYWORDS) * 3
            + keyword_score(signature, ABOUT_KEYWORDS) * 5  
        )
        if score <= 0:
            continue

        seen.add(href)
        candidates.append((score, href))

    candidates.sort(key=lambda item: item[0], reverse=True)
    return [href for _, href in candidates[:MAX_CANDIDATE_PAGES]]


async def fetch_page(session: aiohttp.ClientSession, url: str) -> dict[str, str] | None:
    last_error = None
    for disable_ssl in (False, True):
        try:
            request_kwargs = {'timeout': 25}
            if disable_ssl:
                request_kwargs['ssl'] = False
            async with session.get(url, **request_kwargs) as response:
                response.raise_for_status()
                html = await response.text()
                title, text = parse_html_text(html)
                return {
                    'url': url,
                    'title': title,
                    'html': html,
                    'text': text,
                }
        except Exception as exc:
            last_error = exc
            continue

    return None


async def fetch_site_bundle(session: aiohttp.ClientSession, base_url: str) -> list[dict[str, str]]:
    homepage = await fetch_page(session, base_url)
    if not homepage:
        return []

    bundle = [homepage]
    candidate_links = extract_candidate_links(homepage['html'], base_url)
    if not candidate_links:
        return bundle

    page_results = await asyncio.gather(
        *(fetch_page(session, url) for url in candidate_links),
        return_exceptions=True,
    )
    for page in page_results:
        if isinstance(page, dict):
            bundle.append(page)
    return bundle


def extract_relevant_snippets(text: str, keywords: list[str], radius: int = 180) -> list[str]:
    lowered = text.lower()
    snippets: list[str] = []
    for keyword in keywords:
        start = 0
        while True:
            idx = lowered.find(keyword, start)
            if idx == -1:
                break
            snippet = normalize_whitespace(text[max(0, idx - radius):min(len(text), idx + radius)])
            if snippet:
                snippets.append(snippet)
            start = idx + len(keyword)
    return list(dict.fromkeys(snippets))[:20]


def parse_money_candidates(text: str) -> list[int]:
    matches: list[int] = []
    for raw in re.findall(r'(?<!\d)(\d[\d\s]{3,}\d)\s*(?:₸|тенге|тг|kzt)?', text, flags=re.I):
        value = int(re.sub(r'\D', '', raw))
        if 20000 <= value <= 30000000:
            matches.append(value)
    return sorted(set(matches))


def parse_first_int(pattern: str, text: str) -> int | None:
    match = re.search(pattern, text, flags=re.I)
    if not match:
        return None
    return int(re.sub(r'\D', '', match.group(1)))


def detect_degree(text: str, page_context: str) -> DegreeType | None:
    combined = f'{text} {page_context}'.lower()
    if any(token in combined for token in ('резидент', 'интернатур', 'residency')):
        return DegreeType.RESIDENCY
    if any(token in combined for token in ('докторан', 'phd', 'doctorate')):
        return DegreeType.PHD
    if any(token in combined for token in ('магистр', 'master', 'postgraduate')):
        return DegreeType.MASTER
    if any(token in combined for token in ('бакалавр', 'bachelor', 'undergraduate')):
        return DegreeType.BACHELOR
    if any(token in combined for token in ('колледж', 'specialty', 'technical and vocational')):
        return DegreeType.COLLEGE
    return None


def is_program_candidate(text: str) -> bool:
    lowered = text.lower()
    if lowered in GENERIC_PROGRAM_LINES:
        return False
    if len(text) < 8 or len(text) > 140:
        return False
    if '@' in text or 'http' in lowered:
        return False
    if sum(char.isdigit() for char in text) > 8:
        return False
    if len(text.split()) < 2:
        return False
    if any(keyword in lowered for keyword in PROGRAM_EXCLUDE_KEYWORDS):
        return False
    return bool(re.search(r'[A-Za-zА-Яа-яӘәҒғҚқҢңӨөҰұҮүІі]', text))


def extract_programs(pages: list[dict[str, str]], institution_kind: str) -> list[dict[str, Any]]:
    collected: list[dict[str, Any]] = []
    seen: set[str] = set()

    for page in pages:
        page_context = f"{page['title']} {page['url']}"
        if keyword_score(page_context + ' ' + page['text'][:2500], PROGRAM_KEYWORDS) <= 0:
            continue

        soup = BeautifulSoup(page['html'], 'html.parser')
        for selector in ('h1', 'h2', 'h3', 'h4', 'li', 'td', 'a'):
            for node in soup.select(selector):
                text = normalize_whitespace(node.get_text(' ', strip=True))
                if not is_program_candidate(text):
                    continue

                normalized = text.lower()
                if normalized in seen:
                    continue
                seen.add(normalized)

                degree = detect_degree(text, page_context)
                collected.append({
                    'name': text,
                    'degree': degree,
                    'source_url': page['url'],
                })

                if len(collected) >= MAX_PROGRAM_ROWS:
                    return collected

    if institution_kind == 'college':
        return collected

    return collected


def extract_tuition_summary(pages: list[dict[str, str]]) -> dict[str, Any]:
    snippets: list[str] = []
    for page in pages:
        snippets.extend(extract_relevant_snippets(page['text'], TUITION_KEYWORDS))

    values: list[int] = []
    for snippet in snippets:
        values.extend(parse_money_candidates(snippet))
    values = sorted(set(values))

    return {
        'tuition_min': values[0] if values else None,
        'tuition_max': values[-1] if values else None,
        'tuition_mentions': snippets[:6],
    }


def extract_grants(pages: list[dict[str, str]]) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    seen: set[str] = set()

    for page in pages:
        snippets = extract_relevant_snippets(page['text'], GRANT_KEYWORDS)
        for snippet in snippets:
            normalized = snippet.lower()
            if normalized in seen:
                continue
            seen.add(normalized)

            amount_values = parse_money_candidates(snippet)
            applicants_count = parse_first_int(r'(\d[\d\s]{0,5})\s*(?:мест|grant|грант)', snippet)
            min_score = parse_first_int(r'(\d{2,3})\s*(?:балл|ент|unt)', snippet)
            items.append({
                'name': 'Official grant and scholarship information',
                'type': 'government' if 'гос' in normalized or 'бюдж' in normalized else 'university',
                'description': snippet[:500],
                'available_for_applicants': True,
                'applicants_count': applicants_count,
                'min_score_for_grant': min_score,
                'amount': amount_values[0] if amount_values else None,
                'source_url': page['url'],
            })
            if len(items) >= 3:
                return items
    return items


def extract_dormitory(pages: list[dict[str, str]], university_name: str) -> dict[str, Any] | None:
    relevant_snippets: list[str] = []
    for page in pages:
        relevant_snippets.extend(extract_relevant_snippets(page['text'], DORMITORY_KEYWORDS))

    if not relevant_snippets:
        return None

    combined = ' '.join(relevant_snippets).lower()
    prices = []
    for snippet in relevant_snippets:
        prices.extend(parse_money_candidates(snippet))

    capacity = None
    for snippet in relevant_snippets:
        capacity = parse_first_int(r'(\d[\d\s]{1,6})\s*(?:мест|орын)', snippet)
        if capacity:
            break

    data = {
        'name': f'{university_name} dormitory',
        'description': relevant_snippets[0][:600],
        'capacity': capacity,
        'price_per_month': min(prices) if prices else None,
        'has_wifi': any(keyword in combined for keyword in AMENITY_KEYWORDS['has_wifi']),
        'has_kitchen': any(keyword in combined for keyword in AMENITY_KEYWORDS['has_kitchen']),
        'has_laundry': any(keyword in combined for keyword in AMENITY_KEYWORDS['has_laundry']),
        'has_gym': any(keyword in combined for keyword in AMENITY_KEYWORDS['has_gym']),
        'source_mentions': relevant_snippets[:4],
    }
    return data


async def upsert_program_rows(
    university: University,
    programs: list[dict[str, Any]],
    tuition_min: int | None,
    db: AsyncSession,
) -> dict[str, int]:
    result = await db.execute(select(Program).where(Program.university_id == university.id))
    existing_rows = result.scalars().all()
    existing_by_primary = {
        (row.name_ru.lower(), row.degree.value if row.degree else ''): row
        for row in existing_rows
    }
    existing_by_name = {
        (row.name_ru.lower(), row.degree.value if row.degree else ''): row
        for row in existing_rows
    }
    created = 0
    updated = 0

    for item in programs:
        if item.get('degree') is None:
            continue
        name = item['name']
        key = (name.lower(), item['degree'].value if item.get('degree') else '')
        row = existing_by_name.get(key) or existing_by_primary.get(key)
        if row is None:
            row = Program(
                university_id=university.id,
                name_ru=name,
                degree=item['degree'],
                price=tuition_min,
                description=f"Imported from official website: {item['source_url']}",
            )
            db.add(row)
            existing_by_name[key] = row
            existing_by_primary[key] = row
            created += 1
            continue

        changed = False
        if row.degree is None and item['degree'] is not None:
            row.degree = item['degree']
            changed = True
        if row.price is None and tuition_min is not None:
            row.price = tuition_min
            changed = True
        if not row.description:
            row.description = f"Imported from official website: {item['source_url']}"
            changed = True
        if changed:
            updated += 1

    return {'created': created, 'updated': updated}


async def upsert_grant_rows(university: University, grants: list[dict[str, Any]], db: AsyncSession) -> dict[str, int]:
    result = await db.execute(select(Grant).where(Grant.university_id == university.id))
    existing_rows = result.scalars().all()
    existing_by_name = {row.name.lower(): row for row in existing_rows}
    created = 0
    updated = 0

    for item in grants:
        row = existing_by_name.get(item['name'].lower())
        if row is None:
            row = Grant(university_id=university.id, **{key: value for key, value in item.items() if key != 'source_url'})
            db.add(row)
            existing_by_name[item['name'].lower()] = row
            created += 1
            continue

        changed = False
        if not row.description and item.get('description'):
            row.description = item['description']
            changed = True
        if row.amount is None and item.get('amount') is not None:
            row.amount = item['amount']
            changed = True
        if row.applicants_count is None and item.get('applicants_count') is not None:
            row.applicants_count = item['applicants_count']
            changed = True
        if row.min_score_for_grant is None and item.get('min_score_for_grant') is not None:
            row.min_score_for_grant = item['min_score_for_grant']
            changed = True
        if changed:
            updated += 1

    return {'created': created, 'updated': updated}


async def upsert_dormitory_row(university: University, dormitory: dict[str, Any] | None, db: AsyncSession) -> dict[str, int]:
    if not dormitory:
        return {'created': 0, 'updated': 0}

    result = await db.execute(select(Dormitory).where(Dormitory.university_id == university.id))
    existing_rows = result.scalars().all()
    row = next((item for item in existing_rows if item.name.lower() == dormitory['name'].lower()), None)
    created = 0
    updated = 0

    if row is None:
        row = Dormitory(
            university_id=university.id,
            name=dormitory['name'],
            description=dormitory['description'],
            capacity=dormitory['capacity'],
            price_per_month=dormitory['price_per_month'],
            has_wifi=dormitory['has_wifi'],
            has_kitchen=dormitory['has_kitchen'],
            has_laundry=dormitory['has_laundry'],
            has_gym=dormitory['has_gym'],
        )
        db.add(row)
        created = 1
    else:
        changed = False
        if not row.description and dormitory.get('description'):
            row.description = dormitory['description']
            changed = True
        if row.capacity is None and dormitory.get('capacity') is not None:
            row.capacity = dormitory['capacity']
            changed = True
        if row.price_per_month is None and dormitory.get('price_per_month') is not None:
            row.price_per_month = dormitory['price_per_month']
            changed = True
        for field in ('has_wifi', 'has_kitchen', 'has_laundry', 'has_gym'):
            if getattr(row, field) is False and dormitory.get(field):
                setattr(row, field, True)
                changed = True
        if changed:
            updated = 1

    return {'created': created, 'updated': updated}


def build_etl_meta(
    university: University,
    pages: list[dict[str, str]],
    programs: list[dict[str, Any]],
    tuition: dict[str, Any],
    grants: list[dict[str, Any]],
    dormitory: dict[str, Any] | None,
) -> dict[str, Any]:
    now_iso = datetime.now(timezone.utc).isoformat()
    return {
        'last_enriched_at': now_iso,
        'source_pages': [page['url'] for page in pages[:MAX_CANDIDATE_PAGES + 1]],
        'programs_preview': [item['name'] for item in programs[:20]],
        'tuition_min': tuition['tuition_min'],
        'tuition_max': tuition['tuition_max'],
        'tuition_mentions': tuition['tuition_mentions'][:4],
        'grants_preview': [item['description'] for item in grants[:3]],
        'dormitory_summary': dormitory,
        'structured_program_candidates': sum(1 for item in programs if item.get('degree') is not None),
        'institution_kind': get_institution_kind(university),
    }


async def enrich_university_from_website(
    university: University,
    session: aiohttp.ClientSession,
    db: AsyncSession,
) -> dict[str, Any]:
    if not university.website:
        return {'status': 'skipped', 'reason': 'missing website'}

    pages = await fetch_site_bundle(session, university.website)
    if not pages:
        return {'status': 'error', 'reason': 'website unavailable'}

    institution_kind = get_institution_kind(university)
    programs = extract_programs(pages, institution_kind)
    tuition = extract_tuition_summary(pages)
    grants = extract_grants(pages)
    dormitory = extract_dormitory(pages, university.name_ru)

    print(f" Запуск AI Extraction для {university.name_ru}...")
    
    # Собираем весь текст со страниц в один большой блок
    combined_text = "\n".join([page['text'] for page in pages])
    
    # Отправляем текст в LLM
    ai_stats = await AIService.extract_university_statistics(combined_text)
    
    # Осторожно обновляем поля в БД, только если AI нашел данные
    if ai_stats:
        if ai_stats.get('total_students') is not None:
            university.total_students = ai_stats['total_students']
        if ai_stats.get('international_students') is not None:
            university.international_students = ai_stats['international_students']
        if ai_stats.get('total_teachers') is not None:
            university.total_teachers = ai_stats['total_teachers']
        if ai_stats.get('doctors_count') is not None:
            university.doctors_count = ai_stats['doctors_count']
        if ai_stats.get('phd_count') is not None:
            university.phd_count = ai_stats['phd_count']
        if ai_stats.get('employment_rate') is not None:
            university.employment_rate = ai_stats['employment_rate']
        if ai_stats.get('campus_area') is not None:
            university.campus_area = ai_stats['campus_area']
        if ai_stats.get('buildings_count') is not None:
            university.buildings_count = ai_stats['buildings_count']
            
        print(f" AI нашел данные: Студентов: {ai_stats.get('total_students')}, Трудоустройство: {ai_stats.get('employment_rate')}%")

    program_stats = await upsert_program_rows(university, programs, tuition['tuition_min'], db)
    grant_stats = await upsert_grant_rows(university, grants, db)
    dormitory_stats = await upsert_dormitory_row(university, dormitory, db)

    if dormitory:
        university.has_dormitory = True

    if not university.description:
        university.description = f'Enriched from official website: {university.website}'

    history_json = get_history_json(university)
    history_json['etl_meta'] = build_etl_meta(university, pages, programs, tuition, grants, dormitory)
    # Сохраним сырой ответ AI в историю для дебага (по желанию)
    history_json['etl_meta']['ai_extracted_stats'] = ai_stats 
    university.history_json = history_json

    await db.commit()

    return {
        'status': 'enriched',
        'pages_fetched': len(pages),
        'program_preview_count': len(programs),
        'tuition_min': tuition['tuition_min'],
        'tuition_max': tuition['tuition_max'],
        'grants_found': len(grants),
        'dormitory_found': bool(dormitory),
        'program_rows_created': program_stats['created'],
        'program_rows_updated': program_stats['updated'],
        'grant_rows_created': grant_stats['created'],
        'grant_rows_updated': grant_stats['updated'],
        'dormitory_rows_created': dormitory_stats['created'],
        'dormitory_rows_updated': dormitory_stats['updated'],
        'ai_stats_found': bool(ai_stats) # Добавляем флаг в репорт
    }


def should_refresh(university: University, force: bool, max_age_hours: int) -> bool:
    if force:
        return True

    last_enriched_at = get_etl_meta(university).get('last_enriched_at')
    if not last_enriched_at:
        return True

    try:
        enriched_at = datetime.fromisoformat(last_enriched_at.replace('Z', '+00:00'))
    except ValueError:
        return True

    age_seconds = (datetime.now(timezone.utc) - enriched_at).total_seconds()
    return age_seconds >= max_age_hours * 3600


async def enrich_institutions_from_websites(
    db: AsyncSession,
    limit: int | None = None,
    force: bool = False,
    max_age_hours: int = 72,
) -> dict[str, Any]:
    report = {
        'started_at': datetime.now(timezone.utc).isoformat(),
        'processed': 0,
        'enriched': 0,
        'skipped': 0,
        'errors': [],
        'items': [],
    }

    query = select(University).order_by(University.id.asc())
    if limit:
        query = query.limit(limit)
    result = await db.execute(query)
    universities = result.scalars().all()

    timeout = aiohttp.ClientTimeout(total=25)
    headers = {
        'User-Agent': 'Mozilla/5.0 (compatible; UniversityDataHub/1.0; +https://example.com)',
    }

    async with aiohttp.ClientSession(headers=headers, timeout=timeout) as session:
        for university in universities:
            report['processed'] += 1

            if not should_refresh(university, force=force, max_age_hours=max_age_hours):
                report['skipped'] += 1
                continue

            try:
                item_report = await enrich_university_from_website(university, session, db)
            except Exception as exc:
                await db.rollback()
                report['errors'].append(f'{university.name_ru}: {exc}')
                report['items'].append({
                    'university_id': university.id,
                    'name': university.name_ru,
                    'status': 'error',
                    'error': str(exc),
                })
                continue

            if item_report['status'] == 'enriched':
                report['enriched'] += 1
            else:
                report['skipped'] += 1

            report['items'].append({
                'university_id': university.id,
                'name': university.name_ru,
                **item_report,
            })

    report['finished_at'] = datetime.now(timezone.utc).isoformat()
    return report


async def main() -> None:
    from app.db.database import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        result = await enrich_institutions_from_websites(db, force=True)
        print(result)


if __name__ == '__main__':
    asyncio.run(main())
