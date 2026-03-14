from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Union

from app.core.language import normalize_language
from app.db.database import get_db
from app.db.models import User
from app.dependencies import get_current_user_optional
from app.schemas.career import AnswerRequest, CareerResultResponse, TestSessionResponse, TestStartRequest
from app.services.career_service import CareerService

router = APIRouter(prefix='/career', tags=['Career Guide (Prof Guid)'])


@router.post('/start', response_model=TestSessionResponse)
async def start_career_test(
    request: TestStartRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
):
    return await CareerService.start_test(
        user_id=current_user.id if current_user else None,
        difficulty=request.difficulty,
        count=request.questions_count,
        profile=request.profile.model_dump(exclude_none=True) if request.profile else None,
        language=normalize_language(request.language),
        db=db,
    )


@router.post('/answer', response_model=Union[TestSessionResponse, CareerResultResponse])
async def submit_answer(
    request: AnswerRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await CareerService.process_answer(
        session_id=request.session_id,
        answer_text=request.answer_text,
        db=db,
    )

    if not result:
        raise HTTPException(404, 'Сессия не найдена или завершена')

    return result
