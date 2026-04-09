from __future__ import annotations

import re
from typing import Any, Optional

from app.core.language import normalize_language, pick_text
from app.services.profession_classifier_service import ProfessionClassifierService
from app.services.skill_extraction_service import SkillExtractionService
from app.services.text_normalization_service import TextNormalizationService


SECTION_KEYWORDS = {
    'experience': ['experience', 'work experience', 'employment', 'опыт', 'опыт работы', 'тәжірибе'],
    'education': ['education', 'university', 'degree', 'образование', 'университет', 'бакалавр', 'магистр', 'оқу'],
    'projects': ['project', 'projects', 'проект', 'проекты', 'жоба', 'портфолио'],
    'skills': ['skills', 'tech stack', 'стек', 'навыки', 'дағдылар'],
}


class ResumeAnalysisService:
    @staticmethod
    def analyze_resume_text(
        resume_text: str,
        target_profession: str,
        candidate_context: Optional[str] = None,
        priority_skills: Optional[list[str]] = None,
        language: str = 'ru',
    ) -> dict[str, Any]:
        language = normalize_language(language)
        priority_skills = [skill.strip() for skill in (priority_skills or []) if skill and skill.strip()]
        normalized_text = TextNormalizationService.normalize_text(resume_text)
        compact_text = TextNormalizationService.compact_for_matching(resume_text)
        extracted_skills = SkillExtractionService.extract_skills(normalized_text)
        extracted_skill_names = [item['skill_name'] for item in extracted_skills]
        experience_years = ResumeAnalysisService._extract_experience_years(compact_text)
        classifier_result = ProfessionClassifierService.classify_text(
            normalized_text,
            extracted_skill_names=extracted_skill_names,
            target_profession=target_profession,
        )

        suspicious_areas: list[str] = []
        growth_gaps: list[str] = []
        if len(normalized_text.split()) < 120:
            suspicious_areas.append(pick_text(language, 'резюме короткое и может не отражать реальные проекты', 'резюме қысқа және нақты жобаларды толық ашпауы мүмкін', 'the resume is short and may not reflect real project depth'))
        if not extracted_skills:
            suspicious_areas.append(pick_text(language, 'локальный baseline не нашел уверенно подтвержденных навыков', 'локал baseline нақты расталған дағдыларды таба алмады', 'the local baseline did not find confidently supported skills'))

        suspicious_areas.extend(ResumeAnalysisService._find_missing_sections(compact_text, language))

        missing_priority = [
            skill for skill in priority_skills
            if not any(skill.lower() == item.lower() for item in extracted_skill_names)
            and skill.lower() not in compact_text
        ]
        if missing_priority:
            growth_gaps.extend([
                pick_text(language, f'не подтвержден навык: {skill}', f'дағды расталмады: {skill}', f'skill not confirmed: {skill}')
                for skill in missing_priority[:5]
            ])

        level = ResumeAnalysisService._estimate_level(experience_years, extracted_skill_names)
        strength_signals = extracted_skill_names[:5] or classifier_result.get('matched_keywords', [])[:5]
        if candidate_context:
            strength_signals = [*strength_signals, candidate_context[:80]]

        parsed_skills = [
            {
                'name': item['skill_name'],
                'claimed_level': 'mentioned' if item['confidence'] < 0.98 else 'strong signal',
                'years': 0,
            }
            for item in extracted_skills[:10]
        ]

        return {
            'skills': parsed_skills,
            'experience_years': experience_years,
            'education': ResumeAnalysisService._extract_education_line(normalized_text),
            'suspicious_areas': suspicious_areas[:6],
            'key_projects': ResumeAnalysisService._extract_key_projects(normalized_text),
            'estimated_level': level,
            'role_family': classifier_result.get('predicted_role_family'),
            'adjacent_roles': classifier_result.get('adjacent_roles') or [],
            'strength_signals': strength_signals[:6],
            'growth_gaps': growth_gaps[:6] or suspicious_areas[:3],
            'top_role_predictions': classifier_result.get('top_predictions', []),
            'baseline_source': 'local_nlp_baseline',
        }

    @staticmethod
    def _extract_experience_years(compact_text: str) -> int:
        matches = re.findall(r'(\d+)\s*(?:\+)?\s*(?:years|year|лет|года|жыл)', compact_text)
        if not matches:
            return 0
        return max(int(value) for value in matches)

    @staticmethod
    def _estimate_level(experience_years: int, extracted_skill_names: list[str]) -> str:
        strong_stack_bonus = 1 if len(extracted_skill_names) >= 6 else 0
        effective_years = experience_years + strong_stack_bonus
        if effective_years >= 5:
            return 'senior'
        if effective_years >= 2:
            return 'middle'
        return 'junior'

    @staticmethod
    def _find_missing_sections(compact_text: str, language: str) -> list[str]:
        messages: list[str] = []
        for section_name, keywords in SECTION_KEYWORDS.items():
            if any(keyword in compact_text for keyword in keywords):
                continue
            messages.append(
                pick_text(
                    language,
                    f'неочевиден раздел: {section_name}',
                    f'бөлім анық емес: {section_name}',
                    f'section is not clearly visible: {section_name}',
                )
            )
        return messages[:3]

    @staticmethod
    def _extract_education_line(normalized_text: str) -> str | None:
        lines = TextNormalizationService.split_non_empty_lines(normalized_text)
        for line in lines:
            lowered = line.lower()
            if any(token in lowered for token in SECTION_KEYWORDS['education']):
                return line[:160]
        return None

    @staticmethod
    def _extract_key_projects(normalized_text: str) -> list[str]:
        lines = TextNormalizationService.split_non_empty_lines(normalized_text)
        result = []
        for line in lines:
            lowered = line.lower()
            if any(token in lowered for token in SECTION_KEYWORDS['projects']) or any(token in lowered for token in ['developed', 'implemented', 'разработал', 'запустил', 'built']):
                result.append(line[:160])
            if len(result) >= 3:
                break
        return result
