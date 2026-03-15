import asyncio
import copy
import re
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urljoin, urlparse

import aiohttp
from bs4 import BeautifulSoup
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import University, UniversityType
from scripts.source_structured_enrichment import (
    extract_structured_source_payload,
    merge_contact_payload,
    upsert_dormitory_row,
    upsert_grant_rows,
    upsert_program_rows,
)

REQUEST_TIMEOUT = aiohttp.ClientTimeout(total=40)
REQUEST_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (compatible; UniversityDataHub/2.0; +https://example.com)',
    'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
}
EXTERNAL_WEBSITE_BLACKLIST = {
    'vipusknik.kz',
    'univery.kz',
    'kolledzhi.kz',
    'admin.vipusknik.kz',
    'www.vipusknik.kz',
    'www.univery.kz',
    'www.kolledzhi.kz',
    'yandex.ru',
    'www.yandex.ru',
    'mc.yandex.ru',
    'instagram.com',
    'www.instagram.com',
    'facebook.com',
    'www.facebook.com',
    'youtube.com',
    'www.youtube.com',
    'tiktok.com',
    'www.tiktok.com',
    'wa.me',
    'api.whatsapp.com',
    'telegram.me',
    't.me',
    'fonts.googleapis.com',
    'fonts.gstatic.com',
    'googlesyndication.com',
    'pagead2.googlesyndication.com',
    'googletagmanager.com',
    'www.googletagmanager.com',
    'google-analytics.com',
    'www.google-analytics.com',
    'zero.kz',
    'comments.app',
    'goo.gl',
    'vk.com',
    'www.vk.com',
}
MAX_CONCURRENT_FETCHES = 10
MAX_VIPUSKNIK_DETAIL_PAGES = 180
SOURCE_HEALTH_CACHE_TTL_SECONDS = 600
_source_health_cache: dict[str, Any] = {
    'report': None,
    'cached_at': None,
}
_source_health_lock = asyncio.Lock()

CITY_COORDINATES = {
    'Алматы': (43.2389, 76.8897),
    'Астана': (51.1694, 71.4491),
    'Шымкент': (42.3417, 69.5901),
    'Караганда': (49.8068, 73.0850),
    'Тараз': (42.9000, 71.3667),
    'Туркестан': (43.2973, 68.2518),
    'Актобе': (50.2839, 57.1660),
    'Атырау': (47.0945, 51.9238),
    'Костанай': (53.2144, 63.6246),
    'Павлодар': (52.2833, 76.9667),
    'Уральск': (51.2333, 51.3667),
    'Кокшетау': (53.2833, 69.3833),
    'Семей': (50.4111, 80.2275),
    'Усть-Каменогорск': (49.9483, 82.6285),
    'Кызылорда': (44.8488, 65.4823),
    'Петропавловск': (54.8753, 69.1629),
    'Талдыкорган': (45.0156, 78.3739),
    'Актау': (43.6532, 51.1975),
    'Экибастуз': (51.7293, 75.3229),
    'Жезказган': (47.8043, 67.7119),
    'Конаев': (43.8667, 77.0833),
    'Рудный': (52.9726, 63.1168),
    'Темиртау': (50.0614, 72.9646),
    'Аркалык': (50.2491, 66.9203),
    'Каскелен': (43.2000, 76.6333),
    'Косшы': (51.0124, 71.3770),
    'Жетысай': (40.7773, 68.3317),
}
CITY_ALIASES = {
    'алматы': 'Алматы',
    'астана': 'Астана',
    'нурсултан': 'Астана',
    'шымкент': 'Шымкент',
    'шимкент': 'Шымкент',
    'караганда': 'Караганда',
    'қарағанды': 'Караганда',
    'тараз': 'Тараз',
    'туркестан': 'Туркестан',
    'түркістан': 'Туркестан',
    'актобе': 'Актобе',
    'ақтөбе': 'Актобе',
    'атырау': 'Атырау',
    'костанай': 'Костанай',
    'қостанай': 'Костанай',
    'павлодар': 'Павлодар',
    'уральск': 'Уральск',
    'орал': 'Уральск',
    'кокшетау': 'Кокшетау',
    'көкшетау': 'Кокшетау',
    'семей': 'Семей',
    'устькаменогорск': 'Усть-Каменогорск',
    'устькаменогорск': 'Усть-Каменогорск',
    'оскемен': 'Усть-Каменогорск',
    'өскемен': 'Усть-Каменогорск',
    'кызылорда': 'Кызылорда',
    'қызылорда': 'Кызылорда',
    'петропавловск': 'Петропавловск',
    'петропавл': 'Петропавловск',
    'талдыкорган': 'Талдыкорган',
    'талдықорған': 'Талдыкорган',
    'актау': 'Актау',
    'экибастуз': 'Экибастуз',
    'жезказган': 'Жезказган',
    'жезқазған': 'Жезказган',
    'конаев': 'Конаев',
    'қонаев': 'Конаев',
    'капчагай': 'Конаев',
    'рудный': 'Рудный',
    'темиртау': 'Темиртау',
    'аркалык': 'Аркалык',
    'аркалық': 'Аркалык',
    'каскелен': 'Каскелен',
    'косшы': 'Косшы',
    'жетысай': 'Жетысай',
    'жетісай': 'Жетысай',
}
CITY_NAMES = list(CITY_COORDINATES.keys())

