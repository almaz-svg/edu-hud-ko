from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.language import normalize_language
from app.db.database import get_db
from app.db.models import User
from app.dependencies import get_current_user, require_admin
from app.services.ai_service import AIService

router = APIRouter(prefix='/ai', tags=['AI Assistant'])


class RecommendRequest(BaseModel):
    score: int = Field(..., ge=0, le=140, description='ЕНТ score')
    city: Optional[str] = Field(None, description='Preferred city')
    budget: Optional[int] = Field(None, ge=0, description='Budget in KZT/year')
    interests: str = Field(..., description='Interests and preferences')
    has_dormitory: Optional[bool] = Field(None, description='Dormitory required')
    language: Optional[str] = Field('ru', pattern='^(ru|kz|en)$')


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=3, description='Question for the assistant')
    language: Optional[str] = Field('ru', pattern='^(ru|kz|en)$')


class CompareRequest(BaseModel):
    university_ids: List[int] = Field(..., min_items=2, max_items=5)
    language: Optional[str] = Field('ru', pattern='^(ru|kz|en)$')


@router.post('/sync')
async def sync_knowledge_base(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    result = await AIService.sync_database_to_vector_db(db)
    return result


@router.post('/recommend')
async def ai_recommend(
    req: RecommendRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    payload = req.model_dump()
    payload['language'] = normalize_language(req.language)
    result = await AIService.get_recommendations(payload, db)
    return result


@router.post('/compare')
async def ai_compare(
    req: CompareRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await AIService.compare_universities(req.university_ids, db, language=normalize_language(req.language))
    return result


@router.post('/chat')
async def ai_chat(
    req: ChatRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    result = await AIService.chat_rag(req.question, db, language=normalize_language(req.language))
    return result


@router.post('/admin/parse-text')
async def structure_text(
    file: UploadFile = File(...),
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    content = await file.read()
    try:
        text = content.decode('utf-8')
    except Exception as exc:
        raise HTTPException(400, 'Не удалось прочитать файл как текст') from exc

    result = await AIService.parse_unstructured_text(text)
    return result
