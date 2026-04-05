import asyncio
import hashlib
import math
import statistics
from collections import Counter
from datetime import date

import httpx
from dateutil.relativedelta import relativedelta
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models_analytics import City, MarketForecast, ProfessionCategory, ProfessionSkill
from app.schemas.analytics import (
    AnalyticsCurrentSnapshot,
    AnalyticsFiltersResponse,
    AnalyticsForecastResponse,
    AnalyticsHistoryPoint,
    AnalyticsOption,
    AnalyticsSkillItem,
)

HH_KZ_AREA_ID = 40
HISTORY_MONTHS = 12
WHOLE_COUNTRY_OPTION = AnalyticsOption(
    id=None,
    slug='all-kz',
    name='Kazakhstan',
    name_ru='Весь Казахстан',
    name_kz='Барлық Қазақстан',
    name_en='All Kazakhstan',
)

MARKET_CLUSTER_PROFILES = {
    'technology': {
        'salary_base': 760000,
        'salary_growth': 0.018,
        'vacancy_base': 245,
        'demand_base': 8.4,
        'skills': ['Python', 'SQL', 'Git', 'REST API', 'Docker', 'Linux', 'Testing', 'System Design'],
    },
    'data': {
        'salary_base': 700000,
        'salary_growth': 0.017,
        'vacancy_base': 175,
        'demand_base': 8.0,
        'skills': ['SQL', 'Python', 'Power BI', 'Tableau', 'Statistics', 'ETL', 'Excel', 'A/B testing'],
    },
    'business': {
        'salary_base': 470000,
        'salary_growth': 0.013,
        'vacancy_base': 190,
        'demand_base': 6.9,
        'skills': ['Communication', 'Negotiation', 'Excel', 'Analytics', 'CRM', 'Presentation', 'Planning', 'Reporting'],
    },
    'operations': {
        'salary_base': 420000,
        'salary_growth': 0.011,
        'vacancy_base': 160,
        'demand_base': 6.3,
        'skills': ['Planning', 'Logistics', 'Procurement', 'ERP', 'Coordination', 'Inventory', 'Documentation', 'Excel'],
    },
    'creative': {
        'salary_base': 390000,
        'salary_growth': 0.012,
        'vacancy_base': 115,
        'demand_base': 6.1,
        'skills': ['Figma', 'Adobe Photoshop', 'Branding', 'UI Design', 'Content', 'Creativity', 'Research', 'Presentation'],
    },
    'engineering': {
        'salary_base': 560000,
        'salary_growth': 0.014,
        'vacancy_base': 150,
        'demand_base': 7.1,
        'skills': ['AutoCAD', 'Project documentation', 'Safety', 'Technical calculations', 'Quality control', 'CAD', 'Planning', 'Compliance'],
    },
    'health': {
        'salary_base': 430000,
        'salary_growth': 0.01,
        'vacancy_base': 125,
        'demand_base': 6.7,
        'skills': ['Patient care', 'Diagnostics', 'Clinical protocols', 'Documentation', 'Communication', 'Pharmacology', 'Sterilization', 'Emergency care'],
    },
    'education': {
        'salary_base': 300000,
        'salary_growth': 0.009,
        'vacancy_base': 110,
        'demand_base': 5.8,
        'skills': ['Lesson planning', 'Communication', 'Assessment', 'Mentoring', 'Curriculum', 'Classroom management', 'Critical thinking', 'Presentation'],
    },
    'social': {
        'salary_base': 320000,
        'salary_growth': 0.01,
        'vacancy_base': 90,
        'demand_base': 5.6,
        'skills': ['Empathy', 'Communication', 'Interviewing', 'Counseling', 'Documentation', 'Facilitation', 'Support plans', 'Conflict resolution'],
    },
    'law': {
        'salary_base': 510000,
        'salary_growth': 0.012,
        'vacancy_base': 85,
        'demand_base': 6.2,
        'skills': ['Legal writing', 'Contract review', 'Research', 'Negotiation', 'Compliance', 'Documentation', 'Case analysis', 'Attention to detail'],
    },
}

