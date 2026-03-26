from __future__ import annotations

import re
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.language import normalize_language, pick_text
from app.db.models import CareerTestSession
from app.db.models_analytics import MarketForecast, ProfessionCategory, ProfessionSkill
from app.db.models_skill import UserSkillProgress
from app.schemas.skill import TalentTreeResponse
from app.services.analytics_service import AnalyticsService, MARKET_CLUSTER_PROFILES
from app.services.career_service import CareerService

TOKEN_RE = re.compile(r"[a-zа-яёәғқңөұүһі0-9]+", re.IGNORECASE)

CLUSTER_KEYWORDS = {
    "technology": {"software", "developer", "backend", "frontend", "python", "code", "api", "devops", "it", "технолог", "программ"},
    "data": {"data", "analyst", "analytics", "sql", "statistics", "bi", "machine", "дерек", "талдау"},
    "business": {"business", "product", "marketing", "sales", "finance", "manager", "crm", "бизнес", "маркет", "қаржы"},
    "operations": {"operations", "logistics", "supply", "procurement", "erp", "логист", "операци"},
    "creative": {"design", "ux", "ui", "content", "brand", "visual", "дизайн", "контент"},
    "engineering": {"engineer", "civil", "mechanical", "electrical", "cad", "construction", "инженер", "құрылыс"},
    "health": {"doctor", "nurse", "clinical", "patient", "pharma", "medical", "меди", "дәрі"},
    "education": {"teacher", "education", "curriculum", "lesson", "оқыту", "мұғалім"},
    "social": {"psycholog", "hr", "people", "communication", "counsel", "эмпат", "психолог"},
    "law": {"law", "lawyer", "legal", "contract", "юрист", "заң"},
}

FOUNDATION_NODE_LIBRARY = [
    {
        "key": "logic",
        "title": {"ru": "Логика и структурное мышление", "kz": "Логика және құрылымды ойлау", "en": "Logic and structured thinking"},
        "description": {
            "ru": "Базовая способность разбирать задачи, видеть паттерны и принимать решения без хаоса.",
            "kz": "Мәселені бөлшектеу, үлгілерді көру және ретпен шешім қабылдау қабілеті.",
            "en": "The base ability to break down problems, spot patterns, and make clear decisions.",
        },
        "tags": ["core", "thinking"],
    },
    {
        "key": "communication",
        "title": {"ru": "Коммуникация и обратная связь", "kz": "Коммуникация және кері байланыс", "en": "Communication and feedback"},
        "description": {
            "ru": "Умение доносить мысли, спрашивать, уточнять и работать с людьми в учебе и проектах.",
            "kz": "Ойды жеткізу, сұрау, нақтылау және адамдармен бірге оқу мен жобада жұмыс істеу дағдысы.",
            "en": "The ability to express ideas, ask, clarify, and work with people in study and projects.",
        },
        "tags": ["soft", "team"],
    },
    {
        "key": "english-digital",
        "title": {"ru": "Английский и цифровая база", "kz": "Ағылшын және цифрлық база", "en": "English and digital basics"},
        "description": {
            "ru": "Основа для учебы, поиска информации, работы с AI-инструментами и международных материалов.",
            "kz": "Оқу, ақпарат іздеу, AI-құралдар және халықаралық материалдармен жұмыс істеуге негіз.",
            "en": "A base for study, research, AI tools, and international learning materials.",
        },
        "tags": ["english", "digital"],
    },
    {
        "key": "discipline",
        "title": {"ru": "Дисциплина и ритм обучения", "kz": "Тәртіп және оқу ырғағы", "en": "Discipline and learning rhythm"},
        "description": {
            "ru": "Регулярность, доведение задач до конца и накопление реальных результатов.",
            "kz": "Тұрақтылық, істі соңына дейін жеткізу және нақты нәтижені жинақтау.",
            "en": "Consistency, finishing work, and compounding real results over time.",
        },
        "tags": ["habits", "growth"],
    },
]

