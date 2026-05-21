from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db, get_readonly_db
from app.schemas.graduate_analytics import (
    GraduateAnalyticsFiltersResponse,
    GraduateSpecialtyDetailResponse,
    GraduateSpecialtyListResponse,
)
from app.services.graduate_analytics_service import GraduateAnalyticsService

router = APIRouter(prefix='/graduate-analytics', tags=['Graduate Analytics'])


@router.get('/filters', response_model=GraduateAnalyticsFiltersResponse)
async def get_graduate_analytics_filters(db: AsyncSession = Depends(get_readonly_db)):
    return await GraduateAnalyticsService.get_filters(db)


@router.get('/specialties', response_model=GraduateSpecialtyListResponse)
async def list_graduate_specialties(
    query: str | None = Query(None),
    education_level: str | None = Query(None, pattern='^(university|college)$'),
    direction_key: str | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(24, ge=1, le=100),
    db: AsyncSession = Depends(get_readonly_db),
):
    return await GraduateAnalyticsService.list_specialties(
        db,
        query=query,
        education_level=education_level,
        direction_key=direction_key,
        page=page,
        per_page=per_page,
    )


@router.get('/specialties/{slug}', response_model=GraduateSpecialtyDetailResponse)
async def get_graduate_specialty_detail(
    slug: str,
    db: AsyncSession = Depends(get_readonly_db),
):
    try:
        return await GraduateAnalyticsService.get_specialty_detail(db, slug)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
