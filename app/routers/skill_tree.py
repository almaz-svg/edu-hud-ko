"""
API СЌРЅРґРїРѕРёРЅС‚С‹ РґР»СЏ Skill Tree СЃРёСЃС‚РµРјС‹
app/routers/skill_tree.py
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload
from typing import List, Optional
import tempfile
from pathlib import Path

from app.db.database import get_db
from app.dependencies import get_current_user, has_admin_role
from app.db.models import User
from app.db.models_skill import (
    Skill, 
    SkillMaterial, 
    EmployerChallenge, 
    UserSkillProgress, 
    ChallengeSubmission, 
    MaterialRating,
    MaterialStatus,
    TalentTreeProgressStatus,
)
from app.schemas.skill import *
from app.services.syllabus_parser_service import SyllabusParserService
from app.services.challenge_validator_service import ChallengeValidatorService
from app.services.talent_tree_service import TalentTreeService

router = APIRouter(prefix="/skills", tags=["Skill Tree"])

# ============= РќРђР’Р«РљР (SKILLS) =============

@router.post("/", response_model=SkillResponse)
async def create_skill(
    skill: SkillCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """РЎРѕР·РґР°С‚СЊ РЅР°РІС‹Рє (Р°РґРјРёРЅ/РїСЂРµРїРѕРґР°РІР°С‚РµР»СЊ)"""
    if current_user.role not in ["admin", "teacher", "super_admin"]:
        raise HTTPException(403, "РќРµРґРѕСЃС‚Р°С‚РѕС‡РЅРѕ РїСЂР°РІ")
    
    new_skill = Skill(**skill.model_dump())
    db.add(new_skill)
    await db.commit()
    await db.refresh(new_skill)
    
    # Р”РѕР±Р°РІР»СЏРµРј РґРёРЅР°РјРёС‡РµСЃРєРёРµ РїРѕР»СЏ
    response = SkillResponse.model_validate(new_skill)
    response.materials_count = 0
    response.challenges_count = 0
    response.completion_rate = 0.0
    
    return response


@router.get("/tree", response_model=List[SkillTreeNode])
async def get_skill_tree(
    specialty_id: Optional[int] = None,
    include_global: bool = True,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    РџРѕР»СѓС‡РёС‚СЊ РґРµСЂРµРІРѕ РЅР°РІС‹РєРѕРІ РґР»СЏ СЃРїРµС†РёР°Р»СЊРЅРѕСЃС‚Рё
    
    - specialty_id: ID СЃРїРµС†РёР°Р»СЊРЅРѕСЃС‚Рё (РµСЃР»Рё None, РїРѕРєР°Р·С‹РІР°РµС‚ РІСЃРµ)
    - include_global: РІРєР»СЋС‡Р°С‚СЊ Р»Рё Soft Skills
    """
    
    # Р‘Р°Р·РѕРІС‹Р№ Р·Р°РїСЂРѕСЃ
    stmt = select(Skill).where(Skill.parent_id.is_(None))  # РљРѕСЂРЅРµРІС‹Рµ СѓР·Р»С‹
    
    if specialty_id:
        if include_global:
            stmt = stmt.where(
                or_(
                    Skill.specialty_id == specialty_id,
                    Skill.is_global == True
                )
            )
        else:
            stmt = stmt.where(Skill.specialty_id == specialty_id)
    elif not include_global:
        stmt = stmt.where(Skill.is_global == False)
    
    stmt = stmt.options(selectinload(Skill.children))
    
    result = await db.execute(stmt)
    root_skills = result.scalars().all()
    
    # РџРѕР»СѓС‡Р°РµРј РїСЂРѕРіСЂРµСЃСЃ РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ
    progress_map = await _get_user_progress_map(current_user.id, db)
    
    # РЎС‚СЂРѕРёРј РґРµСЂРµРІРѕ
    tree = []
    for skill in root_skills:
        node = await _build_tree_node(skill, progress_map, db)
        tree.append(node)
    
    return tree


