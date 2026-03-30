import asyncio
import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_password_hash
from app.db.database import AsyncSessionLocal, get_db
from app.db.models import RoleEnum, University, User
from app.dependencies import require_admin, require_super_admin
from app.schemas.user import UserAdminCreate, UserAdminListResponse, UserAdminUpdate
from app.services.ai_rating_service import AIRatingService
from app.services.analytics_service import AnalyticsService
from app.services.graduate_analytics_service import GraduateAnalyticsService
from scripts.enrich_official_institutions import enrich_institutions_from_websites
from scripts.import_json import import_university_from_json
from scripts.sync_official_institutions import get_source_health_report, sync_official_sources

router = APIRouter(prefix='/admin', tags=['Admin'])

# ФОНОВЫЕ ВОРКЕРЫ (Работают вне HTTP-цикла)

async def bg_sync_official_data(include_enrichment: bool, enrichment_limit: int | None, force_enrichment: bool):
    """Фоновая задача для синхронизации реестра и (опционально) обогащения."""
    async with AsyncSessionLocal() as db:
        try:
            print("⏳ [ФОН] Запуск синхронизации реестра вузов...")
            await sync_official_sources(db)
            print("✅ [ФОН] Синхронизация реестра завершена.")
            
            if include_enrichment:
                print("⏳ [ФОН] Запуск обогащения данных (парсинг)...")
                await enrich_institutions_from_websites(db, limit=enrichment_limit, force=force_enrichment)
                print("✅ [ФОН] Обогащение данных завершено.")
        except Exception as e:
            print(f"❌ [ФОН ОШИБКА] Сбой в процессе синхронизации: {e}")


async def bg_enrich_official_data(limit: int | None, force: bool):
    """Фоновая задача только для обогащения данных (парсинга сайтов)."""
    async with AsyncSessionLocal() as db:
        try:
            print(f"⏳ [ФОН] Запуск парсинга сайтов (лимит: {limit})...")
            await enrich_institutions_from_websites(db, limit=limit, force=force)
            print("✅ [ФОН] Парсинг сайтов завершен.")
        except Exception as e:
            print(f"❌ [ФОН ОШИБКА] Сбой в процессе обогащения: {e}")


async def process_ai_ratings_bg():
    """Фоновая задача для генерации ИИ-описаний вузов."""
    async with AsyncSessionLocal() as db:
        try:
            print("⏳ [ФОН] Запуск ИИ-оценки вузов...")
            result = await db.execute(select(University).where(University.rating == 0))
            unis = result.scalars().all()

            if not unis:
                print("✅ [ФОН] Нет вузов для оценки.")
                return

            service = AIRatingService()
            for uni in unis:
                try:
                    await service.calculate_ai_rating(uni.id, db)
                    await asyncio.sleep(1.5)  # Защита от rate limit OpenAI
                except Exception as e:
                    print(f"❌ [ФОН ОШИБКА] Сбой ИИ оценки для {uni.name_ru}: {e}")
            
            print("✅ [ФОН] ИИ-оценка всех вузов завершена.")
        except Exception as e:
            print(f"❌ [ФОН ОШИБКА] Глобальный сбой ИИ-воркера: {e}")


async def bg_sync_market_analytics(demo_only: bool):
    """Фоновая задача для обновления аналитики рынка труда."""
    async with AsyncSessionLocal() as db:
        try:
            mode = 'demo' if demo_only else 'live HH.kz'
            print(f"⏳ [ФОН] Запуск обновления аналитики рынка труда ({mode})...")
            result = await AnalyticsService.refresh_forecasts(db, live=not demo_only)
            print(f"✅ [ФОН] Аналитика рынка труда обновлена: {result}")
        except Exception as e:
            print(f"❌ [ФОН ОШИБКА] Сбой в процессе обновления аналитики рынка труда: {e}")


async def bg_sync_graduate_analytics(limit: int | None):
    """Фоновая задача для обновления аналитики выпускников по специальностям."""
    async with AsyncSessionLocal() as db:
        try:
            print(f"⏳ [ФОН] Запуск синхронизации модуля выпускников (лимит: {limit})...")
            result = await GraduateAnalyticsService.sync_dataset(db, limit=limit)
            print(
                "✅ [ФОН] Сбор аналитики выпускников завершен. "
                f"Специальностей: {result['specialties']}, "
                f"учреждений: {result['institutions']}, "
                f"сопоставлено с локальной базой: {result['matched_institutions']}."
            )
        except Exception as e:
            print(f"❌ [ФОН ОШИБКА] Сбой в процессе обновления аналитики выпускников: {e}")



@router.post('/sync-official-data')
async def sync_official_data(
    include_enrichment: bool = Query(False),
    enrichment_limit: int | None = Query(None, ge=1, le=500),
    force_enrichment: bool = Query(False),
    _: User = Depends(require_admin),
):
    """Эндпоинт запускает синхронизацию реестра через независимый task"""
    asyncio.create_task(
        bg_sync_official_data(
            include_enrichment=include_enrichment, 
            enrichment_limit=enrichment_limit, 
            force_enrichment=force_enrichment
        )
    )
    return {
        "status": "accepted",
        "message": "Синхронизация реестра запущена в фоновом режиме. Вы можете закрыть страницу."
    }


