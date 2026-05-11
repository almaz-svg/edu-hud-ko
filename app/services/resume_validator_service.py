import json
import re
import asyncio
from functools import partial
from typing import Any, Dict, List, Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.language import language_instruction, normalize_language, pick_text
from app.db.models import CareerTestSession
from app.services.resume_analysis_service import ResumeAnalysisService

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
    @staticmethod
    async def parse_resume(
        resume_text: str,
        target_profession: str,
        candidate_context: Optional[str] = None,
        priority_skills: Optional[List[str]] = None,
        language: str = 'ru',
    ) -> Dict[str, Any]:
        language = normalize_language(language)
        priority_skills = priority_skills or []
        baseline_result = await ResumeValidatorService._build_local_baseline(
            resume_text=resume_text,
            target_profession=target_profession,
            candidate_context=candidate_context,
            priority_skills=priority_skills,
            language=language,
        )

        if not settings.OPENAI_API_KEY:
            return baseline_result or ResumeValidatorService._fallback_resume_parse(resume_text, priority_skills, language)

        from app.services.ai_service import AIComponents

        client = AIComponents.get_openai()
        baseline_summary = ResumeValidatorService._format_baseline_summary(baseline_result)
        system_prompt = f"""
You are a senior recruiter and technical interviewer.
Analyze the resume for the role \"{target_profession}\".
{language_instruction(language)}

Additional candidate context: {candidate_context or 'not specified'}
Priority skills to verify: {', '.join(priority_skills) if priority_skills else 'not specified'}
Local baseline signals:
{baseline_summary}

Focus on the candidate's unique profile instead of generic averaging.
Return JSON:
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
                messages=[{'role': 'system', 'content': system_prompt}, {'role': 'user', 'content': resume_text}],
                response_format={'type': 'json_object'},
                temperature=0.3,
            )
            parsed = json.loads(response.choices[0].message.content)
            return ResumeValidatorService._merge_resume_parses(parsed, baseline_result)
        except Exception:
            return baseline_result or ResumeValidatorService._fallback_resume_parse(resume_text, priority_skills, language)

    @staticmethod
    async def generate_interview_questions(
        parsed_resume: Dict[str, Any],
        target_profession: str,
        difficulty: str,
        candidate_context: Optional[str] = None,
        priority_skills: Optional[List[str]] = None,
        language: str = 'ru',
    ) -> List[Dict[str, Any]]:
        language = normalize_language(language)
        priority_skills = priority_skills or []
        skills_to_check = [skill['name'] for skill in parsed_resume.get('skills', [])]
        suspicious = parsed_resume.get('suspicious_areas', [])

        if not settings.OPENAI_API_KEY:
            return ResumeValidatorService._fallback_questions(target_profession, difficulty, priority_skills or skills_to_check, suspicious, candidate_context, language)

        from app.services.ai_service import AIComponents

        client = AIComponents.get_openai()
        prompt = f"""
Create 10 personalized interview questions for the role \"{target_profession}\".
{language_instruction(language)}

Difficulty: {difficulty}
Candidate context: {candidate_context or 'not specified'}
Skills from resume: {', '.join(skills_to_check[:8]) or 'not identified'}
Priority skills from employer: {', '.join(priority_skills[:8]) or 'not provided'}
Suspicious areas: {', '.join(suspicious[:5]) or 'none'}

Requirements:
- 4 foundational questions;
- 3 situational questions;
- 2 deep/architecture questions;
- 1 self-awareness question about real limits;
- questions must be concrete and personalized.

