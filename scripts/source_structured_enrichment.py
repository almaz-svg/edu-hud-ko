import re
from typing import Any
from urllib.parse import urljoin, urlparse

from bs4 import BeautifulSoup
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import DegreeType, Dormitory, Grant, Program, University

SOCIAL_DOMAINS = {
    'instagram.com': 'instagram',
    'facebook.com': 'facebook',
    'youtube.com': 'youtube',
    'youtu.be': 'youtube',
    't.me': 'telegram',
    'telegram.me': 'telegram',
    'tiktok.com': 'tiktok',
}

GENERIC_PROGRAM_TERMS = {
    'программа',
    'программы',
    'образовательная программа',
    'образовательные программы',
    'специальность',
    'специальности',
    'квалификация',
    'обучение',
    'контакты',
    'приемная комиссия',
    'контакты вуза',
    'частые вопросы',
    'полезная информация',
    'поступление',
    'документы',
    'льготные категории',
    'направление',
    'обязательный предмет',
    'профильные предметы',
}

PROGRAM_SKIP_TOKENS = (
    'факультет',
    'институт',
    'кафедра',
    'школа',
    'центр',
    'контакты',
    'адрес',
    'телефон',
    'email',
    'e-mail',
    'грант',
    'скидк',
    'общежити',
    'стоимост',
    'документ',
    'прием',
)

SUBJECT_TOKENS = (
    'язык',
    'алгебра',
    'география',
    'химия',
    'физика',
    'история',
    'литература',
    'математика',
    'биология',
)

PHONE_PATTERN = re.compile(r'(\+?\d[\d\s()\-]{6,}\d)')
EMAIL_PATTERN = re.compile(r'[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}')
ADDRESS_PATTERN = re.compile(r'(?:адрес|мекенжай)\s*[:\-]?\s*(.+)', flags=re.I)
PROGRAM_CODE_PATTERN = re.compile(r'([0-9][A-ZА-Я][0-9A-ZА-Я]{3,6})')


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