REGISTRY_SOURCES = [
    {
        'kind': 'university',
        'label': 'gov.kz universities',
        'url': 'https://www.gov.kz/article/657',
        'default_type': UniversityType.PUBLIC,
        'parser': 'gov_registry',
    },
    {
        'kind': 'college',
        'label': 'gov.kz colleges',
        'url': 'https://www.gov.kz/article/707',
        'default_type': UniversityType.PUBLIC,
        'parser': 'gov_registry',
    },
    {
        'kind': 'university',
        'label': 'univery.kz directory',
        'url': 'https://univery.kz/',
        'default_type': UniversityType.PUBLIC,
        'parser': 'univery_directory',
    },
    {
        'kind': 'college',
        'label': 'kolledzhi.kz directory',
        'url': 'https://kolledzhi.kz/',
        'default_type': UniversityType.PUBLIC,
        'parser': 'kolledzhi_directory',
    },
    {
        'kind': 'university',
        'label': 'vipusknik.kz universities',
        'url': 'https://www.vipusknik.kz/institutions/university',
        'default_type': UniversityType.PUBLIC,
        'parser': 'vipusknik_directory',
    },
]


def normalize_whitespace(text: str) -> str:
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


def same_domain(base_url: str, candidate_url: str) -> bool:
    base_host = urlparse(base_url).netloc.lower().removeprefix('www.')
    candidate_host = urlparse(candidate_url).netloc.lower().removeprefix('www.')
    return bool(base_host) and (candidate_host == base_host or candidate_host.endswith(f'.{base_host}'))


def looks_like_download(url: str) -> bool:
    lowered = url.lower()
    return any(lowered.endswith(ext) for ext in ('.pdf', '.doc', '.docx', '.xls', '.xlsx', '.zip', '.rar'))


def looks_like_gov_shell(html: str) -> bool:
    lowered = html.lower()
    return 'id="root"' in lowered and 'enable javascript to run this app' in lowered


def detect_city(text: str | None) -> str | None:
    if not text:
        return None
    lowered = normalize_lookup(text)
    for alias, canonical in sorted(CITY_ALIASES.items(), key=lambda item: len(item[0]), reverse=True):
        if alias in lowered:
            return canonical
    for city in CITY_NAMES:
        if city.lower() in (text or '').lower():
            return city
    return None


def city_coordinates(city: str | None) -> tuple[float, float] | tuple[None, None]:
    canonical = detect_city(city)
    if not canonical:
        return None, None
    latitude, longitude = CITY_COORDINATES[canonical]
    return latitude, longitude


def infer_university_type(name: str, website: str | None, default_type: UniversityType) -> UniversityType:
    combined = f'{name} {website or ""}'.lower()
    if any(token in combined for token in ('международ', 'international', 'cardiff', 'coventry', 'de montfort', 'msu', 'moscow')):
        return UniversityType.INTERNATIONAL
    if any(token in combined for token in ('частн', 'private')):
        return UniversityType.PRIVATE
    return default_type


