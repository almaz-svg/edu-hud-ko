import json
import re
import uuid
import asyncio
from functools import partial
from typing import Any, Dict, List

import aiohttp
import chromadb
from chromadb.config import Settings as ChromaSettings
from openai import AsyncOpenAI
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.language import language_instruction, normalize_language, pick_text
from app.db.models import Dormitory, Grant, Program, University

CHROMA_PATH = './chroma_db'
EMBEDDING_MODEL = 'text-embedding-3-small'


class AIComponents:
    _openai_client = None
    _chroma_client = None
    _collection = None
    _cache_collection = None

    @classmethod
    def get_openai(cls):
        if cls._openai_client is None:
            cls._openai_client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        return cls._openai_client

    @classmethod
    def get_collection(cls):
        if cls._chroma_client is None:
            cls._chroma_client = chromadb.PersistentClient(path=CHROMA_PATH, settings=ChromaSettings())
            cls._collection = cls._chroma_client.get_or_create_collection(
                name='university_data',
                metadata={'hnsw:space': 'cosine'},
            )
        return cls._collection

    @classmethod
    def get_cache_collection(cls):
        if cls._chroma_client is None:
            # Initialize client if not initialized
            cls.get_collection()
        if cls._cache_collection is None:
            cls._cache_collection = cls._chroma_client.get_or_create_collection(
                name='semantic_cache',
                metadata={'hnsw:space': 'cosine'},
            )
        return cls._cache_collection