PROFESSION_SEEDS = [
    {'slug': 'software-engineer', 'name_ru': 'Инженер-программист', 'name_kz': 'Бағдарламалық жасақтама инженері', 'name_en': 'Software Engineer', 'query': 'software engineer', 'cluster': 'technology', 'keywords': ['Python', 'Backend', 'Algorithms']},
    {'slug': 'frontend-developer', 'name_ru': 'Frontend-разработчик', 'name_kz': 'Frontend әзірлеуші', 'name_en': 'Frontend Developer', 'query': 'frontend developer', 'cluster': 'technology', 'keywords': ['JavaScript', 'React', 'CSS']},
    {'slug': 'backend-developer', 'name_ru': 'Backend-разработчик', 'name_kz': 'Backend әзірлеуші', 'name_en': 'Backend Developer', 'query': 'backend developer', 'cluster': 'technology', 'keywords': ['Python', 'FastAPI', 'PostgreSQL']},
    {'slug': 'mobile-developer', 'name_ru': 'Мобильный разработчик', 'name_kz': 'Мобильді әзірлеуші', 'name_en': 'Mobile Developer', 'query': 'mobile developer', 'cluster': 'technology', 'keywords': ['Android', 'iOS', 'Flutter']},
    {'slug': 'devops-engineer', 'name_ru': 'DevOps-инженер', 'name_kz': 'DevOps инженері', 'name_en': 'DevOps Engineer', 'query': 'devops engineer', 'cluster': 'technology', 'keywords': ['Docker', 'CI/CD', 'Linux']},
    {'slug': 'qa-engineer', 'name_ru': 'QA-инженер', 'name_kz': 'QA инженері', 'name_en': 'QA Engineer', 'query': 'qa engineer', 'cluster': 'technology', 'keywords': ['Testing', 'Automation', 'API']},
    {'slug': 'cybersecurity-specialist', 'name_ru': 'Специалист по кибербезопасности', 'name_kz': 'Киберқауіпсіздік маманы', 'name_en': 'Cybersecurity Specialist', 'query': 'cybersecurity specialist', 'cluster': 'technology', 'keywords': ['Security', 'SIEM', 'Networks']},
    {'slug': 'system-administrator', 'name_ru': 'Системный администратор', 'name_kz': 'Жүйелік әкімші', 'name_en': 'System Administrator', 'query': 'system administrator', 'cluster': 'technology', 'keywords': ['Windows Server', 'Linux', 'Networking']},
    {'slug': 'data-analyst', 'name_ru': 'Аналитик данных', 'name_kz': 'Деректер талдаушысы', 'name_en': 'Data Analyst', 'query': 'data analyst', 'cluster': 'data', 'keywords': ['SQL', 'Power BI', 'Excel']},
    {'slug': 'data-scientist', 'name_ru': 'Data Scientist', 'name_kz': 'Data Scientist', 'name_en': 'Data Scientist', 'query': 'data scientist', 'cluster': 'data', 'keywords': ['Python', 'Machine Learning', 'Statistics']},
    {'slug': 'business-analyst', 'name_ru': 'Бизнес-аналитик', 'name_kz': 'Бизнес-талдаушы', 'name_en': 'Business Analyst', 'query': 'business analyst', 'cluster': 'business', 'keywords': ['Requirements', 'BPMN', 'Analytics']},
    {'slug': 'financial-analyst', 'name_ru': 'Финансовый аналитик', 'name_kz': 'Қаржы талдаушысы', 'name_en': 'Financial Analyst', 'query': 'financial analyst', 'cluster': 'business', 'keywords': ['Finance', 'Excel', 'Forecasting']},
    {'slug': 'product-manager', 'name_ru': 'Продуктовый менеджер', 'name_kz': 'Өнім менеджері', 'name_en': 'Product Manager', 'query': 'product manager', 'cluster': 'business', 'keywords': ['Product', 'Analytics', 'Roadmap']},
    {'slug': 'project-manager', 'name_ru': 'Проектный менеджер', 'name_kz': 'Жоба менеджері', 'name_en': 'Project Manager', 'query': 'project manager', 'cluster': 'business', 'keywords': ['Planning', 'Stakeholders', 'Delivery']},
    {'slug': 'marketing-manager', 'name_ru': 'Маркетолог', 'name_kz': 'Маркетолог', 'name_en': 'Marketing Manager', 'query': 'marketing manager', 'cluster': 'business', 'keywords': ['Marketing', 'Campaigns', 'Analytics']},
    {'slug': 'digital-marketer', 'name_ru': 'Digital-маркетолог', 'name_kz': 'Digital-маркетолог', 'name_en': 'Digital Marketer', 'query': 'digital marketer', 'cluster': 'business', 'keywords': ['SMM', 'Performance', 'Content']},
    {'slug': 'sales-manager', 'name_ru': 'Менеджер по продажам', 'name_kz': 'Сату менеджері', 'name_en': 'Sales Manager', 'query': 'sales manager', 'cluster': 'business', 'keywords': ['Sales', 'CRM', 'Negotiation']},
    {'slug': 'hr-manager', 'name_ru': 'HR-менеджер', 'name_kz': 'HR менеджері', 'name_en': 'HR Manager', 'query': 'hr manager', 'cluster': 'social', 'keywords': ['Recruitment', 'People', 'HR']},
    {'slug': 'recruiter', 'name_ru': 'Рекрутер', 'name_kz': 'Рекрутер', 'name_en': 'Recruiter', 'query': 'recruiter', 'cluster': 'social', 'keywords': ['Sourcing', 'Interviews', 'Hiring']},
    {'slug': 'ux-ui-designer', 'name_ru': 'UX/UI-дизайнер', 'name_kz': 'UX/UI дизайнері', 'name_en': 'UX/UI Designer', 'query': 'ux ui designer', 'cluster': 'creative', 'keywords': ['Figma', 'UX', 'UI']},
    {'slug': 'graphic-designer', 'name_ru': 'Графический дизайнер', 'name_kz': 'Графикалық дизайнер', 'name_en': 'Graphic Designer', 'query': 'graphic designer', 'cluster': 'creative', 'keywords': ['Photoshop', 'Illustrator', 'Branding']},
    {'slug': 'content-manager', 'name_ru': 'Контент-менеджер', 'name_kz': 'Контент менеджері', 'name_en': 'Content Manager', 'query': 'content manager', 'cluster': 'creative', 'keywords': ['Content', 'Copywriting', 'Planning']},
    {'slug': 'architect', 'name_ru': 'Архитектор', 'name_kz': 'Сәулетші', 'name_en': 'Architect', 'query': 'architect', 'cluster': 'engineering', 'keywords': ['AutoCAD', 'Design', 'Construction']},
    {'slug': 'civil-engineer', 'name_ru': 'Инженер-строитель', 'name_kz': 'Құрылыс инженері', 'name_en': 'Civil Engineer', 'query': 'civil engineer', 'cluster': 'engineering', 'keywords': ['Construction', 'Estimation', 'Project documentation']},
    {'slug': 'mechanical-engineer', 'name_ru': 'Инженер-механик', 'name_kz': 'Механика инженері', 'name_en': 'Mechanical Engineer', 'query': 'mechanical engineer', 'cluster': 'engineering', 'keywords': ['Mechanics', 'CAD', 'Maintenance']},
    {'slug': 'electrical-engineer', 'name_ru': 'Инженер-электрик', 'name_kz': 'Электр инженері', 'name_en': 'Electrical Engineer', 'query': 'electrical engineer', 'cluster': 'engineering', 'keywords': ['Electrical systems', 'Safety', 'Diagnostics']},
    {'slug': 'industrial-engineer', 'name_ru': 'Инженер по производству', 'name_kz': 'Өндіріс инженері', 'name_en': 'Industrial Engineer', 'query': 'industrial engineer', 'cluster': 'engineering', 'keywords': ['Lean', 'Production', 'Optimization']},
    {'slug': 'doctor', 'name_ru': 'Врач', 'name_kz': 'Дәрігер', 'name_en': 'Doctor', 'query': 'doctor', 'cluster': 'health', 'keywords': ['Diagnostics', 'Patients', 'Clinical care']},
    {'slug': 'nurse', 'name_ru': 'Медсестра / медбрат', 'name_kz': 'Мейірбике', 'name_en': 'Nurse', 'query': 'nurse', 'cluster': 'health', 'keywords': ['Patient care', 'Procedures', 'Communication']},
    {'slug': 'pharmacist', 'name_ru': 'Фармацевт', 'name_kz': 'Фармацевт', 'name_en': 'Pharmacist', 'query': 'pharmacist', 'cluster': 'health', 'keywords': ['Pharmacology', 'Dispensing', 'Quality']},
    {'slug': 'laboratory-specialist', 'name_ru': 'Лаборант', 'name_kz': 'Зертхана маманы', 'name_en': 'Laboratory Specialist', 'query': 'laboratory specialist', 'cluster': 'health', 'keywords': ['Laboratory', 'Analysis', 'Protocols']},
    {'slug': 'teacher', 'name_ru': 'Учитель', 'name_kz': 'Мұғалім', 'name_en': 'Teacher', 'query': 'teacher', 'cluster': 'education', 'keywords': ['Teaching', 'Curriculum', 'Assessment']},
    {'slug': 'english-teacher', 'name_ru': 'Преподаватель английского языка', 'name_kz': 'Ағылшын тілі мұғалімі', 'name_en': 'English Teacher', 'query': 'english teacher', 'cluster': 'education', 'keywords': ['English', 'Lesson planning', 'Communication']},
    {'slug': 'psychologist', 'name_ru': 'Психолог', 'name_kz': 'Психолог', 'name_en': 'Psychologist', 'query': 'psychologist', 'cluster': 'social', 'keywords': ['Counseling', 'Assessment', 'Empathy']},
    {'slug': 'social-worker', 'name_ru': 'Социальный работник', 'name_kz': 'Әлеуметтік қызметкер', 'name_en': 'Social Worker', 'query': 'social worker', 'cluster': 'social', 'keywords': ['Support', 'Casework', 'Communication']},
    {'slug': 'lawyer', 'name_ru': 'Юрист', 'name_kz': 'Заңгер', 'name_en': 'Lawyer', 'query': 'lawyer', 'cluster': 'law', 'keywords': ['Contracts', 'Legal research', 'Compliance']},
    {'slug': 'accountant', 'name_ru': 'Бухгалтер', 'name_kz': 'Бухгалтер', 'name_en': 'Accountant', 'query': 'accountant', 'cluster': 'business', 'keywords': ['Accounting', '1C', 'Reporting']},
    {'slug': 'logistics-specialist', 'name_ru': 'Логист', 'name_kz': 'Логист', 'name_en': 'Logistics Specialist', 'query': 'logistics specialist', 'cluster': 'operations', 'keywords': ['Logistics', 'Routing', 'Inventory']},
    {'slug': 'supply-chain-manager', 'name_ru': 'Менеджер цепочки поставок', 'name_kz': 'Жеткізу тізбегі менеджері', 'name_en': 'Supply Chain Manager', 'query': 'supply chain manager', 'cluster': 'operations', 'keywords': ['Supply chain', 'Procurement', 'ERP']},
]