async def fetch_html(session: aiohttp.ClientSession, url: str) -> str:
    last_error = None
    for disable_ssl in (False, True):
        try:
            kwargs: dict[str, Any] = {'timeout': REQUEST_TIMEOUT, 'allow_redirects': True}
            if disable_ssl:
                kwargs['ssl'] = False
            async with session.get(url, **kwargs) as response:
                response.raise_for_status()
                return await response.text()
        except Exception as exc:  # pragma: no cover - network variability
            last_error = exc
    raise last_error or RuntimeError(f'Failed to fetch {url}')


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

    unique_items = []
    seen = set()
    for item in items:
        key = normalize_name_key(item['name_ru'])
        if key in seen:
            continue
        seen.add(key)
        unique_items.append(item)
    return unique_items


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
    address = next((line for line in remaining[1:] if detect_city(line)), remaining[1] if len(remaining) > 1 else None)
    city = detect_city(address or ' '.join(remaining)) or 'Казахстан'
    latitude, longitude = city_coordinates(city)

    return {
        'name_ru': name,
        'full_name': name,
        'address': address,
        'city': city,
        'country': 'Казахстан',
        'website': normalize_url(websites[0]) if websites else None,
        'email': emails[0] if emails else None,
        'type': infer_university_type(name, websites[0] if websites else None, source['default_type']),
        'institution_kind': source['kind'],
        'source_label': source['label'],
        'source_url': source['url'],
        'latitude': latitude,
        'longitude': longitude,
    }


def decode_cf_email(encoded: str | None) -> str | None:
    if not encoded or len(encoded) < 4:
        return None
    try:
        key = int(encoded[:2], 16)
        chars = [chr(int(encoded[index:index + 2], 16) ^ key) for index in range(2, len(encoded), 2)]
        decoded = ''.join(chars)
    except ValueError:
        return None
    return decoded if '@' in decoded else None


def extract_emails_from_node(node: BeautifulSoup) -> list[str]:
    emails: list[str] = []
    for element in node.select('[data-cfemail]'):
        decoded = decode_cf_email(element.get('data-cfemail'))
        if decoded:
            emails.append(decoded)
    for anchor in node.select('a[href]'):
        href = anchor.get('href', '').strip()
        if href.lower().startswith('mailto:'):
            emails.append(href.split(':', 1)[1].strip())
    text = normalize_whitespace(node.get_text(' ', strip=True))
    emails.extend(re.findall(r'[\w.+-]+@[\w.-]+', text))
    return unique_preserve([email.lower() for email in emails if '@' in email and '[email' not in email.lower()])


def extract_urls_from_node(node: BeautifulSoup, base_url: str) -> list[str]:
    urls: list[str] = []
    for anchor in node.select('a[href]'):
        href = anchor.get('href', '').strip()
        if not href or href.startswith('#'):
            continue
        if href.lower().startswith('mailto:') or href.lower().startswith('tel:'):
            continue
        urls.append(normalize_url(urljoin(base_url, href)) or '')
    text = normalize_whitespace(node.get_text(' ', strip=True))
    urls.extend(re.findall(r'(https?://[^\s<>"]+|www\.[^\s<>"]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:/[^\s<>"]*)?)', text, flags=re.I))
    return unique_preserve([normalize_url(url) for url in urls if normalize_url(url)])


def select_official_website(urls: list[str], source_domain: str) -> str | None:
    for url in urls:
        host = urlparse(url).netloc.lower().removeprefix('www.')
        if not host or host == source_domain.removeprefix('www.'):
            continue
        if host in EXTERNAL_WEBSITE_BLACKLIST:
            continue
        return url
    return None


def parse_labeled_list_items(container: BeautifulSoup, base_url: str) -> dict[str, str]:
    fields: dict[str, str] = {}
    for item in container.select('li'):
        text = normalize_whitespace(item.get_text(' ', strip=True))
        lowered = text.lower()
        urls = extract_urls_from_node(item, base_url)
        emails = extract_emails_from_node(item)
        if 'адрес' in lowered:
            fields['address'] = text.split(':', 1)[1].strip() if ':' in text else text
        elif 'приемная комиссия' in lowered or 'приёмная комиссия' in lowered:
            fields['admission_phone'] = text.split(':', 1)[1].strip() if ':' in text else text
        elif lowered.startswith('тел') or 'тел:' in lowered:
            fields['phone'] = text.split(':', 1)[1].strip() if ':' in text else text
        elif 'e-mail' in lowered or 'email' in lowered:
            if emails:
                fields['email'] = emails[0]
        elif 'официальный сайт' in lowered or lowered.startswith('сайт'):
            website = select_official_website(urls, urlparse(base_url).netloc)
            if website:
                fields['website'] = website
            elif ':' in text:
                candidate = normalize_url(text.split(':', 1)[1].strip())
                if candidate:
                    fields['website'] = candidate
    return fields


