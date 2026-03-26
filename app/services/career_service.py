import json
import re
from collections import Counter
from typing import Any

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.language import language_instruction, normalize_language, pick_text
from app.db.models import CareerTestAnswer, CareerTestSession, Program, University
from app.services.ai_service import AIComponents

STOP_WORDS = {
    'и', 'в', 'во', 'на', 'с', 'со', 'по', 'для', 'что', 'как', 'это', 'или', 'но',
    'а', 'я', 'мы', 'они', 'мне', 'меня', 'мои', 'моя', 'мой', 'бы', 'когда', 'где',
    'очень', 'просто', 'могу', 'хочу', 'хотел', 'хотела', 'работа', 'работать',
    'учеба', 'учиться', 'нравится', 'интересно', 'который', 'которая', 'которые',
    'және', 'үшін', 'мен', 'бұл', 'тағы', 'өте', 'with', 'that', 'this', 'from',
    'have', 'want', 'work', 'study', 'very', 'just', 'your', 'about', 'into',
}

CAREER_TEXT = {
    'ru': {
        'seed_questions': [
            'Какие школьные предметы, темы или типы задач дают вам ощущение, что вы сильнее большинства?',
            'Когда вы действительно вовлечены в дело, что вы обычно делаете: анализируете, создаете, организуете, помогаете людям или исследуете?',
            'Какой формат работы вам ближе: спокойная глубокая концентрация, командная динамика, публичное общение или практическая работа руками?',
            'Какие ограничения или пожелания важно учитывать при выборе профессии: город, доход, международная карьера, стабильность, творчество?',
            'Какой результат работы для вас по-настоящему ценен: влияние на людей, технологический продукт, деньги, статус, научный вклад или свобода?',
        ],
        'follow_ups': [
            'Вы упомянули {focus}. Что в этом для вас важнее: глубина экспертизы, скорость результата, влияние на людей или свобода решений?',
            'Если выбирать между высоким доходом, интересными задачами и устойчивым графиком, как вы бы расставили приоритеты и почему?',
            'В каких ситуациях вы чувствуете себя сильнее: когда нужно придумать новое решение, объяснить сложное другим, довести процесс до системы или быстро действовать под давлением?',
            'Какую среду вы бы выбрали на старте карьеры: крупная структура, быстрорастущая компания, исследовательская среда или собственный проект?',
            'Какие навыки вы готовы развивать долго и системно, даже если поначалу это трудно?',
        ],
        'interests_hint': ' Можете опираться и на ваши интересы: {items}.',
        'values_hint': ' Среди ваших ориентиров уже звучат: {items}.',
        'analysis_intro': 'Профиль показывает сочетание интереса к следующим темам: {traits}. Ключевые мотиваторы: {motivators}. Лучше выбирать трек, где можно проверить гипотезу через реальные проекты, а не только через абстрактную теорию.',
        'watchout_env': 'важно учесть среду: {value}',
        'fallback_analysis': 'Анализ получился эвристическим, но уже видно направление развития и критерии выбора.',
        'reason_template': 'Подходит, потому что в ответах прослеживаются темы "{cluster}", а также интерес к задачам, связанным с {keywords}.',
    },
    'kz': {
        'seed_questions': [
            'Қай пәндер, тақырыптар немесе тапсырма түрлері сізге басқалардан мықтырақ екеніңізді сездіреді?',
            'Іске шын берілгенде сіз көбіне не істейсіз: талдайсыз ба, жасайсыз ба, ұйымдастырасыз ба, адамдарға көмектесесіз бе, әлде зерттейсіз бе?',
            'Сізге қандай жұмыс форматы жақын: терең жеке назар, команда ырғағы, көпшілікпен байланыс па, әлде қолмен істейтін практикалық жұмыс па?',
            'Мамандық таңдағанда қандай шектеулер мен тілектер маңызды: қала, табыс, халықаралық бағыт, тұрақтылық, шығармашылық?',
            'Жұмыс нәтижесінен сіз үшін не шын мәнінде құнды: адамдарға әсер ету, технологиялық өнім, ақша, мәртебе, ғылыми үлес немесе еркіндік?',
        ],
        'follow_ups': [
            '{focus} туралы айттыңыз. Мұнда сіз үшін не маңыздырақ: терең сараптама ма, жылдам нәтиже ме, адамдарға әсер ме, әлде шешім еркіндігі ме?',
            'Жоғары табыс, қызық міндеттер және тұрақты график арасында таңдау керек болса, басымдықты қалай қояр едіңіз және неге?',
            'Қай жағдайда өзіңізді мықтырақ сезінесіз: жаңа шешім ойлап табу, күрделіні түсіндіру, процесті жүйеге келтіру немесе қысымда жылдам әрекет ету?',
            'Мансап басында қай ортаны таңдар едіңіз: ірі құрылым, жылдам өсетін компания, зерттеу ортасы немесе өз жобаңыз?',
            'Бастапқыда қиын болса да, қай дағдыларды ұзақ және жүйелі дамытуға дайынсыз?',
        ],
        'interests_hint': ' Мына қызығушылықтарыңызға да сүйене аласыз: {items}.',
        'values_hint': ' Бағдарларыңыздың ішінде мыналар бар: {items}.',
        'analysis_intro': 'Профиль мына тақырыптарға қызығушылықты көрсетеді: {traits}. Негізгі мотиваторлар: {motivators}. Нақты жобалар арқылы тексерілетін траекторияны таңдаған дұрыс, тек теориямен шектелмеген жөн.',
        'watchout_env': 'ортаны ескеру маңызды: {value}',
        'fallback_analysis': 'Бұл эвристикалық талдау, бірақ даму бағыты мен таңдау критерийлері қазірдің өзінде көрініп тұр.',
        'reason_template': 'Сәйкес келеді, себебі жауаптарда "{cluster}" тақырыптары және {keywords} бағытындағы міндеттерге қызығушылық байқалады.',
    },
    'en': {
        'seed_questions': [
            'Which school subjects, topics, or task types make you feel stronger than most people around you?',
            'When you are genuinely engaged, what do you usually do: analyze, create, organize, help people, or investigate?',
            'What work format fits you better: deep solo focus, team dynamics, public communication, or hands-on practice?',
            'What constraints or preferences matter in your career choice: city, income, international path, stability, creativity?',
            'What kind of work outcome matters to you most: impact on people, a technology product, money, status, research contribution, or freedom?',
        ],
        'follow_ups': [
            'You mentioned {focus}. What matters more there for you: depth of expertise, speed of results, impact on people, or freedom of decisions?',
            'If you had to choose between high income, interesting problems, and a stable schedule, how would you rank them and why?',
            'In which situations do you feel stronger: inventing a new solution, explaining complex things, systematizing a process, or acting quickly under pressure?',
            'Which environment would you choose at the start of your career: a large structure, a fast-growing company, a research setting, or your own project?',
            'Which skills are you ready to build patiently and systematically even if they are difficult at first?',
        ],
        'interests_hint': ' You can also lean on these interests: {items}.',
        'values_hint': ' Some of your values already sound like this: {items}.',
        'analysis_intro': 'The profile shows a combination of interest in these themes: {traits}. Core motivators: {motivators}. The stronger path is one you can test through real projects rather than abstract theory alone.',
        'watchout_env': 'important environment factor: {value}',
        'fallback_analysis': 'This is a heuristic analysis, but it already shows a realistic direction and selection criteria.',
        'reason_template': 'This fits because your answers consistently point to "{cluster}" themes and interest in tasks connected with {keywords}.',
    },
}

