from __future__ import annotations

import re
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.language import normalize_language, pick_text
from app.db.models import CareerTestAnswer, CareerTestSession
from app.db.models_analytics import MarketForecast, ProfessionCategory, ProfessionSkill
from app.db.models_skill import TalentTreeProgressStatus, TalentTreeProofType, UserSkillProgress, UserTalentTreeProgress
from app.schemas.skill import TalentTreeProgressResponse, TalentTreeProgressReviewRequest, TalentTreeProgressUpsertRequest, TalentTreeResponse
from app.services.analytics_service import AnalyticsService, MARKET_CLUSTER_PROFILES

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

CLUSTER_ROLE_SAMPLES = {
    "technology": ["Software Engineer", "Frontend Developer", "Backend Developer"],
    "data": ["Data Analyst", "Data Scientist", "Business Analyst"],
    "business": ["Product Manager", "Marketing Manager", "Sales Manager"],
    "operations": ["Logistics Specialist", "Supply Chain Manager", "Project Manager"],
    "creative": ["UX/UI Designer", "Graphic Designer", "Content Manager"],
    "engineering": ["Civil Engineer", "Mechanical Engineer", "Electrical Engineer"],
    "health": ["Doctor", "Nurse", "Laboratory Specialist"],
    "education": ["Teacher", "English Teacher", "Education Program Lead"],
    "social": ["Psychologist", "HR Manager", "Recruiter"],
    "law": ["Lawyer", "Compliance Specialist", "Legal Advisor"],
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
    "pending_review": 82,
    "rejected": 32,
    "available": 25,
    "recommended": 15,
    "goal": 12,
    "locked": 0,
}

REVIEW_PROOF_METHODS = {
    TalentTreeProofType.PROJECT_LINK.value,
    TalentTreeProofType.CERTIFICATE.value,
    TalentTreeProofType.MENTOR_REVIEW.value,
}