def build_item(source: dict[str, Any], name: str, city: str | None, **kwargs: Any) -> dict[str, Any]:
    canonical_city = detect_city(city) or city or 'Казахстан'
    latitude, longitude = city_coordinates(canonical_city)
    website = normalize_url(kwargs.get('website'))
    return {
        'name_ru': normalize_whitespace(name),
        'full_name': normalize_whitespace(kwargs.get('full_name') or name),
        'address': normalize_whitespace(kwargs.get('address')) or None,
        'city': canonical_city,
        'country': 'Казахстан',
        'website': website,
        'email': kwargs.get('email'),
        'phone': kwargs.get('phone'),
        'admission_phone': kwargs.get('admission_phone'),
        'logo_url': kwargs.get('logo_url'),
        'description': kwargs.get('description'),
        'type': infer_university_type(name, website, source['default_type']),
        'institution_kind': source['kind'],
        'source_label': source['label'],
        'source_url': source['url'],
        'source_record_url': kwargs.get('source_record_url'),
        'latitude': kwargs.get('latitude') or latitude,
        'longitude': kwargs.get('longitude') or longitude,
    }


def attach_detail_payload(item: dict[str, Any], detail_html: str) -> dict[str, Any]:
    detail_url = item.get('source_record_url') or item.get('source_url')
    payload = extract_structured_source_payload(
        html=detail_html,
        page_url=detail_url,
        institution_kind=item.get('institution_kind') or 'university',
        source_label=item.get('source_label') or 'source directory',
        university_name=item.get('name_ru') or item.get('full_name') or 'Institution',
    )
    source_contacts = payload.get('source_contacts') or {}
    item.update(payload)
    item['website'] = item.get('website') or next(iter(source_contacts.get('websites') or []), None)
    item['email'] = item.get('email') or next(iter(source_contacts.get('emails') or []), None)
    item['phone'] = item.get('phone') or next(iter(source_contacts.get('phones') or []), None)
    item['admission_phone'] = item.get('admission_phone') or source_contacts.get('admission_phone')
    item['address'] = item.get('address') or next(iter(source_contacts.get('addresses') or []), None)
    return item


def extract_menu_links_by_heading(soup: BeautifulSoup, heading_text: str, base_url: str) -> list[str]:
    for heading in soup.find_all(['div', 'span', 'h2', 'h3']):
        if heading_text.lower() not in normalize_whitespace(heading.get_text(' ', strip=True)).lower():
            continue
        next_container = heading.find_next(['nav', 'ul'])
        if not next_container:
            continue
        links = []
        for anchor in next_container.select('a[href]'):
            href = normalize_url(urljoin(base_url, anchor.get('href', '').strip()))
            if not href or not same_domain(base_url, href) or looks_like_download(href):
                continue
            links.append(href)
        if links:
            return unique_preserve(links)
    return []


async def fetch_with_limit(session: aiohttp.ClientSession, urls: list[str]) -> list[tuple[str, str]]:
    semaphore = asyncio.Semaphore(MAX_CONCURRENT_FETCHES)

    async def runner(target_url: str) -> tuple[str, str] | None:
        async with semaphore:
            try:
                html = await fetch_html(session, target_url)
                return target_url, html
            except Exception:
                return None

    results = await asyncio.gather(*(runner(url) for url in urls), return_exceptions=False)
    return [result for result in results if result]


async def parse_gov_source(session: aiohttp.ClientSession, source: dict[str, Any]) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    html = await fetch_html(session, source['url'])
    if looks_like_gov_shell(html):
        return [], {'status': 'requires_js', 'note': 'gov.kz returned SPA shell without article body'}

    items: list[dict[str, Any]] = []
    for text in extract_text_candidates(html):
        parsed_items = parse_registry_items(text, source)
        if len(parsed_items) > len(items):
            items = parsed_items
    return items, {'status': 'parsed'}


def parse_univery_city_page(html: str, page_url: str, source: dict[str, Any]) -> list[dict[str, Any]]:
    soup = BeautifulSoup(html, 'html.parser')
    h1 = normalize_whitespace(soup.select_one('h1').get_text(' ', strip=True)) if soup.select_one('h1') else ''
    page_city = detect_city(h1)
    items: list[dict[str, Any]] = []

    for block in soup.select('.contacts-wrapper'):
        name = normalize_whitespace(block.select_one('.image-title').get_text(' ', strip=True)) if block.select_one('.image-title') else ''
        if not name:
            continue
        labels = parse_labeled_list_items(block, page_url)
        detail_anchor = block.select_one('.contact-image a[href]') or block.select_one('a[href]')
        detail_url = normalize_url(urljoin(page_url, detail_anchor.get('href', '').strip())) if detail_anchor else None
        image = block.select_one('img[src]')
        logo_url = normalize_url(urljoin(page_url, image.get('src', '').strip())) if image else None
        city = detect_city(labels.get('address')) or page_city
        items.append(build_item(
            source,
            name,
            city,
            address=labels.get('address'),
            phone=labels.get('phone'),
            admission_phone=labels.get('admission_phone'),
            email=labels.get('email') or (extract_emails_from_node(block)[0] if extract_emails_from_node(block) else None),
            website=labels.get('website') or select_official_website(extract_urls_from_node(block, page_url), urlparse(source['url']).netloc),
            logo_url=logo_url,
            source_record_url=detail_url,
        ))
    return items


