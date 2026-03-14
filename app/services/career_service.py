import json
import re
from collections import Counter
from typing import Any

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.db.models import CareerTestAnswer, CareerTestSession, Program, University
from app.services.ai_service import AIComponents

STOP_WORDS = {
    'и', 'в', 'во', 'на', 'с', 'со', 'по', 'для', 'что', 'как', 'это', 'или', 'но',
    'а', 'я', 'мы', 'они', 'мне', 'меня', 'мои', 'моя', 'мой', 'бы', 'когда', 'где',
    'очень', 'просто', 'могу', 'хочу', 'хотел', 'хотела', 'работа', 'работать',
    'учеба', 'учиться', 'нравится', 'интересно', 'который', 'которая', 'которые',
}

CAREER_CLUSTERS = [
    {
        'slug': 'technology',
        'title': 'IT и разработка',
        'keywords': ['программ', 'код', 'python', 'данные', 'алгоритм', 'математ', 'автоматиза', 'технолог'],
        'professions': [
            {'name': 'Software Engineer', 'keywords': ['программирование', 'разработка', 'computer science']},
            {'name': 'Data Analyst', 'keywords': ['аналитика данных', 'статистика', 'business intelligence']},
            {'name': 'Product Manager', 'keywords': ['product management', 'цифровые продукты', 'управление продуктом']},
        ],
        'next_steps': ['Усилить математику и логику', 'Сделать 1-2 проектных кейса', 'Собрать портфолио'],
    },
    {
        'slug': 'business',
        'title': 'Бизнес и управление',
        'keywords': ['бизнес', 'продаж', 'управлен', 'маркет', 'предприним', 'финанс', 'стратег'],
        'professions': [
            {'name': 'Business Analyst', 'keywords': ['бизнес-аналитика', 'менеджмент', 'финансы']},
            {'name': 'Marketing Strategist', 'keywords': ['маркетинг', 'бренд', 'digital marketing']},
            {'name': 'Entrepreneurship Specialist', 'keywords': ['предпринимательство', 'управление бизнесом', 'стартап']},
        ],
        'next_steps': ['Развивать коммуникацию и переговоры', 'Собирать кейсы проектов', 'Изучить основы финансов'],
    },
    {
        'slug': 'creative',
        'title': 'Креативные индустрии',
        'keywords': ['дизайн', 'рисовать', 'контент', 'креатив', 'визуал', 'медиа', 'сценар', 'бренд'],
        'professions': [
            {'name': 'UX/UI Designer', 'keywords': ['ux ui', 'дизайн интерфейсов', 'product design']},
            {'name': 'Content Producer', 'keywords': ['медиа', 'контент', 'коммуникации']},
            {'name': 'Brand Designer', 'keywords': ['брендинг', 'графический дизайн', 'визуальные коммуникации']},
        ],
        'next_steps': ['Собрать визуальное портфолио', 'Работать с референсами и брифами', 'Тренировать презентацию идей'],
    },
    {
        'slug': 'health',
        'title': 'Медицина и бионауки',
        'keywords': ['биолог', 'химия', 'медици', 'здоров', 'пациент', 'лаборатор', 'исследован'],
        'professions': [
            {'name': 'Doctor', 'keywords': ['медицина', 'лечебное дело', 'health sciences']},
            {'name': 'Clinical Research Specialist', 'keywords': ['биомедицина', 'клинические исследования', 'лабораторная диагностика']},
            {'name': 'Public Health Analyst', 'keywords': ['общественное здравоохранение', 'эпидемиология', 'health policy']},
        ],
        'next_steps': ['Поддерживать сильную базу по химии и биологии', 'Изучить реальные медицинские треки', 'Сверить мотивацию с высокой нагрузкой'],
    },
    {
        'slug': 'social',
        'title': 'Социальная сфера и коммуникации',
        'keywords': ['люд', 'помога', 'общени', 'психолог', 'обуч', 'настав', 'команда'],
        'professions': [
            {'name': 'Psychologist', 'keywords': ['психология', 'поведенческие науки', 'консультирование']},
            {'name': 'HR Specialist', 'keywords': ['hr', 'управление персоналом', 'organizational behavior']},
            {'name': 'Education Program Lead', 'keywords': ['образование', 'педагогика', 'instructional design']},
        ],
        'next_steps': ['Развивать эмпатию и фасилитацию', 'Искать практики общения с людьми', 'Пробовать роли с живой обратной связью'],
    },
    {
        'slug': 'engineering',
        'title': 'Инженерия и производство',
        'keywords': ['инженер', 'механ', 'физик', 'конструк', 'систем', 'энергет', 'строит', 'техник'],
        'professions': [
            {'name': 'Mechanical Engineer', 'keywords': ['механика', 'инженерия', 'машиностроение']},
            {'name': 'Civil Engineer', 'keywords': ['строительство', 'архитектурная инженерия', 'инфраструктура']},
            {'name': 'Energy Systems Engineer', 'keywords': ['энергетика', 'электроэнергетика', 'industrial engineering']},
        ],
        'next_steps': ['Усилить физику и прикладную математику', 'Делать практические расчеты и прототипы', 'Изучить отрасли работодателей'],
    },
]