CITY_SEEDS = [
    {'slug': 'almaty', 'name_ru': 'Алматы', 'name_kz': 'Алматы', 'name_en': 'Almaty'},
    {'slug': 'astana', 'name_ru': 'Астана', 'name_kz': 'Астана', 'name_en': 'Astana'},
    {'slug': 'shymkent', 'name_ru': 'Шымкент', 'name_kz': 'Шымкент', 'name_en': 'Shymkent'},
    {'slug': 'karaganda', 'name_ru': 'Караганда', 'name_kz': 'Қарағанды', 'name_en': 'Karaganda'},
    {'slug': 'atyrau', 'name_ru': 'Атырау', 'name_kz': 'Атырау', 'name_en': 'Atyrau'},
    {'slug': 'aktobe', 'name_ru': 'Актобе', 'name_kz': 'Ақтөбе', 'name_en': 'Aktobe'},
]

CITY_FACTORS = {
    'almaty': {'salary': 1.13, 'vacancies': 1.18},
    'astana': {'salary': 1.1, 'vacancies': 1.15},
    'shymkent': {'salary': 0.94, 'vacancies': 0.88},
    'karaganda': {'salary': 0.96, 'vacancies': 0.84},
    'atyrau': {'salary': 1.08, 'vacancies': 0.73},
    'aktobe': {'salary': 0.93, 'vacancies': 0.78},
}