async def parse_univery_source(session: aiohttp.ClientSession, source: dict[str, Any]) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    html = await fetch_html(session, source['url'])
    soup = BeautifulSoup(html, 'html.parser')
    region_urls = extract_menu_links_by_heading(soup, 'ВУЗы по городам', source['url'])
    region_urls = [url for url in region_urls if url.endswith('.html') and '/privacy' not in url and '/terms' not in url]
    pages = await fetch_with_limit(session, region_urls)

    items: list[dict[str, Any]] = []
    for page_url, page_html in pages:
        items.extend(parse_univery_city_page(page_html, page_url, source))

    detail_urls = unique_preserve([item['source_record_url'] for item in items if item.get('source_record_url')])
    detail_pages = await fetch_with_limit(session, detail_urls)
    details_by_url = {page_url: page_html for page_url, page_html in detail_pages}
    enriched_items = [attach_detail_payload(item, details_by_url[item['source_record_url']]) if details_by_url.get(item.get('source_record_url')) else item for item in items]

    return deduplicate_items(enriched_items), {
        'status': 'parsed',
        'pages_fetched': len(pages) + len(detail_pages),
        'detail_pages_fetched': len(detail_pages),
    }


def parse_kolledzhi_region_page(html: str, page_url: str, source: dict[str, Any]) -> list[dict[str, Any]]:
    soup = BeautifulSoup(html, 'html.parser')
    h1 = normalize_whitespace(soup.select_one('h1').get_text(' ', strip=True)) if soup.select_one('h1') else ''
    page_city = detect_city(h1)
    items: list[dict[str, Any]] = []

    for block in soup.select('div.suz'):
        name_candidates = []
        for span in block.select('span.bigF'):
            candidate = normalize_whitespace(span.get_text(' ', strip=True)).strip('"')
            if candidate and 'картинка' not in candidate.lower():
                name_candidates.append(candidate)
        name = max(name_candidates, key=len) if name_candidates else ''
        if not name:
            continue
        labels = parse_labeled_list_items(block, page_url)
        detail_anchor = block.select_one('a[href]')
        detail_url = normalize_url(urljoin(page_url, detail_anchor.get('href', '').strip())) if detail_anchor else None
        image = block.select_one('img[src]')
        logo_url = normalize_url(urljoin(page_url, image.get('src', '').strip())) if image else None
        city = detect_city(labels.get('address')) or page_city
        items.append(build_item(
            source,
            name,
            city,
            address=labels.get('address'),
            phone=labels.get('phone'),
            admission_phone=labels.get('admission_phone'),
            email=labels.get('email') or (extract_emails_from_node(block)[0] if extract_emails_from_node(block) else None),
            website=labels.get('website') or select_official_website(extract_urls_from_node(block, page_url), urlparse(source['url']).netloc),
            logo_url=logo_url,
            source_record_url=detail_url,
        ))
    return items


async def parse_kolledzhi_source(session: aiohttp.ClientSession, source: dict[str, Any]) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    html = await fetch_html(session, source['url'])
    soup = BeautifulSoup(html, 'html.parser')
    region_urls = extract_menu_links_by_heading(soup, 'Ваш регион', source['url'])
    region_urls = [url for url in region_urls if url.endswith('.html') and '404' not in url and '/add' not in url]
    pages = await fetch_with_limit(session, region_urls)

    items: list[dict[str, Any]] = []
    for page_url, page_html in pages:
        items.extend(parse_kolledzhi_region_page(page_html, page_url, source))

    detail_urls = unique_preserve([item['source_record_url'] for item in items if item.get('source_record_url')])
    detail_pages = await fetch_with_limit(session, detail_urls)
    details_by_url = {page_url: page_html for page_url, page_html in detail_pages}
    enriched_items = [attach_detail_payload(item, details_by_url[item['source_record_url']]) if details_by_url.get(item.get('source_record_url')) else item for item in items]

    return deduplicate_items(enriched_items), {
        'status': 'parsed',
        'pages_fetched': len(pages) + len(detail_pages),
        'detail_pages_fetched': len(detail_pages),
    }


