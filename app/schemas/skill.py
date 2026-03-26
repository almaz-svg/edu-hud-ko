"""
Pydantic schemas for the skill tree and talent tree APIs.
"""

from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class SkillBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = None
    parent_id: Optional[int] = None
    is_global: bool = False
    specialty_id: Optional[int] = None
    level: int = Field(1, ge=1, le=5)
    estimated_hours: int = Field(10, ge=1, le=500)
    prerequisites_json: Optional[Dict[str, List[int]]] = None


class SkillCreate(SkillBase):
    syllabus_source_file: Optional[str] = None


class SkillUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    level: Optional[int] = None
    estimated_hours: Optional[int] = None
    prerequisites_json: Optional[Dict[str, List[int]]] = None


class SkillResponse(SkillBase):
    id: int
    syllabus_source_file: Optional[str]
    materials_count: int = 0
    challenges_count: int = 0
    completion_rate: float = 0.0

    class Config:
        from_attributes = True


class SkillTreeNode(BaseModel):
    """Recursive skill tree node for the legacy skill tree view."""

    id: int
    name: str
    level: int
    is_global: bool
    status: str
    progress_percentage: int = 0
    children: List["SkillTreeNode"] = Field(default_factory=list)
    position: Optional[Dict[str, float]] = None

    class Config:
        from_attributes = True


class TalentTreeProofMethod(BaseModel):
    code: str
    label: str
    description: str
    enabled: bool = True
    default_for_now: bool = False
    requires_review: bool = False


class TalentTreeProfile(BaseModel):
    summary: str
    dominant_traits: List[str] = Field(default_factory=list)
    motivators: List[str] = Field(default_factory=list)
    watchouts: List[str] = Field(default_factory=list)


class TalentTreeProfession(BaseModel):
    profession_id: Optional[int] = None
    slug: Optional[str] = None
    name: str
    name_ru: Optional[str] = None
    name_kz: Optional[str] = None
    name_en: Optional[str] = None
    source: str
    fit_score: int = Field(0, ge=0, le=100)
    market_cluster: Optional[str] = None
    demand_index: Optional[float] = None
    average_salary: Optional[int] = None
    shared_skills: List[str] = Field(default_factory=list)
    unique_skills: List[str] = Field(default_factory=list)
    reasons: List[str] = Field(default_factory=list)


class TalentTreeStage(BaseModel):
    id: str
    title: str
    subtitle: Optional[str] = None
    progress_percentage: int = Field(0, ge=0, le=100)
    node_ids: List[str] = Field(default_factory=list)