@router.post('/enrich-official-data')
async def enrich_official_data(
    limit: int | None = Query(None, ge=1, le=500),
    force: bool = Query(False),
    _: User = Depends(require_admin),
):
    """Эндпоинт запускает парсинг сайтов через независимый task"""
    asyncio.create_task(
        bg_enrich_official_data(limit=limit, force=force)
    )
    return {
        "status": "accepted",
        "message": f"Обогащение данных (до {limit} записей) запущено в фоне. Процесс займет некоторое время."
    }


@router.post('/calculate-ai-ratings')
async def calculate_ai_ratings(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Эндпоинт запускает ИИ-генерацию через независимый task"""
    result = await db.execute(select(func.count(University.id)).where(University.rating == 0))
    count = result.scalar()

    if count == 0:
        return {"status": "ok", "message": "Все вузы уже имеют рейтинг!"}

    asyncio.create_task(process_ai_ratings_bg())

    return {
        "status": "accepted", 
        "message": f"Процесс запущен в фоне! ИИ оценит {count} вузов. Ожидайте появления результатов."
    }


@router.post('/sync-market-analytics')
async def sync_market_analytics(
    demo_only: bool = Query(False),
    _: User = Depends(require_admin),
):
    asyncio.create_task(bg_sync_market_analytics(demo_only=demo_only))
    mode_text = 'демо-режиме' if demo_only else 'режиме live-сбора с HH.kz'
    return {
        "status": "accepted",
        "message": f"Обновление аналитики рынка труда запущено в фоновом {mode_text}.",
    }


@router.post('/sync-graduate-analytics')
async def sync_graduate_analytics(
    limit: int | None = Query(None, ge=1, le=3000),
    _: User = Depends(require_admin),
):
    asyncio.create_task(bg_sync_graduate_analytics(limit=limit))
    limit_note = f' Лимит специальностей: {limit}.' if limit else ''
    return {
        "status": "accepted",
        "message": f"Сбор аналитики выпускников запущен в фоновом режиме.{limit_note}",
    }


@router.get('/source-health')
async def source_health(
    force: bool = Query(False),
    _: User = Depends(require_admin),
):
    return await get_source_health_report(force_refresh=force)


@router.post('/upload-json')
async def upload_university_json(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    with tempfile.NamedTemporaryFile(delete=False, suffix='.json') as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = Path(tmp.name)

    try:
        await import_university_from_json(tmp_path, db)
        return {'status': 'success', 'message': f'Файл {file.filename} успешно обработан'}
    except Exception as exc:
        return {'status': 'error', 'message': str(exc)}
    finally:
        tmp_path.unlink(missing_ok=True)


@router.get('/users', response_model=list[UserAdminListResponse])
async def list_users(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_super_admin),
):
    result = await db.execute(select(User).order_by(User.email.asc()))
    users = list(result.scalars().all())
    role_rank = {
        RoleEnum.SUPER_ADMIN: 0,
        RoleEnum.ADMIN: 1,
        RoleEnum.USER: 2,
    }
    users.sort(key=lambda item: (role_rank.get(item.role, 99), item.email.lower()))
    return users


@router.post('/users', response_model=UserAdminListResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: UserAdminCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_super_admin),
):
    existing = await db.execute(select(User).where(User.email == payload.email.lower()))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail='Пользователь с таким email уже существует')

    user = User(
        email=payload.email.lower(),
        full_name=payload.full_name,
        password_hash=get_password_hash(payload.password),
        role=RoleEnum(payload.role),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@router.patch('/users/{user_id}', response_model=UserAdminListResponse)
async def update_user(
    user_id: int,
    payload: UserAdminUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_super_admin),
):
    user = await db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail='Пользователь не найден')

    updates = payload.model_dump(exclude_unset=True)

    if 'email' in updates and updates['email']:
        normalized_email = updates['email'].lower()
        existing = await db.execute(select(User).where(User.email == normalized_email, User.id != user.id))
        if existing.scalar_one_or_none():
            raise HTTPException(status_code=400, detail='Пользователь с таким email уже существует')
        user.email = normalized_email

    if 'full_name' in updates:
        user.full_name = updates['full_name']

    if updates.get('password'):
        user.password_hash = get_password_hash(updates['password'])

    if updates.get('role'):
        new_role = RoleEnum(updates['role'])
        if user.role == RoleEnum.SUPER_ADMIN and new_role != RoleEnum.SUPER_ADMIN:
            total_super_admins = await db.scalar(select(func.count(User.id)).where(User.role == RoleEnum.SUPER_ADMIN)) or 0
            if total_super_admins <= 1:
                raise HTTPException(status_code=400, detail='Нельзя понизить последнего супер администратора')
            if current_user.id == user.id:
                raise HTTPException(status_code=400, detail='Нельзя снять с себя роль супер администратора через этот экран')
        user.role = new_role

    await db.commit()
    await db.refresh(user)
    return user