LAUNCH_NODE_LIBRARY = [
    {
        "key": "study-route",
        "title": {"ru": "Выбрать маршрут обучения", "kz": "Оқу маршрутын таңдау", "en": "Choose a study route"},
        "description": {
            "ru": "Сопоставить цели дерева с реальными вузами, программами, грантами и условиями поступления.",
            "kz": "Ағаштағы мақсатты нақты ЖОО, бағдарлама, грант және түсу шарттарымен сәйкестендіру.",
            "en": "Match the tree goals with real universities, programs, grants, and admission rules.",
        },
        "tags": ["education", "catalog"],
    },
    {
        "key": "portfolio",
        "title": {"ru": "Собрать доказательства прогресса", "kz": "Прогресті дәлелдейтін материал жинау", "en": "Collect proof of progress"},
        "description": {
            "ru": "Пока главным подтверждением служат тесты, но дальше сюда лягут проекты, сертификаты и ссылки.",
            "kz": "Қазір негізгі дәлел тесттер, бірақ кейін мұнда жобалар, сертификаттар және сілтемелер қосылады.",
            "en": "Tests are the first proof now, but later this grows into projects, certificates, and links.",
        },
        "tags": ["proof", "portfolio"],
    },
    {
        "key": "launch",
        "title": {"ru": "Выйти в практику и стажировки", "kz": "Практика мен стажировкаға шығу", "en": "Move into practice and internships"},
        "description": {
            "ru": "Последний переход от учебного трека к живым кейсам, интервью и первым профессиональным задачам.",
            "kz": "Оқу трегінен нақты кейстерге, сұхбатқа және алғашқы кәсіби міндеттерге көшу.",
            "en": "The final jump from study track to real cases, interviews, and first professional work.",
        },
        "tags": ["practice", "career"],
    },
]

STATUS_PROGRESS = {
    "verified": 100,
    "in_progress": 60,
    "available": 25,
    "recommended": 15,
    "goal": 12,
    "locked": 0,
}


