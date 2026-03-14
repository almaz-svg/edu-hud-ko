from typing import Any, Dict, List, Optional
import json
import re

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.models import CareerTestSession
from app.services.ai_service import AIComponents


DEFAULT_ROLE_FAMILIES = [
    'Software Engineer',
    'Frontend Engineer',
    'Data Analyst',
    'Product Manager',
    'UX/UI Designer',
    'Business Analyst',
    'Marketing Specialist',
    'DevOps Engineer',
    'QA Engineer',
]


class ResumeValidatorService:
    """Resume parsing and adaptive interview generation."""

    @staticmethod
    async def parse_resume(
        resume_text: str,
        target_profession: str,
        candidate_context: Optional[str] = None,
        priority_skills: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        if not settings.OPENAI_API_KEY:
            return ResumeValidatorService._fallback_resume_parse(resume_text, priority_skills)

        client = AIComponents.get_openai()
        priority_skills = priority_skills or []

        system_prompt = f"""
Ты senior recruiter и technical interviewer.
Нужно разобрать резюме под роль "{target_profession}".

Дополнительный контекст кандидата: {candidate_context or 'не указан'}
Приоритетные навыки для проверки: {', '.join(priority_skills) if priority_skills else 'не заданы'}

Сделай акцент на уникальности кандидата, а не на усреднении.
Верни JSON:
{{
  "skills": [{{"name": "...", "claimed_level": "...", "years": 0}}],
  "experience_years": 0,
  "education": "...",
  "suspicious_areas": ["..."],
  "key_projects": ["..."],
  "estimated_level": "junior/middle/senior",
  "role_family": "...",
  "adjacent_roles": ["..."],
  "strength_signals": ["..."],
  "growth_gaps": ["..."]
}}
"""

        try:
            response = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[
                    {'role': 'system', 'content': system_prompt},
                    {'role': 'user', 'content': resume_text},
                ],
                response_format={'type': 'json_object'},
                temperature=0.3,
            )
            return json.loads(response.choices[0].message.content)
        except Exception:
            return ResumeValidatorService._fallback_resume_parse(resume_text, priority_skills)

    @staticmethod
    async def generate_interview_questions(
        parsed_resume: Dict[str, Any],
        target_profession: str,
        difficulty: str,
        candidate_context: Optional[str] = None,
        priority_skills: Optional[List[str]] = None,
    ) -> List[Dict[str, Any]]:
        priority_skills = priority_skills or []
        skills_to_check = [skill['name'] for skill in parsed_resume.get('skills', [])]
        suspicious = parsed_resume.get('suspicious_areas', [])

        if not settings.OPENAI_API_KEY:
            return ResumeValidatorService._fallback_questions(
                target_profession=target_profession,
                difficulty=difficulty,
                skills_to_check=priority_skills or skills_to_check,
                suspicious=suspicious,
                candidate_context=candidate_context,
            )

        client = AIComponents.get_openai()
        prompt = f"""
Создай 10 персонализированных вопросов для интервью на роль "{target_profession}".

Сложность: {difficulty}
Контекст кандидата: {candidate_context or 'не указан'}
Навыки из резюме: {', '.join(skills_to_check[:8]) or 'не выделены'}
Приоритетные навыки работодателя: {', '.join(priority_skills[:8]) or 'не заданы'}
Подозрительные зоны: {', '.join(suspicious[:5]) or 'нет'}

Требования:
- 4 вопроса на базовые знания;
- 3 ситуационных вопроса;
- 2 вопроса на глубину/архитектурное мышление;
- 1 вопрос на самоосознанность и реальные ограничения кандидата;
- вопросы должны быть конкретными и персонализированными.

Верни JSON:
{{
  "questions": [
    {{
      "id": 1,
      "text": "вопрос",
      "category": "technical/behavioral/situational/clarification",
      "time_limit": 60,
      "difficulty": "easy/medium/hard",
      "expected_keywords": ["ключ1", "ключ2"]
    }}
  ]
}}
"""

        try:
            response = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[{'role': 'user', 'content': prompt}],
                response_format={'type': 'json_object'},
                temperature=0.5,
            )
            questions_data = json.loads(response.choices[0].message.content)
            questions = questions_data.get('questions') or []
            if questions:
                return questions
        except Exception:
            pass

        return ResumeValidatorService._fallback_questions(
            target_profession=target_profession,
            difficulty=difficulty,
            skills_to_check=priority_skills or skills_to_check,
            suspicious=suspicious,
            candidate_context=candidate_context,
        )

    @staticmethod
    async def evaluate_answer(
        question: str,
        answer: str,
        expected_keywords: List[str],
        time_taken: int,
        time_limit: int,
    ) -> Dict[str, Any]:
        if not settings.OPENAI_API_KEY:
            return ResumeValidatorService._fallback_answer_evaluation(
                answer=answer,
                expected_keywords=expected_keywords,
                time_taken=time_taken,
                time_limit=time_limit,
            )

        client = AIComponents.get_openai()
        is_timeout = time_taken > time_limit
        prompt = f"""
Оцени ответ кандидата на техническом интервью.

Вопрос: {question}
Ответ: {answer}
Ожидаемые ключевые слова: {', '.join(expected_keywords)}
Время: {time_taken}с (лимит: {time_limit}с)

Критерии:
- правильность (0-40)
- глубина знаний (0-30)
- структурированность (0-20)
- скорость ответа (0-10){' и штраф за таймаут' if is_timeout else ''}

Верни JSON:
{{
  "score": 0,
  "is_correct": true,
  "feedback": "...",
  "strengths": ["..."],
  "weaknesses": ["..."],
  "confidence_level": "low/medium/high"
}}
"""

        try:
            response = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[{'role': 'user', 'content': prompt}],
                response_format={'type': 'json_object'},
                temperature=0.2,
            )
            return json.loads(response.choices[0].message.content)
        except Exception:
            return ResumeValidatorService._fallback_answer_evaluation(
                answer=answer,
                expected_keywords=expected_keywords,
                time_taken=time_taken,
                time_limit=time_limit,
            )

    @staticmethod
    async def generate_final_verdict(
        session_id: int,
        target_profession: str,
        parsed_resume: Dict,
        interview_results: List[Dict],
        db: AsyncSession,
    ) -> Dict[str, Any]:
        if not settings.OPENAI_API_KEY:
            return ResumeValidatorService._fallback_final_verdict(target_profession, parsed_resume, interview_results)

        client = AIComponents.get_openai()
        avg_score = sum(result['score'] for result in interview_results) / len(interview_results) if interview_results else 0
        verified_count = sum(1 for result in interview_results if result['is_correct'])
        resume_skills = parsed_resume.get('skills', [])

        prompt = f"""
Составь финальный отчет для кандидата на позицию "{target_profession}".

Резюме:
- навыки: {json.dumps(resume_skills, ensure_ascii=False)}
- опыт: {parsed_resume.get('experience_years', 0)} лет

Интервью:
- средний балл: {avg_score:.1f}/100
- правильных ответов: {verified_count}/{len(interview_results)}
- детали: {json.dumps(interview_results, ensure_ascii=False)[:800]}

Верни JSON:
{{
  "readiness_score": 0,
  "verified_skills": [{{"name": "...", "level": "confirmed/partial/weak", "evidence": "..."}}],
  "gaps": [{{"skill": "...", "priority": "high/medium/low", "reason": "..."}}],
  "roadmap": [{{"step": 1, "topic": "...", "resources": ["..."], "duration": "2 weeks"}}],
  "recommended_courses": ["..."],
  "time_to_ready": "...",
  "overall_feedback": "...",
  "next_steps": ["..."]
}}
"""

        try:
            response = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[{'role': 'user', 'content': prompt}],
                response_format={'type': 'json_object'},
                temperature=0.4,
            )
            return json.loads(response.choices[0].message.content)
        except Exception:
            return ResumeValidatorService._fallback_final_verdict(target_profession, parsed_resume, interview_results)

    @staticmethod
    async def start_interview(
        resume_text: str,
        target_profession: str,
        difficulty: str,
        user_id: Optional[int],
        db: AsyncSession,
        candidate_context: Optional[str] = None,
        priority_skills: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        parsed = await ResumeValidatorService.parse_resume(
            resume_text=resume_text,
            target_profession=target_profession,
            candidate_context=candidate_context,
            priority_skills=priority_skills,
        )

        session = CareerTestSession(
            user_id=user_id,
            difficulty=difficulty,
            total_questions=10,
            current_step=1,
            result_json={
                'parsed_resume': parsed,
                'target_profession': target_profession,
                'candidate_context': candidate_context,
                'priority_skills': priority_skills or [],
            },
        )
        db.add(session)
        await db.commit()
        await db.refresh(session)

        questions = await ResumeValidatorService.generate_interview_questions(
            parsed_resume=parsed,
            target_profession=target_profession,
            difficulty=difficulty,
            candidate_context=candidate_context,
            priority_skills=priority_skills,
        )

        session_data = dict(session.result_json or {})
        session_data['questions'] = questions
        session.result_json = session_data
        await db.commit()

        return {
            'session_id': session.id,
            'parsed_resume': parsed,
            'first_question': {
                'question_id': questions[0]['id'],
                'question_text': questions[0]['text'],
                'time_limit_seconds': questions[0]['time_limit'],
                'category': questions[0]['category'],
            },
            'total_questions': len(questions),
        }

    @staticmethod
    def _fallback_resume_parse(resume_text: str, priority_skills: Optional[List[str]] = None) -> Dict[str, Any]:
        priority_skills = priority_skills or []
        extracted_skills = ResumeValidatorService._extract_skill_candidates(resume_text)
        years = ResumeValidatorService._extract_experience_years(resume_text)
        estimated_level = 'senior' if years >= 5 else 'middle' if years >= 2 else 'junior'
        suspicious_areas = []
        if len(resume_text.split()) < 120:
            suspicious_areas.append('резюме слишком короткое, мало конкретики о проектах')
        if not extracted_skills:
            suspicious_areas.append('в резюме почти нет явно выделенных навыков')
        if priority_skills and not any(skill.lower() in resume_text.lower() for skill in priority_skills):
            suspicious_areas.append('приоритетные навыки не подтверждены в тексте резюме')

        return {
            'skills': [{'name': skill, 'claimed_level': 'mentioned', 'years': 0} for skill in (priority_skills or extracted_skills[:8])],
            'experience_years': years,
            'education': None,
            'suspicious_areas': suspicious_areas,
            'key_projects': [],
            'estimated_level': estimated_level,
            'role_family': None,
            'adjacent_roles': DEFAULT_ROLE_FAMILIES[:3],
            'strength_signals': extracted_skills[:5],
            'growth_gaps': suspicious_areas,
        }

    @staticmethod
    def _fallback_questions(
        target_profession: str,
        difficulty: str,
        skills_to_check: List[str],
        suspicious: List[str],
        candidate_context: Optional[str],
    ) -> List[Dict[str, Any]]:
        skills = skills_to_check[:6] or ['problem solving', 'communication', 'execution']
        prompt_tail = f' Контекст кандидата: {candidate_context}.' if candidate_context else ''
        suspicious_prompt = suspicious[0] if suspicious else 'Как вы подтверждаете заявленные навыки на реальных задачах?'

        questions = [
            {
                'id': 1,
                'text': f'Почему вы считаете, что подходите на роль {target_profession}? Приведите один самый сильный пример.{prompt_tail}',
                'category': 'clarification',
                'time_limit': 90,
                'difficulty': 'medium',
                'expected_keywords': [target_profession.split()[0].lower(), 'пример', 'результат'],
            },
            {
                'id': 2,
                'text': f'Опишите проект, где вы реально использовали {skills[0]}. Что сделали лично вы?',
                'category': 'technical',
                'time_limit': 90,
                'difficulty': difficulty,
                'expected_keywords': [skills[0].lower(), 'проект', 'результат'],
            },
            {
                'id': 3,
                'text': f'Если задача по {skills[min(1, len(skills) - 1)]} идет не по плану, как вы диагностируете проблему?',
                'category': 'situational',
                'time_limit': 75,
                'difficulty': difficulty,
                'expected_keywords': ['диагностика', 'шаг', 'причина'],
            },
            {
                'id': 4,
                'text': f'Какие компромиссы вы учитываете, когда принимаете решение в задачах уровня {target_profession}?',
                'category': 'technical',
                'time_limit': 75,
                'difficulty': 'hard' if difficulty != 'junior' else 'medium',
                'expected_keywords': ['компромисс', 'решение', 'риск'],
            },
            {
                'id': 5,
                'text': suspicious_prompt,
                'category': 'clarification',
                'time_limit': 60,
                'difficulty': 'medium',
                'expected_keywords': ['пример', 'подтверждение', 'практика'],
            },
            {
                'id': 6,
                'text': f'Какие пробелы по роли {target_profession} вы осознаете сейчас и как закрываете их?',
                'category': 'behavioral',
                'time_limit': 60,
                'difficulty': 'medium',
                'expected_keywords': ['пробел', 'обучение', 'план'],
            },
        ]

        while len(questions) < 10:
            skill = skills[(len(questions) - 1) % len(skills)]
            questions.append({
                'id': len(questions) + 1,
                'text': f'Дайте конкретный кейс, где вы применяли {skill} под ограничениями по времени или ресурсам.',
                'category': 'situational',
                'time_limit': 60,
                'difficulty': difficulty,
                'expected_keywords': [skill.lower(), 'ограничение', 'результат'],
            })

        return questions

    @staticmethod
    def _fallback_answer_evaluation(
        answer: str,
        expected_keywords: List[str],
        time_taken: int,
        time_limit: int,
    ) -> Dict[str, Any]:
        answer_lower = answer.lower()
        matched = sum(1 for keyword in expected_keywords if keyword.lower() in answer_lower)
        keyword_score = min(50, matched * 15)
        length_score = 25 if len(answer.split()) >= 35 else 15 if len(answer.split()) >= 18 else 5
        speed_score = 20 if time_taken <= time_limit else 10
        structure_score = 10 if any(token in answer_lower for token in ['сначала', 'затем', 'итог', 'result']) else 5
        score = min(100, keyword_score + length_score + speed_score + structure_score)

        return {
            'score': score,
            'is_correct': score >= 60,
            'feedback': 'Ответ оценен по наличию ключевых тезисов, полноте и структуре. Для более сильного результата добавьте конкретный кейс и измеримый итог.',
            'strengths': ['есть содержательный ответ'] if score >= 60 else ['есть базовая логика'],
            'weaknesses': ['не хватает конкретики или ключевых терминов'] if score < 80 else ['можно усилить деталями'],
            'confidence_level': 'high' if score >= 80 else 'medium' if score >= 60 else 'low',
        }

    @staticmethod
    def _fallback_final_verdict(target_profession: str, parsed_resume: Dict, interview_results: List[Dict]) -> Dict[str, Any]:
        avg_score = sum(result['score'] for result in interview_results) / len(interview_results) if interview_results else 0
        skills = parsed_resume.get('skills', [])
        verified_skills = []
        gaps = []

        for index, skill in enumerate(skills[:6]):
            level = 'confirmed' if avg_score >= 75 and index < 3 else 'partial' if avg_score >= 55 else 'weak'
            verified_skills.append({
                'name': skill.get('name', 'skill'),
                'level': level,
                'evidence': 'подтверждено ответами интервью' if level == 'confirmed' else 'требуется больше практических кейсов',
            })
            if level != 'confirmed':
                gaps.append({
                    'skill': skill.get('name', 'skill'),
                    'priority': 'high' if level == 'weak' else 'medium',
                    'reason': 'навык пока подтвержден не полностью',
                })

        return {
            'readiness_score': int(round(avg_score)),
            'verified_skills': verified_skills,
            'gaps': gaps,
            'roadmap': [
                {'step': 1, 'topic': 'Закрыть ключевые пробелы', 'resources': ['pet-project', 'practice interview'], 'duration': '2-4 weeks'},
                {'step': 2, 'topic': f'Собрать кейсы под роль {target_profession}', 'resources': ['portfolio', 'case studies'], 'duration': '2 weeks'},
                {'step': 3, 'topic': 'Пройти повторную валидацию', 'resources': ['mock interview'], 'duration': '1 week'},
            ],
            'recommended_courses': ['Foundational course', 'Hands-on project track'],
            'time_to_ready': '1-3 months depending on practice intensity',
            'overall_feedback': 'Есть база, но финальная готовность зависит от того, насколько кандидат сможет подтвердить навыки практическими кейсами.',
            'next_steps': ['Усилить проектный опыт', 'Перепройти интервью после практики'],
        }

    @staticmethod
    def _extract_skill_candidates(resume_text: str) -> List[str]:
        known_tokens = [
            'python', 'sql', 'excel', 'pandas', 'power bi', 'tableau', 'fastapi', 'django',
            'react', 'typescript', 'javascript', 'docker', 'kubernetes', 'aws', 'figma',
            'product', 'analytics', 'marketing', 'salesforce', 'linux', 'git',
        ]
        text = resume_text.lower()
        found = [token for token in known_tokens if token in text]
        return found

    @staticmethod
    def _extract_experience_years(resume_text: str) -> int:
        matches = re.findall(r'(\d+)\s*(?:\+)?\s*(?:years|year|лет|года)', resume_text.lower())
        if not matches:
            return 0
        return max(int(value) for value in matches)
