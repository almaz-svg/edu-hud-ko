from typing import Any, List, Optional

from pydantic import BaseModel, Field

from app.schemas.university import UniversityListResponse


class CareerProfileInput(BaseModel):
    interests: List[str] = Field(default_factory=list)
    strengths: List[str] = Field(default_factory=list)
    work_values: List[str] = Field(default_factory=list)
    preferred_environment: Optional[str] = None
    constraints: Optional[str] = None
    notes: Optional[str] = None


class TestStartRequest(BaseModel):
    difficulty: str = Field(..., pattern='^(easy|medium|hard)$')
    questions_count: int = Field(..., ge=5, le=20)
    profile: Optional[CareerProfileInput] = None
    language: str = Field('ru', pattern='^(ru|kz|en)$')


class TestSessionResponse(BaseModel):
    session_id: int
    current_step: int
    total_steps: int
    question: str
    is_finished: bool = False


class AnswerRequest(BaseModel):
    session_id: int
    answer_text: str


class ProfessionItem(BaseModel):
    name: str
    reason: str
    keywords: List[str] = Field(default_factory=list)
    fit_score: Optional[int] = None
    next_steps: List[str] = Field(default_factory=list)


class CareerResultResponse(BaseModel):
    session_id: int
    is_finished: bool = True
    analysis: str
    suggested_professions: List[ProfessionItem]
    recommended_universities: List[UniversityListResponse]
    profile_summary: Optional[dict[str, Any]] = None
