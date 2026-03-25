from datetime import date

from pydantic import BaseModel, Field


class AnalyticsOption(BaseModel):
    id: int | None = None
    slug: str | None = None
    name: str
    name_ru: str | None = None
    name_kz: str | None = None
    name_en: str | None = None


class AnalyticsFiltersResponse(BaseModel):
    professions: list[AnalyticsOption]
    cities: list[AnalyticsOption]
    default_profession_id: int | None = None


class AnalyticsCurrentSnapshot(BaseModel):
    snapshot_date: date
    average_salary: int | None = None
    median_salary: int | None = None
    min_salary: int | None = None
    max_salary: int | None = None
    vacancies_count: int = 0
    demand_index: float = 1.0
    competition_index: float = 1.0
    source_label: str | None = None


class AnalyticsHistoryPoint(BaseModel):
    snapshot_date: date
    average_salary: int | None = None
    median_salary: int | None = None
    min_salary: int | None = None
    max_salary: int | None = None
    vacancies_count: int = 0
    demand_index: float = 1.0


class AnalyticsSkillItem(BaseModel):
    skill_name: str
    mention_percentage: float = Field(..., ge=0, le=100)


class AnalyticsForecastResponse(BaseModel):
    profession: AnalyticsOption
    city: AnalyticsOption
    current: AnalyticsCurrentSnapshot
    history: list[AnalyticsHistoryPoint]
    top_skills: list[AnalyticsSkillItem]
