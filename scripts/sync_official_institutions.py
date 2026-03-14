import asyncio
import re
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

import aiohttp
from bs4 import BeautifulSoup
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import University, UniversityType

CITY_NAMES = [
    'Алматы', 'Астана', 'Шымкент', 'Караганда', 'Тараз', 'Туркестан', 'Актобе', 'Атырау',
    'Костанай', 'Павлодар', 'Уральск', 'Кокшетау', 'Семей', 'Усть-Каменогорск', 'Кызылорда',
    'Петропавловск', 'Талдыкорган', 'Актау', 'Экибастуз', 'Жезказган', 'Конаев',
]

REGISTRY_SOURCES = [
    {
        'kind': 'university',
        'label': 'gov.kz universities',
        'url': 'https://www.gov.kz/article/657',
        'default_type': UniversityType.PUBLIC,
    },
    {
        'kind': 'college',
        'label': 'gov.kz colleges',
        'url': 'https://www.gov.kz/article/707',
        'default_type': UniversityType.PUBLIC,
    },
]


async def fetch_html(url: str) -> str:
    headers = {
        'User-Agent': 'Mozilla/5.0 (compatible; UniversityDataHub/1.0; +https://example.com)',
    }
    async with aiohttp.ClientSession(headers=headers) as session:
        async with session.get(url, timeout=30) as response:
            response.raise_for_status()
            return await response.text()


def normalize_whitespace(text: str) -> str:
    return re.sub(r'\s+', ' ', text).strip()


def extract_text_candidates(html: str) -> list[str]:
    soup = BeautifulSoup(html, 'html.parser')
    for tag in soup(['script', 'style', 'noscript']):
        tag.decompose()

    text_blocks = []

    for selector in ['main', 'article', '.content', '.editor', 'body']:
        for node in soup.select(selector):
            block = node.get_text('\n', strip=True)
            if block:
                text_blocks.append(block)
        if text_blocks:
            break

    return text_blocks or [soup.get_text('\n', strip=True)]


def parse_registry_items(text: str, source: dict[str, Any]) -> list[dict[str, Any]]:
    cleaned = text.replace('\r', '\n')
    lines = [normalize_whitespace(line) for line in cleaned.split('\n')]
    lines = [line for line in lines if line and len(line) > 2]

    items: list[dict[str, Any]] = []
    current: list[str] = []

    for line in lines:
        if re.match(r'^\d+[\.)]?\s+', line):
            if current:
                parsed = parse_item_chunk(current, source)
                if parsed:
                    items.append(parsed)
            current = [re.sub(r'^\d+[\.)]?\s*', '', line).strip()]
        elif current:
            current.append(line)

    if current:
        parsed = parse_item_chunk(current, source)
        if parsed:
            items.append(parsed)

    unique = []
    seen = set()
    for item in items:
        key = item['name_ru'].lower()
        if key in seen:
            continue
        seen.add(key)
        unique.append(item)
    return unique


def parse_item_chunk(lines: list[str], source: dict[str, Any]) -> dict[str, Any] | None:
    meaningful = [line for line in lines if line not in {'nan', '-'}]
    if not meaningful:
        return None

    websites = []
    emails = []
    remaining = []
    for line in meaningful:
        if 'http://' in line.lower() or 'https://' in line.lower() or line.lower().startswith('www.'):
            websites.extend(re.findall(r'(https?://\S+|www\.\S+)', line, flags=re.I))
            continue
        if '@' in line:
            emails.extend(re.findall(r'[\w.+-]+@[\w.-]+', line))
            continue
        remaining.append(line)

    if not remaining:
        return None

    name = remaining[0]
    address = next((line for line in remaining[1:] if any(city in line for city in CITY_NAMES)), remaining[1] if len(remaining) > 1 else None)
    city = detect_city(address or ' '.join(remaining))

    return {
        'name_ru': name,
        'full_name': name,
        'address': address,
        'city': city or 'Казахстан',
        'country': 'Казахстан',
        'website': normalize_url(websites[0]) if websites else None,
        'email': emails[0] if emails else None,
        'type': source['default_type'],
        'institution_kind': source['kind'],
        'source_label': source['label'],
        'source_url': source['url'],
    }


def detect_city(text: str | None) -> str | None:
    if not text:
        return None
    for city in CITY_NAMES:
        if city.lower() in text.lower():
            return city
    return None


def normalize_url(value: str | None) -> str | None:
    if not value:
        return None
    value = value.strip().rstrip('.,;)')
    if value.startswith('www.'):
        return f'https://{value}'
    if not urlparse(value).scheme:
        return f'https://{value}'
    return value


async def upsert_institutions(items: list[dict[str, Any]], db: AsyncSession) -> dict[str, int]:
    created = 0
    updated = 0
    now_iso = datetime.now(timezone.utc).isoformat()

    for item in items:
        result = await db.execute(select(University).where(University.name_ru == item['name_ru']))
        university = result.scalar_one_or_none()
        if not university:
            university = University(name_ru=item['name_ru'], city=item['city'], country='Казахстан')
            db.add(university)
            created += 1
        else:
            updated += 1

        history_json = dict(university.history_json or {})
        sync_meta = dict(history_json.get('sync_meta') or {})
        sync_meta.update({
            'source_label': item['source_label'],
            'source_url': item['source_url'],
            'institution_kind': item['institution_kind'],
            'last_synced_at': now_iso,
        })
        history_json['sync_meta'] = sync_meta

        university.name_ru = item['name_ru']
        university.full_name = item['full_name']
        university.address = item['address']
        university.city = item['city']
        university.country = item['country']
        university.website = item['website'] or university.website
        university.email = item['email'] or university.email
        university.type = item['type']
        university.history_json = history_json
        if not university.description:
            university.description = f"Official registry entry for {item['institution_kind']} imported from {item['source_label']}."

    await db.commit()
    return {'created': created, 'updated': updated}


async def sync_official_sources(db: AsyncSession) -> dict[str, Any]:
    report = {
        'started_at': datetime.now(timezone.utc).isoformat(),
        'sources': [],
        'created': 0,
        'updated': 0,
        'errors': [],
    }

    for source in REGISTRY_SOURCES:
        source_report = {
            'kind': source['kind'],
            'label': source['label'],
            'url': source['url'],
            'items_found': 0,
            'status': 'pending',
        }
        try:
            html = await fetch_html(source['url'])
            text_candidates = extract_text_candidates(html)
            items: list[dict[str, Any]] = []
            for text in text_candidates:
                parsed_items = parse_registry_items(text, source)
                if len(parsed_items) > len(items):
                    items = parsed_items

            if not items:
                source_report['status'] = 'empty'
                report['errors'].append(f"No registry rows parsed for {source['label']}")
            else:
                sync_result = await upsert_institutions(items, db)
                source_report['status'] = 'synced'
                source_report['items_found'] = len(items)
                source_report.update(sync_result)
                report['created'] += sync_result['created']
                report['updated'] += sync_result['updated']
        except Exception as exc:
            await db.rollback()
            source_report['status'] = 'error'
            source_report['error'] = str(exc)
            report['errors'].append(f"{source['label']}: {exc}")

        report['sources'].append(source_report)

    report['finished_at'] = datetime.now(timezone.utc).isoformat()
    return report


async def main() -> None:
    from app.db.database import AsyncSessionLocal

    async with AsyncSessionLocal() as db:
        result = await sync_official_sources(db)
        print(result)


if __name__ == '__main__':
    asyncio.run(main())