class AIService:
    @staticmethod
    async def _web_search(query: str) -> str:
        try:
            async with aiohttp.ClientSession() as session:
                url = f'https://html.duckduckgo.com/html/?q={query}+kazakhstan+university'
                async with session.get(url, timeout=5) as response:
                    if response.status == 200:
                        return (await response.text())[:500]
        except Exception as exc:
            print(f'Web search error: {exc}')
        return ''

    @staticmethod
    def _clean_json_response(text: str) -> Dict:
        text = text.strip()
        if text.startswith('```'):
            text = text.split('\n', 1)[-1].rsplit('\n', 1)[0]
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            return {'error': 'Failed to parse JSON', 'raw': text}

    @staticmethod
    async def _get_embedding(text: str) -> List[float]:
        client = AIComponents.get_openai()
        response = await client.embeddings.create(input=[text.replace('\n', ' ')], model=EMBEDDING_MODEL)
        return response.data[0].embedding

    @staticmethod
    async def _get_embeddings_batch(texts: List[str]) -> List[List[float]]:
        client = AIComponents.get_openai()
        response = await client.embeddings.create(input=[text.replace('\n', ' ') for text in texts], model=EMBEDDING_MODEL)
        return [item.embedding for item in response.data]

    @staticmethod
    async def sync_database_to_vector_db(db: AsyncSession):
        collection = AIComponents.get_collection()

        unis = (await db.execute(select(University))).scalars().all()
        progs = (await db.execute(select(Program))).scalars().all()
        grants = (await db.execute(select(Grant))).scalars().all()
        dorms = (await db.execute(select(Dormitory))).scalars().all()

        ids: list[str] = []
        documents: list[str] = []
        metadatas: list[dict[str, Any]] = []

        for uni in unis:
            text = (
                f'University: {uni.name_ru}. '
                f'City: {uni.city}. '
                f'Rating: {uni.rating}/5. '
                f'Type: {uni.type}. '
                f'Founded: {uni.founded_year}. '
                f'Students: {uni.total_students}. '
                f'Description: {uni.description or ""}. '
                f'Mission: {uni.mission or ""}. '
                f'Dormitory: {"Yes" if uni.has_dormitory else "No"}. '
                f'Employment: {uni.employment_rate}%. '
                f'Address: {uni.address or ""}. '
                f'Website: {uni.website or ""}'
            )
            ids.append(f'uni_{uni.id}')
            documents.append(text)
            metadatas.append({'type': 'university', 'db_id': uni.id, 'city': uni.city, 'name': uni.name_ru})

        for prog in progs:
            text = (
                f'Program: {prog.name_ru}. '
                f'Degree: {prog.degree}. '
                f'Price: {prog.price} KZT per year. '
                f'Duration: {prog.duration} years. '
                f'Language: {prog.language or "kazakh/russian"}. '
                f'Min score: {prog.min_score}. '
                f'Code: {prog.code or ""}. '
                f'Description: {prog.description or ""}'
            )
            ids.append(f'prog_{prog.id}')
            documents.append(text)
            metadatas.append({'type': 'program', 'db_id': prog.id, 'uni_id': prog.university_id, 'degree': str(prog.degree)})

        for grant in grants:
            text = (
                f'Grant: {grant.name}. '
                f'Type: {grant.type}. '
                f'Description: {grant.description or ""}. '
                f'Available for applicants: {"Yes" if grant.available_for_applicants else "No"}. '
                f'Minimum score: {grant.min_score_for_grant or "not specified"}'
            )
            ids.append(f'grant_{grant.id}')
            documents.append(text)
            metadatas.append({'type': 'grant', 'db_id': grant.id, 'uni_id': grant.university_id})

        for dorm in dorms:
            text = (
                f'Dormitory: {dorm.name}. '
                f'Address: {dorm.address or ""}. '
                f'Capacity: {dorm.capacity}. '
                f'Price: {dorm.price_per_month} KZT per month. '
                f'WiFi: {"Yes" if dorm.has_wifi else "No"}. '
                f'Description: {dorm.description or ""}'
            )
            ids.append(f'dorm_{dorm.id}')
            documents.append(text)
            metadatas.append({'type': 'dormitory', 'db_id': dorm.id, 'uni_id': dorm.university_id})

        if not documents:
            return {'status': 'empty', 'message': 'Нет данных для синхронизации'}

        try:
            AIComponents._chroma_client.delete_collection('university_data')
            AIComponents._collection = AIComponents._chroma_client.create_collection(
                'university_data',
                metadata={'hnsw:space': 'cosine'},
            )
            collection = AIComponents._collection
        except Exception:
            pass

        batch_size = 100
        total_processed = 0
        for index in range(0, len(documents), batch_size):
            batch_docs = documents[index:index + batch_size]
            batch_ids = ids[index:index + batch_size]
            batch_meta = metadatas[index:index + batch_size]
            embeddings = await AIService._get_embeddings_batch(batch_docs)
            loop = asyncio.get_running_loop()
            func_add = partial(collection.add, ids=batch_ids, embeddings=embeddings, documents=batch_docs, metadatas=batch_meta)
            await loop.run_in_executor(None, func_add)
            total_processed += len(batch_docs)

        return {
            'status': 'success',
            'count': total_processed,
            'universities': len(unis),
            'programs': len(progs),
            'grants': len(grants),
            'dormitories': len(dorms),
        }

    @staticmethod
    def _source_label(meta: dict[str, Any], language: str) -> str:
        if meta.get('type') == 'university':
            return pick_text(language, f'Университет ID: {meta["db_id"]}', f'Оқу орны ID: {meta["db_id"]}', f'University ID: {meta["db_id"]}')
        if meta.get('type') == 'program':
            return pick_text(language, f'Программа ID: {meta["db_id"]}', f'Бағдарлама ID: {meta["db_id"]}', f'Program ID: {meta["db_id"]}')
        if meta.get('type') == 'grant':
            return pick_text(language, f'Грант ID: {meta["db_id"]}', f'Грант ID: {meta["db_id"]}', f'Grant ID: {meta["db_id"]}')
        if meta.get('type') == 'dormitory':
            return pick_text(language, f'Общежитие ID: {meta["db_id"]}', f'Жатақхана ID: {meta["db_id"]}', f'Dormitory ID: {meta["db_id"]}')
        return str(meta.get('db_id'))

    @staticmethod
    def _chat_fallback(question: str, context: str, language: str, used_web_search: bool, metadatas: list[dict[str, Any]]) -> dict[str, Any]:
        language = normalize_language(language)
        snippet = context[:500] if context else pick_text(
            language,
            'В базе пока не нашлось точного контекста по этому вопросу.',
            'Дерекқордан бұл сұраққа дәл контекст табылмады.',
            'No precise context was found in the database for this question.',
        )
        answer = pick_text(
            language,
            f'Краткий ответ по запросу "{question}":\n{snippet}',
            f'"{question}" сұрағы бойынша қысқа жауап:\n{snippet}',
            f'Short answer for "{question}":\n{snippet}',
        )
        return {
            'answer': answer,
            'sources': [AIService._source_label(meta, language) for meta in metadatas[:3]],
            'used_web_search': used_web_search,
        }

    @staticmethod
    def _extract_search_tokens(text: str) -> list[str]:
        stop_words = {
            'как', 'что', 'для', 'или', 'при', 'это', 'где', 'есть', 'мне', 'нужно', 'можно',
            'about', 'with', 'what', 'when', 'where', 'which', 'from', 'that', 'this',
            'және', 'үшін', 'қалай', 'қайда', 'қандай', 'бар', 'маған', 'керек',
        }
        tokens = re.findall(r"[0-9A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]{3,}", text.lower())
        result: list[str] = []
        seen: set[str] = set()
        for token in tokens:
            if token in stop_words or token in seen:
                continue
            seen.add(token)
            result.append(token)
        return result[:6]

    @staticmethod
    def _make_search_conditions(patterns: list[str], columns: list[Any]) -> list[Any]:
        conditions: list[Any] = []
        for pattern in patterns:
            for column in columns:
                conditions.append(column.ilike(pattern))
        return conditions

    @staticmethod
    async def _build_keyword_context(question: str, db: AsyncSession) -> tuple[str, list[dict[str, Any]]]:
        tokens = AIService._extract_search_tokens(question)
        if not tokens:
            return '', []

        patterns = [f'%{token}%' for token in tokens]
        context_parts: list[str] = []
        sources: list[dict[str, Any]] = []
        seen_sources: set[tuple[str, int]] = set()

        university_conditions = AIService._make_search_conditions(
            patterns,
            [University.name_ru, University.full_name, University.city, University.description, University.mission],
        )
        if university_conditions:
            universities = (
                await db.execute(
                    select(University)
                    .where(or_(*university_conditions))
                    .order_by(University.rating.desc(), University.id.desc())
                    .limit(3)
                )
            ).scalars().all()
            for university in universities:
                context_parts.append(
                    f'University: {university.name_ru}. City: {university.city}. '
                    f'Rating: {university.rating or 0}/5. Students: {university.total_students or "n/a"}. '
                    f'Dormitory: {"yes" if university.has_dormitory else "no"}. '
                    f'Description: {(university.description or university.mission or "")[:260]}'
                )
                source_key = ('university', university.id)
                if source_key not in seen_sources:
                    sources.append({'type': 'university', 'db_id': university.id})
                    seen_sources.add(source_key)

        program_conditions = AIService._make_search_conditions(
            patterns,
            [Program.name_ru, Program.code, Program.description, University.name_ru, University.city],
        )
        if program_conditions:
            programs = (
                await db.execute(
                    select(Program, University)
                    .join(University, Program.university_id == University.id)
                    .where(or_(*program_conditions))
                    .order_by(University.rating.desc(), Program.id.desc())
                    .limit(3)
                )
            ).all()
            for program, university in programs:
                degree = getattr(program.degree, 'value', program.degree) or 'n/a'
                context_parts.append(
                    f'Program: {program.name_ru}. University: {university.name_ru}. '
                    f'Degree: {degree}. Price: {program.price or "n/a"} KZT/year. '
                    f'Min score: {program.min_score or "n/a"}. Description: {(program.description or "")[:220]}'
                )
                source_key = ('program', program.id)
                if source_key not in seen_sources:
                    sources.append({'type': 'program', 'db_id': program.id})
                    seen_sources.add(source_key)

        grant_conditions = AIService._make_search_conditions(
            patterns,
            [Grant.name, Grant.type, Grant.description, University.name_ru, University.city],
        )
        if grant_conditions:
            grants = (
                await db.execute(
                    select(Grant, University)
                    .join(University, Grant.university_id == University.id)
                    .where(or_(*grant_conditions))
                    .order_by(Grant.id.desc())
                    .limit(2)
                )
            ).all()
            for grant, university in grants:
                context_parts.append(
                    f'Grant: {grant.name}. University: {university.name_ru}. '
                    f'Type: {grant.type}. Minimum score: {grant.min_score_for_grant or "n/a"}. '
                    f'Description: {(grant.description or "")[:220]}'
                )
                source_key = ('grant', grant.id)
                if source_key not in seen_sources:
                    sources.append({'type': 'grant', 'db_id': grant.id})
                    seen_sources.add(source_key)

        dormitory_conditions = AIService._make_search_conditions(
            patterns,
            [Dormitory.name, Dormitory.address, Dormitory.description, University.name_ru, University.city],
        )
        if dormitory_conditions:
            dormitories = (
                await db.execute(
                    select(Dormitory, University)
                    .join(University, Dormitory.university_id == University.id)
                    .where(or_(*dormitory_conditions))
                    .order_by(Dormitory.id.desc())
                    .limit(2)
                )
            ).all()
            for dormitory, university in dormitories:
                context_parts.append(
                    f'Dormitory: {dormitory.name}. University: {university.name_ru}. '
                    f'Address: {dormitory.address or "n/a"}. Price per month: {dormitory.price_per_month or "n/a"} KZT. '
                    f'WiFi: {"yes" if dormitory.has_wifi else "no"}. Description: {(dormitory.description or "")[:220]}'
                )
                source_key = ('dormitory', dormitory.id)
                if source_key not in seen_sources:
                    sources.append({'type': 'dormitory', 'db_id': dormitory.id})
                    seen_sources.add(source_key)

        return '\n\n'.join(context_parts), sources[:5]

    @staticmethod
    async def chat_rag(question: str, db: AsyncSession, language: str = 'ru'):
        language = normalize_language(language)
        collection = AIComponents.get_collection()
        cache_collection = AIComponents.get_cache_collection()
        results = {'documents': [[]], 'metadatas': [[]]}
        openai_available = bool(settings.OPENAI_API_KEY)
        query_vec = None

        if openai_available:
            try:
                query_vec = await AIService._get_embedding(question)
                
                # Semantic Cache check
                try:
                    loop = asyncio.get_running_loop()
                    func_cache_query = partial(cache_collection.query, query_embeddings=[query_vec], n_results=1)
                    cache_results = await loop.run_in_executor(None, func_cache_query)
                    if cache_results and cache_results.get('distances') and cache_results['distances'][0]:
                        distance = cache_results['distances'][0][0]
                        if distance < 0.05: # High similarity threshold
                            meta = cache_results['metadatas'][0][0]
                            return {
                                'answer': meta.get('answer', ''),
                                'sources': json.loads(meta.get('sources', '[]')),
                                'used_web_search': meta.get('used_web_search', False),
                                'cached': True
                            }
                except Exception as cache_err:
                    print(f'Semantic cache read error: {cache_err}')
                    
                func_query = partial(collection.query, query_embeddings=[query_vec], n_results=5)
                results = await loop.run_in_executor(None, func_query)
            except Exception as exc:
                openai_available = False
                print(f'AI chat embedding fallback triggered: {exc}')

        documents = results.get('documents') or [[]]
        metadatas = results.get('metadatas') or [[]]
        context_from_db = '\n\n'.join(documents[0]) if documents and documents[0] else ''
        fallback_sources = metadatas[0] if metadatas else []

        if len(context_from_db) < 200:
            keyword_context, keyword_sources = await AIService._build_keyword_context(question, db)
            if keyword_context:
                context_from_db = '\n\n'.join(part for part in [context_from_db, keyword_context] if part).strip()
            if keyword_sources:
                fallback_sources = keyword_sources

        web_context = ''
        if len(context_from_db) < 200:
            web_context = await AIService._web_search(question)
            if web_context:
                web_context = f'\n\nWeb context:\n{web_context}'

        full_context = context_from_db + web_context
        used_web_search = bool(web_context)

        if not openai_available:
            fallback_res = AIService._chat_fallback(question, full_context, language, used_web_search, fallback_sources)
            fallback_res['cached'] = False
            return fallback_res

        client = AIComponents.get_openai()
        system_msg = (
            'You are the EduHub Ecosystem assistant for universities and colleges in Kazakhstan. '
            'Answer only from the provided context. If you rely on extra web context, say so briefly. '
            f'{language_instruction(language)} Be specific and concise.'
        )
        user_msg = f'Context:\n{full_context}\n\nQuestion: {question}'
        try:
            response = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[
                    {'role': 'system', 'content': system_msg},
                    {'role': 'user', 'content': user_msg},
                ],
                temperature=0.4,
            )
            answer_text = response.choices[0].message.content
            sources = [AIService._source_label(meta, language) for meta in ((metadatas[0] if metadatas else []) or fallback_sources)[:3]]
            
            # Save to semantic cache
            if query_vec:
                try:
                    loop = asyncio.get_running_loop()
                    func_add = partial(
                        cache_collection.add,
                        ids=[str(uuid.uuid4())],
                        embeddings=[query_vec],
                        documents=[question],
                        metadatas=[{
                            'answer': answer_text,
                            'sources': json.dumps(sources),
                            'used_web_search': used_web_search
                        }]
                    )
                    await loop.run_in_executor(None, func_add)
                except Exception as cache_exc:
                    print(f'Semantic cache save error: {cache_exc}')

            return {
                'answer': answer_text,
                'sources': sources,
                'used_web_search': used_web_search,
                'cached': False
            }
        except Exception as exc:
            print(f'AI chat completion fallback triggered: {exc}')
            fallback_res = AIService._chat_fallback(question, full_context, language, used_web_search, fallback_sources)
            fallback_res['cached'] = False
            return fallback_res

    @staticmethod
    def _recommendation_fallback(user_prefs: dict[str, Any], uni_details: list[dict[str, Any]], language: str) -> dict[str, Any]:
        recommendations = []
        for index, university in enumerate(uni_details[:3]):
            reason = pick_text(
                language,
                f'Подходит по сочетанию города, стоимости и доступных программ. Интересы: {user_prefs.get("interests", "не указаны")}.',
                f'Қала, оқу құны және қолжетімді бағдарламалар бойынша сәйкес келеді. Қызығушылықтар: {user_prefs.get("interests", "көрсетілмеген")}.',
                f'Fits your city, tuition, and available programs. Interests: {user_prefs.get("interests", "not specified")}.',
            )
            recommendations.append({
                'university_id': university['id'],
                'match_score': max(70, 92 - index * 7),
                'reason': reason,
                'pros': [
                    pick_text(language, 'Есть подходящие программы', 'Сәйкес бағдарламалар бар', 'Relevant programs are available'),
                    pick_text(language, 'Можно использовать как основной вариант', 'Негізгі нұсқа ретінде қарастыруға болады', 'Can be treated as a primary option'),
                ],
                'cons': [
                    pick_text(language, 'Нужно проверить детали программы вручную', 'Бағдарлама бөлшектерін қолмен тексеру керек', 'Program details still need manual verification'),
                ],
            })
        return {'recommendations': recommendations}

    @staticmethod
    async def get_recommendations(user_prefs: dict, db: AsyncSession):
        language = normalize_language(user_prefs.get('language'))
        stmt = select(University)

        if user_prefs.get('city'):
            stmt = stmt.where(University.city.ilike(f"%{user_prefs['city']}%"))
        if user_prefs.get('has_dormitory'):
            stmt = stmt.where(University.has_dormitory == True)

        stmt = stmt.order_by(University.rating.desc()).limit(15)
        candidates = (await db.execute(stmt)).scalars().all()
        if not candidates:
            return {
                'recommendations': [],
                'message': pick_text(
                    language,
                    'Не найдено учреждений по заданным критериям',
                    'Көрсетілген критерийлер бойынша мекемелер табылмады',
                    'No institutions matched the selected criteria',
                ),
            }

        uni_details: list[dict[str, Any]] = []
        for uni in candidates:
            prog_query = select(Program).where(Program.university_id == uni.id)
            if user_prefs.get('budget'):
                prog_query = prog_query.where(Program.price <= user_prefs['budget'])
            progs = (await db.execute(prog_query)).scalars().all()
            grants_count = await db.scalar(select(func.count(Grant.id)).where(Grant.university_id == uni.id))
            uni_details.append({
                'id': uni.id,
                'name': uni.name_ru,
                'city': uni.city,
                'rating': uni.rating,
                'type': str(uni.type),
                'students': uni.total_students,
                'programs_available': len(progs),
                'avg_price': sum(p.price for p in progs if p.price) / len(progs) if progs else 0,
                'min_price': min((p.price for p in progs if p.price), default=0),
                'grants': grants_count,
                'employment_rate': uni.employment_rate,
                'has_dormitory': uni.has_dormitory,
                'description': (uni.description or '')[:200],
            })

        if not settings.OPENAI_API_KEY:
            return AIService._recommendation_fallback(user_prefs, uni_details, language)

        client = AIComponents.get_openai()
        candidates_text = '\n\n'.join([
            f"ID {item['id']}: {item['name']}\n"
            f"- City: {item['city']}\n"
            f"- Rating: {item['rating']}/5\n"
            f"- Programs: {item['programs_available']}\n"
            f"- Minimum price: {item['min_price']} KZT/year\n"
            f"- Grants: {item['grants']}\n"
            f"- Employment: {item['employment_rate']}%\n"
            f"- Dormitory: {'Yes' if item['has_dormitory'] else 'No'}"
            for item in uni_details
        ])
        system_msg = (
            'You are an expert on admission to universities and colleges in Kazakhstan. '
            'Choose the best 3 options for the student and return strict JSON. '
            f'{language_instruction(language)} '
            'Format: {"recommendations": [{"university_id": 1, "match_score": 95, "reason": "...", "pros": ["..."], "cons": ["..."]}]}'
        )
        user_msg = (
            f"Student profile:\n"
            f"- ENT score: {user_prefs.get('score', 'not specified')}\n"
            f"- Budget: {user_prefs.get('budget', 'not specified')} KZT/year\n"
            f"- Interests: {user_prefs.get('interests', 'not specified')}\n"
            f"- City: {user_prefs.get('city', 'any')}\n\n"
            f"Available institutions:\n{candidates_text}"
        )
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{'role': 'system', 'content': system_msg}, {'role': 'user', 'content': user_msg}],
            temperature=0.3,
            response_format={'type': 'json_object'},
        )
        return AIService._clean_json_response(response.choices[0].message.content)

    @staticmethod
    def _compare_fallback(comparison_data: list[dict[str, Any]], language: str) -> dict[str, Any]:
        sorted_items = sorted(comparison_data, key=lambda item: (item.get('rating') or 0, item.get('programs') or 0), reverse=True)
        if not sorted_items:
            return {'comparison': pick_text(language, 'Нет данных для сравнения', 'Салыстыруға дерек жоқ', 'No data to compare'), 'data': comparison_data}
        winner = sorted_items[0]
        comparison = pick_text(
            language,
            f"Лидирует {winner['name']} за счет рейтинга, программ и общей насыщенности профиля.",
            f"{winner['name']} рейтинг, бағдарламалар және жалпы профиль бойынша алда тұр.",
            f"{winner['name']} leads on rating, breadth of programs, and overall profile depth.",
        )
        return {'comparison': comparison, 'data': comparison_data}

    @staticmethod
    async def compare_universities(uni_ids: List[int], db: AsyncSession, language: str = 'ru'):
        language = normalize_language(language)
        stmt = select(University).where(University.id.in_(uni_ids))
        unis = (await db.execute(stmt)).scalars().all()
        if len(unis) != len(uni_ids):
            return {'error': pick_text(language, 'Некоторые учреждения не найдены', 'Кейбір мекемелер табылмады', 'Some institutions were not found')}

        comparison_data = []
        for uni in unis:
            progs_count = await db.scalar(select(func.count(Program.id)).where(Program.university_id == uni.id))
            avg_price = await db.scalar(select(func.avg(Program.price)).where(Program.university_id == uni.id, Program.price.isnot(None))) or 0
            grants_count = await db.scalar(select(func.count(Grant.id)).where(Grant.university_id == uni.id))
            comparison_data.append({
                'id': uni.id,
                'name': uni.name_ru,
                'city': uni.city,
                'type': str(uni.type),
                'rating': uni.rating,
                'founded': uni.founded_year,
                'students': uni.total_students,
                'teachers': uni.total_teachers,
                'programs': progs_count,
                'avg_price': int(avg_price),
                'grants': grants_count,
                'employment': uni.employment_rate,
                'dormitory': uni.has_dormitory,
                'campus_area': uni.campus_area,
                'description': uni.description,
            })

        if not settings.OPENAI_API_KEY:
            return AIService._compare_fallback(comparison_data, language)

        client = AIComponents.get_openai()
        data_text = '\n\n'.join([
            f"{item['name']}:\n"
            f"- Rating: {item['rating']}/5\n"
            f"- Students: {item['students']}\n"
            f"- Programs: {item['programs']}\n"
            f"- Average price: {item['avg_price']} KZT\n"
            f"- Grants: {item['grants']}\n"
            f"- Employment: {item['employment']}%\n"
            f"- Dormitory: {'Yes' if item['dormitory'] else 'No'}"
            for item in comparison_data
        ])
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {
                    'role': 'system',
                    'content': (
                        'Compare the institutions across core criteria and clearly indicate strengths, trade-offs, and who wins by category. '
                        f'{language_instruction(language)}'
                    ),
                },
                {'role': 'user', 'content': data_text},
            ],
            temperature=0.3,
        )
        return {'comparison': response.choices[0].message.content, 'data': comparison_data}

    @staticmethod
    async def parse_unstructured_text(text: str):
        if not settings.OPENAI_API_KEY:
            return {
                'name': None,
                'city': None,
                'founded_year': None,
                'description': text[:400],
                'programs': [],
                'contacts': None,
            }

        client = AIComponents.get_openai()
        system_msg = (
            'Extract structure from the text and return JSON with keys: '
            'name, city, founded_year, description, programs, contacts. Use null when data is missing.'
        )
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{'role': 'system', 'content': system_msg}, {'role': 'user', 'content': text[:4000]}],
            temperature=0.0,
            response_format={'type': 'json_object'},
        )
        return AIService._clean_json_response(response.choices[0].message.content)

    @staticmethod
    async def extract_university_statistics(text: str) -> dict[str, Any]:
        """
        Использует LLM для извлечения статистики университета из сырого текста сайта.
        """
        if not settings.OPENAI_API_KEY:
            print("⚠️ OPENAI_API_KEY не найден. AI Extraction пропущен.")
            return {}

        client = AIComponents.get_openai()
        
        # Строгий системный промпт, указывающий формат ключей (совпадает с моделями БД)
        system_msg = (
            'You are an expert data extractor parsing university websites in Kazakhstan. '
            'Extract the following statistical information from the text and return strict JSON. '
            'Keys MUST be exactly: "total_students" (int), "international_students" (int), '
            '"total_teachers" (int), "doctors_count" (int), "phd_count" (int), '
            '"employment_rate" (float, percentage), "campus_area" (float, hectares), "buildings_count" (int). '
            'If a specific data point is missing or unclear, use null. Do not invent data.'
        )
        
        try:
            response = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[
                    {'role': 'system', 'content': system_msg},
                    {'role': 'user', 'content': text[:6000]} # Берем первые 6000 символов (самое важное обычно там)
                ],
                temperature=0.0, # 0.0 для максимальной фактической точности, без креатива
                response_format={'type': 'json_object'},
            )
            return AIService._clean_json_response(response.choices[0].message.content)
        except Exception as e:
            print(f"❌ AI Extraction Error: {e}")
            return {}