class TalentTreeService:
    @classmethod
    async def get_personal_tree(
        cls,
        *,
        user_id: int,
        language: str | None,
        db: AsyncSession,
    ) -> TalentTreeResponse:
        language = normalize_language(language)
        await AnalyticsService.ensure_dataset(db)

        sessions = await cls._load_completed_sessions(user_id, db)
        guide_context = await cls._build_guide_context(sessions, language, db)
        validator_context = cls._build_validator_context(sessions)
        professions = await cls._load_catalog_professions(db)
        matched_professions = await cls._resolve_target_professions(
            guide_context=guide_context,
            validator_context=validator_context,
            professions=professions,
            db=db,
        )

        profession_ids = [item["profession"].id for item in matched_professions]
        progress_map = await cls._load_progress_map(user_id, db)
        market_map = await cls._load_market_map(profession_ids, db)
        skill_map = await cls._load_profession_skill_map(profession_ids, db)

        target_professions = cls._serialize_target_professions(
            matched_professions=matched_professions,
            skill_map=skill_map,
            market_map=market_map,
        )
        profile = cls._build_profile(
            guide_context=guide_context,
            validator_context=validator_context,
            target_professions=target_professions,
            language=language,
        )
        proof_methods = cls._build_proof_methods(language)
        nodes, edges, stages = cls._build_tree(
            guide_context=guide_context,
            validator_context=validator_context,
            target_professions=target_professions,
            progress_map=progress_map,
            language=language,
        )
        next_actions = cls._build_next_actions(
            guide_context=guide_context,
            validator_context=validator_context,
            target_professions=target_professions,
            language=language,
        )
        source_notes = cls._build_source_notes(
            guide_context=guide_context,
            validator_context=validator_context,
            catalog_count=len(professions),
            language=language,
        )
        overview = cls._build_overview(
            nodes=nodes,
            catalog_count=len(professions),
            completed_tests=int(bool(guide_context.get("session"))) + int(bool(validator_context["sessions"])),
            recommended_professions=len(target_professions),
        )

        return TalentTreeResponse(
            overview=overview,
            profile=profile,
            stages=stages,
            target_professions=target_professions,
            proof_methods=proof_methods,
            nodes=nodes,
            edges=edges,
            next_actions=next_actions,
            source_notes=source_notes,
        )

    @classmethod
    async def _load_completed_sessions(cls, user_id: int, db: AsyncSession) -> list[CareerTestSession]:
        result = await db.execute(
            select(CareerTestSession)
            .where(CareerTestSession.user_id == user_id)
            .where(CareerTestSession.is_completed.is_(True))
            .order_by(CareerTestSession.created_at.desc(), CareerTestSession.id.desc())
        )
        return result.scalars().all()

    @classmethod
    async def _build_guide_context(
        cls,
        sessions: list[CareerTestSession],
        language: str,
        db: AsyncSession,
    ) -> dict[str, Any]:
        for session in sessions:
            payload = session.result_json or {}
            if cls._is_validator_session(payload):
                continue
            if not payload.get("profile") and not payload.get("suggested_professions"):
                continue

            hydrated = dict(payload)
            if not hydrated.get("suggested_professions"):
                answers = await CareerService._load_answers(session.id, db)
                fallback = CareerService._heuristic_analysis(
                    payload.get("profile") or {},
                    answers,
                    normalize_language(payload.get("language") or language),
                )
                hydrated["analysis"] = fallback.get("analysis")
                hydrated["profile_summary"] = fallback.get("profile_summary") or {}
                hydrated["suggested_professions"] = fallback.get("professions") or []

            return {
                "session": session,
                "analysis": hydrated.get("analysis"),
                "profile": payload.get("profile") or {},
                "profile_summary": hydrated.get("profile_summary") or {},
                "suggested_professions": hydrated.get("suggested_professions") or [],
            }

        return {
            "session": None,
            "analysis": None,
            "profile": {},
            "profile_summary": {},
            "suggested_professions": [],
        }

    @classmethod
    def _build_validator_context(cls, sessions: list[CareerTestSession]) -> dict[str, Any]:
        validator_sessions = []
        verified_skill_names: list[str] = []
        profession_names: list[str] = []
        best_readiness = 0
        overall_feedback = None

        for session in sessions:
            payload = session.result_json or {}
            if not cls._is_validator_session(payload):
                continue
            validator_sessions.append(session)
            if payload.get("target_profession"):
                profession_names.append(str(payload["target_profession"]))

            verdict = payload.get("final_verdict") or {}
            best_readiness = max(best_readiness, int(verdict.get("readiness_score") or 0))
            overall_feedback = overall_feedback or verdict.get("overall_feedback")
            for skill in verdict.get("verified_skills", []):
                name = skill.get("name") or skill.get("skill_name")
                if name:
                    verified_skill_names.append(str(name))

        return {
            "sessions": validator_sessions,
            "profession_names": profession_names,
            "verified_skills": {cls._normalize_text(name) for name in verified_skill_names if name},
            "best_readiness": best_readiness,
            "overall_feedback": overall_feedback,
        }

    @classmethod
    async def _load_catalog_professions(cls, db: AsyncSession) -> list[ProfessionCategory]:
        result = await db.execute(
            select(ProfessionCategory)
            .where(ProfessionCategory.is_active.is_(True))
            .order_by(ProfessionCategory.name_ru.asc())
        )
        return result.scalars().all()

    @classmethod
    async def _resolve_target_professions(
        cls,
        *,
        guide_context: dict[str, Any],
        validator_context: dict[str, Any],
        professions: list[ProfessionCategory],
        db: AsyncSession,
    ) -> list[dict[str, Any]]:
        signals = cls._build_profession_signals(guide_context, validator_context)
        if not signals:
            return await cls._fallback_professions(professions, db)

        candidate_scores: dict[int, float] = defaultdict(float)
        candidate_reasons: dict[int, list[str]] = defaultdict(list)
        candidate_sources: dict[int, set[str]] = defaultdict(set)

        for signal in signals:
            scored_professions = []
            for profession in professions:
                score = cls._score_profession_match(signal, profession)
                if score > 15:
                    scored_professions.append((score, profession))
            scored_professions.sort(key=lambda item: item[0], reverse=True)

            for score, profession in scored_professions[:4]:
                candidate_scores[profession.id] += score
                if signal["reason"]:
                    candidate_reasons[profession.id].append(signal["reason"])
                candidate_sources[profession.id].add(signal["source"])

        if not candidate_scores:
            return await cls._fallback_professions(professions, db)

        selected = []
        max_score = max(candidate_scores.values()) or 1.0
        by_id = {profession.id: profession for profession in professions}

        for profession_id, raw_score in sorted(candidate_scores.items(), key=lambda item: item[1], reverse=True)[:5]:
            normalized_score = min(99, max(58, int(58 + (raw_score / max_score) * 40)))
            selected.append(
                {
                    "profession": by_id[profession_id],
                    "fit_score": normalized_score,
                    "reasons": cls._dedupe_preserve(candidate_reasons[profession_id])[:3],
                    "source": "+".join(sorted(candidate_sources[profession_id])) or "heuristic",
                }
            )

        return selected

    @classmethod
    def _build_profession_signals(
        cls,
        guide_context: dict[str, Any],
        validator_context: dict[str, Any],
    ) -> list[dict[str, Any]]:
        signals: list[dict[str, Any]] = []

        for profession in guide_context.get("suggested_professions") or []:
            name = str(profession.get("name") or "").strip()
            if not name:
                continue
            keywords = [str(item).strip() for item in profession.get("keywords") or [] if str(item).strip()]
            reason = str(profession.get("reason") or "").strip()
            signals.append(
                {
                    "name": name,
                    "keywords": keywords,
                    "source": "career_guide",
                    "reason": reason,
                    "cluster_hint": cls._infer_cluster(name, keywords),
                }
            )

        for profession_name in validator_context.get("profession_names") or []:
            signals.append(
                {
                    "name": profession_name,
                    "keywords": list(validator_context.get("verified_skills") or []),
                    "source": "career_validator",
                    "reason": None,
                    "cluster_hint": cls._infer_cluster(profession_name, validator_context.get("verified_skills") or []),
                }
            )

        return signals

    @classmethod
    def _score_profession_match(cls, signal: dict[str, Any], profession: ProfessionCategory) -> float:
        signal_name = cls._normalize_text(signal["name"])
        signal_tokens = cls._tokenize(signal["name"])
        keyword_tokens = set()
        for keyword in signal.get("keywords") or []:
            keyword_tokens.update(cls._tokenize(str(keyword)))

        profession_texts = [
            profession.name,
            profession.name_ru,
            profession.name_kz,
            profession.name_en,
            profession.search_query,
            profession.slug,
            profession.market_cluster,
        ]
        profession_texts = [cls._normalize_text(text) for text in profession_texts if text]
        profession_tokens = set()
        for text in profession_texts:
            profession_tokens.update(cls._tokenize(text))

        best_ratio = max((SequenceMatcher(None, signal_name, text).ratio() for text in profession_texts), default=0.0)
        overlap = len((signal_tokens | keyword_tokens) & profession_tokens)
        substring_bonus = 16 if any(signal_name and signal_name in text for text in profession_texts) else 0
        cluster_bonus = 12 if signal.get("cluster_hint") and signal["cluster_hint"] == profession.market_cluster else 0

        return best_ratio * 70 + overlap * 9 + substring_bonus + cluster_bonus

    @classmethod
    async def _fallback_professions(cls, professions: list[ProfessionCategory], db: AsyncSession) -> list[dict[str, Any]]:
        result = await db.execute(
            select(MarketForecast)
            .where(MarketForecast.city_id.is_(None))
            .order_by(MarketForecast.snapshot_date.desc(), MarketForecast.vacancies_count.desc())
        )
        rows = result.scalars().all()
        latest_rows: dict[int, MarketForecast] = {}
        for row in rows:
            latest_rows.setdefault(row.profession_id, row)

        by_id = {profession.id: profession for profession in professions}
        selected: list[dict[str, Any]] = []
        used_clusters: set[str] = set()
        for row in sorted(latest_rows.values(), key=lambda item: (item.vacancies_count or 0, item.demand_index or 0), reverse=True):
            profession = by_id.get(row.profession_id)
            if not profession:
                continue
            if profession.market_cluster in used_clusters and len(selected) < 3:
                continue
            used_clusters.add(profession.market_cluster)
            selected.append(
                {
                    "profession": profession,
                    "fit_score": 60,
                    "reasons": [],
                    "source": "market_fallback",
                }
            )
            if len(selected) == 5:
                break

        return selected or [
            {
                "profession": profession,
                "fit_score": 55,
                "reasons": [],
                "source": "catalog_fallback",
            }
            for profession in professions[:5]
        ]

    @classmethod
    async def _load_progress_map(cls, user_id: int, db: AsyncSession) -> dict[str, UserSkillProgress]:
        result = await db.execute(
            select(UserSkillProgress)
            .options(selectinload(UserSkillProgress.skill))
            .where(UserSkillProgress.user_id == user_id)
        )
        rows = result.scalars().all()
        progress_map: dict[str, UserSkillProgress] = {}
        for row in rows:
            if row.skill and row.skill.name:
                progress_map[cls._normalize_text(row.skill.name)] = row
        return progress_map

    @classmethod
    async def _load_market_map(cls, profession_ids: list[int], db: AsyncSession) -> dict[int, MarketForecast]:
        if not profession_ids:
            return {}
        result = await db.execute(
            select(MarketForecast)
            .where(MarketForecast.city_id.is_(None))
            .where(MarketForecast.profession_id.in_(profession_ids))
            .order_by(MarketForecast.snapshot_date.desc())
        )
        rows = result.scalars().all()
        market_map: dict[int, MarketForecast] = {}
        for row in rows:
            market_map.setdefault(row.profession_id, row)
        return market_map

    @classmethod
    async def _load_profession_skill_map(cls, profession_ids: list[int], db: AsyncSession) -> dict[int, list[str]]:
        if not profession_ids:
            return {}

        result = await db.execute(
            select(ProfessionSkill)
            .where(ProfessionSkill.city_id.is_(None))
            .where(ProfessionSkill.profession_id.in_(profession_ids))
            .order_by(ProfessionSkill.snapshot_date.desc(), ProfessionSkill.mention_percentage.desc(), ProfessionSkill.skill_name.asc())
        )
        rows = result.scalars().all()
        skill_map: dict[int, list[str]] = {}
        snapshot_map: dict[int, Any] = {}

        for row in rows:
            snapshot = snapshot_map.get(row.profession_id)
            if snapshot is None:
                snapshot_map[row.profession_id] = row.snapshot_date
                snapshot = row.snapshot_date
            if snapshot != row.snapshot_date:
                continue
            skill_map.setdefault(row.profession_id, [])
            if row.skill_name not in skill_map[row.profession_id]:
                skill_map[row.profession_id].append(row.skill_name)

        return skill_map

    @classmethod
    def _serialize_target_professions(
        cls,
        *,
        matched_professions: list[dict[str, Any]],
        skill_map: dict[int, list[str]],
        market_map: dict[int, MarketForecast],
    ) -> list[dict[str, Any]]:
        all_skills = Counter(
            cls._normalize_text(skill)
            for skills in skill_map.values()
            for skill in skills
            if skill
        )
        target_professions = []
        for item in matched_professions:
            profession = item["profession"]
            profession_skills = skill_map.get(profession.id) or list(MARKET_CLUSTER_PROFILES.get(profession.market_cluster or "", {}).get("skills", []))[:6]
            shared_skills = [skill for skill in profession_skills if all_skills[cls._normalize_text(skill)] > 1][:3]
            unique_skills = [skill for skill in profession_skills if all_skills[cls._normalize_text(skill)] <= 1][:3]
            market = market_map.get(profession.id)

            target_professions.append(
                {
                    "profession_id": profession.id,
                    "slug": profession.slug,
                    "name": profession.name_ru or profession.name or profession.name_en,
                    "name_ru": profession.name_ru,
                    "name_kz": profession.name_kz,
                    "name_en": profession.name_en,
                    "source": item["source"],
                    "fit_score": item["fit_score"],
                    "market_cluster": profession.market_cluster,
                    "demand_index": round(float(market.demand_index), 1) if market and market.demand_index is not None else None,
                    "average_salary": int(market.average_salary) if market and market.average_salary is not None else None,
                    "shared_skills": shared_skills,
                    "unique_skills": unique_skills,
                    "reasons": item["reasons"][:2],
                }
            )

        return target_professions

    @classmethod
    def _build_profile(
        cls,
        *,
        guide_context: dict[str, Any],
        validator_context: dict[str, Any],
        target_professions: list[dict[str, Any]],
        language: str,
    ) -> dict[str, Any]:
        profile_summary = guide_context.get("profile_summary") or {}
        dominant_traits = list(profile_summary.get("dominant_traits") or [])
        motivators = list(profile_summary.get("motivators") or [])
        watchouts = list(profile_summary.get("watchouts") or [])

        summary = guide_context.get("analysis")
        if not summary:
            target_names = ", ".join(item["name"] for item in target_professions[:3]) or pick_text(language, "пока без выбранной цели", "әзірге нақты мақсатсыз", "without a chosen goal yet")
            summary = pick_text(
                language,
                f"Древо строится персонально под ваш профиль и текущие сигналы тестов. Сейчас наиболее вероятные направления: {target_names}.",
                f"Ағаш сіздің профиліңіз бен тест сигналдарыңызға жеке құрылады. Қазір ықтимал бағыттар: {target_names}.",
                f"The tree is personalized around your profile and current test signals. The strongest directions right now are {target_names}.",
            )

        if validator_context.get("best_readiness") and not watchouts:
            watchouts.append(
                pick_text(
                    language,
                    "Проверьте, какие навыки пока подтверждены только частично, и переведите их в реальные кейсы.",
                    "Әлі жартылай ғана расталған дағдыларды тексеріп, оларды нақты кейстерге айналдырыңыз.",
                    "Check which skills are only partially confirmed and turn them into real casework.",
                )
            )

        return {
            "summary": summary,
            "dominant_traits": dominant_traits[:6],
            "motivators": motivators[:6],
            "watchouts": watchouts[:4],
        }

    @classmethod
    def _build_proof_methods(cls, language: str) -> list[dict[str, Any]]:
        return [
            {
                "code": "test_result",
                "label": pick_text(language, "Тесты платформы", "Платформа тесттері", "Platform tests"),
                "description": pick_text(language, "Текущий основной способ подтверждения прогресса в первом запуске.", "Алғашқы іске қосуда прогресті растаудың негізгі тәсілі.", "The primary proof method in the first release."),
                "enabled": True,
                "default_for_now": True,
                "requires_review": False,
            },
            {
                "code": "project_link",
                "label": pick_text(language, "Ссылка на проект", "Жоба сілтемесі", "Project link"),
                "description": pick_text(language, "Подготовлено под будущую загрузку GitHub, Behance, Kaggle и других ссылок.", "Болашақта GitHub, Behance, Kaggle және өзге сілтемелерді қосуға дайын.", "Prepared for future GitHub, Behance, Kaggle, and other project links."),
                "enabled": False,
                "default_for_now": False,
                "requires_review": True,
            },
            {
                "code": "certificate",
                "label": pick_text(language, "Сертификат", "Сертификат", "Certificate"),
                "description": pick_text(language, "Архитектура уже допускает подтверждение внешними сертификатами.", "Архитектура сыртқы сертификатпен растауды қазірдің өзінде қолдайды.", "The architecture already supports verification through external certificates."),
                "enabled": False,
                "default_for_now": False,
                "requires_review": True,
            },
            {
                "code": "mentor_review",
                "label": pick_text(language, "Проверка наставником", "Ментор тексеруі", "Mentor review"),
                "description": pick_text(language, "Позже можно будет подтвердить узлы вручную через преподавателя, наставника или работодателя.", "Кейін түйіндерді мұғалім, ментор немесе жұмыс беруші арқылы қолмен растауға болады.", "Later the nodes can be manually verified by a teacher, mentor, or employer."),
                "enabled": False,
                "default_for_now": False,
                "requires_review": True,
            },
        ]