def unique_preserve(values: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for value in values:
        if not value or value in seen:
            continue
        seen.add(value)
        result.append(value)
    return result


def page_text(html: str) -> str:
    soup = BeautifulSoup(html, 'html.parser')
    for tag in soup(['script', 'style', 'noscript']):
        tag.decompose()
    return normalize_whitespace(soup.get_text('\n', strip=True))


def parse_money_candidates(text: str) -> list[int]:
    values: list[int] = []
    for raw in re.findall(r'(?<!\d)(\d[\d\s]{3,}\d)\s*(?:₸|тенге|тг|kzt)?', text, flags=re.I):
        normalized = int(re.sub(r'\D', '', raw))
        if 20_000 <= normalized <= 30_000_000:
            values.append(normalized)
    return sorted(set(values))


def parse_first_int(pattern: str, text: str) -> int | None:
    match = re.search(pattern, text, flags=re.I)
    if not match:
        return None
    digits = re.sub(r'\D', '', match.group(1))
    return int(digits) if digits else None


def normalize_program_code(code: str | None) -> str | None:
    if not code:
        return None
    code = (
        code.upper()
        .replace('В', 'B')
        .replace('М', 'M')
        .replace('Р', 'P')
        .replace('Н', 'H')
        .replace('К', 'K')
        .replace('Д', 'D')
    )
    match = PROGRAM_CODE_PATTERN.search(code)
    return match.group(1) if match else None


def detect_degree_from_code(code: str | None, institution_kind: str) -> DegreeType | None:
    normalized = normalize_program_code(code)
    if not normalized:
        return DegreeType.COLLEGE if institution_kind == 'college' else None
    if normalized.startswith('6B'):
        return DegreeType.BACHELOR
    if normalized.startswith('7M'):
        return DegreeType.MASTER
    if normalized.startswith('8D'):
        return DegreeType.PHD
    if normalized.startswith('7R'):
        return DegreeType.RESIDENCY
    if institution_kind == 'college':
        return DegreeType.COLLEGE
    return None


def detect_degree(text: str, institution_kind: str) -> DegreeType | None:
    lowered = (text or '').lower()
    if any(token in lowered for token in ('резидент', 'интернатур', 'residency')):
        return DegreeType.RESIDENCY
    if any(token in lowered for token in ('докторан', 'phd', 'doctorate')):
        return DegreeType.PHD
    if any(token in lowered for token in ('магистр', 'master', 'postgraduate')):
        return DegreeType.MASTER
    if any(token in lowered for token in ('бакалавр', 'bachelor', 'undergraduate')):
        return DegreeType.BACHELOR
    if institution_kind == 'college':
        return DegreeType.COLLEGE
    return None


def is_program_name(text: str, institution_kind: str) -> bool:
    lowered = (text or '').lower()
    stripped = normalize_whitespace(text)
    normalized_label = stripped.lower().rstrip(':')
    if not stripped or len(stripped) < 4 or len(stripped) > 160:
        return False
    if normalized_label in GENERIC_PROGRAM_TERMS:
        return False
    if '@' in stripped or 'http' in lowered:
        return False
    if any(token in lowered for token in PROGRAM_SKIP_TOKENS):
        return False
    if stripped.count('.') > 2:
        return False
    if sum(char.isdigit() for char in stripped) > 12:
        return False
    compact = re.sub(r'[\s\-()]', '', stripped)
    if re.fullmatch(r'[A-ZА-Я]?\d[A-ZА-Я0-9]{4,}', compact):
        return False
    if len(stripped.split()) < 1:
        return False
    if institution_kind == 'college' and len(stripped.split()) == 1 and len(stripped) < 8:
        return False
    return bool(re.search(r'[A-Za-zА-Яа-яҚқҢңҒғҮүҰұӨөҺһІі]', stripped))


def clean_program_name(text: str) -> tuple[str, str | None]:
    normalized = normalize_whitespace(text)
    match = re.search(r'\(([^)]+)\)', normalized)
    code = normalize_program_code(match.group(1)) if match else None
    if match and code:
        normalized = normalize_whitespace(normalized.replace(match.group(0), ''))
    normalized = re.sub(r'^\d+[\.)]?\s*', '', normalized).strip(' :-"')
    return normalized, code


def add_program(
    programs: list[dict[str, Any]],
    seen: set[tuple[str, str, str | None]],
    *,
    name: str,
    degree: DegreeType | None,
    source_url: str,
    institution_kind: str,
    code: str | None = None,
    duration: int | None = None,
) -> None:
    clean_name, extracted_code = clean_program_name(name)
    final_degree = degree or detect_degree(clean_name, institution_kind) or detect_degree_from_code(code or extracted_code, institution_kind)
    final_code = normalize_program_code(code or extracted_code)
    if not is_program_name(clean_name, institution_kind):
        return
    if institution_kind == 'college' and final_degree is None:
        final_degree = DegreeType.COLLEGE
    if final_degree is None:
        return
    key = (clean_name.lower(), final_degree.value, final_code)
    if key in seen:
        return
    seen.add(key)
    programs.append({
        'name': clean_name,
        'degree': final_degree,
        'code': final_code,
        'duration': duration,
        'source_url': source_url,
    })


def extract_programs_from_tables(soup: BeautifulSoup, page_url: str, institution_kind: str) -> list[dict[str, Any]]:
    programs: list[dict[str, Any]] = []
    seen: set[tuple[str, str, str | None]] = set()

    for table in soup.select('table'):
        heading_node = table.find_previous(['h2', 'h3', 'h4'])
        heading_text = normalize_whitespace(heading_node.get_text(' ', strip=True)) if heading_node else ''
        heading_degree = detect_degree(heading_text, institution_kind)

        for row in table.select('tr'):
            cells = [normalize_whitespace(cell.get_text(' ', strip=True)) for cell in row.find_all(['td', 'th'])]
            cells = [cell for cell in cells if cell and cell != '--']
            if not cells:
                continue
            row_text = ' | '.join(cells)
            lowered = row_text.lower()
            if any(token in lowered for token in ('подразделение', 'адрес', 'телефон', 'email', 'e-mail', 'контакты')):
                continue

            row_degree = detect_degree(row_text, institution_kind) or heading_degree
            duration = parse_first_int(r'(\d+)\s*(?:года|год|лет)', row_text)
            row_candidates: list[tuple[str, str | None]] = []
            for cell in cells:
                code = normalize_program_code(cell)
                lowered_cell = cell.lower()
                if lowered_cell in GENERIC_PROGRAM_TERMS:
                    continue
                if len(cells) >= 4 and (any(token in lowered_cell for token in SUBJECT_TOKENS) or '2.' in lowered_cell or '/' in lowered_cell):
                    continue
                if code and re.sub(r'[\s\-()]', '', cell.upper()) == code:
                    continue
                row_candidates.append((cell, code))

            for cell, code in row_candidates[:2 if len(cells) >= 4 else len(row_candidates)]:
                add_program(
                    programs,
                    seen,
                    name=cell,
                    degree=row_degree or detect_degree_from_code(code, institution_kind),
                    source_url=page_url,
                    institution_kind=institution_kind,
                    code=code,
                    duration=duration,
                )

    return programs


def extract_programs_from_text_nodes(soup: BeautifulSoup, page_url: str, institution_kind: str) -> list[dict[str, Any]]:
    programs: list[dict[str, Any]] = []
    seen: set[tuple[str, str, str | None]] = set()

    for node in soup.find_all(['h2', 'h3', 'h4', 'li', 'p']):
        text = normalize_whitespace(node.get_text(' ', strip=True))
        if not text:
            continue

        heading_node = node if node.name in {'h2', 'h3', 'h4'} else node.find_previous(['h2', 'h3', 'h4'])
        heading_text = normalize_whitespace(heading_node.get_text(' ', strip=True)) if heading_node else ''
        context_text = f'{heading_text} {text}'.lower()
        program_context = any(token in context_text for token in (
            'специаль',
            'программ',
            'квалификац',
            'образователь',
            'бакалавр',
            'магистр',
            'докторан',
            'резидент',
        ))
        degree = detect_degree(f'{heading_text} {text}', institution_kind)
        duration = parse_first_int(r'(\d+)\s*(?:года|год|лет)', text)

        quoted_candidates = re.findall(r'[«"]([^"»]{5,140})[»"]', text)
        if quoted_candidates and program_context:
            for candidate in quoted_candidates:
                add_program(
                    programs,
                    seen,
                    name=candidate,
                    degree=degree,
                    source_url=page_url,
                    institution_kind=institution_kind,
                    duration=duration,
                )
            continue

        if node.name == 'li' and program_context and is_program_name(text, institution_kind):
            add_program(
                programs,
                seen,
                name=text,
                degree=degree,
                source_url=page_url,
                institution_kind=institution_kind,
                duration=duration,
            )
            continue

        if institution_kind == 'college' and program_context:
            for candidate in re.split(r'[;,/]| и ', text):
                add_program(
                    programs,
                    seen,
                    name=candidate,
                    degree=degree or DegreeType.COLLEGE,
                    source_url=page_url,
                    institution_kind=institution_kind,
                    duration=duration,
                )

    return programs


def build_snippets(text: str, keywords: tuple[str, ...], radius: int = 160, limit: int = 6) -> list[str]:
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
    return unique_preserve(snippets)[:limit]


def extract_tuition_summary(text: str) -> dict[str, Any]:
    snippets = build_snippets(text, ('стоим', 'оплат', 'тенге', 'тг', 'tuition', 'fee', 'cost'))
    values: list[int] = []
    for snippet in snippets:
        values.extend(parse_money_candidates(snippet))
    values = sorted(set(values))
    return {
        'tuition_min': values[0] if values else None,
        'tuition_max': values[-1] if values else None,
        'tuition_mentions': snippets,
    }


def extract_grants(text: str, source_url: str) -> list[dict[str, Any]]:
    snippets = build_snippets(text, ('грант', 'скидк', 'scholarship', 'grant', 'льгот'))
    items: list[dict[str, Any]] = []
    for snippet in snippets:
        amounts = parse_money_candidates(snippet)
        items.append({
            'name': 'Admission grants and discounts',
            'type': 'government' if 'грант' in snippet.lower() else 'university',
            'description': snippet[:500],
            'available_for_applicants': True,
            'applicants_count': parse_first_int(r'(\d[\d\s]{0,5})\s*(?:мест|грант)', snippet),
            'min_score_for_grant': parse_first_int(r'(\d{2,3})\s*(?:балл|ент|unt)', snippet),
            'amount': amounts[0] if amounts else None,
            'source_url': source_url,
        })
    return items[:3]


def extract_dormitory(text: str, university_name: str) -> dict[str, Any] | None:
    snippets = build_snippets(text, ('общежит', 'жатақ', 'dorm', 'housing', 'residence'))
    if not snippets:
        return None

    prices: list[int] = []
    for snippet in snippets:
        prices.extend(parse_money_candidates(snippet))

    combined = ' '.join(snippets).lower()
    return {
        'name': f'{university_name} dormitory',
        'description': snippets[0][:600],
        'capacity': parse_first_int(r'(\d[\d\s]{1,6})\s*(?:мест|орын)', combined),
        'price_per_month': min(prices) if prices else None,
        'has_wifi': 'wifi' in combined or 'wi-fi' in combined or 'вайфай' in combined,
        'has_kitchen': 'кухн' in combined or 'kitchen' in combined,
        'has_laundry': 'стирал' in combined or 'laundry' in combined,
        'has_gym': 'спортзал' in combined or 'gym' in combined or 'fitness' in combined,
        'source_mentions': snippets[:4],
    }


def extract_contacts(soup: BeautifulSoup, page_url: str, source_label: str) -> dict[str, Any]:
    phones: list[str] = []
    emails: list[str] = []
    websites: list[str] = []
    addresses: list[str] = []
    social_links: dict[str, str] = {}
    admission_phone: str | None = None

    for anchor in soup.select('a[href]'):
        href = anchor.get('href', '').strip()
        text = normalize_whitespace(anchor.get_text(' ', strip=True))
        lowered_text = text.lower()

        if href.lower().startswith('tel:'):
            phone = normalize_whitespace(href.split(':', 1)[1])
            phones.append(phone)
            if not admission_phone and 'прием' in lowered_text:
                admission_phone = phone
            continue

        if 'mailto:' in href.lower():
            email = normalize_whitespace(href.split(':', 1)[1].replace('/', ''))
            if '@' in email:
                emails.append(email.lower())
            continue

        normalized_url = normalize_url(urljoin(page_url, href))
        if not normalized_url:
            continue

        host = urlparse(normalized_url).netloc.lower().removeprefix('www.')
        social_key = next((key for domain, key in SOCIAL_DOMAINS.items() if domain in host), None)
        if social_key:
            social_links.setdefault(social_key, normalized_url)
            continue

        if host and not any(domain in host for domain in ('univery.kz', 'kolledzhi.kz', 'vipusknik.kz')):
            websites.append(normalized_url)

    text = normalize_whitespace(soup.get_text('\n', strip=True))
    emails.extend(match.lower() for match in EMAIL_PATTERN.findall(text))
    phones.extend(normalize_whitespace(match) for match in PHONE_PATTERN.findall(text))

    for node in soup.find_all(['li', 'p', 'tr']):
        row_text = normalize_whitespace(node.get_text(' ', strip=True))
        if not row_text:
            continue
        match = ADDRESS_PATTERN.search(row_text)
        if match:
            addresses.append(normalize_whitespace(match.group(1)))
        lowered = row_text.lower()
        if not admission_phone and 'прием' in lowered:
            phone_match = PHONE_PATTERN.search(row_text)
            if phone_match:
                admission_phone = normalize_whitespace(phone_match.group(1))

    payload = {
        'phones': unique_preserve(phones),
        'emails': unique_preserve(emails),
        'addresses': unique_preserve(addresses),
        'websites': unique_preserve(websites),
        'admission_phone': admission_phone,
        'source_label': source_label,
        'source_url': page_url,
        **social_links,
    }
    return payload


def extract_structured_source_payload(
    *,
    html: str,
    page_url: str,
    institution_kind: str,
    source_label: str,
    university_name: str,
) -> dict[str, Any]:
    soup = BeautifulSoup(html, 'html.parser')
    text = page_text(html)
    programs = extract_programs_from_tables(soup, page_url, institution_kind)
    if institution_kind == 'college' or not programs:
        text_programs = extract_programs_from_text_nodes(soup, page_url, institution_kind)
        programs = unique_program_rows(programs + text_programs)
    tuition = extract_tuition_summary(text)
    grants = extract_grants(text, page_url)
    dormitory = extract_dormitory(text, university_name)
    contacts = extract_contacts(soup, page_url, source_label)

    return {
        'source_programs': programs[:40],
        'source_tuition': tuition,
        'source_grants': grants,
        'source_dormitory': dormitory,
        'source_contacts': contacts,
        'source_preview': {
            'source_record_url': page_url,
            'programs_preview': [item['name'] for item in programs[:12]],
            'tuition_min': tuition['tuition_min'],
            'tuition_max': tuition['tuition_max'],
            'grants_preview': [item['description'] for item in grants[:3]],
            'has_dormitory': bool(dormitory),
        },
    }


def unique_program_rows(programs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    unique: list[dict[str, Any]] = []
    seen: set[tuple[str, str, str | None]] = set()
    for item in programs:
        degree = item.get('degree')
        degree_value = degree.value if isinstance(degree, DegreeType) else str(degree or '')
        key = (item.get('name', '').strip().lower(), degree_value, item.get('code'))
        if not key[0] or key in seen:
            continue
        seen.add(key)
        unique.append(item)
    return unique


def merge_contact_payload(university: University, source_contacts: dict[str, Any]) -> bool:
    if not source_contacts:
        return False

    current = dict(university.contacts_json or {})
    changed = False
    for field in ('phones', 'emails', 'addresses', 'websites'):
        merged = unique_preserve([*(current.get(field) or []), *(source_contacts.get(field) or [])])
        if merged != (current.get(field) or []):
            current[field] = merged
            changed = True

    source_refs = list(current.get('sources') or [])
    ref = {
        'label': source_contacts.get('source_label'),
        'url': source_contacts.get('source_url'),
    }
    if ref['label'] and ref['url'] and ref not in source_refs:
        current['sources'] = source_refs[-11:] + [ref]
        changed = True

    for social_key in ('instagram', 'facebook', 'youtube', 'telegram', 'tiktok'):
        value = source_contacts.get(social_key)
        if value and current.get(social_key) != value:
            current[social_key] = value
            changed = True
        if value and getattr(university, social_key, None) in (None, ''):
            setattr(university, social_key, value)
            changed = True

    primary_phones = source_contacts.get('phones') or []
    primary_emails = source_contacts.get('emails') or []
    primary_addresses = source_contacts.get('addresses') or []
    primary_websites = source_contacts.get('websites') or []

    if primary_phones and not university.phone:
        university.phone = primary_phones[0]
        changed = True
    if source_contacts.get('admission_phone') and not university.admission_phone:
        university.admission_phone = source_contacts['admission_phone']
        changed = True
    if primary_emails and not university.email:
        university.email = primary_emails[0]
        changed = True
    if primary_addresses and not university.address:
        university.address = primary_addresses[0]
        changed = True
    if primary_websites and not university.website:
        university.website = primary_websites[0]
        changed = True

    if changed:
        university.contacts_json = current
    return changed


async def upsert_program_rows(
    university: University,
    programs: list[dict[str, Any]],
    tuition_min: int | None,
    db: AsyncSession,
) -> dict[str, int]:
    result = await db.execute(select(Program).where(Program.university_id == university.id))
    existing_rows = list(result.scalars().all())
    existing_by_primary = {
        (row.name_ru.lower(), row.degree.value if row.degree else ''): row
        for row in existing_rows
    }
    existing_by_key = {
        (row.name_ru.lower(), row.degree.value if row.degree else '', row.code or None): row
        for row in existing_rows
    }
    created = 0
    updated = 0

    for item in programs:
        degree = item.get('degree')
        if degree is None:
            continue
        name = item['name']
        code = item.get('code')
        key = (name.lower(), degree.value if isinstance(degree, DegreeType) else str(degree), code or None)
        primary_key = (name.lower(), degree.value if isinstance(degree, DegreeType) else str(degree))
        row = existing_by_key.get(key) or existing_by_primary.get(primary_key)

        if row is None:
            row = Program(
                university_id=university.id,
                code=code,
                name_ru=name,
                degree=degree,
                duration=item.get('duration'),
                price=tuition_min,
                description=f"Imported from source directory: {item['source_url']}",
            )
            db.add(row)
            existing_by_key[key] = row
            existing_by_primary[primary_key] = row
            created += 1
            continue

        changed = False
        if not row.code and code:
            row.code = code
            changed = True
        if row.duration is None and item.get('duration') is not None:
            row.duration = item['duration']
            changed = True
        if row.price is None and tuition_min is not None:
            row.price = tuition_min
            changed = True
        if not row.description:
            row.description = f"Imported from source directory: {item['source_url']}"
            changed = True
        if changed:
            updated += 1

    return {'created': created, 'updated': updated}


async def upsert_grant_rows(university: University, grants: list[dict[str, Any]], db: AsyncSession) -> dict[str, int]:
    result = await db.execute(select(Grant).where(Grant.university_id == university.id))
    existing_rows = list(result.scalars().all())
    existing_by_key = {(row.name.lower(), row.type.lower()): row for row in existing_rows}
    created = 0
    updated = 0

    for item in grants:
        key = (item['name'].lower(), item['type'].lower())
        row = existing_by_key.get(key)
        if row is None:
            row = Grant(university_id=university.id, **{key: value for key, value in item.items() if key != 'source_url'})
            db.add(row)
            existing_by_key[key] = row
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
    existing_rows = list(result.scalars().all())
    row = next((item for item in existing_rows if item.name.lower() == dormitory['name'].lower()), None)
    created = 0
    updated = 0

    if row is None:
        row = Dormitory(
            university_id=university.id,
            name=dormitory['name'],
            description=dormitory['description'],
            capacity=dormitory.get('capacity'),
            price_per_month=dormitory.get('price_per_month'),
            has_wifi=dormitory.get('has_wifi', False),
            has_kitchen=dormitory.get('has_kitchen', False),
            has_laundry=dormitory.get('has_laundry', False),
            has_gym=dormitory.get('has_gym', False),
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