SEED_QUESTION_TEMPLATES = [
    'Какие школьные предметы, темы или типы задач дают вам ощущение, что вы сильнее большинства?',
    'Когда вы действительно вовлечены в дело, что вы обычно делаете: анализируете, создаете, организуете, помогаете людям или исследуете?',
    'Какой формат работы вам ближе: спокойная глубокая концентрация, командная динамика, публичное общение или практическая работа руками?',
    'Какие ограничения или пожелания важно учитывать при выборе профессии: город, доход, международная карьера, стабильность, творчество?',
    'Какой результат работы для вас по-настоящему ценен: влияние на людей, технологический продукт, деньги, статус, научный вклад или свобода?',
]

FOLLOW_UP_TEMPLATES = [
    'Вы упомянули {focus}. Что в этом для вас важнее: глубина экспертизы, скорость результата, влияние на людей или свобода решений?',
    'Если выбирать между высоким доходом, интересными задачами и устойчивым графиком, как вы бы расставили приоритеты и почему?',
    'В каких ситуациях вы чувствуете себя сильнее: когда нужно придумать новое решение, объяснить сложное другим, довести процесс до системы или быстро действовать под давлением?',
    'Какую среду вы бы выбрали на старте карьеры: крупная структура, быстрорастущая компания, исследовательская среда или собственный проект?',
    'Какие навыки вы готовы развивать долго и системно, даже если поначалу это трудно?',
]


