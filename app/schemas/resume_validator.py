from typing import List, Optional

from pydantic import BaseModel, Field


class InterviewQuestion(BaseModel):
    question_id: int
    question_text: str
    time_limit_seconds: int
    category: str


class ResumeUploadResponse(BaseModel):
    session_id: int
    parsed_resume: dict
    suspicious_areas: List[str]
    target_profession: str
    difficulty: str
    first_question: InterviewQuestion
    total_questions: int


class ResumeFilePage(BaseModel):
    page_number: int
    char_count: int


class ResumeTaskResponse(BaseModel):
    task_id: str
    status: str
    analysis_id: int


class ResumeTaskStatusResponse(BaseModel):
    task_id: str
    status: str
    analysis: Optional[dict] = None


class ResumeFileParseResponse(BaseModel):
    analysis_id: int
    document_type: str
    extracted_text: str
    normalized_text: str
    ocr_used: bool
    ocr_confidence: float | None = None
    pages: List[ResumeFilePage]
    detected_fields: dict
    resume_preview: dict | None = None
    warnings: List[str]
    status: str


class InterviewAnswerRequest(BaseModel):
    session_id: int
    question_id: int
    answer_text: str
    time_taken_seconds: int


class InterviewAnswerResponse(BaseModel):
    is_correct: bool
    confidence_score: float
    feedback: str
    next_question: Optional[InterviewQuestion] = None
    is_interview_complete: bool = False


class SkillVerification(BaseModel):
    skill_name: str
    claimed_level: str
    verified_level: str
    is_confirmed: bool
    evidence: str


class FinalVerdict(BaseModel):
    session_id: int
    readiness_score: int
    target_profession: str
    verified_skills: List[SkillVerification]
    unverified_skills: List[str]
    roadmap: List[dict]
    recommended_courses: List[str]
    estimated_time_to_ready: str
    overall_assessment: str


class StartInterviewRequest(BaseModel):
    target_profession: str = Field(..., description='Target role or profession')
    difficulty: str = Field('middle', pattern='^(junior|middle|senior)$')
    resume_text: Optional[str] = Field(None, description='Resume plain text')
    analysis_id: Optional[int] = Field(None, description='Saved parsed document analysis id')
    candidate_context: Optional[str] = Field(None, description='Extra context from the candidate')
    priority_skills: List[str] = Field(default_factory=list, description='Skills to verify with priority')
    language: str = Field('ru', pattern='^(ru|kz|en)$')
