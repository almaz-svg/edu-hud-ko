from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from fastapi_cache.decorator import cache
from pydantic import BaseModel, Field
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db, get_readonly_db
from app.db.models import DegreeType, Favorite, Grant, Program, University, User
from app.dependencies import get_current_user_optional

router = APIRouter(prefix='/catalog', tags=['Catalog'])


class UniversityCard(BaseModel):
    id: int
    name: str
    city: str
    type: str
    institution_kind: str = 'university'
    rating: float
    logo_url: Optional[str]
    min_price: Optional[int]
    max_price: Optional[int]
    programs_count: int
    students_count: Optional[int]
    has_dormitory: bool
    employment_rate: Optional[float]
    is_favorite: bool = False
    last_synced_at: Optional[str] = None
    last_enriched_at: Optional[str] = None

    class Config:
        from_attributes = True


class CatalogFilters(BaseModel):
    query: Optional[str] = Field(None, description='Поисковый запрос')
    city: Optional[str] = Field(None, description='Город')
    type: Optional[str] = Field(None, description='Тип: public/private/international')
    institution_kind: Optional[str] = Field(None, description='Тип учреждения: university/college')
    min_rating: Optional[float] = Field(None, ge=0, le=5)
    max_rating: Optional[float] = Field(None, ge=0, le=5)
    min_price: Optional[int] = Field(None, ge=0)
    max_price: Optional[int] = Field(None, ge=0)
    has_dormitory: Optional[bool] = None
    has_grants: Optional[bool] = None
    min_students: Optional[int] = Field(None, ge=0)
    degree: Optional[str] = Field(None, description='bachelor/master/phd')
    sort_by: str = Field('rating', description='rating/price/students/name')
    sort_order: str = Field('desc', description='asc/desc')
    page: int = Field(1, ge=1)
    per_page: int = Field(20, ge=1, le=100)


class CatalogResponse(BaseModel):
    universities: List[UniversityCard]
    total: int
    page: int
    per_page: int
    total_pages: int
    filters_applied: dict


class MapInstitution(BaseModel):
    id: int
    name_ru: str
    name_kz: Optional[str] = None
    name_en: Optional[str] = None
    city: str
    institution_kind: str = 'university'
    rating: float
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    last_synced_at: Optional[str] = None
    last_enriched_at: Optional[str] = None


class MapCitySummary(BaseModel):
    city: str
    institutions_count: int
    universities_count: int
    colleges_count: int


class MapResponse(BaseModel):
    institutions: List[MapInstitution]
    cities: List[MapCitySummary]


def get_history_json(university: University) -> dict:
    return dict(university.history_json or {})


def get_sync_meta(university: University) -> dict:
    return dict(get_history_json(university).get('sync_meta') or {})


def get_etl_meta(university: University) -> dict:
    return dict(get_history_json(university).get('etl_meta') or {})


def resolve_institution_kind(university: University) -> str:
    return get_sync_meta(university).get('institution_kind') or 'university'


def resolve_last_synced_at(university: University) -> Optional[str]:
    return get_sync_meta(university).get('last_synced_at')


def resolve_last_enriched_at(university: University) -> Optional[str]:
    return get_etl_meta(university).get('last_enriched_at')


def resolve_program_preview_count(university: University) -> int:
    return len(get_etl_meta(university).get('programs_preview') or [])


def resolve_tuition_range(university: University) -> tuple[Optional[int], Optional[int]]:
    etl_meta = get_etl_meta(university)
    return etl_meta.get('tuition_min'), etl_meta.get('tuition_max')


def resolve_has_dormitory(university: University) -> bool:
    return bool(university.has_dormitory or get_etl_meta(university).get('dormitory_summary'))


def parse_degree_filter(value: Optional[str]) -> Optional[DegreeType]:
    if not value:
        return None
    normalized = value.strip().lower()
    for degree in DegreeType:
        if degree.value == normalized or degree.name.lower() == normalized:
            return degree
    return None