USER_EDITABLE_NODE_CATEGORIES = {
    "foundation",
    "shared_skill",
    "specialization_skill",
    "launch",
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
        tree_progress_map = await cls._load_tree_progress_map(user_id, db)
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
        cls._apply_saved_tree_progress(
            nodes=nodes,
            stages=stages,
            tree_progress_map=tree_progress_map,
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
    async def list_saved_progress(
        cls,
        *,
        user_id: int,
        db: AsyncSession,
    ) -> list[TalentTreeProgressResponse]:
        progress_map = await cls._load_tree_progress_map(user_id, db)
        return [cls._serialize_tree_progress_record(row) for row in progress_map.values()]

    @classmethod
    async def list_review_queue(
        cls,
        *,
        status: str | None,
        limit: int,
        db: AsyncSession,
    ) -> list[TalentTreeProgressResponse]:
        normalized_status = str(status or TalentTreeProgressStatus.PENDING_REVIEW.value).strip().lower()
        if normalized_status == "all":
            normalized_status = ""
        elif normalized_status not in {item.value for item in TalentTreeProgressStatus}:
            raise ValueError("Unsupported review queue status")

        stmt = (
            select(UserTalentTreeProgress)
            .options(
                selectinload(UserTalentTreeProgress.user),
                selectinload(UserTalentTreeProgress.verifier),
            )
            .order_by(
                UserTalentTreeProgress.submitted_at.desc(),
                UserTalentTreeProgress.updated_at.desc(),
                UserTalentTreeProgress.id.desc(),
            )
            .limit(limit)
        )
        if normalized_status:
            stmt = stmt.where(UserTalentTreeProgress.status == TalentTreeProgressStatus(normalized_status))

        result = await db.execute(stmt)
        return [cls._serialize_tree_progress_record(row) for row in result.scalars().all()]

    @classmethod
    async def save_node_progress(
        cls,
        *,
        user_id: int,
        payload: TalentTreeProgressUpsertRequest,
        db: AsyncSession,
    ) -> TalentTreeProgressResponse:
        language = normalize_language(payload.language)
        tree = await cls.get_personal_tree(user_id=user_id, language=language, db=db)
        node = next((item for item in tree.nodes if item.id == payload.node_id), None)
        if not node:
            raise ValueError("Node not found in the personalized talent tree")
        if node.category not in USER_EDITABLE_NODE_CATEGORIES:
            raise ValueError("This node is synced automatically and cannot be edited manually")

        result = await db.execute(
            select(UserTalentTreeProgress).where(
                UserTalentTreeProgress.user_id == user_id,
                UserTalentTreeProgress.node_id == payload.node_id,
            )
        )
        record = result.scalar_one_or_none()
        if not record:
            record = UserTalentTreeProgress(
                user_id=user_id,
                node_id=node.id,
                stage_id=payload.stage_id or node.stage_id,
                node_title=node.title,
                node_category=node.category,
            )
            db.add(record)

        proof_method = payload.proof_method or getattr(record.proof_method, "value", record.proof_method) or node.proof_type or TalentTreeProofType.TEST_RESULT.value
        proof_method = cls._validate_proof_method(proof_method)

        record.stage_id = payload.stage_id or node.stage_id
        record.node_title = node.title
        record.node_category = node.category
        record.proof_method = TalentTreeProofType(proof_method)
        record.proof_artifact = payload.proof_artifact or None
        record.proof_metadata = payload.proof_metadata or None
        record.notes = payload.notes or None

        status = cls._resolve_saved_status(
            requested_status=payload.status,
            current_status=getattr(record.status, "value", record.status),
            proof_method=proof_method,
            submit_for_review=payload.submit_for_review,
        )
        progress_percentage = payload.progress_percentage
        if progress_percentage is None:
            progress_percentage = STATUS_PROGRESS.get(status, node.progress_percentage or 0)
            if payload.submit_for_review:
                progress_percentage = max(progress_percentage, 82)
        record.status = TalentTreeProgressStatus(status)
        record.progress_percentage = int(progress_percentage)

        now_iso = cls._now_iso()
        if status in {TalentTreeProgressStatus.IN_PROGRESS.value, TalentTreeProgressStatus.PENDING_REVIEW.value} and not record.started_at:
            record.started_at = now_iso
        if status == TalentTreeProgressStatus.PENDING_REVIEW.value:
            record.submitted_at = now_iso
        record.updated_at = now_iso

        await db.commit()
        await db.refresh(record)
        return cls._serialize_tree_progress_record(record)

    @classmethod
    async def review_node_progress(
        cls,
        *,
        progress_id: int,
        reviewer_id: int,
        payload: TalentTreeProgressReviewRequest,
        db: AsyncSession,
    ) -> TalentTreeProgressResponse:
        record = await db.get(UserTalentTreeProgress, progress_id)
        if not record:
            raise ValueError("Progress record not found")

        now_iso = cls._now_iso()
        record.status = TalentTreeProgressStatus.VERIFIED if payload.approved else TalentTreeProgressStatus.REJECTED
        record.progress_percentage = 100 if payload.approved else min(int(record.progress_percentage or 40), 65)
        record.verified_by = reviewer_id
        record.verification_comment = payload.verification_comment or None
        if payload.score is not None:
            record.score = payload.score
        record.updated_at = now_iso
        record.verified_at = now_iso if payload.approved else None

        await db.commit()
        await db.refresh(record)
        return cls._serialize_tree_progress_record(record)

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
                fallback = await cls._build_local_guide_fallback(
                    session_id=session.id,
                    profile=payload.get("profile") or {},
                    language=normalize_language(payload.get("language") or language),
                    db=db,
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
    async def _build_local_guide_fallback(
        cls,
        *,
        session_id: int,
        profile: dict[str, Any],
        language: str,
        db: AsyncSession,
    ) -> dict[str, Any]:
        answers_result = await db.execute(
            select(CareerTestAnswer)
            .where(CareerTestAnswer.session_id == session_id)
            .order_by(CareerTestAnswer.question_number.asc())
        )
        answers = answers_result.scalars().all()
        combined_text_parts = [
            " ".join(str(item) for item in profile.get("interests", []) if item),
            " ".join(str(item) for item in profile.get("strengths", []) if item),
            " ".join(str(item) for item in profile.get("work_values", []) if item),
            str(profile.get("preferred_environment") or ""),
            str(profile.get("constraints") or ""),
            str(profile.get("notes") or ""),
            " ".join(answer.answer_text for answer in answers if answer.answer_text),
        ]
        combined_text = " ".join(part for part in combined_text_parts if part).strip()
        ranked_clusters = cls._rank_clusters(combined_text)
        dominant_traits = cls._extract_terms(combined_text, 6)
        motivators = [str(item) for item in profile.get("work_values", []) if item][:4] or dominant_traits[:3]
        watchouts = []
        if profile.get("constraints"):
            watchouts.append(str(profile["constraints"]))
        if profile.get("preferred_environment"):
            watchouts.append(
                pick_text(
                    language,
                    f"Важно учесть предпочитаемую среду: {profile['preferred_environment']}.",
                    f"Қалаған ортаңызды ескеру маңызды: {profile['preferred_environment']}.",
                    f"Preferred environment matters here: {profile['preferred_environment']}.",
                )
            )

        professions = []
        for cluster in ranked_clusters[:3]:
            sample_name = CLUSTER_ROLE_SAMPLES.get(cluster, ["Specialist"])[0]
            professions.append(
                {
                    "name": sample_name,
                    "reason": pick_text(
                        language,
                        f"Путь выглядит реалистично, потому что в ответах заметны сигналы к кластеру {cluster}.",
                        f"Жауаптарда {cluster} кластеріне тән сигналдар байқалады, сондықтан бұл бағыт шынайы көрінеді.",
                        f"This direction looks realistic because your answers point toward the {cluster} cluster.",
                    ),
                    "keywords": list(CLUSTER_KEYWORDS.get(cluster, []))[:4],
                    "fit_score": 72,
                }
            )

        summary = pick_text(
            language,
            "Персональный профиль собран эвристически по сохраненному тесту и ответам. После нового прохождения профгида дерево станет еще точнее.",
            "Жеке профиль сақталған тест пен жауаптарға эвристикалық түрде жиналды. Кәсіп гидін қайта өткеннен кейін ағаш одан да дәлірек болады.",
            "The personal profile was reconstructed heuristically from the saved test and answers. A fresh career guide run will make the tree more precise.",
        )

        return {
            "analysis": summary,
            "profile_summary": {
                "dominant_traits": dominant_traits,
                "motivators": motivators,
                "watchouts": watchouts,
            },
            "professions": professions,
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
    async def _load_tree_progress_map(cls, user_id: int, db: AsyncSession) -> dict[str, UserTalentTreeProgress]:
        result = await db.execute(
            select(UserTalentTreeProgress)
            .where(UserTalentTreeProgress.user_id == user_id)
            .order_by(UserTalentTreeProgress.id.desc())
        )
        rows = result.scalars().all()
        progress_map: dict[str, UserTalentTreeProgress] = {}
        for row in rows:
            progress_map.setdefault(row.node_id, row)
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
                "description": pick_text(language, "Автоматически подтверждает сигналы профгида и validator без ручной отправки.", "Кәсіп гиді мен validator сигналдарын қолмен жібермей автоматты түрде растайды.", "Automatically confirms guide and validator signals without manual submission."),
                "enabled": True,
                "default_for_now": True,
                "requires_review": False,
            },
            {
                "code": "project_link",
                "label": pick_text(language, "Ссылка на проект", "Жоба сілтемесі", "Project link"),
                "description": pick_text(language, "Подходит для GitHub, Behance, Kaggle и других ссылок на реальную практику. После отправки уходит на ручную проверку.", "GitHub, Behance, Kaggle және басқа практикалық сілтемелерге арналған. Жіберілгеннен кейін қолмен тексеруге кетеді.", "Use this for GitHub, Behance, Kaggle, and other real project links. Submitted items go to manual review."),
                "enabled": True,
                "default_for_now": False,
                "requires_review": True,
            },
            {
                "code": "certificate",
                "label": pick_text(language, "Сертификат", "Сертификат", "Certificate"),
                "description": pick_text(language, "Позволяет прикрепить внешний сертификат и отправить его на верификацию по нужному узлу дерева.", "Сыртқы сертификатты тіркеп, оны ағаштың қажетті түйіні бойынша верификацияға жіберуге мүмкіндік береді.", "Lets you attach an external certificate and send it for verification against the selected node."),
                "enabled": True,
                "default_for_now": False,
                "requires_review": True,
            },
            {
                "code": "mentor_review",
                "label": pick_text(language, "Проверка наставником", "Ментор тексеруі", "Mentor review"),
                "description": pick_text(language, "Можно отправить узел на ручную оценку преподавателю, наставнику или модератору платформы.", "Түйінді мұғалімге, менторға немесе платформа модераторына қолмен бағалауға жіберуге болады.", "You can send a node to a teacher, mentor, or platform moderator for manual review."),
                "enabled": True,
                "default_for_now": False,
                "requires_review": True,
            },
        ]

    @classmethod
    def _build_tree(
        cls,
        *,
        guide_context: dict[str, Any],
        validator_context: dict[str, Any],
        target_professions: list[dict[str, Any]],
        progress_map: dict[str, UserSkillProgress],
        language: str,
    ) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]]]:
        guide_done = bool(guide_context.get("session"))
        validator_done = bool(validator_context["sessions"])
        proof_types = ["test_result", "project_link", "certificate", "mentor_review"]
        nodes: list[dict[str, Any]] = []
        edges: list[dict[str, Any]] = []

        def add_node(node: dict[str, Any]) -> None:
            node.setdefault("lane", "core")
            node.setdefault("profession_slugs", [])
            node.setdefault("supported_proof_types", proof_types)
            node.setdefault("proof_type", "test_result")
            node.setdefault("proof_artifact", None)
            node.setdefault("proof_metadata", {})
            node.setdefault("notes", None)
            node.setdefault("saved_progress_id", None)
            node.setdefault("review_comment", None)
            node.setdefault("updated_at", None)
            node.setdefault("verified_at", None)
            node.setdefault("tags", [])
            node.setdefault("progress_percentage", STATUS_PROGRESS.get(node["status"], 0))
            nodes.append(node)

        signal_nodes = [
            {
                "id": "signal-career-guide",
                "title": pick_text(language, "Профгид", "Кәсіп гиді", "Career guide"),
                "description": pick_text(language, "Определяет личные интересы, сильные стороны и вероятные конечные роли.", "Жеке қызығушылықтарды, күшті жақтарды және ықтимал финал рөлдерді анықтайды.", "Identifies personal interests, strengths, and likely end roles."),
                "stage_id": "signal",
                "category": "test",
                "status": "verified" if guide_done else "available",
                "tags": ["test-1", "personalization"],
                "position": {"x": 0, "y": 0},
            },
            {
                "id": "signal-validator",
                "title": pick_text(language, "Валидатор карьеры", "Мансап валидаторы", "Career Validator"),
                "description": pick_text(language, "Проверяет, насколько выбранное направление уже подтверждается ответами и знаниями.", "Таңдалған бағыт жауаптар мен білім арқылы қаншалық расталатынын тексереді.", "Checks how strongly the chosen direction is already supported by answers and knowledge."),
                "stage_id": "signal",
                "category": "test",
                "status": "verified" if validator_done else ("recommended" if guide_done else "locked"),
                "tags": ["test-2", "verification"],
                "position": {"x": 0, "y": 1},
            },
            {
                "id": "signal-profile-map",
                "title": pick_text(language, "Персональная карта мотивации", "Жеке мотивация картасы", "Personal motivation map"),
                "description": pick_text(language, "Собирает ваши сигналы в понятный профиль и задает персональное направление дерева.", "Сигналдарыңызды түсінікті профильге жинап, ағаштың жеке бағытын қояды.", "Combines your signals into a readable profile and sets the personal direction of the tree."),
                "stage_id": "signal",
                "category": "profile",
                "status": "verified" if guide_done else "available",
                "tags": ["profile", "motivation"],
                "position": {"x": 0, "y": 2},
            },
        ]
        for node in signal_nodes:
            add_node(node)

        for index, item in enumerate(FOUNDATION_NODE_LIBRARY):
            status, progress, skill_id = cls._resolve_progress(
                skill_name=item["title"][language],
                default_status="in_progress" if guide_done else "locked",
                progress_map=progress_map,
                validator_skills=validator_context["verified_skills"],
            )
            node_id = f"foundation-{item['key']}"
            add_node(
                {
                    "id": node_id,
                    "title": item["title"][language],
                    "description": item["description"][language],
                    "stage_id": "foundation",
                    "category": "foundation",
                    "status": status,
                    "progress_percentage": progress,
                    "related_skill_id": skill_id,
                    "tags": item["tags"],
                    "position": {"x": 1, "y": index},
                }
            )
            for source_id in ("signal-career-guide", "signal-validator", "signal-profile-map"):
                edges.append({"source": source_id, "target": node_id, "emphasis": "strong" if source_id == "signal-career-guide" else "normal"})

        shared_skills = cls._collect_shared_skills(target_professions)
        for index, skill_name in enumerate(shared_skills[:4]):
            status, progress, skill_id = cls._resolve_progress(
                skill_name=skill_name,
                default_status="available" if guide_done else "locked",
                progress_map=progress_map,
                validator_skills=validator_context["verified_skills"],
            )
            node_id = f"shared-{index}"
            add_node(
                {
                    "id": node_id,
                    "title": skill_name,
                    "description": pick_text(language, "Эта ветка полезна сразу для нескольких целевых профессий, поэтому усиливает все дерево.", "Бұл тармақ бірнеше мақсатты мамандыққа бірден қажет, сондықтан бүкіл ағашты күшейтеді.", "This branch matters across multiple target professions, so it strengthens the whole tree."),
                    "stage_id": "shared",
                    "category": "shared_skill",
                    "status": status,
                    "progress_percentage": progress,
                    "related_skill_id": skill_id,
                    "is_shared": True,
                    "profession_slugs": [item["slug"] for item in target_professions if skill_name in (item.get("shared_skills") or [])],
                    "tags": ["shared", "bridge"],
                    "position": {"x": 2, "y": index},
                }
            )
            for foundation_node in [node for node in nodes if node["stage_id"] == "foundation"]:
                edges.append({"source": foundation_node["id"], "target": node_id, "emphasis": "normal"})

        specialization_y = 0
        launch_sources: list[str] = []
        for profession in target_professions[:4]:
            lane = profession["slug"] or f"profession-{profession['profession_id']}"
            base_status = "available" if guide_done else "locked"
            for skill_index, skill_name in enumerate((profession.get("unique_skills") or [])[:2]):
                status, progress, skill_id = cls._resolve_progress(
                    skill_name=skill_name,
                    default_status=base_status,
                    progress_map=progress_map,
                    validator_skills=validator_context["verified_skills"],
                )
                node_id = f"{lane}-skill-{skill_index}"
                add_node(
                    {
                        "id": node_id,
                        "title": skill_name,
                        "description": pick_text(language, f"Узел усиливает профиль для трека «{profession['name']}».", f"Бұл түйін «{profession['name']}» трегін күшейтеді.", f"This node strengthens the path toward {profession['name']}."),
                        "stage_id": "specialization",
                        "lane": lane,
                        "category": "specialization_skill",
                        "status": status,
                        "progress_percentage": progress,
                        "related_skill_id": skill_id,
                        "profession_slugs": [profession["slug"]] if profession["slug"] else [],
                        "cluster": profession.get("market_cluster"),
                        "tags": ["specialization"],
                        "position": {"x": 3, "y": specialization_y},
                    }
                )
                parent_sources = [node["id"] for node in nodes if node["stage_id"] == "shared" and (not node["profession_slugs"] or profession["slug"] in node["profession_slugs"])]
                for source_id in parent_sources[:2]:
                    edges.append({"source": source_id, "target": node_id, "emphasis": "normal"})
                specialization_y += 1

            goal_id = f"{lane}-goal"
            add_node(
                {
                    "id": goal_id,
                    "title": profession["name"],
                    "description": pick_text(language, "Одна из финальных ролей персонального дерева. Несколько целей возможны одновременно.", "Жеке ағаштың финал рөлдерінің бірі. Бірнеше мақсат қатар жүруі мүмкін.", "One of the end roles in the personal tree. Several goals can coexist."),
                    "stage_id": "specialization",
                    "lane": lane,
                    "category": "goal",
                    "status": "goal" if guide_done else "locked",
                    "profession_slugs": [profession["slug"]] if profession["slug"] else [],
                    "cluster": profession.get("market_cluster"),
                    "tags": ["goal", profession.get("market_cluster")],
                    "position": {"x": 3, "y": specialization_y},
                }
            )
            launch_sources.append(goal_id)
            for source_id in [node["id"] for node in nodes if node["stage_id"] == "specialization" and node["lane"] == lane and node["id"] != goal_id]:
                edges.append({"source": source_id, "target": goal_id, "emphasis": "strong"})
            specialization_y += 1

        for index, item in enumerate(LAUNCH_NODE_LIBRARY):
            default_status = "recommended" if guide_done else "locked"
            if item["key"] in {"portfolio", "launch"} and validator_done:
                default_status = "available"
            node_id = f"launch-{item['key']}"
            add_node(
                {
                    "id": node_id,
                    "title": item["title"][language],
                    "description": item["description"][language],
                    "stage_id": "launch",
                    "category": "launch",
                    "status": default_status,
                    "tags": item["tags"],
                    "position": {"x": 4, "y": index},
                }
            )
            for source_id in launch_sources[:4]:
                edges.append({"source": source_id, "target": node_id, "emphasis": "normal"})

        stages = []
        for stage_id, title, subtitle in [
            ("signal", pick_text(language, "Сигналы", "Сигналдар", "Signals"), pick_text(language, "Текущая персонализация из тестов", "Тесттен келген ағымдағы даралау", "Current personalization from tests")),
            ("foundation", pick_text(language, "База", "База", "Foundation"), pick_text(language, "То, на чем держатся все ветки", "Барлық тармақтарды ұстап тұратын база", "The layer every branch stands on")),
            ("shared", pick_text(language, "Общие ветки", "Ортақ тармақтар", "Shared branches"), pick_text(language, "Навыки, которые работают сразу на несколько целей", "Бірнеше мақсатқа қатар жұмыс істейтін дағдылар", "Skills that support several goals at once")),
            ("specialization", pick_text(language, "Специализация", "Мамандану", "Specialization"), pick_text(language, "Разветвление под ваши целевые профессии", "Мақсатты мамандықтарға қарай таралу", "Branches for your target professions")),
            ("launch", pick_text(language, "Выход в профессию", "Кәсіпке шығу", "Launch"), pick_text(language, "Учеба, доказательства и первые реальные шаги", "Оқу, дәлелдер және алғашқы нақты қадамдар", "Study route, proof, and first real moves")),
        ]:
            stage_nodes = [node for node in nodes if node["stage_id"] == stage_id]
            progress = int(round(sum(node["progress_percentage"] for node in stage_nodes) / len(stage_nodes))) if stage_nodes else 0
            stages.append({"id": stage_id, "title": title, "subtitle": subtitle, "progress_percentage": progress, "node_ids": [node["id"] for node in stage_nodes]})

        return nodes, edges, stages

    @classmethod
    def _build_next_actions(
        cls,
        *,
        guide_context: dict[str, Any],
        validator_context: dict[str, Any],
        target_professions: list[dict[str, Any]],
        language: str,
    ) -> list[str]:
        actions: list[str] = []

        if not guide_context.get("session"):
            actions.append(pick_text(language, "Сначала пройдите профгид, чтобы дерево перестроилось под ваши реальные сильные стороны.", "Алдымен кәсіп гидін өтіп, ағашты нақты күшті жақтарыңызға бейімдеңіз.", "Start with the career guide so the tree can adapt to your real strengths."))

        top_profession = target_professions[0]["name"] if target_professions else pick_text(language, "выбранную профессию", "таңдалған мамандықты", "your chosen profession")
        if not validator_context["sessions"]:
            actions.append(pick_text(language, f"Затем пройдите валидатор карьеры под трек «{top_profession}», чтобы получить первое подтверждение прогресса.", f"Одан кейін «{top_profession}» трегі бойынша мансап валидаторын өтіп, алғашқы растауды алыңыз.", f"Then take Career Validator for the {top_profession} track to get your first proof of progress."))

        if target_professions:
            first_shared = next((skill for skill in target_professions[0].get("shared_skills") or []), None)
            if first_shared:
                actions.append(pick_text(language, f"Сделайте ближайший фокус на общей ветке «{first_shared}»: она усилит сразу несколько целей.", f"Алғашқы фокусты «{first_shared}» ортақ тармағына қойыңыз: ол бірнеше мақсатты бірден күшейтеді.", f"Put your next focus on the shared branch {first_shared}: it strengthens several goals at once."))
            first_unique = next((skill for skill in target_professions[0].get("unique_skills") or []), None)
            if first_unique:
                actions.append(pick_text(language, f"После этого соберите маленький кейс или проект по узлу «{first_unique}».", f"Одан кейін «{first_unique}» түйіні бойынша шағын кейс не жоба жасаңыз.", f"After that, create a small case or project around the node {first_unique}."))

        return actions[:4]

    @classmethod
    def _build_source_notes(
        cls,
        *,
        guide_context: dict[str, Any],
        validator_context: dict[str, Any],
        catalog_count: int,
        language: str,
    ) -> list[str]:
        notes = [pick_text(language, f"Маршрут опирается на весь каталог профессий: {catalog_count}.", f"Маршрут толық мамандық каталогына сүйенеді: {catalog_count}.", f"The route is built on the full profession catalog: {catalog_count}.")]
        if guide_context.get("session") and guide_context["session"].created_at:
            notes.append(pick_text(language, f"Профгид учтен по результатам от {guide_context['session'].created_at.isoformat()}.", f"Кәсіп гиді {guide_context['session'].created_at.isoformat()} нәтижелерімен ескерілді.", f"Career guide results from {guide_context['session'].created_at.isoformat()} were included."))
        if validator_context["sessions"]:
            latest = validator_context["sessions"][0]
            if latest.created_at:
                notes.append(pick_text(language, f"Валидатор карьеры учтен по последней завершенной сессии от {latest.created_at.isoformat()}.", f"Мансап валидаторы соңғы аяқталған {latest.created_at.isoformat()} сессиясы арқылы ескерілді.", f"Career Validator was included from the latest completed session on {latest.created_at.isoformat()}."))
        return notes

    @classmethod
    def _build_overview(
        cls,
        *,
        nodes: list[dict[str, Any]],
        catalog_count: int,
        completed_tests: int,
        recommended_professions: int,
    ) -> dict[str, Any]:
        verified_nodes = sum(1 for node in nodes if node["status"] == "verified")
        active_nodes = sum(1 for node in nodes if node["status"] != "locked")
        completion = round(sum(node["progress_percentage"] for node in nodes) / len(nodes), 1) if nodes else 0.0
        return {
            "mode": "personalized",
            "catalog_professions_count": catalog_count,
            "recommended_professions_count": recommended_professions,
            "completed_tests": completed_tests,
            "verified_nodes": verified_nodes,
            "active_nodes": active_nodes,
            "completion_percentage": completion,
        }

    @classmethod
    def _apply_saved_tree_progress(
        cls,
        *,
        nodes: list[dict[str, Any]],
        stages: list[dict[str, Any]],
        tree_progress_map: dict[str, UserTalentTreeProgress],
    ) -> None:
        if not tree_progress_map:
            return

        for node in nodes:
            saved = tree_progress_map.get(node["id"])
            if not saved:
                continue

            node["status"] = getattr(saved.status, "value", saved.status)
            node["progress_percentage"] = int(saved.progress_percentage or STATUS_PROGRESS.get(node["status"], node.get("progress_percentage", 0)))
            node["proof_type"] = getattr(saved.proof_method, "value", saved.proof_method) or node.get("proof_type", TalentTreeProofType.TEST_RESULT.value)
            node["proof_artifact"] = saved.proof_artifact
            node["proof_metadata"] = saved.proof_metadata or {}
            node["notes"] = saved.notes
            node["saved_progress_id"] = saved.id
            node["review_comment"] = saved.verification_comment
            node["updated_at"] = saved.updated_at
            node["verified_at"] = saved.verified_at

        for stage in stages:
            stage_nodes = [node for node in nodes if node["stage_id"] == stage["id"]]
            stage["progress_percentage"] = int(
                round(sum(node["progress_percentage"] for node in stage_nodes) / len(stage_nodes))
            ) if stage_nodes else 0

    @classmethod
    def _serialize_tree_progress_record(cls, row: UserTalentTreeProgress) -> TalentTreeProgressResponse:
        user = getattr(row, "user", None)
        reviewer = getattr(row, "verifier", None)
        return TalentTreeProgressResponse(
            id=row.id,
            user_id=row.user_id,
            user_name=user.full_name if user else None,
            user_email=user.email if user else None,
            node_id=row.node_id,
            stage_id=row.stage_id,
            node_title=row.node_title,
            node_category=row.node_category,
            status=getattr(row.status, "value", row.status),
            progress_percentage=int(row.progress_percentage or 0),
            proof_method=getattr(row.proof_method, "value", row.proof_method),
            proof_artifact=row.proof_artifact,
            proof_metadata=row.proof_metadata,
            notes=row.notes,
            score=row.score,
            verified_by=row.verified_by,
            reviewer_name=reviewer.full_name if reviewer else None,
            reviewer_email=reviewer.email if reviewer else None,
            verification_comment=row.verification_comment,
            started_at=row.started_at,
            submitted_at=row.submitted_at,
            updated_at=row.updated_at,
            verified_at=row.verified_at,
        )

    @classmethod
    def _validate_proof_method(cls, proof_method: str) -> str:
        normalized = str(proof_method or TalentTreeProofType.TEST_RESULT.value).strip().lower()
        if normalized not in {item.value for item in TalentTreeProofType}:
            raise ValueError("Unsupported proof method")
        return normalized

    @classmethod
    def _resolve_saved_status(
        cls,
        *,
        requested_status: str | None,
        current_status: str | None,
        proof_method: str,
        submit_for_review: bool,
    ) -> str:
        if submit_for_review:
            if proof_method == TalentTreeProofType.TEST_RESULT.value:
                return TalentTreeProgressStatus.IN_PROGRESS.value
            return TalentTreeProgressStatus.PENDING_REVIEW.value

        requested = str(requested_status or current_status or TalentTreeProgressStatus.IN_PROGRESS.value).strip().lower()
        if requested == TalentTreeProgressStatus.VERIFIED.value:
            raise ValueError("Verified status is assigned by test sync or manual review, not by the student form")
        allowed = {
            TalentTreeProgressStatus.AVAILABLE.value,
            TalentTreeProgressStatus.IN_PROGRESS.value,
            TalentTreeProgressStatus.PENDING_REVIEW.value,
            TalentTreeProgressStatus.REJECTED.value,
        }
        if requested not in allowed:
            raise ValueError("Unsupported progress status")
        return requested

    @classmethod
    def _collect_shared_skills(cls, target_professions: list[dict[str, Any]]) -> list[str]:
        if not target_professions:
            return ["Communication", "Research", "Project work"]

        counter = Counter()
        original_names: dict[str, str] = {}
        for profession in target_professions:
            for skill_name in (profession.get("shared_skills") or []) + (profession.get("unique_skills") or []):
                normalized = cls._normalize_text(skill_name)
                counter[normalized] += 1
                original_names.setdefault(normalized, skill_name)

        shared = [original_names[key] for key, count in counter.items() if count > 1]
        if shared:
            return shared

        fallback = []
        for profession in target_professions:
            fallback.extend(profession.get("shared_skills") or [])
        return cls._dedupe_preserve(fallback)[:4] or ["Project practice", "Analytical thinking", "Communication"]

    @classmethod
    def _resolve_progress(
        cls,
        *,
        skill_name: str,
        default_status: str,
        progress_map: dict[str, UserSkillProgress],
        validator_skills: set[str],
    ) -> tuple[str, int, int | None]:
        normalized = cls._normalize_text(skill_name)
        if normalized in validator_skills:
            return "verified", 100, None

        progress = progress_map.get(normalized)
        if not progress:
            return default_status, STATUS_PROGRESS.get(default_status, 0), None

        raw_status = getattr(progress.status, "value", progress.status)
        status = "verified" if raw_status == "verified" else "in_progress"
        return status, int(progress.progress_percentage or STATUS_PROGRESS.get(status, 0)), progress.skill_id

    @classmethod
    def _now_iso(cls) -> str:
        from datetime import datetime

        return datetime.utcnow().isoformat()

    @classmethod
    def _is_validator_session(cls, payload: dict[str, Any]) -> bool:
        return bool(payload.get("parsed_resume") or payload.get("target_profession") or payload.get("final_verdict"))

    @classmethod
    def _normalize_text(cls, value: str | None) -> str:
        if not value:
            return ""
        return " ".join(TOKEN_RE.findall(str(value).lower()))

    @classmethod
    def _tokenize(cls, value: str | None) -> set[str]:
        return {token for token in TOKEN_RE.findall(str(value or "").lower()) if len(token) > 2}

    @classmethod
    def _infer_cluster(cls, name: str, keywords: list[str] | set[str]) -> str | None:
        tokens = cls._tokenize(name)
        for keyword in keywords or []:
            tokens.update(cls._tokenize(str(keyword)))

        best_cluster = None
        best_score = 0
        for cluster, cluster_tokens in CLUSTER_KEYWORDS.items():
            score = len(tokens & cluster_tokens)
            if score > best_score:
                best_cluster = cluster
                best_score = score
        return best_cluster

    @classmethod
    def _rank_clusters(cls, text: str) -> list[str]:
        tokens = cls._tokenize(text)
        ranked = sorted(
            CLUSTER_KEYWORDS.keys(),
            key=lambda cluster: len(tokens & CLUSTER_KEYWORDS[cluster]),
            reverse=True,
        )
        return [cluster for cluster in ranked if len(tokens & CLUSTER_KEYWORDS[cluster]) > 0] or ranked[:3]

    @classmethod
    def _extract_terms(cls, text: str, limit: int) -> list[str]:
        counter = Counter(token for token in TOKEN_RE.findall((text or "").lower()) if len(token) > 3)
        return [token for token, _ in counter.most_common(limit)]

    @classmethod
    def _dedupe_preserve(cls, values: list[str]) -> list[str]:
        seen = set()
        result = []
        for value in values:
            normalized = cls._normalize_text(value)
            if not normalized or normalized in seen:
                continue
            seen.add(normalized)
            result.append(value)
        return result
