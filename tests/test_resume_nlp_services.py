import asyncio

from app.core.config import settings
from app.services.profession_classifier_service import ProfessionClassifierService
from app.services.resume_validator_service import ResumeValidatorService
from app.services.skill_extraction_service import SkillExtractionService
from app.services.text_normalization_service import TextNormalizationService


def test_text_normalization_service_compacts_html_and_spacing():
    raw = "  <b>Python</b>\n\n  SQL\t\tReact  "
    normalized = TextNormalizationService.normalize_text(raw)

    assert normalized == 'Python\n\nSQL React'


def test_skill_extraction_service_extracts_canonical_skills():
    text = 'Worked with Python, FastAPI, SQL queries, Docker and React in production.'

    skills = SkillExtractionService.extract_skills(text)
    names = [item['skill_name'] for item in skills]

    assert 'Python' in names
    assert 'FastAPI' in names
    assert 'SQL' in names
    assert 'Docker' in names
    assert 'React' in names


def test_profession_classifier_service_prefers_data_analyst_profile():
    text = (
        'Data analyst with strong SQL, Excel, Power BI and Tableau background. '
        'Built dashboards and reporting for business teams.'
    )
    result = ProfessionClassifierService.classify_text(
        text,
        extracted_skill_names=['SQL', 'Excel', 'Power BI', 'Tableau'],
        target_profession='Data Analyst',
    )

    assert result['predicted_role_family'] == 'Data Analyst'
    assert result['top_predictions'][0]['name'] == 'Data Analyst'


def test_parse_resume_uses_local_nlp_baseline_when_enabled(monkeypatch):
    monkeypatch.setattr(settings, 'AI_NLP_BASELINE_ENABLED', True)
    monkeypatch.setattr(settings, 'OPENAI_API_KEY', None)

    resume_text = (
        'Python developer with 3 years of experience. '
        'Built APIs with FastAPI and SQL, used Docker and Git, worked on backend systems.'
    )
    parsed = asyncio.run(
        ResumeValidatorService.parse_resume(
            resume_text=resume_text,
            target_profession='Software Engineer',
            candidate_context='backend focus',
            priority_skills=['Python', 'SQL'],
            language='ru',
        )
    )

    assert parsed['baseline_source'] == 'local_nlp_baseline'
    assert parsed['role_family'] == 'Software Engineer'
    assert parsed['experience_years'] == 3
    assert any(skill['name'] == 'Python' for skill in parsed['skills'])