class TalentTreeNode(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    stage_id: str
    lane: str = "core"
    category: str
    status: str
    progress_percentage: int = Field(0, ge=0, le=100)
    is_shared: bool = False
    cluster: Optional[str] = None
    profession_slugs: List[str] = Field(default_factory=list)
    proof_type: str = "test_result"
    supported_proof_types: List[str] = Field(default_factory=list)
    proof_artifact: Optional[str] = None
    proof_metadata: Optional[Dict[str, Any]] = None
    notes: Optional[str] = None
    saved_progress_id: Optional[int] = None
    related_skill_id: Optional[int] = None
    review_comment: Optional[str] = None
    updated_at: Optional[str] = None
    verified_at: Optional[str] = None
    tags: List[str] = Field(default_factory=list)
    position: Optional[Dict[str, float]] = None


class TalentTreeEdge(BaseModel):
    source: str
    target: str
    emphasis: str = "normal"


class TalentTreeOverview(BaseModel):
    mode: str = "personalized"
    catalog_professions_count: int = 0
    recommended_professions_count: int = 0
    completed_tests: int = 0
    verified_nodes: int = 0
    active_nodes: int = 0
    completion_percentage: float = Field(0.0, ge=0, le=100)


class TalentTreeResponse(BaseModel):
    overview: TalentTreeOverview
    profile: TalentTreeProfile
    stages: List[TalentTreeStage] = Field(default_factory=list)
    target_professions: List[TalentTreeProfession] = Field(default_factory=list)
    proof_methods: List[TalentTreeProofMethod] = Field(default_factory=list)
    nodes: List[TalentTreeNode] = Field(default_factory=list)
    edges: List[TalentTreeEdge] = Field(default_factory=list)
    next_actions: List[str] = Field(default_factory=list)
    source_notes: List[str] = Field(default_factory=list)


class TalentTreeProgressUpsertRequest(BaseModel):
    node_id: str = Field(..., min_length=2, max_length=200)
    stage_id: Optional[str] = Field(None, max_length=120)
    status: Optional[str] = Field(None, max_length=40)
    progress_percentage: Optional[int] = Field(None, ge=0, le=100)
    proof_method: Optional[str] = Field(None, max_length=40)
    proof_artifact: Optional[str] = Field(None, max_length=1000)
    proof_metadata: Optional[Dict[str, Any]] = None
    notes: Optional[str] = Field(None, max_length=4000)
    submit_for_review: bool = False
    language: Optional[str] = Field(None, max_length=8)


class TalentTreeProgressReviewRequest(BaseModel):
    approved: bool
    verification_comment: Optional[str] = Field(None, max_length=4000)
    score: Optional[int] = Field(None, ge=0, le=100)


class TalentTreeProgressResponse(BaseModel):
    id: int
    user_id: int
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    node_id: str
    stage_id: str
    node_title: Optional[str] = None
    node_category: Optional[str] = None
    status: str
    progress_percentage: int = 0
    proof_method: str
    proof_artifact: Optional[str] = None
    proof_metadata: Optional[Dict[str, Any]] = None
    notes: Optional[str] = None
    score: Optional[int] = None
    verified_by: Optional[int] = None
    reviewer_name: Optional[str] = None
    reviewer_email: Optional[str] = None
    verification_comment: Optional[str] = None
    started_at: Optional[str] = None
    submitted_at: Optional[str] = None
    updated_at: Optional[str] = None
    verified_at: Optional[str] = None

    class Config:
        from_attributes = True


class MaterialBase(BaseModel):
    skill_id: int
    type: str
    title: str = Field(..., min_length=3, max_length=200)
    content: Dict[str, Any]


class MaterialCreate(MaterialBase):
    pass


class MaterialUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[Dict[str, Any]] = None


class MaterialResponse(MaterialBase):
    id: int
    author_id: int
    author_type: str
    rating: int
    views: int
    status: str
    created_at: str
    updated_at: str
    author_name: Optional[str] = None
    user_has_liked: bool = False

    class Config:
        from_attributes = True


class MaterialVote(BaseModel):
    rating: int = Field(..., ge=-1, le=1)
    comment: Optional[str] = None


class ChallengeBase(BaseModel):
    skill_id: int
    title: str = Field(..., min_length=5, max_length=200)
    task_description: str = Field(..., min_length=20)
    requirements: Optional[Dict[str, Any]] = None
    verification_type: str
    ai_validation_prompt: Optional[str] = None
    points: int = Field(100, ge=10, le=1000)
    max_attempts: int = Field(3, ge=1, le=10)
    deadline: Optional[str] = None


class ChallengeCreate(ChallengeBase):
    pass


class ChallengeUpdate(BaseModel):
    title: Optional[str] = None
    task_description: Optional[str] = None
    requirements: Optional[Dict[str, Any]] = None
    points: Optional[int] = None
    is_active: Optional[bool] = None


class ChallengeResponse(ChallengeBase):
    id: int
    employer_id: int
    is_active: bool
    created_at: str
    employer_name: Optional[str] = None
    submissions_count: int = 0
    completion_rate: float = 0.0

    class Config:
        from_attributes = True


class SubmissionCreate(BaseModel):
    challenge_id: int
    submission_file: str
    description: Optional[str] = None
    submission_metadata: Optional[Dict[str, Any]] = None


class SubmissionResponse(BaseModel):
    id: int
    challenge_id: int
    user_id: int
    submission_file: str
    description: Optional[str]
    status: str
    ai_check_result: Optional[Dict[str, Any]]
    manual_check_result: Optional[Dict[str, Any]]
    feedback: Optional[str]
    score: Optional[int]
    attempt_number: int
    submitted_at: str
    checked_at: Optional[str]

    class Config:
        from_attributes = True


class SubmissionVerdict(BaseModel):
    status: str
    score: int = Field(..., ge=0, le=100)
    feedback: str


class ProgressUpdate(BaseModel):
    status: Optional[str] = None
    progress_percentage: Optional[int] = Field(None, ge=0, le=100)
    proof_artifact: Optional[str] = None
    proof_metadata: Optional[Dict[str, Any]] = None


class ProgressResponse(BaseModel):
    id: int
    user_id: int
    skill_id: int
    status: str
    progress_percentage: int
    materials_completed: List[int]
    proof_artifact: Optional[str]
    score: Optional[int]
    verified_by: Optional[int]
    verification_comment: Optional[str]
    started_at: Optional[str]
    completed_at: Optional[str]
    verified_at: Optional[str]

    class Config:
        from_attributes = True


class SyllabusParseRequest(BaseModel):
    specialty_name: str
    specialty_code: Optional[str] = None


class SyllabusParseResponse(BaseModel):
    status: str
    skills_created: int
    tree_structure: List[Dict[str, Any]]
    warnings: List[str] = Field(default_factory=list)
    errors: List[str] = Field(default_factory=list)


class StudentDashboard(BaseModel):
    total_skills: int
    completed_skills: int
    in_progress_skills: int
    locked_skills: int
    completion_percentage: float
    total_points: int
    current_level: int
    challenges_completed: int
    materials_viewed: int
    recent_achievements: List[Dict[str, Any]]


class SkillStatistics(BaseModel):
    skill_id: int
    skill_name: str
    total_students: int
    completed_students: int
    average_time_hours: float
    average_score: float
    popular_materials: List[Dict[str, Any]]
