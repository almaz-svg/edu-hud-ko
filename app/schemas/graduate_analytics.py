from datetime import datetime

from pydantic import BaseModel, Field


class GraduateAnalyticsOption(BaseModel):
    slug: str
    label: str
    count: int = 0


class GraduateAnalyticsFiltersResponse(BaseModel):
    total_specialties: int = 0
    education_levels: list[GraduateAnalyticsOption]
    directions: list[GraduateAnalyticsOption]


class GraduateSpecialtyListItem(BaseModel):
    slug: str
    name: str
    name_ru: str
    education_level: str
    direction_key: str | None = None
    direction_slug: str | None = None
    direction_name: str | None = None
    summary: str | None = None
    career_outlook: str | None = None
    institutions_count: int = 0
    cities_count: int = 0
    matched_institutions_count: int = 0
    average_employment_rate: float | None = None
    average_students_count: int | None = None


class GraduateSpecialtyListResponse(BaseModel):
    items: list[GraduateSpecialtyListItem]
    total: int
    page: int
    per_page: int
    total_pages: int


class GraduateAnalyticsSummary(BaseModel):
    institutions_count: int = 0
    cities_count: int = 0
    matched_institutions_count: int = 0
    average_employment_rate: float | None = None
    average_students_count: int | None = None
    top_city: str | None = None
    highest_employment_rate: float | None = None
    largest_student_body: int | None = None


class GraduateAnalyticsChartItem(BaseModel):
    label: str
    value: float | int = Field(..., ge=0)


class GraduateAnalyticsInstitutionRow(BaseModel):
    institution_name: str
    institution_city: str | None = None
    institution_kind: str | None = None
    source_record_url: str | None = None
    source_logo_url: str | None = None
    website: str | None = None
    total_students: int | None = None
    employment_rate: float | None = None
    rating: float | None = None
    programs_count: int | None = None


class GraduateAnalyticsRelatedSpecialty(BaseModel):
    slug: str
    name: str
    education_level: str
    institutions_count: int = 0


class GraduateSpecialtyDetailResponse(BaseModel):
    slug: str
    name: str
    name_ru: str
    education_level: str
    direction_key: str | None = None
    direction_slug: str | None = None
    direction_name: str | None = None
    summary: str | None = None
    description: str | None = None
    career_outlook: str | None = None
    source_url: str
    institutions_source_url: str | None = None
    last_synced_at: datetime
    metrics: GraduateAnalyticsSummary
    city_distribution: list[GraduateAnalyticsChartItem]
    employment_leaders: list[GraduateAnalyticsChartItem]
    student_distribution: list[GraduateAnalyticsChartItem]
    institutions: list[GraduateAnalyticsInstitutionRow]
    related_specialties: list[GraduateAnalyticsRelatedSpecialty]