CAREER_CLUSTERS = [
    {
        'slug': 'technology',
        'title': {'ru': 'IT и разработка', 'kz': 'IT және әзірлеу', 'en': 'Technology and software'},
        'keywords': ['программ', 'код', 'python', 'данные', 'data', 'algorithm', 'алгоритм', 'технолог', 'software', 'digital'],
        'professions': [
            {'name': 'Software Engineer', 'keywords': ['software engineering', 'programming', 'computer science']},
            {'name': 'Data Analyst', 'keywords': ['data analytics', 'statistics', 'business intelligence']},
            {'name': 'Product Manager', 'keywords': ['product management', 'digital products', 'strategy']},
        ],
        'next_steps': {
            'ru': ['Усилить математику и логику', 'Сделать 1-2 проектных кейса', 'Собрать портфолио'],
            'kz': ['Математика мен логиканы күшейту', '1-2 жобалық кейс жасау', 'Портфолио жинау'],
            'en': ['Strengthen math and logic', 'Build 1-2 project cases', 'Assemble a portfolio'],
        },
    },
    {
        'slug': 'business',
        'title': {'ru': 'Бизнес и управление', 'kz': 'Бизнес және басқару', 'en': 'Business and management'},
        'keywords': ['бизнес', 'продаж', 'управлен', 'marketing', 'market', 'финанс', 'finance', 'strategy'],
        'professions': [
            {'name': 'Business Analyst', 'keywords': ['business analysis', 'management', 'finance']},
            {'name': 'Marketing Strategist', 'keywords': ['marketing', 'branding', 'growth']},
            {'name': 'Entrepreneurship Specialist', 'keywords': ['entrepreneurship', 'startup', 'business development']},
        ],
        'next_steps': {
            'ru': ['Развивать коммуникацию и переговоры', 'Собирать кейсы проектов', 'Изучить основы финансов'],
            'kz': ['Коммуникация мен келіссөзді дамыту', 'Жоба кейстерін жинау', 'Қаржы негіздерін оқу'],
            'en': ['Develop communication and negotiation', 'Collect project cases', 'Study finance fundamentals'],
        },
    },
    {
        'slug': 'creative',
        'title': {'ru': 'Креативные индустрии', 'kz': 'Креатив индустриялар', 'en': 'Creative industries'},
        'keywords': ['дизайн', 'контент', 'креатив', 'визуал', 'media', 'brand', 'ux', 'design'],
        'professions': [
            {'name': 'UX/UI Designer', 'keywords': ['ux ui', 'product design', 'interface design']},
            {'name': 'Content Producer', 'keywords': ['media', 'content strategy', 'communications']},
            {'name': 'Brand Designer', 'keywords': ['branding', 'graphic design', 'visual communication']},
        ],
        'next_steps': {
            'ru': ['Собрать визуальное портфолио', 'Работать с брифами и референсами', 'Тренировать презентацию идей'],
            'kz': ['Визуалды портфолио жинау', 'Бриф пен референспен жұмыс істеу', 'Идеяны ұсынуды жаттықтыру'],
            'en': ['Build a visual portfolio', 'Work with briefs and references', 'Practice presenting ideas'],
        },
    },
    {
        'slug': 'health',
        'title': {'ru': 'Медицина и бионауки', 'kz': 'Медицина және биоғылымдар', 'en': 'Health and biosciences'},
        'keywords': ['биолог', 'химия', 'медици', 'здоров', 'biology', 'chemistry', 'health', 'patient'],
        'professions': [
            {'name': 'Doctor', 'keywords': ['medicine', 'clinical practice', 'health sciences']},
            {'name': 'Clinical Research Specialist', 'keywords': ['clinical research', 'biomedicine', 'lab diagnostics']},
            {'name': 'Public Health Analyst', 'keywords': ['public health', 'epidemiology', 'health policy']},
        ],
        'next_steps': {
            'ru': ['Поддерживать сильную базу по химии и биологии', 'Изучить реальные медицинские треки', 'Сверить мотивацию с высокой нагрузкой'],
            'kz': ['Химия мен биология базасын күшейту', 'Нақты медициналық тректерді зерттеу', 'Мотивацияны жоғары жүктемемен салыстыру'],
            'en': ['Keep chemistry and biology strong', 'Study real medical pathways', 'Check motivation against the workload'],
        },
    },
    {
        'slug': 'social',
        'title': {'ru': 'Социальная сфера и коммуникации', 'kz': 'Әлеуметтік сала және коммуникация', 'en': 'Social impact and communication'},
        'keywords': ['люд', 'помога', 'общени', 'психолог', 'education', 'people', 'communication', 'team'],
        'professions': [
            {'name': 'Psychologist', 'keywords': ['psychology', 'behavioral science', 'counseling']},
            {'name': 'HR Specialist', 'keywords': ['human resources', 'people operations', 'organizational behavior']},
            {'name': 'Education Program Lead', 'keywords': ['education', 'pedagogy', 'instructional design']},
        ],
        'next_steps': {
            'ru': ['Развивать эмпатию и фасилитацию', 'Искать практики общения с людьми', 'Пробовать роли с живой обратной связью'],
            'kz': ['Эмпатия мен фасилитацияны дамыту', 'Адамдармен жұмыс тәжірибесін іздеу', 'Тікелей кері байланысы бар рөлдерді сынап көру'],
            'en': ['Develop empathy and facilitation', 'Look for people-facing practice', 'Try roles with live feedback'],
        },
    },
    {
        'slug': 'engineering',
        'title': {'ru': 'Инженерия и производство', 'kz': 'Инженерия және өндіріс', 'en': 'Engineering and production'},
        'keywords': ['инженер', 'механ', 'физик', 'энергет', 'строит', 'engineering', 'systems', 'mechanic'],
        'professions': [
            {'name': 'Mechanical Engineer', 'keywords': ['mechanics', 'engineering', 'manufacturing']},
            {'name': 'Civil Engineer', 'keywords': ['construction', 'infrastructure', 'civil engineering']},
            {'name': 'Energy Systems Engineer', 'keywords': ['energy systems', 'electrical engineering', 'industrial engineering']},
        ],
        'next_steps': {
            'ru': ['Усилить физику и прикладную математику', 'Делать практические расчеты и прототипы', 'Изучить отрасли работодателей'],
            'kz': ['Физика мен қолданбалы математиканы күшейту', 'Практикалық есептер мен прототиптер жасау', 'Саладағы жұмыс берушілерді зерттеу'],
            'en': ['Strengthen physics and applied math', 'Do practical calculations and prototypes', 'Study employer sectors'],
        },
    },
]