class CareerService:
    @staticmethod
    async def start_test(
        user_id: int | None,
        difficulty: str,
        count: int,
        profile: dict[str, Any] | None,
        db: AsyncSession,
    ):
        profile_data = CareerService._normalize_profile(profile)
        questions = CareerService._build_seed_questions(profile_data, count)

        session = CareerTestSession(
            user_id=user_id,
            difficulty=difficulty,
            total_questions=count,
            current_step=1,
            result_json={
                'profile': profile_data,
                'questions': questions,
            },
        )
        db.add(session)
        await db.commit()
        await db.refresh(session)

        return {
            'session_id': session.id,
            'current_step': 1,
            'total_steps': count,
            'question': questions[0],
            'is_finished': False,
        }

    @staticmethod
    async def process_answer(session_id: int, answer_text: str, db: AsyncSession):
        session = await db.get(CareerTestSession, session_id)
        if not session or session.is_completed:
            return None

        session_data = dict(session.result_json or {})
        profile = CareerService._normalize_profile(session_data.get('profile'))
        questions = list(session_data.get('questions') or CareerService._build_seed_questions(profile, session.total_questions))

        current_index = max(session.current_step - 1, 0)
        if current_index >= len(questions):
            questions.append(CareerService._fallback_follow_up(profile, [], current_index))

        current_question = questions[current_index]
        db.add(
            CareerTestAnswer(
                session_id=session.id,
                question_number=session.current_step,
                question_text=current_question,
                answer_text=answer_text,
            )
        )

        session.current_step += 1
        session_data['questions'] = questions
        session.result_json = session_data
        await db.commit()

        if session.current_step > session.total_questions:
            session.is_completed = True
            await db.commit()
            return await CareerService._generate_results(session, db)

        answers = await CareerService._load_answers(session.id, db)
        next_index = session.current_step - 1
        if next_index >= len(questions):
            next_question = await CareerService._generate_next_question(session, profile, questions, answers)
            questions.append(next_question)
            session_data['questions'] = questions
            session.result_json = session_data
            await db.commit()

        return {
            'session_id': session.id,
            'current_step': session.current_step,
            'total_steps': session.total_questions,
            'question': questions[next_index],
            'is_finished': False,
        }

    @staticmethod
    async def _generate_next_question(
        session: CareerTestSession,
        profile: dict[str, Any],
        asked_questions: list[str],
        answers: list[CareerTestAnswer],
    ) -> str:
        if settings.OPENAI_API_KEY:
            try:
                client = AIComponents.get_openai()
                history = '\n'.join(
                    f'Q: {item.question_text}\nA: {item.answer_text}' for item in answers
                )
                prompt = f"""
Ты профориентолог. Сформулируй один следующий вопрос для школьника.

Профиль пользователя: {json.dumps(profile, ensure_ascii=False)}
Сложность: {session.difficulty}
Уже заданные вопросы: {json.dumps(asked_questions, ensure_ascii=False)}
История ответов:
{history}

Требования:
- вопрос должен уточнять сильные стороны, ограничения, мотивацию или формат работы;
- не повторяй уже заданные вопросы;
- ответ должен быть одной строкой без нумерации и без пояснений.
"""
                response = await client.chat.completions.create(
                    model=settings.OPENAI_MODEL,
                    messages=[{'role': 'user', 'content': prompt}],
                    temperature=0.7,
                )
                content = (response.choices[0].message.content or '').strip()
                if content:
                    return content
            except Exception:
                pass

        return CareerService._fallback_follow_up(profile, answers, len(asked_questions))

    @staticmethod
    async def _generate_results(session: CareerTestSession, db: AsyncSession):
        answers = await CareerService._load_answers(session.id, db)
        profile = CareerService._normalize_profile((session.result_json or {}).get('profile'))
        ai_result = await CareerService._analyze_profile_with_ai(profile, answers, session.difficulty)
        result_data = ai_result or CareerService._heuristic_analysis(profile, answers)
        recommended_universities = await CareerService._find_recommended_universities(result_data['professions'], db)

        return {
            'session_id': session.id,
            'is_finished': True,
            'analysis': result_data['analysis'],
            'suggested_professions': result_data['professions'],
            'recommended_universities': recommended_universities,
            'profile_summary': result_data.get('profile_summary'),
        }

    @staticmethod
    async def _analyze_profile_with_ai(
        profile: dict[str, Any],
        answers: list[CareerTestAnswer],
        difficulty: str,
    ) -> dict[str, Any] | None:
        if not settings.OPENAI_API_KEY:
            return None

        try:
            client = AIComponents.get_openai()
            history = '\n'.join(
                f'Q: {item.question_text}\nA: {item.answer_text}' for item in answers
            )
            prompt = f"""
Ты сильный карьерный консультант. Нужно не усреднять человека, а увидеть его реальные паттерны.

Профиль: {json.dumps(profile, ensure_ascii=False)}
Сложность анализа: {difficulty}
История интервью:
{history}

Верни JSON строго такой формы:
{{
  "analysis": "краткий, но конкретный анализ личности, сильных сторон и рисков выбора",
  "profile_summary": {{
    "dominant_traits": ["..."],
    "motivators": ["..."],
    "watchouts": ["..."]
  }},
  "professions": [
    {{
      "name": "...",
      "reason": "...",
      "keywords": ["...", "..."],
      "fit_score": 0,
      "next_steps": ["...", "..."]
    }}
  ]
}}

Нужно вернуть 3 профессии. Fit score в диапазоне 0-100. Ключевые слова должны подходить для поиска программ в вузах.
"""
            response = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[{'role': 'user', 'content': prompt}],
                response_format={'type': 'json_object'},
                temperature=0.4,
            )
            parsed = json.loads(response.choices[0].message.content)
            professions = parsed.get('professions') or []
            if not professions:
                return None
            return {
                'analysis': parsed.get('analysis') or 'AI analysis is unavailable.',
                'professions': professions[:3],
                'profile_summary': parsed.get('profile_summary') or {},
            }
        except Exception:
            return None

    @staticmethod
    def _heuristic_analysis(profile: dict[str, Any], answers: list[CareerTestAnswer]) -> dict[str, Any]:
        combined_text = ' '.join(
            filter(
                None,
                [
                    ' '.join(profile.get('interests', [])),
                    ' '.join(profile.get('strengths', [])),
                    ' '.join(profile.get('work_values', [])),
                    profile.get('preferred_environment') or '',
                    profile.get('constraints') or '',
                    profile.get('notes') or '',
                    ' '.join(answer.answer_text for answer in answers),
                ],
            )
        ).lower()

        scored_clusters = []
        for cluster in CAREER_CLUSTERS:
            score = 0
            for keyword in cluster['keywords']:
                if keyword in combined_text:
                    score += 2
            for interest in profile.get('interests', []):
                if interest.lower() in combined_text:
                    score += 1
            scored_clusters.append((score, cluster))

        scored_clusters.sort(key=lambda item: item[0], reverse=True)
        top_clusters = [cluster for score, cluster in scored_clusters if score > 0][:3]
        if not top_clusters:
            top_clusters = [cluster for _, cluster in scored_clusters[:3]]

        professions = []
        dominant_traits = CareerService._extract_top_terms(combined_text, 5)
        motivators = profile.get('work_values') or dominant_traits[:3]
        watchouts = []
        if profile.get('constraints'):
            watchouts.append(profile['constraints'])
        if profile.get('preferred_environment'):
            watchouts.append(f"важно учесть среду: {profile['preferred_environment']}")

        for index, cluster in enumerate(top_clusters):
            profession = cluster['professions'][index % len(cluster['professions'])]
            professions.append({
                'name': profession['name'],
                'reason': (
                    f"Подходит, потому что в ответах прослеживаются темы '{cluster['title']}', "
                    f"а также интерес к задачам, связанным с {', '.join(cluster['keywords'][:3])}."
                ),
                'keywords': profession['keywords'],
                'fit_score': min(95, 62 + index * 7 + len(cluster['keywords'])),
                'next_steps': cluster['next_steps'],
            })

        analysis = (
            'Профиль показывает сочетание интереса к следующим темам: '
            f"{', '.join(dominant_traits[:4]) or 'развитию и самоопределению'}. "
            f"Ключевые мотиваторы: {', '.join(motivators[:3]) or 'понятный карьерный рост'}. "
            'Лучше выбирать трек, где можно постепенно проверить гипотезу через реальные проекты, ' \
            'а не только через абстрактную теорию.'
        )

        return {
            'analysis': analysis,
            'profile_summary': {
                'dominant_traits': dominant_traits,
                'motivators': motivators,
                'watchouts': watchouts,
            },
            'professions': professions,
        }

    @staticmethod
    async def _find_recommended_universities(professions: list[dict[str, Any]], db: AsyncSession) -> list[dict[str, Any]]:
        all_keywords: list[str] = []
        for profession in professions:
            all_keywords.extend(profession.get('keywords') or [])

        if all_keywords:
            filters = []
            for keyword in all_keywords[:8]:
                pattern = f'%{keyword}%'
                filters.append(Program.name_ru.ilike(pattern))
                filters.append(Program.description.ilike(pattern))

            stmt = (
                select(University)
                .join(Program)
                .where(or_(*filters))
                .options(selectinload(University.programs))
                .limit(6)
            )
            result = await db.execute(stmt)
            universities = list(dict.fromkeys(result.scalars().all()))
        else:
            stmt = select(University).order_by(University.rating.desc()).limit(6)
            result = await db.execute(stmt)
            universities = result.scalars().all()

        items = []
        for university in universities:
            items.append({
                'id': university.id,
                'name_ru': university.name_ru,
                'city': university.city,
                'type': university.type.value if university.type else 'public',
                'rating': university.rating or 0,
                'logo_url': university.logo_url,
                'has_dormitory': university.has_dormitory or False,
                'programs_count': len(university.programs),
                'description': university.description,
            })
        return items

    @staticmethod
    async def _load_answers(session_id: int, db: AsyncSession) -> list[CareerTestAnswer]:
        result = await db.execute(
            select(CareerTestAnswer)
            .where(CareerTestAnswer.session_id == session_id)
            .order_by(CareerTestAnswer.question_number)
        )
        return result.scalars().all()

    @staticmethod
    def _build_seed_questions(profile: dict[str, Any], count: int) -> list[str]:
        questions = []
        for template in SEED_QUESTION_TEMPLATES[: min(len(SEED_QUESTION_TEMPLATES), count)]:
            questions.append(CareerService._personalize_question(template, profile))
        if not questions:
            questions.append(SEED_QUESTION_TEMPLATES[0])
        return questions

    @staticmethod
    def _personalize_question(template: str, profile: dict[str, Any]) -> str:
        interests = profile.get('interests') or []
        values = profile.get('work_values') or []
        if interests and 'предметы' in template:
            return f"{template} Можете опираться и на ваши интересы: {', '.join(interests[:3])}."
        if values and 'результат работы' in template:
            return f"{template} Например, среди ваших ориентиров уже звучат: {', '.join(values[:3])}."
        return template

    @staticmethod
    def _fallback_follow_up(profile: dict[str, Any], answers: list[CareerTestAnswer], question_index: int) -> str:
        answer_text = ' '.join(item.answer_text for item in answers)
        focus_terms = CareerService._extract_top_terms(answer_text, 3)
        focus = ', '.join(focus_terms[:2]) if focus_terms else 'ваши последние ответы'
        template = FOLLOW_UP_TEMPLATES[question_index % len(FOLLOW_UP_TEMPLATES)]
        return template.format(focus=focus)

    @staticmethod
    def _extract_top_terms(text: str, limit: int) -> list[str]:
        words = re.findall(r'[A-Za-zА-Яа-яЁё]{4,}', text.lower())
        filtered = [word for word in words if word not in STOP_WORDS]
        return [item for item, _ in Counter(filtered).most_common(limit)]

    @staticmethod
    def _normalize_profile(profile: dict[str, Any] | None) -> dict[str, Any]:
        profile = profile or {}
        normalized: dict[str, Any] = {
            'interests': CareerService._ensure_string_list(profile.get('interests')),
            'strengths': CareerService._ensure_string_list(profile.get('strengths')),
            'work_values': CareerService._ensure_string_list(profile.get('work_values')),
            'preferred_environment': (profile.get('preferred_environment') or '').strip() or None,
            'constraints': (profile.get('constraints') or '').strip() or None,
            'notes': (profile.get('notes') or '').strip() or None,
        }
        return normalized

    @staticmethod
    def _ensure_string_list(value: Any) -> list[str]:
        if value is None:
            return []
        if isinstance(value, str):
            parts = [item.strip() for item in re.split(r'[,;\n]', value)]
            return [item for item in parts if item]
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        return []