def parse_vipusknik_detail_page(html: str, page_url: str, source: dict[str, Any]) -> dict[str, Any] | None:
    soup = BeautifulSoup(html, 'html.parser')
    h1 = soup.select_one('h1')
    name = normalize_whitespace(h1.get_text(' ', strip=True)) if h1 else ''
    if not name:
        title = normalize_whitespace(soup.title.get_text(' ', strip=True)) if soup.title else ''
        name = title.split('|', 1)[0].strip()
    if not name:
        return None

    city_anchor = soup.select_one('a[href*="/institutions/university?city_name="]')
    city = normalize_whitespace(city_anchor.get_text(' ', strip=True)) if city_anchor else None
    website = select_official_website(extract_urls_from_node(soup, page_url), urlparse(source['url']).netloc)
    emails = extract_emails_from_node(soup)
    images = [normalize_url(urljoin(page_url, image.get('src', '').strip())) for image in soup.select('img[src]')]
    logo_url = next((image for image in images if image and 'vipusknik_logo' not in image), None)

    item = build_item(
        source,
        name,
        city,
        email=emails[0] if emails else None,
        website=website,
        logo_url=logo_url,
        source_record_url=page_url,
    )
    return attach_detail_payload(item, html)


async def parse_vipusknik_source(session: aiohttp.ClientSession, source: dict[str, Any]) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    html = await fetch_html(session, source['url'])
    soup = BeautifulSoup(html, 'html.parser')
    detail_urls: list[str] = []
    for anchor in soup.select('a[href]'):
        href = normalize_url(urljoin(source['url'], anchor.get('href', '').strip()))
        if not href or not same_domain(source['url'], href):
            continue
        if '/institutions/university/' not in href:
            continue
        if '/search' in href:
            continue
        detail_urls.append(href)

    detail_urls = unique_preserve(detail_urls)[:MAX_VIPUSKNIK_DETAIL_PAGES]
    pages = await fetch_with_limit(session, detail_urls)

    items = []
    for page_url, page_html in pages:
        parsed = parse_vipusknik_detail_page(page_html, page_url, source)
        if parsed:
            items.append(parsed)

    return deduplicate_items(items), {'status': 'parsed', 'pages_fetched': len(pages)}