class AnalyticsService:
    @classmethod
    async def get_filters(cls, db: AsyncSession) -> AnalyticsFiltersResponse:
        professions_result = await db.execute(
            select(ProfessionCategory).where(ProfessionCategory.is_active.is_(True)).order_by(ProfessionCategory.name_ru.asc())
        )
        cities_result = await db.execute(
            select(City).where(City.is_active.is_(True)).order_by(City.name_ru.asc())
        )

        professions = professions_result.scalars().all()
        cities = cities_result.scalars().all()
        default_profession = next((item for item in professions if item.slug == 'software-engineer'), professions[0] if professions else None)

        return AnalyticsFiltersResponse(
            professions=[cls._serialize_option(item) for item in professions],
            cities=[WHOLE_COUNTRY_OPTION, *[cls._serialize_option(item) for item in cities]],
            default_profession_id=default_profession.id if default_profession else None,
        )

    @classmethod
    async def get_forecast(
        cls,
        db: AsyncSession,
        profession_id: int,
        city_id: int | None,
    ) -> AnalyticsForecastResponse:
        profession = await db.get(ProfessionCategory, profession_id)
        if not profession:
            raise ValueError('Profession not found')

        city = await db.get(City, city_id) if city_id is not None else None
        if city_id is not None and not city:
            raise ValueError('City not found')

        history_result = await db.execute(
            select(MarketForecast)
            .where(MarketForecast.profession_id == profession_id)
            .where(cls._city_scope_clause(MarketForecast.city_id, city_id))
            .order_by(MarketForecast.snapshot_date.asc())
        )
        history_rows = history_result.scalars().all()
        if not history_rows and city_id is not None:
            history_result = await db.execute(
                select(MarketForecast)
                .where(MarketForecast.profession_id == profession_id)
                .where(MarketForecast.city_id.is_(None))
                .order_by(MarketForecast.snapshot_date.asc())
            )
            history_rows = history_result.scalars().all()

        if not history_rows:
            raise ValueError('Analytics snapshot not available')

        current = history_rows[-1]
        skills_result = await db.execute(
            select(ProfessionSkill)
            .where(ProfessionSkill.profession_id == profession_id)
            .where(cls._city_scope_clause(ProfessionSkill.city_id, city_id))
            .where(ProfessionSkill.snapshot_date == current.snapshot_date)
            .order_by(ProfessionSkill.mention_percentage.desc(), ProfessionSkill.skill_name.asc())
        )
        skill_rows = skills_result.scalars().all()
        if not skill_rows and city_id is not None:
            skills_result = await db.execute(
                select(ProfessionSkill)
                .where(ProfessionSkill.profession_id == profession_id)
                .where(ProfessionSkill.city_id.is_(None))
                .where(ProfessionSkill.snapshot_date == current.snapshot_date)
                .order_by(ProfessionSkill.mention_percentage.desc(), ProfessionSkill.skill_name.asc())
            )
            skill_rows = skills_result.scalars().all()

        return AnalyticsForecastResponse(
            profession=cls._serialize_option(profession),
            city=cls._serialize_option(city) if city else WHOLE_COUNTRY_OPTION,
            current=AnalyticsCurrentSnapshot(
                snapshot_date=current.snapshot_date,
                average_salary=cls._money(current.average_salary),
                median_salary=cls._money(current.median_salary),
                min_salary=cls._money(current.min_salary),
                max_salary=cls._money(current.max_salary),
                vacancies_count=current.vacancies_count or 0,
                demand_index=round(current.demand_index or 1.0, 1),
                competition_index=round(current.competition_index or 1.0, 1),
                source_label=current.source_label,
            ),
            history=[
                AnalyticsHistoryPoint(
                    snapshot_date=row.snapshot_date,
                    average_salary=cls._money(row.average_salary),
                    median_salary=cls._money(row.median_salary),
                    min_salary=cls._money(row.min_salary),
                    max_salary=cls._money(row.max_salary),
                    vacancies_count=row.vacancies_count or 0,
                    demand_index=round(row.demand_index or 1.0, 1),
                )
                for row in history_rows[-HISTORY_MONTHS:]
            ],
            top_skills=[
                AnalyticsSkillItem(skill_name=row.skill_name, mention_percentage=round(row.mention_percentage, 1))
                for row in skill_rows[:10]
            ],
        )

    @classmethod
    async def ensure_reference_data(cls, db: AsyncSession) -> None:
        await cls._ensure_reference_data(db)

    @classmethod
    async def bootstrap_dataset_if_needed(cls, db: AsyncSession) -> dict[str, int | str]:
        await cls.ensure_reference_data(db)
        forecast_count = await db.scalar(select(func.count(MarketForecast.id))) or 0
        skill_count = await db.scalar(select(func.count(ProfessionSkill.id))) or 0
        if forecast_count and skill_count:
            return {'mode': 'existing', 'forecasts': int(forecast_count), 'skills': int(skill_count)}
        if not forecast_count and not skill_count:
            seeded = await cls.seed_demo_dataset(db)
            return {'mode': 'seeded_demo', **seeded}
        return {'mode': 'partial', 'forecasts': int(forecast_count), 'skills': int(skill_count)}

    @classmethod
    async def seed_demo_dataset(cls, db: AsyncSession) -> dict[str, int]:
        await cls.ensure_reference_data(db)

        professions_result = await db.execute(select(ProfessionCategory).where(ProfessionCategory.is_active.is_(True)))
        cities_result = await db.execute(select(City).where(City.is_active.is_(True)))
        professions = professions_result.scalars().all()
        cities = cities_result.scalars().all()

        await db.execute(delete(MarketForecast))
        await db.execute(delete(ProfessionSkill))

        latest_snapshot = cls._snapshot_month(0)
        history_points = 0
        skill_points = 0

        for profession in professions:
            for city in [None, *cities]:
                for months_ago in range(HISTORY_MONTHS - 1, -1, -1):
                    snapshot_date = cls._snapshot_month(months_ago)
                    payload = cls._build_demo_snapshot(profession, city, snapshot_date)
                    db.add(MarketForecast(
                        profession_id=profession.id,
                        city_id=city.id if city else None,
                        average_salary=payload['average_salary'],
                        median_salary=payload['median_salary'],
                        min_salary=payload['min_salary'],
                        max_salary=payload['max_salary'],
                        vacancies_count=payload['vacancies_count'],
                        demand_index=payload['demand_index'],
                        competition_index=payload['competition_index'],
                        source_label='demo',
                        source_notes='Synthetic historical dataset for analytics dashboard bootstrap',
                        snapshot_date=snapshot_date,
                    ))
                    history_points += 1

                for skill_name, percentage in cls._build_demo_skills(profession, city, latest_snapshot):
                    db.add(ProfessionSkill(
                        profession_id=profession.id,
                        city_id=city.id if city else None,
                        snapshot_date=latest_snapshot,
                        skill_name=skill_name,
                        mention_percentage=percentage,
                        source_label='demo',
                    ))
                    skill_points += 1

        await db.commit()
        return {'forecasts': history_points, 'skills': skill_points}

    @classmethod
    async def refresh_forecasts(
        cls,
        db: AsyncSession,
        profession_slugs: list[str] | None = None,
        city_slugs: list[str] | None = None,
        live: bool = True,
    ) -> dict[str, int | str]:
        await cls.ensure_reference_data(db)
        if not live:
            return {'mode': 'demo', 'updated': 0, 'skipped': 0}

        professions = await cls._load_professions(db, profession_slugs)
        cities = await cls._load_cities(db, city_slugs)
        snapshot_date = cls._snapshot_month(0)
        updated = 0
        skipped = 0

        async with httpx.AsyncClient(
            base_url='https://api.hh.ru',
            timeout=25.0,
            headers={'User-Agent': 'UniversityDataHub/1.0 (analytics-sync)'},
        ) as client:
            await cls._ensure_hh_area_ids(db, client, cities)

            for profession in professions:
                for city in [None, *cities]:
                    payload = await cls._fetch_live_snapshot(client, profession, city)
                    if not payload:
                        skipped += 1
                        continue
                    await cls._replace_snapshot(db, profession.id, city.id if city else None, snapshot_date, payload)
                    updated += 1

        await db.commit()
        return {'mode': 'live', 'updated': updated, 'skipped': skipped}

    @classmethod
    async def _ensure_reference_data(cls, db: AsyncSession) -> None:
        existing_profession_result = await db.execute(select(ProfessionCategory.slug))
        existing_city_result = await db.execute(select(City.slug))
        existing_professions = set(existing_profession_result.scalars().all())
        existing_cities = set(existing_city_result.scalars().all())

        for seed in PROFESSION_SEEDS:
            if seed['slug'] in existing_professions:
                continue
            db.add(ProfessionCategory(
                slug=seed['slug'],
                name=seed['name_en'],
                name_ru=seed['name_ru'],
                name_kz=seed['name_kz'],
                name_en=seed['name_en'],
                search_query=seed['query'],
                market_cluster=seed['cluster'],
                is_active=True,
            ))

        for seed in CITY_SEEDS:
            if seed['slug'] in existing_cities:
                continue
            db.add(City(
                slug=seed['slug'],
                name=seed['name_en'],
                name_ru=seed['name_ru'],
                name_kz=seed['name_kz'],
                name_en=seed['name_en'],
                is_active=True,
            ))

        await db.commit()

    @classmethod
    async def _load_professions(cls, db: AsyncSession, slugs: list[str] | None) -> list[ProfessionCategory]:
        stmt = select(ProfessionCategory).where(ProfessionCategory.is_active.is_(True))
        if slugs:
            stmt = stmt.where(ProfessionCategory.slug.in_(slugs))
        result = await db.execute(stmt.order_by(ProfessionCategory.name_ru.asc()))
        return result.scalars().all()

    @classmethod
    async def _load_cities(cls, db: AsyncSession, slugs: list[str] | None) -> list[City]:
        stmt = select(City).where(City.is_active.is_(True))
        if slugs:
            stmt = stmt.where(City.slug.in_(slugs))
        result = await db.execute(stmt.order_by(City.name_ru.asc()))
        return result.scalars().all()

    @classmethod
    async def _ensure_hh_area_ids(cls, db: AsyncSession, client: httpx.AsyncClient, cities: list[City]) -> None:
        if not cities:
            return

        response = await client.get('/areas')
        response.raise_for_status()
        areas = response.json()
        kz_entry = next((item for item in areas if str(item.get('id')) == str(HH_KZ_AREA_ID)), None)
        if not kz_entry:
            return

        mapping = {}
        queue = list(kz_entry.get('areas') or [])
        while queue:
            item = queue.pop(0)
            name = (item.get('name') or '').strip().lower()
            if name:
                mapping[name] = int(item['id'])
            queue.extend(item.get('areas') or [])

        changed = False
        for city in cities:
            if city.hh_area_id:
                continue
            target = (city.name_ru or city.name or '').strip().lower()
            if target in mapping:
                city.hh_area_id = mapping[target]
                changed = True

        if changed:
            await db.commit()

    @classmethod
    async def _fetch_live_snapshot(
        cls,
        client: httpx.AsyncClient,
        profession: ProfessionCategory,
        city: City | None,
    ) -> dict | None:
        params = {
            'text': profession.search_query,
            'area': city.hh_area_id if city else HH_KZ_AREA_ID,
            'per_page': 50,
            'page': 0,
        }

        try:
            first_response = await client.get('/vacancies', params=params)
            first_response.raise_for_status()
        except httpx.HTTPError:
            return None

        first_payload = first_response.json()
        items = list(first_payload.get('items') or [])
        pages = min(int(first_payload.get('pages') or 1), 3)
        found = int(first_payload.get('found') or len(items))

        for page in range(1, pages):
            page_response = await client.get('/vacancies', params={**params, 'page': page})
            if page_response.status_code >= 400:
                continue
            items.extend(page_response.json().get('items') or [])

        salary_values = cls._remove_outliers(cls._collect_salary_values(items))
        if not salary_values and found <= 0:
            return None

        detail_urls = [item.get('url') for item in items[:15] if item.get('url')]
        skill_counter = Counter()
        if detail_urls:
            detail_payloads = await asyncio.gather(*[cls._fetch_json(client, url) for url in detail_urls], return_exceptions=True)
            for payload in detail_payloads:
                if isinstance(payload, Exception) or not isinstance(payload, dict):
                    continue
                for skill in payload.get('key_skills') or []:
                    normalized = cls._normalize_skill_name(skill.get('name'))
                    if normalized:
                        skill_counter[normalized] += 1

        if salary_values:
            average_salary = statistics.fmean(salary_values)
            median_salary = statistics.median(salary_values)
            min_salary = min(salary_values)
            max_salary = max(salary_values)
        else:
            average_salary = median_salary = min_salary = max_salary = None

        demand_index = cls._calculate_demand_index(found, average_salary)
        competition_index = cls._calculate_competition_index(found, demand_index)

        return {
            'average_salary': average_salary,
            'median_salary': median_salary,
            'min_salary': min_salary,
            'max_salary': max_salary,
            'vacancies_count': found,
            'demand_index': demand_index,
            'competition_index': competition_index,
            'skills': cls._counter_to_percentages(skill_counter),
            'source_label': 'hh.kz',
            'source_notes': f'Live sync for {profession.search_query}',
        }

    @classmethod
    async def _fetch_json(cls, client: httpx.AsyncClient, url: str) -> dict | None:
        response = await client.get(url)
        response.raise_for_status()
        return response.json()

    @classmethod
    async def _replace_snapshot(
        cls,
        db: AsyncSession,
        profession_id: int,
        city_id: int | None,
        snapshot_date: date,
        payload: dict,
    ) -> None:
        await db.execute(
            delete(MarketForecast)
            .where(MarketForecast.profession_id == profession_id)
            .where(cls._city_scope_clause(MarketForecast.city_id, city_id))
            .where(MarketForecast.snapshot_date == snapshot_date)
        )
        await db.execute(
            delete(ProfessionSkill)
            .where(ProfessionSkill.profession_id == profession_id)
            .where(cls._city_scope_clause(ProfessionSkill.city_id, city_id))
            .where(ProfessionSkill.snapshot_date == snapshot_date)
        )

        db.add(MarketForecast(
            profession_id=profession_id,
            city_id=city_id,
            average_salary=payload.get('average_salary'),
            median_salary=payload.get('median_salary'),
            min_salary=payload.get('min_salary'),
            max_salary=payload.get('max_salary'),
            vacancies_count=payload.get('vacancies_count') or 0,
            demand_index=payload.get('demand_index') or 1.0,
            competition_index=payload.get('competition_index') or 1.0,
            source_label=payload.get('source_label'),
            source_notes=payload.get('source_notes'),
            snapshot_date=snapshot_date,
        ))

        for skill_name, percentage in payload.get('skills') or []:
            db.add(ProfessionSkill(
                profession_id=profession_id,
                city_id=city_id,
                snapshot_date=snapshot_date,
                skill_name=skill_name,
                mention_percentage=percentage,
                source_label=payload.get('source_label') or 'hh.kz',
            ))

    @classmethod
    def _build_demo_snapshot(cls, profession: ProfessionCategory, city: City | None, snapshot_date: date) -> dict:
        cluster_profile = MARKET_CLUSTER_PROFILES.get(profession.market_cluster, MARKET_CLUSTER_PROFILES['business'])
        city_factor = CITY_FACTORS.get(city.slug if city else '', {'salary': 1.0, 'vacancies': 1.0})
        position = cls._months_between(snapshot_date, cls._snapshot_month(0))
        growth_multiplier = 1 + cluster_profile['salary_growth'] * position
        volatility = cls._stable_ratio(profession.slug, city.slug if city else 'all-kz', snapshot_date.isoformat(), start=0.95, end=1.06)
        average_salary = cluster_profile['salary_base'] * city_factor['salary'] * growth_multiplier * volatility
        median_salary = average_salary * cls._stable_ratio('median', profession.slug, snapshot_date.isoformat(), start=0.93, end=0.99)
        min_salary = median_salary * cls._stable_ratio('min', profession.slug, city.slug if city else 'all-kz', start=0.72, end=0.84)
        max_salary = average_salary * cls._stable_ratio('max', profession.slug, snapshot_date.isoformat(), start=1.24, end=1.48)
        vacancies_count = int(
            cluster_profile['vacancy_base']
            * city_factor['vacancies']
            * (1 + 0.02 * position)
            * cls._stable_ratio('vacancies', profession.slug, city.slug if city else 'all-kz', snapshot_date.isoformat(), start=0.88, end=1.12)
        )
        demand_index = cls._calculate_demand_index(vacancies_count, average_salary, cluster_profile['demand_base'])
        competition_index = cls._calculate_competition_index(vacancies_count, demand_index)

        return {
            'average_salary': cls._money(average_salary),
            'median_salary': cls._money(median_salary),
            'min_salary': cls._money(min_salary),
            'max_salary': cls._money(max_salary),
            'vacancies_count': max(vacancies_count, 12),
            'demand_index': demand_index,
            'competition_index': competition_index,
        }

    @classmethod
    def _build_demo_skills(cls, profession: ProfessionCategory, city: City | None, snapshot_date: date) -> list[tuple[str, float]]:
        cluster_profile = MARKET_CLUSTER_PROFILES.get(profession.market_cluster, MARKET_CLUSTER_PROFILES['business'])
        profession_seed = next((item for item in PROFESSION_SEEDS if item['slug'] == profession.slug), None)
        base_skills = [*(profession_seed.get('keywords') or []), *cluster_profile['skills']] if profession_seed else cluster_profile['skills']
        primary_skills = list(dict.fromkeys(base_skills))[:10]

        skills = []
        for index, skill_name in enumerate(primary_skills):
            decay = 66 - index * 5
            multiplier = cls._stable_ratio(skill_name, profession.slug, city.slug if city else 'all-kz', snapshot_date.isoformat(), start=0.88, end=1.08)
            skills.append((skill_name, round(max(14.0, min(84.0, decay * multiplier)), 1)))

        return skills

    @classmethod
    def _collect_salary_values(cls, items: list[dict]) -> list[float]:
        values: list[float] = []
        for item in items:
            salary = item.get('salary') or {}
            converted = cls._salary_to_kzt(salary.get('from'), salary.get('to'), salary.get('currency'))
            if converted:
                values.append(converted)
        return values

    @classmethod
    def _salary_to_kzt(cls, salary_from: float | int | None, salary_to: float | int | None, currency: str | None) -> float | None:
        if salary_from is None and salary_to is None:
            return None

        rates = {'KZT': 1.0, 'USD': 510.0, 'RUR': 5.4, 'RUB': 5.4, 'EUR': 555.0}
        rate = rates.get((currency or 'KZT').upper(), 1.0)

        if salary_from is not None and salary_to is not None:
            amount = (float(salary_from) + float(salary_to)) / 2
        else:
            amount = float(salary_from or salary_to)

        return amount * rate

    @classmethod
    def _remove_outliers(cls, values: list[float]) -> list[float]:
        if len(values) < 4:
            return [value for value in values if 60000 <= value <= 10000000]

        sorted_values = sorted(values)
        q1 = statistics.quantiles(sorted_values, n=4)[0]
        q3 = statistics.quantiles(sorted_values, n=4)[2]
        median_value = statistics.median(sorted_values)
        iqr = q3 - q1
        lower = max(60000, q1 - 1.5 * iqr, median_value * 0.35)
        upper = min(10000000, q3 + 1.5 * iqr, median_value * 3.5)
        return [value for value in sorted_values if lower <= value <= upper]

    @classmethod
    def _calculate_demand_index(
        cls,
        vacancies_count: int,
        average_salary: float | None,
        base_value: float | None = None,
    ) -> float:
        vacancy_component = min(10.0, max(1.0, math.log10(max(vacancies_count, 1)) * 3.4))
        salary_component = min(10.0, max(1.0, (average_salary or 250000) / 130000))
        baseline = base_value or 5.0
        return round(min(10.0, max(1.0, baseline * 0.35 + vacancy_component * 0.45 + salary_component * 0.2)), 1)

    @classmethod
    def _calculate_competition_index(cls, vacancies_count: int, demand_index: float) -> float:
        scarcity_penalty = 0.7 if vacancies_count < 40 else -0.2 if vacancies_count > 160 else 0.2
        return round(min(10.0, max(1.0, 10.8 - demand_index + scarcity_penalty)), 1)

    @classmethod
    def _counter_to_percentages(cls, counter: Counter[str]) -> list[tuple[str, float]]:
        if not counter:
            return []
        total = sum(counter.values()) or 1
        return [(skill_name, round(count / total * 100, 1)) for skill_name, count in counter.most_common(10)]

    @classmethod
    def _normalize_skill_name(cls, value: str | None) -> str | None:
        if not value:
            return None
        normalized = ' '.join(str(value).strip().split())
        if not normalized:
            return None
        acronyms = {'sql': 'SQL', 'api': 'API', 'ui': 'UI', 'ux': 'UX', 'qa': 'QA', 'erp': 'ERP', 'crm': 'CRM'}
        return acronyms.get(normalized.lower(), normalized)

    @classmethod
    def _stable_ratio(cls, *parts: str, start: float, end: float) -> float:
        payload = '|'.join(parts).encode('utf-8')
        digest = hashlib.sha256(payload).hexdigest()
        value = int(digest[:8], 16) / 0xFFFFFFFF
        return start + (end - start) * value

    @classmethod
    def _money(cls, value: float | None) -> int | None:
        if value is None:
            return None
        return int(round(value / 1000) * 1000)

    @classmethod
    def _months_between(cls, earlier: date, later: date) -> int:
        return (later.year - earlier.year) * 12 + later.month - earlier.month

    @classmethod
    def _snapshot_month(cls, months_ago: int) -> date:
        current = date.today().replace(day=1)
        return current - relativedelta(months=months_ago)

    @classmethod
    def _serialize_option(cls, item: ProfessionCategory | City | None) -> AnalyticsOption:
        if item is None:
            return WHOLE_COUNTRY_OPTION
        return AnalyticsOption(
            id=item.id,
            slug=item.slug,
            name=item.name,
            name_ru=item.name_ru,
            name_kz=item.name_kz,
            name_en=item.name_en,
        )

    @classmethod
    def _city_scope_clause(cls, column, city_id: int | None):
        return column.is_(None) if city_id is None else column == city_id
