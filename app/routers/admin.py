from pathlib import Path
import tempfile
import asyncio

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status, BackgroundTasks
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_password_hash
from app.db.database import get_db, AsyncSessionLocal
from app.db.models import RoleEnum, User, University
from app.dependencies import require_admin, require_super_admin
from app.schemas.user import UserAdminCreate, UserAdminListResponse, UserAdminUpdate
from scripts.enrich_official_institutions import enrich_institutions_from_websites
from scripts.import_json import import_university_from_json
from scripts.sync_official_institutions import get_source_health_report, sync_official_sources
from app.services.ai_rating_service import AIRatingService

router = APIRouter(prefix='/admin', tags=['Admin'])


@router.post('/sync-official-data')
async def sync_official_data(
    include_enrichment: bool = Query(False),
    enrichment_limit: int | None = Query(None, ge=1, le=500),
    force_enrichment: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    sync_report = await sync_official_sources(db)
    if not include_enrichment:
        return {'sync': sync_report}

    enrich_report = await enrich_institutions_from_websites(
        db,
        limit=enrichment_limit,
        force=force_enrichment,
    )
    return {
        'sync': sync_report,
        'enrichment': enrich_report,
    }


@router.post('/enrich-official-data')
async def enrich_official_data(
    limit: int | None = Query(None, ge=1, le=500),
    force: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    return await enrich_institutions_from_websites(db, limit=limit, force=force)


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


async def process_ai_ratings_bg():
    """Независимая фоновая задача для оценки вузов (работает вне HTTP-запроса)"""
    # Создаем новую независимую сессию БД для фонового процесса
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(University).where(University.rating == 0))
        unis = result.scalars().all()

        if not unis:
            return

        service = AIRatingService()
        for uni in unis:
            try:
                # Сервис делает запрос в OpenAI и сохраняет результат в БД
                await service.calculate_ai_rating(uni.id, db)
                # Обязательная пауза, чтобы OpenAI не заблокировал за спам
                await asyncio.sleep(1.5) 
            except Exception as e:
                print(f"Ошибка фоновой ИИ оценки для {uni.name_ru}: {e}")


@router.post('/calculate-ai-ratings')
async def calculate_ai_ratings(
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Запуск массового расчета рейтингов через фоновые задачи"""
    # Быстро считаем, сколько вузов осталось оценить, без загрузки всех данных
    result = await db.execute(select(func.count(University.id)).where(University.rating == 0))
    count = result.scalar()

    if count == 0:
        return {"status": "ok", "message": "Все вузы уже имеют рейтинг!"}

    # Отправляем тяжелую работу в фоновый процесс
    background_tasks.add_task(process_ai_ratings_bg)

    # Моментально отвечаем фронтенду, чтобы не было ошибки 502
    return {
        "status": "ok", 
        "message": f"Процесс запущен в фоновом режиме! ИИ оценит {count} вузов. Вы можете закрыть страницу, результаты появятся в каталоге в течение 10-15 минут."
    }