async def load_program_stats_map(db: AsyncSession, university_ids: list[int]) -> dict[int, tuple[Optional[int], Optional[int], int]]:
    if not university_ids:
        return {}

    result = await db.execute(
        select(
            Program.university_id,
            func.min(Program.price),
            func.max(Program.price),
            func.count(Program.id),
        )
        .where(Program.university_id.in_(university_ids))
        .group_by(Program.university_id)
    )
    return {
        row[0]: (row[1], row[2], row[3])
        for row in result.all()
    }


@router.get('/universities', response_model=CatalogResponse)
async def get_catalog(
    query: Optional[str] = None,
    city: Optional[str] = None,
    type: Optional[str] = None,
    institution_kind: Optional[str] = Query(None, pattern='^(university|college)$'),
    min_rating: Optional[float] = Query(None, ge=0, le=5),
    max_rating: Optional[float] = Query(None, ge=0, le=5),
    min_price: Optional[int] = Query(None, ge=0),
    max_price: Optional[int] = Query(None, ge=0),
    has_dormitory: Optional[bool] = None,
    has_grants: Optional[bool] = None,
    min_students: Optional[int] = Query(None, ge=0),
    degree: Optional[str] = None,
    sort_by: str = Query('rating', pattern='^(rating|price|students|name)$'),
    sort_order: str = Query('desc', pattern='^(asc|desc)$'),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_readonly_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    stmt = select(University)
    count_stmt = select(func.count(University.id))
    conditions = []

    if query:
        search_pattern = f'%{query}%'
        conditions.append(or_(
            University.name_ru.ilike(search_pattern),
            University.name_kz.ilike(search_pattern),
            University.name_en.ilike(search_pattern),
            University.description.ilike(search_pattern),
        ))

    if city:
        conditions.append(University.city.ilike(f'%{city}%'))

    if type:
        conditions.append(University.type == type)

    if institution_kind:
        conditions.append(
            func.coalesce(
                func.json_extract_path_text(University.history_json, 'sync_meta', 'institution_kind'),
                'university',
            ) == institution_kind
        )

    if min_rating is not None:
        conditions.append(University.rating >= min_rating)

    if max_rating is not None:
        conditions.append(University.rating <= max_rating)

    if has_dormitory is not None:
        conditions.append(University.has_dormitory == has_dormitory)

    if min_students is not None:
        conditions.append(University.total_students >= min_students)

    if min_price is not None or max_price is not None:
        price_subquery = select(Program.university_id).distinct()
        if min_price is not None:
            price_subquery = price_subquery.where(Program.price >= min_price)
        if max_price is not None:
            price_subquery = price_subquery.where(Program.price <= max_price)
        conditions.append(University.id.in_(price_subquery))

    parsed_degree = parse_degree_filter(degree)
    if parsed_degree:
        degree_subquery = select(Program.university_id).where(Program.degree == parsed_degree).distinct()
        conditions.append(University.id.in_(degree_subquery))

    if has_grants:
        grants_subquery = select(Grant.university_id).distinct()
        conditions.append(University.id.in_(grants_subquery))

    if conditions:
        stmt = stmt.where(and_(*conditions))
        count_stmt = count_stmt.where(and_(*conditions))

    if sort_by == 'rating':
        order_col = University.rating
    elif sort_by == 'students':
        order_col = University.total_students
    elif sort_by == 'name':
        order_col = University.name_ru
    else:
        order_col = University.rating

    stmt = stmt.order_by(order_col.desc() if sort_order == 'desc' else order_col.asc())

    offset = (page - 1) * per_page

    total = await db.scalar(count_stmt) or 0
    paginated_stmt = stmt.limit(per_page).offset(offset)
    result = await db.execute(paginated_stmt)
    universities = result.scalars().all()
    university_ids = [uni.id for uni in universities]
    program_stats_map = await load_program_stats_map(db, university_ids)

    favorite_ids = set()
    if current_user and university_ids:
        fav_query = select(Favorite.university_id).where(
            Favorite.user_id == current_user.id,
            Favorite.university_id.in_(university_ids),
        )
        fav_result = await db.execute(fav_query)
        favorite_ids = set(fav_result.scalars().all())

    cards = []
    for uni in universities:
        min_p, max_p, prog_count = program_stats_map.get(uni.id, (None, None, 0))

        etl_min, etl_max = resolve_tuition_range(uni)
        effective_min = min_p if min_p is not None else etl_min
        effective_max = max_p if max_p is not None else etl_max
        effective_programs_count = prog_count or resolve_program_preview_count(uni)
        effective_has_dormitory = resolve_has_dormitory(uni)

        cards.append(UniversityCard(
            id=uni.id,
            name=uni.name_ru,
            city=uni.city,
            type=uni.type.value if uni.type else 'public',
            institution_kind=resolve_institution_kind(uni),
            rating=uni.rating or 0,
            logo_url=uni.logo_url,
            min_price=effective_min,
            max_price=effective_max,
            programs_count=effective_programs_count,
            students_count=uni.total_students,
            has_dormitory=effective_has_dormitory,
            employment_rate=uni.employment_rate,
            is_favorite=(uni.id in favorite_ids),
            last_synced_at=resolve_last_synced_at(uni),
            last_enriched_at=resolve_last_enriched_at(uni),
        ))

    total_pages = (total + per_page - 1) // per_page if total else 0

    return CatalogResponse(
        universities=cards,
        total=total,
        page=page,
        per_page=per_page,
        total_pages=total_pages,
        filters_applied={
            'query': query,
            'city': city,
            'type': type,
            'institution_kind': institution_kind,
            'min_rating': min_rating,
            'max_rating': max_rating,
            'min_price': min_price,
            'max_price': max_price,
            'has_dormitory': has_dormitory,
            'has_grants': has_grants,
            'degree': degree,
        },
    )


@router.get('/cities')
async def get_available_cities(db: AsyncSession = Depends(get_readonly_db)):
    result = await db.execute(
        select(University.city, func.count(University.id).label('count'))
        .group_by(University.city)
        .order_by(func.count(University.id).desc())
    )
    cities = [{'name': row[0], 'count': row[1]} for row in result.all()]
    return {'cities': cities}


@router.get('/map', response_model=MapResponse)
@cache(expire=300)
async def get_catalog_map(db: AsyncSession = Depends(get_readonly_db)):
    result = await db.execute(select(University).order_by(University.city.asc(), University.name_ru.asc()))
    universities = result.scalars().all()

    institutions: list[MapInstitution] = []
    city_buckets: dict[str, dict[str, int | str]] = {}

    for university in universities:
        institution_kind = resolve_institution_kind(university)
        city_name = university.city or 'Unknown'
        bucket = city_buckets.setdefault(
            city_name,
            {
                'city': city_name,
                'institutions_count': 0,
                'universities_count': 0,
                'colleges_count': 0,
            },
        )
        bucket['institutions_count'] += 1
        if institution_kind == 'college':
            bucket['colleges_count'] += 1
        else:
            bucket['universities_count'] += 1

        institutions.append(
            MapInstitution(
                id=university.id,
                name_ru=university.name_ru,
                name_kz=university.name_kz,
                name_en=university.name_en,
                city=city_name,
                institution_kind=institution_kind,
                rating=university.rating or 0,
                latitude=university.latitude,
                longitude=university.longitude,
                last_synced_at=resolve_last_synced_at(university),
                last_enriched_at=resolve_last_enriched_at(university),
            )
        )

    cities = [MapCitySummary(**bucket) for bucket in sorted(city_buckets.values(), key=lambda item: item['institutions_count'], reverse=True)]
    return MapResponse(institutions=institutions, cities=cities)


@router.get('/stats')
async def get_catalog_stats(db: AsyncSession = Depends(get_readonly_db)):
    total_unis = await db.scalar(select(func.count(University.id)))
    total_progs = await db.scalar(select(func.count(Program.id)))
    total_students = await db.scalar(select(func.coalesce(func.sum(University.total_students), 0)))
    avg_rating = await db.scalar(select(func.avg(University.rating)))
    avg_price = await db.scalar(
        select(func.avg(Program.price)).where(Program.price.isnot(None))
    )
    cities_count = await db.scalar(select(func.count(func.distinct(University.city))))

    return {
        'total_universities': total_unis or 0,
        'total_programs': total_progs or 0,
        'total_students': int(total_students or 0),
        'average_rating': round(avg_rating or 0, 2),
        'average_price': int(avg_price or 0),
        'total_cities': cities_count or 0,
        'cities_count': cities_count or 0,
    }