Return JSON:
{{
  "questions": [
    {{
      "id": 1,
      "text": "question",
      "category": "technical/behavioral/situational/clarification",
      "time_limit": 60,
      "difficulty": "easy/medium/hard",
      "expected_keywords": ["keyword1", "keyword2"]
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
            questions = (json.loads(response.choices[0].message.content) or {}).get('questions') or []
            if questions:
                return questions
        except Exception:
            pass

        return ResumeValidatorService._fallback_questions(target_profession, difficulty, priority_skills or skills_to_check, suspicious, candidate_context, language)

    @staticmethod
    async def evaluate_answer(
        question: str,
        answer: str,
        expected_keywords: List[str],
        time_taken: int,
        time_limit: int,
        language: str = 'ru',
    ) -> Dict[str, Any]:
        language = normalize_language(language)
        if not settings.OPENAI_API_KEY:
            return ResumeValidatorService._fallback_answer_evaluation(answer, expected_keywords, time_taken, time_limit, language)

        from app.services.ai_service import AIComponents

        client = AIComponents.get_openai()
        is_timeout = time_taken > time_limit
        prompt = f"""
Evaluate the candidate's answer in a technical interview.
{language_instruction(language)}

Question: {question}
Answer: {answer}
Expected keywords: {', '.join(expected_keywords)}
Time: {time_taken}s (limit: {time_limit}s)

Criteria:
- correctness (0-40)
- knowledge depth (0-30)
- structure (0-20)
- speed (0-10){' plus timeout penalty' if is_timeout else ''}

Return JSON:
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
            return ResumeValidatorService._fallback_answer_evaluation(answer, expected_keywords, time_taken, time_limit, language)

    @staticmethod
    async def generate_final_verdict(
        session_id: int,
        target_profession: str,
        parsed_resume: Dict,
        interview_results: List[Dict],
        db: AsyncSession,
        language: str = 'ru',
    ) -> Dict[str, Any]:
        language = normalize_language(language)
        if not settings.OPENAI_API_KEY:
            return ResumeValidatorService._fallback_final_verdict(target_profession, parsed_resume, interview_results, language)

        from app.services.ai_service import AIComponents

        client = AIComponents.get_openai()
        avg_score = sum(result['score'] for result in interview_results) / len(interview_results) if interview_results else 0
        verified_count = sum(1 for result in interview_results if result['is_correct'])
        resume_skills = parsed_resume.get('skills', [])

        prompt = f"""
Create the final report for a candidate applying for \"{target_profession}\".
{language_instruction(language)}

Resume:
- skills: {json.dumps(resume_skills, ensure_ascii=False)}
- experience: {parsed_resume.get('experience_years', 0)} years

Interview:
- average score: {avg_score:.1f}/100
- correct answers: {verified_count}/{len(interview_results)}
- details: {json.dumps(interview_results, ensure_ascii=False)[:800]}

Return JSON:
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
            return ResumeValidatorService._fallback_final_verdict(target_profession, parsed_resume, interview_results, language)

    @staticmethod
    async def start_interview(
        resume_text: str,
        target_profession: str,
        difficulty: str,
        user_id: Optional[int],
        db: AsyncSession,
        candidate_context: Optional[str] = None,
        priority_skills: Optional[List[str]] = None,
        language: str = 'ru',
    ) -> Dict[str, Any]:
        language = normalize_language(language)
        parsed = await ResumeValidatorService.parse_resume(resume_text, target_profession, candidate_context, priority_skills, language)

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
                'language': language,
            },
        )
        db.add(session)
        await db.commit()
        await db.refresh(session)

        questions = await ResumeValidatorService.generate_interview_questions(parsed, target_profession, difficulty, candidate_context, priority_skills, language)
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
    async def _build_local_baseline(
        resume_text: str,
        target_profession: str,
        candidate_context: Optional[str],
        priority_skills: list[str],
        language: str,
    ) -> Dict[str, Any] | None:
        if not settings.AI_NLP_BASELINE_ENABLED:
            return None
        try:
            import asyncio
            from functools import partial
            loop = asyncio.get_running_loop()
            func = partial(
                ResumeAnalysisService.analyze_resume_text,
                resume_text=resume_text,
                target_profession=target_profession,
                candidate_context=candidate_context,
                priority_skills=priority_skills,
                language=language,
            )
            return await loop.run_in_executor(None, func)
        except Exception:
            return None

    @staticmethod
    def _format_baseline_summary(baseline_result: Dict[str, Any] | None) -> str:
        if not baseline_result:
            return 'not available'
        skills = ', '.join(skill['name'] for skill in baseline_result.get('skills', [])[:8]) or 'not identified'
        role_family = baseline_result.get('role_family') or 'not identified'
        suspicious = ', '.join(baseline_result.get('suspicious_areas', [])[:3]) or 'none'
        return (
            f"- role_family: {role_family}\n"
            f"- skills: {skills}\n"
            f"- experience_years: {baseline_result.get('experience_years', 0)}\n"
            f"- suspicious_areas: {suspicious}"
        )

    @staticmethod
    def _merge_resume_parses(primary: Dict[str, Any], fallback: Dict[str, Any] | None) -> Dict[str, Any]:
        if not fallback:
            return primary

        merged = dict(primary or {})
        for key, fallback_value in fallback.items():
            current_value = merged.get(key)
            if current_value in (None, '', [], {}):
                merged[key] = fallback_value

        if not merged.get('skills'):
            merged['skills'] = fallback.get('skills', [])
        if not merged.get('adjacent_roles'):
            merged['adjacent_roles'] = fallback.get('adjacent_roles', [])
        if not merged.get('strength_signals'):
            merged['strength_signals'] = fallback.get('strength_signals', [])
        if not merged.get('growth_gaps'):
            merged['growth_gaps'] = fallback.get('growth_gaps', [])

        baseline_source = fallback.get('baseline_source')
        if baseline_source and 'baseline_source' not in merged:
            merged['baseline_source'] = baseline_source
        return merged

    @staticmethod
    def _fallback_resume_parse(resume_text: str, priority_skills: Optional[List[str]] = None, language: str = 'ru') -> Dict[str, Any]:
        priority_skills = priority_skills or []
        extracted_skills = ResumeValidatorService._extract_skill_candidates(resume_text)
        years = ResumeValidatorService._extract_experience_years(resume_text)
        estimated_level = 'senior' if years >= 5 else 'middle' if years >= 2 else 'junior'
        suspicious_areas = []
        if len(resume_text.split()) < 120:
            suspicious_areas.append(pick_text(language, 'резюме слишком короткое, мало конкретики о проектах', 'резюме тым қысқа, жоба туралы нақты дерек аз', 'the resume is too short and lacks project specifics'))
        if not extracted_skills:
            suspicious_areas.append(pick_text(language, 'в резюме почти нет явно выделенных навыков', 'резюмеде нақты бөлінген дағдылар өте аз', 'the resume barely shows clearly stated skills'))
        if priority_skills and not any(skill.lower() in resume_text.lower() for skill in priority_skills):
            suspicious_areas.append(pick_text(language, 'приоритетные навыки не подтверждены в тексте резюме', 'басым дағдылар резюме мәтінінде расталмаған', 'priority skills are not supported by the resume text'))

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
            'baseline_source': 'legacy_fallback',
        }

    @staticmethod
    def _fallback_questions(
        target_profession: str,
        difficulty: str,
        skills_to_check: List[str],
        suspicious: List[str],
        candidate_context: Optional[str],
        language: str,
    ) -> List[Dict[str, Any]]:
        skills = skills_to_check[:6] or ['problem solving', 'communication', 'execution']
        prompt_tail = ''
        if candidate_context:
            prompt_tail = pick_text(language, f' Контекст кандидата: {candidate_context}.', f' Кандидат контексті: {candidate_context}.', f' Candidate context: {candidate_context}.')
        suspicious_prompt = suspicious[0] if suspicious else pick_text(
            language,
            'Как вы подтверждаете заявленные навыки на реальных задачах?',
            'Жарияланған дағдыларыңызды нақты міндеттерде қалай дәлелдейсіз?',
            'How do you prove the skills you claim in real tasks?',
        )

        questions = [
            {
                'id': 1,
                'text': pick_text(language, f'Почему вы считаете, что подходите на роль {target_profession}? Приведите один самый сильный пример.{prompt_tail}', f'Неге өзіңізді {target_profession} рөліне саймын деп ойлайсыз? Ең күшті бір мысал келтіріңіз.{prompt_tail}', f'Why do you think you fit the {target_profession} role? Give one strongest example.{prompt_tail}'),
                'category': 'clarification',
                'time_limit': 90,
                'difficulty': 'medium',
                'expected_keywords': [target_profession.split()[0].lower(), 'example', 'result'],
            },
            {
                'id': 2,
                'text': pick_text(language, f'Опишите проект, где вы реально использовали {skills[0]}. Что сделали лично вы?', f'{skills[0]} дағдысын нақты қолданған жобаңызды сипаттаңыз. Өзіңіз нақты не істедіңіз?', f'Describe a project where you actually used {skills[0]}. What exactly did you do yourself?'),
                'category': 'technical',
                'time_limit': 90,
                'difficulty': difficulty,
                'expected_keywords': [skills[0].lower(), 'project', 'result'],
            },
            {
                'id': 3,
                'text': pick_text(language, f'Если задача по {skills[min(1, len(skills) - 1)]} идет не по плану, как вы диагностируете проблему?', f'{skills[min(1, len(skills) - 1)]} бойынша міндет жоспардан шықса, мәселені қалай диагностикалайсыз?', f'If work around {skills[min(1, len(skills) - 1)]} goes off plan, how do you diagnose the problem?'),
                'category': 'situational',
                'time_limit': 75,
                'difficulty': difficulty,
                'expected_keywords': ['diagnosis', 'step', 'cause'],
            },
            {
                'id': 4,
                'text': pick_text(language, f'Какие компромиссы вы учитываете, когда принимаете решения уровня {target_profession}?', f'{target_profession} деңгейіндегі шешім қабылдағанда қандай trade-off ескересіз?', f'What trade-offs do you consider when making decisions at the {target_profession} level?'),
                'category': 'technical',
                'time_limit': 75,
                'difficulty': 'hard' if difficulty != 'junior' else 'medium',
                'expected_keywords': ['trade-off', 'decision', 'risk'],
            },
            {
                'id': 5,
                'text': suspicious_prompt,
                'category': 'clarification',
                'time_limit': 60,
                'difficulty': 'medium',
                'expected_keywords': ['example', 'practice', 'result'],
            },
            {
                'id': 6,
                'text': pick_text(language, f'Какие пробелы по роли {target_profession} вы осознаете сейчас и как закрываете их?', f'{target_profession} рөлі бойынша қандай олқылықтарды қазірдің өзінде түсінесіз және оларды қалай жауып жүрсіз?', f'What gaps for the {target_profession} role do you already recognize, and how are you closing them?'),
                'category': 'behavioral',
                'time_limit': 60,
                'difficulty': 'medium',
                'expected_keywords': ['gap', 'learning', 'plan'],
            },
        ]
        while len(questions) < 10:
            skill = skills[(len(questions) - 1) % len(skills)]
            questions.append({
                'id': len(questions) + 1,
                'text': pick_text(language, f'Дайте конкретный кейс, где вы применяли {skill} под ограничениями по времени или ресурсам.', f'Уақыт не ресурс шектеуі жағдайында {skill} қолданған нақты кейсті айтыңыз.', f'Give a specific case where you used {skill} under time or resource constraints.'),
                'category': 'situational',
                'time_limit': 60,
                'difficulty': difficulty,
                'expected_keywords': [skill.lower(), 'constraint', 'result'],
            })
        return questions

    @staticmethod
    def _fallback_answer_evaluation(answer: str, expected_keywords: List[str], time_taken: int, time_limit: int, language: str) -> Dict[str, Any]:
        answer_lower = answer.lower()
        matched = sum(1 for keyword in expected_keywords if keyword.lower() in answer_lower)
        keyword_score = min(50, matched * 15)
        length_score = 25 if len(answer.split()) >= 35 else 15 if len(answer.split()) >= 18 else 5
        speed_score = 20 if time_taken <= time_limit else 10
        structure_score = 10 if any(token in answer_lower for token in ['сначала', 'затем', 'итог', 'result', 'first', 'then']) else 5
        score = min(100, keyword_score + length_score + speed_score + structure_score)
        return {
            'score': score,
            'is_correct': score >= 60,
            'feedback': pick_text(language, 'Ответ оценен по ключевым тезисам, полноте и структуре. Для усиления добавьте конкретный кейс и измеримый итог.', 'Жауап негізгі тезистер, толықтық және құрылым бойынша бағаланды. Күшейту үшін нақты кейс пен өлшенетін нәтижені қосыңыз.', 'The answer was scored on key points, completeness, and structure. To improve it, add a concrete case and a measurable outcome.'),
            'strengths': [pick_text(language, 'есть содержательный ответ', 'мазмұнды жауап бар', 'there is a substantive answer')] if score >= 60 else [pick_text(language, 'базовая логика присутствует', 'негізгі логика бар', 'basic logic is present')],
            'weaknesses': [pick_text(language, 'не хватает конкретики или ключевых терминов', 'нақтылық немесе негізгі терминдер жетіспейді', 'it lacks specifics or key terms')] if score < 80 else [pick_text(language, 'можно усилить деталями', 'детальмен күшейтуге болады', 'it can be strengthened with more detail')],
            'confidence_level': 'high' if score >= 80 else 'medium' if score >= 60 else 'low',
        }

    @staticmethod
    def _fallback_final_verdict(target_profession: str, parsed_resume: Dict, interview_results: List[Dict], language: str) -> Dict[str, Any]:
        avg_score = sum(result['score'] for result in interview_results) / len(interview_results) if interview_results else 0
        skills = parsed_resume.get('skills', [])
        verified_skills = []
        gaps = []
        for index, skill in enumerate(skills[:6]):
            level = 'confirmed' if avg_score >= 75 and index < 3 else 'partial' if avg_score >= 55 else 'weak'
            verified_skills.append({
                'name': skill.get('name', 'skill'),
                'level': level,
                'evidence': pick_text(language, 'подтверждено ответами интервью' if level == 'confirmed' else 'требуется больше практических кейсов', 'сұхбат жауаптарымен расталды' if level == 'confirmed' else 'көбірек практикалық кейс керек', 'confirmed by interview answers' if level == 'confirmed' else 'needs more practical cases'),
            })
            if level != 'confirmed':
                gaps.append({
                    'skill': skill.get('name', 'skill'),
                    'priority': 'high' if level == 'weak' else 'medium',
                    'reason': pick_text(language, 'навык пока подтвержден не полностью', 'дағды әлі толық расталмаған', 'the skill is not fully confirmed yet'),
                })

        return {
            'readiness_score': int(round(avg_score)),
            'verified_skills': verified_skills,
            'gaps': gaps,
            'roadmap': [
                {'step': 1, 'topic': pick_text(language, 'Закрыть ключевые пробелы', 'Негізгі олқылықтарды жабу', 'Close the key gaps'), 'resources': ['pet-project', 'practice interview'], 'duration': '2-4 weeks'},
                {'step': 2, 'topic': pick_text(language, f'Собрать кейсы под роль {target_profession}', f'{target_profession} рөліне сай кейстер жинау', f'Assemble cases for the {target_profession} role'), 'resources': ['portfolio', 'case studies'], 'duration': '2 weeks'},
                {'step': 3, 'topic': pick_text(language, 'Пройти повторную валидацию', 'Қайта валидациядан өту', 'Run validation again'), 'resources': ['mock interview'], 'duration': '1 week'},
            ],
            'recommended_courses': ['Foundational course', 'Hands-on project track'],
            'time_to_ready': pick_text(language, '1-3 месяца в зависимости от интенсивности практики', 'тәжірибе қарқынына қарай 1-3 ай', '1-3 months depending on practice intensity'),
            'overall_feedback': pick_text(language, 'База уже есть, но итоговая готовность зависит от того, насколько кандидат сможет подтвердить навыки практическими кейсами.', 'Негіз бар, бірақ соңғы дайындық деңгейі практикалық кейстермен дағдыны қаншалықты дәлелдейтініне байланысты.', 'There is already a base, but final readiness depends on how well the candidate can prove skills with practical cases.'),
            'next_steps': [pick_text(language, 'Усилить проектный опыт', 'Жобалық тәжірибені күшейту', 'Strengthen project experience'), pick_text(language, 'Перепройти интервью после практики', 'Тәжірибеден кейін сұхбатты қайта өту', 'Repeat the interview after practice')],
        }

    @staticmethod
    def _extract_skill_candidates(resume_text: str) -> List[str]:
        known_tokens = ['python', 'sql', 'excel', 'pandas', 'power bi', 'tableau', 'fastapi', 'django', 'react', 'typescript', 'javascript', 'docker', 'kubernetes', 'aws', 'figma', 'product', 'analytics', 'marketing', 'salesforce', 'linux', 'git']
        text = resume_text.lower()
        return [token for token in known_tokens if token in text]

    @staticmethod
    def _extract_experience_years(resume_text: str) -> int:
        matches = re.findall(r'(\d+)\s*(?:\+)?\s*(?:years|year|лет|года|жыл)', resume_text.lower())
        if not matches:
            return 0
        return max(int(value) for value in matches)
