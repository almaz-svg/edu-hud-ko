from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi_cache.decorator import cache
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db, get_readonly_db
from app.schemas.analytics import AnalyticsFiltersResponse, AnalyticsForecastResponse
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix='/analytics', tags=['Market Analytics'])


@router.get('/filters', response_model=AnalyticsFiltersResponse)
@cache(expire=300)
async def get_analytics_filters(db: AsyncSession = Depends(get_readonly_db)):
    return await AnalyticsService.get_filters(db)


@router.get('/forecast', response_model=AnalyticsForecastResponse)
@cache(expire=300)
async def get_analytics_forecast(
    profession_id: int = Query(..., ge=1),
    city_id: int | None = Query(None, ge=1),
    db: AsyncSession = Depends(get_readonly_db),
):
    try:
        return await AnalyticsService.get_forecast(db, profession_id=profession_id, city_id=city_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