def deduplicate_items(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    deduplicated: list[dict[str, Any]] = []
    seen: set[str] = set()
    for item in items:
        key = f"{normalize_name_key(item.get('name_ru'))}|{normalize_lookup(item.get('city'))}"
        if key in seen:
            continue
        seen.add(key)
        deduplicated.append(item)
    return deduplicated


def build_existing_lookup(universities: list[University]) -> tuple[dict[str, University], dict[str, list[University]]]:
    by_name_city: dict[str, University] = {}
    by_name: dict[str, list[University]] = {}
    for university in universities:
        name_key = normalize_name_key(university.name_ru)
        city_key = normalize_lookup(university.city)
        if name_key and city_key:
            by_name_city[f'{name_key}|{city_key}'] = university
        by_name.setdefault(name_key, []).append(university)
    return by_name_city, by_name


def find_existing_university(item: dict[str, Any], by_name_city: dict[str, University], by_name: dict[str, list[University]]) -> University | None:
    name_key = normalize_name_key(item.get('name_ru'))
    city_key = normalize_lookup(item.get('city'))
    exact_key = f'{name_key}|{city_key}'
    if exact_key in by_name_city:
        return by_name_city[exact_key]
    candidates = by_name.get(name_key) or []
    if len(candidates) == 1:
        return candidates[0]
    return None


async def upsert_institutions(items: list[dict[str, Any]], db: AsyncSession) -> dict[str, int]:
    created = 0
    updated = 0
    programs_created = 0
    programs_updated = 0
    grants_created = 0
    grants_updated = 0
    dormitories_created = 0
    dormitories_updated = 0
    contacts_enriched = 0
    now_iso = datetime.now(timezone.utc).isoformat()

    existing = (await db.execute(select(University))).scalars().all()
    by_name_city, by_name = build_existing_lookup(existing)

    for item in items:
        university = find_existing_university(item, by_name_city, by_name)
        if not university:
            university = University(name_ru=item['name_ru'], city=item['city'], country='Казахстан')
            db.add(university)
            created += 1
            existing.append(university)
            name_key = normalize_name_key(item['name_ru'])
            city_key = normalize_lookup(item['city'])
            by_name_city[f'{name_key}|{city_key}'] = university
            by_name.setdefault(name_key, []).append(university)
        else:
            updated += 1

        history_json = dict(university.history_json or {})
        sync_meta = dict(history_json.get('sync_meta') or {})
        source_refs = list(history_json.get('source_refs') or [])
        source_ref_key = item.get('source_record_url') or item['source_url']
        if source_ref_key and all(ref.get('url') != source_ref_key for ref in source_refs):
            source_refs.append({
                'label': item['source_label'],
                'url': source_ref_key,
                'synced_at': now_iso,
            })
        history_json['source_refs'] = source_refs[-12:]

        sync_meta.update({
            'source_label': item['source_label'],
            'source_url': item['source_url'],
            'institution_kind': item['institution_kind'],
            'last_synced_at': now_iso,
        })
        source_catalog_meta = dict(history_json.get('source_catalog_meta') or {})
        if item.get('source_preview'):
            source_catalog_meta[item['source_label']] = {
                **item['source_preview'],
                'synced_at': now_iso,
            }
        if source_catalog_meta:
            history_json['source_catalog_meta'] = source_catalog_meta
        history_json['sync_meta'] = sync_meta

        university.name_ru = item['name_ru']
        university.full_name = item.get('full_name') or university.full_name or item['name_ru']
        university.address = item.get('address') or university.address
        university.city = item.get('city') or university.city
        university.country = item.get('country') or university.country or 'Казахстан'
        university.website = item.get('website') or university.website
        university.email = item.get('email') or university.email
        university.phone = item.get('phone') or university.phone
        university.admission_phone = item.get('admission_phone') or university.admission_phone
        university.logo_url = item.get('logo_url') or university.logo_url
        university.type = item.get('type') or university.type
        university.history_json = history_json
        university.latitude = item.get('latitude') or university.latitude
        university.longitude = item.get('longitude') or university.longitude
        if not university.description:
            university.description = item.get('description') or f"Registry import for {item['institution_kind']} from {item['source_label']}."

        if university.id is None:
            await db.flush()

        if merge_contact_payload(university, item.get('source_contacts') or {}):
            contacts_enriched += 1

        source_tuition = item.get('source_tuition') or {}
        program_stats = await upsert_program_rows(
            university,
            item.get('source_programs') or [],
            source_tuition.get('tuition_min'),
            db,
        )
        grant_stats = await upsert_grant_rows(university, item.get('source_grants') or [], db)
        dormitory_stats = await upsert_dormitory_row(university, item.get('source_dormitory'), db)

        programs_created += program_stats['created']
        programs_updated += program_stats['updated']
        grants_created += grant_stats['created']
        grants_updated += grant_stats['updated']
        dormitories_created += dormitory_stats['created']
        dormitories_updated += dormitory_stats['updated']

        if item.get('source_dormitory'):
            university.has_dormitory = True

    await db.commit()
    return {
        'created': created,
        'updated': updated,
        'program_rows_created': programs_created,
        'program_rows_updated': programs_updated,
        'grant_rows_created': grants_created,
        'grant_rows_updated': grants_updated,
        'dormitory_rows_created': dormitories_created,
        'dormitory_rows_updated': dormitories_updated,
        'contacts_enriched': contacts_enriched,
    }


async def parse_source(session: aiohttp.ClientSession, source: dict[str, Any]) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    parser = source['parser']
    if parser == 'gov_registry':
        return await parse_gov_source(session, source)
    if parser == 'univery_directory':
        return await parse_univery_source(session, source)
    if parser == 'kolledzhi_directory':
        return await parse_kolledzhi_source(session, source)
    if parser == 'vipusknik_directory':
        return await parse_vipusknik_source(session, source)
    raise ValueError(f'Unknown parser: {parser}')


def _build_cached_source_health_response(
    report: dict[str, Any],
    cached_at: datetime,
    ttl_seconds: int,
    *,
    cached: bool,
) -> dict[str, Any]:
    payload = copy.deepcopy(report)
    payload['cached'] = cached
    payload['cached_at'] = cached_at.isoformat()
    payload['cache_ttl_seconds'] = ttl_seconds
    payload['cache_expires_at'] = (cached_at + timedelta(seconds=ttl_seconds)).isoformat()
    return payload


async def _collect_source_health_report() -> dict[str, Any]:
    report = {
        'checked_at': datetime.now(timezone.utc).isoformat(),
        'sources': [],
    }

    async with aiohttp.ClientSession(headers=REQUEST_HEADERS) as session:
        for source in REGISTRY_SOURCES:
            started_at = datetime.now(timezone.utc)
            entry = {
                'kind': source['kind'],
                'label': source['label'],
                'url': source['url'],
                'items_found': 0,
                'status': 'pending',
            }
            try:
                items, meta = await parse_source(session, source)
                latency_ms = int((datetime.now(timezone.utc) - started_at).total_seconds() * 1000)
                entry.update(meta)
                entry['items_found'] = len(items)
                entry['latency_ms'] = latency_ms
                if len(items) > 0 and entry.get('status') in {'pending', 'parsed'}:
                    entry['status'] = 'working'
                elif len(items) == 0 and entry.get('status') == 'parsed':
                    entry['status'] = 'empty'
            except Exception as exc:  # pragma: no cover - network variability
                entry['status'] = 'error'
                entry['error'] = str(exc)
            report['sources'].append(entry)

    return report


async def get_source_health_report(
    force_refresh: bool = False,
    ttl_seconds: int = SOURCE_HEALTH_CACHE_TTL_SECONDS,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    cached_report = _source_health_cache.get('report')
    cached_at = _source_health_cache.get('cached_at')
    if not force_refresh and cached_report and isinstance(cached_at, datetime):
        if (now - cached_at).total_seconds() < ttl_seconds:
            return _build_cached_source_health_response(
                cached_report,
                cached_at,
                ttl_seconds,
                cached=True,
            )

    async with _source_health_lock:
        now = datetime.now(timezone.utc)
        cached_report = _source_health_cache.get('report')
        cached_at = _source_health_cache.get('cached_at')
        if not force_refresh and cached_report and isinstance(cached_at, datetime):
            if (now - cached_at).total_seconds() < ttl_seconds:
                return _build_cached_source_health_response(
                    cached_report,
                    cached_at,
                    ttl_seconds,
                    cached=True,
                )

        report = await _collect_source_health_report()
        cached_at = datetime.now(timezone.utc)
        _source_health_cache['report'] = copy.deepcopy(report)
        _source_health_cache['cached_at'] = cached_at
        return _build_cached_source_health_response(
            report,
            cached_at,
            ttl_seconds,
            cached=False,
        )


async def sync_official_sources(db: AsyncSession) -> dict[str, Any]:
    report = {
        'started_at': datetime.now(timezone.utc).isoformat(),
        'sources': [],
        'created': 0,
        'updated': 0,
        'program_rows_created': 0,
        'program_rows_updated': 0,
        'grant_rows_created': 0,
        'grant_rows_updated': 0,
        'dormitory_rows_created': 0,
        'dormitory_rows_updated': 0,
        'contacts_enriched': 0,
        'errors': [],
    }

    async with aiohttp.ClientSession(headers=REQUEST_HEADERS) as session:
        for source in REGISTRY_SOURCES:
            source_report = {
                'kind': source['kind'],
                'label': source['label'],
                'url': source['url'],
                'items_found': 0,
                'status': 'pending',
            }
            try:
                items, meta = await parse_source(session, source)
                source_report.update(meta)
                source_report['items_found'] = len(items)
                if not items:
                    if source_report.get('status') == 'pending':
                        source_report['status'] = 'empty'
                    if source_report.get('note'):
                        report['errors'].append(f"{source['label']}: {source_report['note']}")
                    else:
                        report['errors'].append(f"No registry rows parsed for {source['label']}")
                else:
                    sync_result = await upsert_institutions(items, db)
                    source_report['status'] = 'synced'
                    source_report.update(sync_result)
                    report['created'] += sync_result['created']
                    report['updated'] += sync_result['updated']
                    report['program_rows_created'] += sync_result['program_rows_created']
                    report['program_rows_updated'] += sync_result['program_rows_updated']
                    report['grant_rows_created'] += sync_result['grant_rows_created']
                    report['grant_rows_updated'] += sync_result['grant_rows_updated']
                    report['dormitory_rows_created'] += sync_result['dormitory_rows_created']
                    report['dormitory_rows_updated'] += sync_result['dormitory_rows_updated']
                    report['contacts_enriched'] += sync_result['contacts_enriched']
            except Exception as exc:  # pragma: no cover - network variability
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