@router.get("/talent-tree", response_model=TalentTreeResponse)
async def get_personal_talent_tree(
    language: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Получить персональное древо талантов на основе тестов и каталога профессий."""
    return await TalentTreeService.get_personal_tree(
        user_id=current_user.id,
        language=language,
        db=db,
    )


@router.get("/talent-tree/progress", response_model=List[TalentTreeProgressResponse])
async def get_talent_tree_progress(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Получить сохраненный прогресс пользователя по узлам дерева талантов."""
    return await TalentTreeService.list_saved_progress(
        user_id=current_user.id,
        db=db,
    )


@router.get("/talent-tree/review-queue", response_model=List[TalentTreeProgressResponse])
async def get_talent_tree_review_queue(
    status: Optional[str] = Query(TalentTreeProgressStatus.PENDING_REVIEW.value),
    limit: int = Query(80, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Получить очередь ручной проверки доказательств по узлам дерева талантов."""
    if not has_admin_role(current_user):
        raise HTTPException(403, "Только для администраторов")

    try:
        return await TalentTreeService.list_review_queue(
            status=status,
            limit=limit,
            db=db,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.post("/talent-tree/progress", response_model=TalentTreeProgressResponse)
async def save_talent_tree_progress(
    payload: TalentTreeProgressUpsertRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Сохранить или обновить прогресс по конкретному узлу дерева талантов."""
    try:
        return await TalentTreeService.save_node_progress(
            user_id=current_user.id,
            payload=payload,
            db=db,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.post("/talent-tree/progress/{progress_id}/review", response_model=TalentTreeProgressResponse)
async def review_talent_tree_progress(
    progress_id: int,
    payload: TalentTreeProgressReviewRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Ручная верификация доказательства по узлу дерева талантов."""
    if not has_admin_role(current_user):
        raise HTTPException(403, "Только для администраторов")

    try:
        return await TalentTreeService.review_node_progress(
            progress_id=progress_id,
            reviewer_id=current_user.id,
            payload=payload,
            db=db,
        )
    except ValueError as exc:
        raise HTTPException(404, str(exc)) from exc


@router.get("/{skill_id}", response_model=SkillResponse)
async def get_skill(
    skill_id: int,
    db: AsyncSession = Depends(get_db)
):
    """РџРѕР»СѓС‡РёС‚СЊ РґРµС‚Р°Р»СЊРЅСѓСЋ РёРЅС„РѕСЂРјР°С†РёСЋ Рѕ РЅР°РІС‹РєРµ"""
    skill = await db.get(Skill, skill_id)
    if not skill:
        raise HTTPException(404, "РќР°РІС‹Рє РЅРµ РЅР°Р№РґРµРЅ")
    
    # РЎС‡РёС‚Р°РµРј РјРµС‚СЂРёРєРё
    materials_count = await db.scalar(
        select(func.count(SkillMaterial.id)).where(
            SkillMaterial.skill_id == skill_id
        )
    )
    
    challenges_count = await db.scalar(
        select(func.count(EmployerChallenge.id)).where(
            EmployerChallenge.skill_id == skill_id
        )
    )
    
    # РџСЂРѕС†РµРЅС‚ Р·Р°РІРµСЂС€РёРІС€РёС…
    total_users = await db.scalar(
        select(func.count(UserSkillProgress.id)).where(
            UserSkillProgress.skill_id == skill_id
        )
    )
    
    completed_users = await db.scalar(
        select(func.count(UserSkillProgress.id)).where(
            and_(
                UserSkillProgress.skill_id == skill_id,
                UserSkillProgress.status == "verified"
            )
        )
    )
    
    completion_rate = (completed_users / total_users * 100) if total_users > 0 else 0
    
    response = SkillResponse.model_validate(skill)
    response.materials_count = materials_count or 0
    response.challenges_count = challenges_count or 0
    response.completion_rate = round(completion_rate, 2)
    
    return response


@router.patch("/{skill_id}", response_model=SkillResponse)
async def update_skill(
    skill_id: int,
    skill_update: SkillUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """РћР±РЅРѕРІРёС‚СЊ РЅР°РІС‹Рє"""
    if current_user.role not in ["admin", "teacher", "super_admin"]:
        raise HTTPException(403, "РќРµРґРѕСЃС‚Р°С‚РѕС‡РЅРѕ РїСЂР°РІ")
    
    skill = await db.get(Skill, skill_id)
    if not skill:
        raise HTTPException(404, "РќР°РІС‹Рє РЅРµ РЅР°Р№РґРµРЅ")
    
    for key, value in skill_update.model_dump(exclude_unset=True).items():
        setattr(skill, key, value)
    
    await db.commit()
    await db.refresh(skill)
    
    return SkillResponse.model_validate(skill)


# ============= РњРђРўР•Р РРђР›Р« (MATERIALS) =============

@router.get("/{skill_id}/materials", response_model=List[MaterialResponse])
async def get_skill_materials(
    skill_id: int,
    status: Optional[str] = Query(None, regex="^(approved|pending_review|rejected)$"),
    sort_by: str = Query("rating", regex="^(rating|views|created_at)$"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    РџРѕР»СѓС‡РёС‚СЊ РјР°С‚РµСЂРёР°Р»С‹ РЅР°РІС‹РєР°
    
    - РћС„РёС†РёР°Р»СЊРЅС‹Рµ (РѕС‚ Р°РґРјРёРЅРѕРІ/РїСЂРµРїРѕРґР°РІР°С‚РµР»РµР№) РІСЃРµРіРґР° СЃРІРµСЂС…Сѓ
    - РЎС‚СѓРґРµРЅС‡РµСЃРєРёРµ (wiki) РѕС‚СЃРѕСЂС‚РёСЂРѕРІР°РЅС‹ РїРѕ СЂРµР№С‚РёРЅРіСѓ
    """
    
    stmt = select(SkillMaterial).where(SkillMaterial.skill_id == skill_id)
    
    if status:
        stmt = stmt.where(SkillMaterial.status == status)
    else:
        # РџРѕРєР°Р·С‹РІР°РµРј С‚РѕР»СЊРєРѕ РѕРґРѕР±СЂРµРЅРЅС‹Рµ, РєСЂРѕРјРµ Р°РґРјРёРЅРѕРІ
        if current_user.role not in ["admin", "teacher", "super_admin"]:
            stmt = stmt.where(SkillMaterial.status == "approved")
    
    # РЎРѕСЂС‚РёСЂРѕРІРєР°
    if sort_by == "rating":
        stmt = stmt.order_by(SkillMaterial.rating.desc())
    elif sort_by == "views":
        stmt = stmt.order_by(SkillMaterial.views.desc())
    else:
        stmt = stmt.order_by(SkillMaterial.created_at.desc())
    
    result = await db.execute(stmt)
    materials = result.scalars().all()
    
    # РџРѕР»СѓС‡Р°РµРј Р»Р°Р№РєРё РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ
    user_likes = await db.execute(
        select(MaterialRating.material_id).where(
            and_(
                MaterialRating.user_id == current_user.id,
                MaterialRating.rating == 1
            )
        )
    )
    liked_ids = set(user_likes.scalars().all())
    
    # Р¤РѕСЂРјРёСЂСѓРµРј РѕС‚РІРµС‚
    response = []
    for m in materials:
        item = MaterialResponse.model_validate(m)
        item.author_name = (await db.get(User, m.author_id)).full_name
        item.user_has_liked = m.id in liked_ids
        response.append(item)
    
    return response


@router.post("/{skill_id}/materials", response_model=MaterialResponse)
async def create_material(
    skill_id: int,
    material: MaterialCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Р”РѕР±Р°РІРёС‚СЊ РјР°С‚РµСЂРёР°Р» (РљСЂР°СѓРґСЃРѕСЂСЃРёРЅРі!)
    
    - РђРґРјРёРЅ/РїСЂРµРїРѕРґР°РІР°С‚РµР»СЊ: СЃСЂР°Р·Сѓ approved
    - РЎС‚СѓРґРµРЅС‚: pending_review
    """
    
    skill = await db.get(Skill, skill_id)
    if not skill:
        raise HTTPException(404, "РќР°РІС‹Рє РЅРµ РЅР°Р№РґРµРЅ")
    
    # РћРїСЂРµРґРµР»СЏРµРј СЃС‚Р°С‚СѓСЃ
    if current_user.role in ["admin", "teacher", "super_admin"]:
        status = MaterialStatus.APPROVED
        author_type = current_user.role
    else:
        status = MaterialStatus.PENDING_REVIEW
        author_type = "student"
    
    new_material = SkillMaterial(
        skill_id=skill_id,
        author_id=current_user.id,
        author_type=author_type,
        type=material.type,
        title=material.title,
        content=material.content,
        status=status
    )
    
    db.add(new_material)
    await db.commit()
    await db.refresh(new_material)
    
    response = MaterialResponse.model_validate(new_material)
    response.author_name = current_user.full_name
    
    return response


@router.post("/materials/{material_id}/vote")
async def vote_material(
    material_id: int,
    vote: MaterialVote,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Р›Р°Р№Рє/РґРёР·Р»Р°Р№Рє РјР°С‚РµСЂРёР°Р»Р°"""
    
    material = await db.get(SkillMaterial, material_id)
    if not material:
        raise HTTPException(404, "РњР°С‚РµСЂРёР°Р» РЅРµ РЅР°Р№РґРµРЅ")
    
    # РС‰РµРј СЃСѓС‰РµСЃС‚РІСѓСЋС‰РёР№ СЂРµР№С‚РёРЅРі
    existing = await db.scalar(
        select(MaterialRating).where(
            and_(
                MaterialRating.material_id == material_id,
                MaterialRating.user_id == current_user.id
            )
        )
    )
    
    if vote.rating == 0:  # РЈР±СЂР°С‚СЊ РіРѕР»РѕСЃ
        if existing:
            material.rating -= existing.rating
            await db.delete(existing)
    else:
        if existing:
            # РћР±РЅРѕРІРёС‚СЊ
            old_rating = existing.rating
            existing.rating = vote.rating
            existing.comment = vote.comment
            material.rating += (vote.rating - old_rating)
        else:
            # РЎРѕР·РґР°С‚СЊ РЅРѕРІС‹Р№
            new_rating = MaterialRating(
                material_id=material_id,
                user_id=current_user.id,
                rating=vote.rating,
                comment=vote.comment
            )
            db.add(new_rating)
            material.rating += vote.rating
    
    await db.commit()
    
    return {"rating": material.rating, "message": "Р“РѕР»РѕСЃ СѓС‡С‚С‘РЅ"}


# ============= Р§Р•Р›Р›Р•РќР”Р–Р (CHALLENGES) =============

@router.get("/{skill_id}/challenges", response_model=List[ChallengeResponse])
async def get_skill_challenges(
    skill_id: int,
    active_only: bool = True,
    db: AsyncSession = Depends(get_db)
):
    """РџРѕР»СѓС‡РёС‚СЊ С‡РµР»Р»РµРЅРґР¶Рё РґР»СЏ РЅР°РІС‹РєР°"""
    
    stmt = select(EmployerChallenge).where(
        EmployerChallenge.skill_id == skill_id
    )
    
    if active_only:
        stmt = stmt.where(EmployerChallenge.is_active == True)
    
    result = await db.execute(stmt)
    challenges = result.scalars().all()
    
    # Р”РѕР±Р°РІР»СЏРµРј РјРµС‚СЂРёРєРё
    response = []
    for c in challenges:
        item = ChallengeResponse.model_validate(c)
        
        employer = await db.get(User, c.employer_id)
        item.employer_name = employer.full_name if employer else "Unknown"
        
        item.submissions_count = await db.scalar(
            select(func.count(ChallengeSubmission.id)).where(
                ChallengeSubmission.challenge_id == c.id
            )
        )
        
        response.append(item)
    
    return response


@router.post("/challenges", response_model=ChallengeResponse)
async def create_challenge(
    challenge: ChallengeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """РЎРѕР·РґР°С‚СЊ С‡РµР»Р»РµРЅРґР¶ (СЂР°Р±РѕС‚РѕРґР°С‚РµР»СЊ)"""
    
    # РџСЂРѕРІРµСЂСЏРµРј РЅР°РІС‹Рє
    skill = await db.get(Skill, challenge.skill_id)
    if not skill:
        raise HTTPException(404, "РќР°РІС‹Рє РЅРµ РЅР°Р№РґРµРЅ")
    
    new_challenge = EmployerChallenge(
        **challenge.model_dump(),
        employer_id=current_user.id
    )
    
    db.add(new_challenge)
    await db.commit()
    await db.refresh(new_challenge)
    
    response = ChallengeResponse.model_validate(new_challenge)
    response.employer_name = current_user.full_name
    response.submissions_count = 0
    
    return response


@router.post("/challenges/{challenge_id}/submit", response_model=SubmissionResponse)
async def submit_challenge(
    request: Request,
    challenge_id: int,
    submission: SubmissionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Отправить решение челленджа"""
    
    challenge = await db.get(EmployerChallenge, challenge_id)
    if not challenge:
        raise HTTPException(404, "Челлендж не найден")
    
    if not challenge.is_active:
        raise HTTPException(400, "Челлендж неактивен")
    
    # Проверяем количество попыток
    attempts = await db.scalar(
        select(func.count(ChallengeSubmission.id)).where(
            and_(
                ChallengeSubmission.challenge_id == challenge_id,
                ChallengeSubmission.user_id == current_user.id
            )
        )
    )
    
    if attempts >= challenge.max_attempts:
        raise HTTPException(400, f"Превышен лимит попыток ({challenge.max_attempts})")
    
    # Создаём submission
    new_submission = ChallengeSubmission(
        challenge_id=challenge_id,
        user_id=current_user.id,
        submission_file=submission.submission_file,
        description=submission.description,
        submission_metadata=submission.submission_metadata,
        attempt_number=attempts + 1,
        status="pending"
    )
    
    db.add(new_submission)
    await db.commit()
    await db.refresh(new_submission)
    
    # Запускаем валидацию в фоне
    redis_pool = getattr(request.app.state, 'redis_pool', None)
    if not redis_pool:
        raise HTTPException(500, "Очередь задач недоступна")
        
    await redis_pool.enqueue_job(
        'validate_challenge_submission_task',
        submission_id=new_submission.id
    )
    
    return SubmissionResponse.model_validate(new_submission)


# ============= РџР РћР“Р Р•РЎРЎ (PROGRESS) =============

@router.get("/my-progress", response_model=StudentDashboard)
async def get_my_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Р”Р°С€Р±РѕСЂРґ РїСЂРѕРіСЂРµСЃСЃР° СЃС‚СѓРґРµРЅС‚Р°"""
    
    # Р’СЃРµ РЅР°РІС‹РєРё СЃС‚СѓРґРµРЅС‚Р°
    total_skills = await db.scalar(
        select(func.count(UserSkillProgress.id)).where(
            UserSkillProgress.user_id == current_user.id
        )
    )
    
    completed = await db.scalar(
        select(func.count(UserSkillProgress.id)).where(
            and_(
                UserSkillProgress.user_id == current_user.id,
                UserSkillProgress.status == "verified"
            )
        )
    )
    
    in_progress = await db.scalar(
        select(func.count(UserSkillProgress.id)).where(
            and_(
                UserSkillProgress.user_id == current_user.id,
                UserSkillProgress.status == "in_progress"
            )
        )
    )
    
    locked = total_skills - completed - in_progress
    
    # Р‘Р°Р»Р»С‹
    total_points = await db.scalar(
        select(func.sum(UserSkillProgress.score)).where(
            UserSkillProgress.user_id == current_user.id
        )
    ) or 0
    
    # РЈСЂРѕРІРµРЅСЊ (РїСЂРёРјРµСЂРЅР°СЏ С„РѕСЂРјСѓР»Р°)
    current_level = int(total_points / 1000) + 1
    
    completion = (completed / total_skills * 100) if total_skills > 0 else 0
    
    return StudentDashboard(
        total_skills=total_skills or 0,
        completed_skills=completed or 0,
        in_progress_skills=in_progress or 0,
        locked_skills=locked or 0,
        completion_percentage=round(completion, 2),
        total_points=total_points,
        current_level=current_level,
        challenges_completed=0,  # TODO
        materials_viewed=0,  # TODO
        recent_achievements=[]  # TODO
    )


# ============= ADMIN =============

@router.post("/parse-syllabus", response_model=SyllabusParseResponse)
async def parse_syllabus_pdf(
    specialty_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    РџР°СЂСЃРёРЅРі PDF СѓС‡РµР±РЅРѕРіРѕ РїР»Р°РЅР° РІ РґРµСЂРµРІРѕ РЅР°РІС‹РєРѕРІ (AI)
    РўРѕР»СЊРєРѕ РґР»СЏ Р°РґРјРёРЅРѕРІ
    """
    if not has_admin_role(current_user):
        raise HTTPException(403, "РўРѕР»СЊРєРѕ РґР»СЏ Р°РґРјРёРЅРёСЃС‚СЂР°С‚РѕСЂРѕРІ")
    
    # РЎРѕС…СЂР°РЅСЏРµРј РІСЂРµРјРµРЅРЅРѕ
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name
    
    try:
        result = await SyllabusParserService.parse_pdf_to_tree(
            tmp_path,
            specialty_id,
            db
        )
        return result
    finally:
        Path(tmp_path).unlink()


@router.post("/generate-soft-skills")
async def generate_soft_skills(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Р“РµРЅРµСЂР°С†РёСЏ РіР»РѕР±Р°Р»СЊРЅС‹С… Soft Skills"""
    if not has_admin_role(current_user):
        raise HTTPException(403, "РўРѕР»СЊРєРѕ РґР»СЏ Р°РґРјРёРЅРёСЃС‚СЂР°С‚РѕСЂРѕРІ")
    
    count = await SyllabusParserService.generate_soft_skills(db)
    
    return {"message": f"РЎРѕР·РґР°РЅРѕ {count} Soft Skills"}


# ============= Р’РЎРџРћРњРћР“РђРўР•Р›Р¬РќР«Р• Р¤РЈРќРљР¦РР =============

async def _get_user_progress_map(user_id: int, db: AsyncSession) -> dict:
    """РљР°СЂС‚Р° РїСЂРѕРіСЂРµСЃСЃР° РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ {skill_id: progress}"""
    result = await db.execute(
        select(UserSkillProgress).where(
            UserSkillProgress.user_id == user_id
        )
    )
    progress_list = result.scalars().all()
    
    return {p.skill_id: p for p in progress_list}


async def _build_tree_node(
    skill: Skill,
    progress_map: dict,
    db: AsyncSession
) -> SkillTreeNode:
    """Р РµРєСѓСЂСЃРёРІРЅРѕРµ РїРѕСЃС‚СЂРѕРµРЅРёРµ СѓР·Р»Р° РґРµСЂРµРІР°"""
    
    progress = progress_map.get(skill.id)
    
    node = SkillTreeNode(
        id=skill.id,
        name=skill.name,
        level=skill.level,
        is_global=skill.is_global,
        status=progress.status if progress else "locked",
        progress_percentage=progress.progress_percentage if progress else 0,
        children=[]
    )
    
    # Р РµРєСѓСЂСЃРёСЏ РґР»СЏ РґРµС‚РµР№
    if skill.children:
        for child in skill.children:
            child_node = await _build_tree_node(child, progress_map, db)
            node.children.append(child_node)
    
    return node