class CareerService:
    @staticmethod
    async def start_test(
        user_id: int | None,
        difficulty: str,
        count: int,
        profile: dict[str, Any] | None,
        language: str,
        db: AsyncSession,
    ):
        language = normalize_language(language)
        profile_data = CareerService._normalize_profile(profile)
        questions = CareerService._build_seed_questions(profile_data, count, language)

        session = CareerTestSession(
            user_id=user_id,
            difficulty=difficulty,
            total_questions=count,
            current_step=1,
            result_json={
                'profile': profile_data,
                'questions': questions,
                'language': language,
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
        language = normalize_language(session_data.get('language'))
        profile = CareerService._normalize_profile(session_data.get('profile'))
        questions = list(session_data.get('questions') or CareerService._build_seed_questions(profile, session.total_questions, language))

        current_index = max(session.current_step - 1, 0)
        if current_index >= len(questions):
            questions.append(CareerService._fallback_follow_up(profile, [], current_index, language))

        current_question = questions[current_index]
        db.add(CareerTestAnswer(session_id=session.id, question_number=session.current_step, question_text=current_question, answer_text=answer_text))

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
            next_question = await CareerService._generate_next_question(session, profile, questions, answers, language)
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
        language: str,
    ) -> str:
        if settings.OPENAI_API_KEY:
            try:
                client = AIComponents.get_openai()
                history = '\n'.join(f'Q: {item.question_text}\nA: {item.answer_text}' for item in answers)
                prompt = f"""
You are a career guide for school and college applicants.
Generate one strong follow-up question that adapts to the candidate.
{language_instruction(language)}

Profile: {json.dumps(profile, ensure_ascii=False)}
Difficulty: {session.difficulty}
Questions already asked: {json.dumps(asked_questions, ensure_ascii=False)}
Interview history:
{history}

Requirements:
- clarify strengths, limits, motivation, or preferred work style;
- do not repeat previous questions;
- output a single line only.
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

        return CareerService._fallback_follow_up(profile, answers, len(asked_questions), language)

    @staticmethod
    async def _generate_results(session: CareerTestSession, db: AsyncSession):
        answers = await CareerService._load_answers(session.id, db)
        session_data = dict(session.result_json or {})
        profile = CareerService._normalize_profile(session_data.get('profile'))
        language = normalize_language(session_data.get('language'))
        ai_result = await CareerService._analyze_profile_with_ai(profile, answers, session.difficulty, language)
        result_data = ai_result or CareerService._heuristic_analysis(profile, answers, language)
        recommended_universities = await CareerService._find_recommended_universities(result_data['professions'], db)

        session_data.update({
            'analysis': result_data['analysis'],
            'profile_summary': result_data.get('profile_summary') or {},
            'suggested_professions': result_data['professions'],
            'recommended_universities': recommended_universities,
        })
        session.result_json = session_data
        await db.commit()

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
        language: str,
    ) -> dict[str, Any] | None:
        if not settings.OPENAI_API_KEY:
            return None

        try:
            client = AIComponents.get_openai()
            history = '\n'.join(f'Q: {item.question_text}\nA: {item.answer_text}' for item in answers)
            prompt = f"""
You are a strong career consultant. Do not average the person out; identify real patterns.
{language_instruction(language)}

Profile: {json.dumps(profile, ensure_ascii=False)}
Difficulty: {difficulty}
Interview history:
{history}

Return strict JSON in this structure:
{{
  "analysis": "...",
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

Return exactly 3 professions. Fit score must be 0-100.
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
                'analysis': parsed.get('analysis') or CAREER_TEXT[language]['fallback_analysis'],
                'professions': professions[:3],
                'profile_summary': parsed.get('profile_summary') or {},
            }
        except Exception:
            return None

    @staticmethod
    def _heuristic_analysis(profile: dict[str, Any], answers: list[CareerTestAnswer], language: str) -> dict[str, Any]:
        combined_text = ' '.join(filter(None, [
            ' '.join(profile.get('interests', [])),
            ' '.join(profile.get('strengths', [])),
            ' '.join(profile.get('work_values', [])),
            profile.get('preferred_environment') or '',
            profile.get('constraints') or '',
            profile.get('notes') or '',
            ' '.join(answer.answer_text for answer in answers),
        ])).lower()

        scored_clusters = []
        for cluster in CAREER_CLUSTERS:
            score = 0
            for keyword in cluster['keywords']:
                if keyword.lower() in combined_text:
                    score += 2
            for interest in profile.get('interests', []):
                if interest.lower() in combined_text:
                    score += 1
            scored_clusters.append((score, cluster))

        scored_clusters.sort(key=lambda item: item[0], reverse=True)
        top_clusters = [cluster for score, cluster in scored_clusters if score > 0][:3]
        if not top_clusters:
            top_clusters = [cluster for _, cluster in scored_clusters[:3]]

        dominant_traits = CareerService._extract_top_terms(combined_text, 5)
        motivators = profile.get('work_values') or dominant_traits[:3]
        watchouts = []
        if profile.get('constraints'):
            watchouts.append(profile['constraints'])
        if profile.get('preferred_environment'):
            watchouts.append(CAREER_TEXT[language]['watchout_env'].format(value=profile['preferred_environment']))

        professions = []
        for index, cluster in enumerate(top_clusters):
            profession = cluster['professions'][index % len(cluster['professions'])]
            professions.append({
                'name': profession['name'],
                'reason': CAREER_TEXT[language]['reason_template'].format(
                    cluster=cluster['title'][language],
                    keywords=', '.join(cluster['keywords'][:3]),
                ),
                'keywords': profession['keywords'],
                'fit_score': min(95, 62 + index * 7 + len(cluster['keywords'])),
                'next_steps': cluster['next_steps'][language],
            })

        analysis = CAREER_TEXT[language]['analysis_intro'].format(
            traits=', '.join(dominant_traits[:4]) or pick_text(language, 'самоопределению', 'өзін тануға', 'self-discovery'),
            motivators=', '.join(motivators[:3]) or pick_text(language, 'понятный карьерный рост', 'айқын мансап өсімі', 'clear career growth'),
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
                filters.append(Program.name_kz.ilike(pattern))
                filters.append(Program.name_en.ilike(pattern))
                filters.append(Program.description.ilike(pattern))

            stmt = select(University).join(Program).where(or_(*filters)).options(selectinload(University.programs)).limit(6)
            result = await db.execute(stmt)
            universities = list(dict.fromkeys(result.scalars().all()))
        else:
            stmt = select(University).options(selectinload(University.programs)).order_by(University.rating.desc()).limit(6)
            result = await db.execute(stmt)
            universities = result.scalars().all()

        return [{
            'id': university.id,
            'name_ru': university.name_ru,
            'name_kz': university.name_kz,
            'name_en': university.name_en,
            'city': university.city,
            'type': university.type.value if university.type else 'public',
            'rating': university.rating or 0,
            'logo_url': university.logo_url,
            'has_dormitory': university.has_dormitory or False,
            'programs_count': len(university.programs),
            'description': university.description,
        } for university in universities]

    @staticmethod
    async def _load_answers(session_id: int, db: AsyncSession) -> list[CareerTestAnswer]:
        result = await db.execute(select(CareerTestAnswer).where(CareerTestAnswer.session_id == session_id).order_by(CareerTestAnswer.question_number))
        return result.scalars().all()

    @staticmethod
    def _build_seed_questions(profile: dict[str, Any], count: int, language: str) -> list[str]:
        text = CAREER_TEXT[language]
        questions = []
        for index, template in enumerate(text['seed_questions'][:min(len(text['seed_questions']), count)]):
            question = template
            if index == 0 and profile.get('interests'):
                question += text['interests_hint'].format(items=', '.join(profile['interests'][:3]))
            if index == 4 and profile.get('work_values'):
                question += text['values_hint'].format(items=', '.join(profile['work_values'][:3]))
            questions.append(question)
        if not questions:
            questions.append(text['seed_questions'][0])
        return questions

    @staticmethod
    def _fallback_follow_up(profile: dict[str, Any], answers: list[CareerTestAnswer], question_index: int, language: str) -> str:
        answer_text = ' '.join(item.answer_text for item in answers)
        focus_terms = CareerService._extract_top_terms(answer_text, 3)
        focus = ', '.join(focus_terms[:2]) if focus_terms else pick_text(language, 'ваши последние ответы', 'соңғы жауаптарыңыз', 'your recent answers')
        template = CAREER_TEXT[language]['follow_ups'][question_index % len(CAREER_TEXT[language]['follow_ups'])]
        return template.format(focus=focus)

    @staticmethod
    def _extract_top_terms(text: str, limit: int) -> list[str]:
        words = re.findall(r'[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]{4,}', text.lower())
        filtered = [word for word in words if word not in STOP_WORDS]
        return [item for item, _ in Counter(filtered).most_common(limit)]

    @staticmethod
    def _normalize_profile(profile: dict[str, Any] | None) -> dict[str, Any]:
        profile = profile or {}
        return {
            'interests': CareerService._ensure_string_list(profile.get('interests')),
            'strengths': CareerService._ensure_string_list(profile.get('strengths')),
            'work_values': CareerService._ensure_string_list(profile.get('work_values')),
            'preferred_environment': (profile.get('preferred_environment') or '').strip() or None,
            'constraints': (profile.get('constraints') or '').strip() or None,
            'notes': (profile.get('notes') or '').strip() or None,
        }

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
