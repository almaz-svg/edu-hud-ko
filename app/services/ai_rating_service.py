# app/services/ai_rating_service.py
"""
AI-powered СѓРЅРёРІРµСЂСЃРёС‚РµС‚ СЂРµР№С‚РёРЅРі Р¶ТЇР№РµСЃС–
OpenAI Р°СЂТ›С‹Р»С‹ СѓРЅРёРІРµСЂСЃРёС‚РµС‚С‚РµСЂРґС– Р±Р°Т“Р°Р»Р°Сѓ Р¶У™РЅРµ Т±СЃС‹РЅС‹СЃС‚Р°СЂ Р±РµСЂСѓ
"""

from typing import List, Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from openai import AsyncOpenAI
import json

from app.core.config import settings
from app.db.models import University, Program, Grant, Dormitory


class AIRatingService:
    """AI-Т›СѓР°С‚С‚С‹ СЂРµР№С‚РёРЅРі СЃРµСЂРІРёСЃС–"""

    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        self.model = settings.OPENAI_MODEL

    async def calculate_ai_rating(
            self,
            university_id: int,
            db: AsyncSession
    ) -> Dict[str, Any]:
        """
        РЈРЅРёРІРµСЂСЃРёС‚РµС‚ ТЇС€С–РЅ AI СЂРµР№С‚РёРЅРіС–РЅ РµСЃРµРїС‚РµСѓ
        РљСЂРёС‚РµСЂРёР№Р»РµСЂ:
        - РђРєР°РґРµРјРёСЏР»С‹Т› РґРµТЈРіРµР№ (25%)
        - РРЅС„СЂР°СЃС‚СЂСѓРєС‚СѓСЂР° (20%)
        - РўСЂСѓРґРѕСѓСЃС‚СЂРѕР№СЃС‚РІРѕ (20%)
        - РҐР°Р»С‹Т›Р°СЂР°Р»С‹Т› Р±Р°Р№Р»Р°РЅС‹СЃС‚Р°СЂ (15%)
        - РЎС‚СѓРґРµРЅС‚С‚С–Рє У©РјС–СЂ (10%)
        - ТљР°СЂР¶С‹Р»С‹Т› Т›РѕР»Р¶РµС‚С–РјРґС–Р»С–Рє (10%)
        """

        # РЈРЅРёРІРµСЂСЃРёС‚РµС‚ РґРµСЂРµРєС‚РµСЂС–РЅ Р°Р»Сѓ
        uni_query = select(University).where(University.id == university_id)
        uni_result = await db.execute(uni_query)
        uni = uni_result.scalar_one_or_none()

        if not uni:
            return {"error": "РЈРЅРёРІРµСЂСЃРёС‚РµС‚ С‚Р°Р±С‹Р»РјР°РґС‹"}

        # ТљРѕСЃС‹РјС€Р° РґРµСЂРµРєС‚РµСЂРґС– Р¶РёРЅР°Сѓ
        programs_count = await db.scalar(
            select(func.count(Program.id)).where(Program.university_id == university_id)
        )

        grants_count = await db.scalar(
            select(func.count(Grant.id)).where(Grant.university_id == university_id)
        )

        dormitory_exists = await db.scalar(
            select(func.count(Dormitory.id)).where(Dormitory.university_id == university_id)
        ) > 0

        # РћСЂС‚Р°С€Р° Р±Р°Т“РґР°СЂР»Р°РјР° Р±Р°Т“Р°СЃС‹РЅ РµСЃРµРїС‚РµСѓ
        avg_price = await db.scalar(
            select(func.avg(Program.price)).where(
                Program.university_id == university_id,
                Program.price.isnot(None)
            )
        ) or 0

        # AI РїСЂРѕРјРїС‚ Т›Т±СЂР°СЃС‚С‹СЂСѓ
        analysis_prompt = self._build_rating_prompt(
            university=uni,
            programs_count=programs_count,
            grants_count=grants_count,
            has_dormitory=dormitory_exists,
            avg_price=avg_price
        )

        # OpenAI-РґРµРЅ С‚Р°Р»РґР°Сѓ Р°Р»Сѓ
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "РЎС–Р· СѓРЅРёРІРµСЂСЃРёС‚РµС‚С‚РµСЂРґС– Р±Р°Т“Р°Р»Р°Р№С‚С‹РЅ СЌРєСЃРїРµСЂС‚ Р±РѕР»Р°РјС‹Р·. "
                        "Р‘РµСЂС–Р»РіРµРЅ РґРµСЂРµРєС‚РµСЂРґС– С‚Р°Р»РґР°Рї, У™РґС–Р» СЂРµР№С‚РёРЅРі Р±РµСЂРµРјС–Р·. "
                        "Р–Р°СѓР°РїС‚С‹ РјС–РЅРґРµС‚С‚С– С‚ТЇСЂРґРµ JSON С„РѕСЂРјР°С‚С‹РЅРґР° Р±РµСЂС–РјС–Р·."
                    )
                },
                {"role": "user", "content": analysis_prompt}
            ],
            temperature=0.3,
            response_format={"type": "json_object"}
        )

        # Р–Р°СѓР°РїС‚С‹ РїР°СЂСЃРёРЅРі
        ai_analysis = json.loads(response.choices[0].message.content)

        # Р РµР№С‚РёРЅРіС‚С– РґРµСЂРµРєТ›РѕСЂТ“Р° Р¶Р°ТЈР°СЂС‚Сѓ
        if "overall_rating" in ai_analysis:
            uni.rating = ai_analysis["overall_rating"]
            await db.commit()

        return ai_analysis

    def _build_rating_prompt(
            self,
            university: University,
            programs_count: int,
            grants_count: int,
            has_dormitory: bool,
            avg_price: float
    ) -> str:
        """Р РµР№С‚РёРЅРі ТЇС€С–РЅ РїСЂРѕРјРїС‚ Т›Т±СЂР°СЃС‚С‹СЂСѓ"""

        return f"""
РЈРЅРёРІРµСЂСЃРёС‚РµС‚С‚С– С‚У©РјРµРЅРґРµРіС– РєСЂРёС‚РµСЂРёР№Р»РµСЂ Р±РѕР№С‹РЅС€Р° Р±Р°Т“Р°Р»Р°ТЈС‹Р· (0-С‚РµРЅ 10-Т“Р° РґРµР№С–РЅ):

**РЈРќРР’Р•Р РЎРРўР•Рў РўРЈР РђР›Р« РђТљРџРђР РђРў:**
- РђС‚С‹: {university.name_ru}
- ТљР°Р»Р°: {university.city}
- РўТЇСЂС–: {university.type}
- ТљТ±СЂС‹Р»Т“Р°РЅ Р¶С‹Р»: {university.founded_year or 'Р‘РµР»РіС–СЃС–Р·'}
- ТљР°Р·С–СЂРіС– СЂРµР№С‚РёРЅРі: {university.rating}
- РЎС‚СѓРґРµРЅС‚С‚РµСЂ СЃР°РЅС‹: {university.total_students or 'РђТ›РїР°СЂР°С‚ Р¶РѕТ›'}
- РҐР°Р»С‹Т›Р°СЂР°Р»С‹Т› СЃС‚СѓРґРµРЅС‚С‚РµСЂ: {university.international_students or 0}
- РћТ›С‹С‚СѓС€С‹Р»Р°СЂ СЃР°РЅС‹: {university.total_teachers or 'РђТ›РїР°СЂР°С‚ Р¶РѕТ›'}
- Р”РѕРєС‚РѕСЂР»Р°СЂ СЃР°РЅС‹: {university.doctors_count or 0}
- PhD РёРµР»РµСЂС–: {university.phd_count or 0}
- РљР°РјРїСѓСЃ Р°СѓРґР°РЅС‹: {university.campus_area or 'РђТ›РїР°СЂР°С‚ Р¶РѕТ›'} РіР°
- Т’РёРјР°СЂР°С‚С‚Р°СЂ СЃР°РЅС‹: {university.buildings_count or 'РђТ›РїР°СЂР°С‚ Р¶РѕТ›'}

**Р‘РђТ’Р”РђР Р›РђРњРђР›РђР :**
- Р‘Р°СЂР»С‹Т› Р±Р°Т“РґР°СЂР»Р°РјР°Р»Р°СЂ: {programs_count}
- РћСЂС‚Р°С€Р° РѕТ›Сѓ Р°Т›С‹СЃС‹: {avg_price:,.0f} в‚ё

**Р“Р РђРќРўРўРђР  РњР•Рќ ТљРћР›Р”РђРЈ:**
- Р“СЂР°РЅС‚С‚Р°СЂ СЃР°РЅС‹: {grants_count}

**РРќР¤Р РђРЎРўР РЈРљРўРЈР Рђ:**
- Р–Р°С‚Р°Т›С…Р°РЅР°: {"Р‘Р°СЂ" if has_dormitory else "Р–РѕТ›"}
- УСЃРєРµСЂРё РєР°С„РµРґСЂР°: {"Р‘Р°СЂ" if university.has_military_department else "Р–РѕТ›"}

**РўР РЈР”РћРЈРЎРўР РћР™РЎРўР’Рћ:**
- РўСЂСѓРґРѕСѓСЃС‚СЂРѕР№СЃС‚РІРѕ РґРµТЈРіРµР№С–: {university.employment_rate or 'РђТ›РїР°СЂР°С‚ Р¶РѕТ›'}%

**РњРРЎРЎРРЇ:**
{university.mission or 'РљУ©СЂСЃРµС‚С–Р»РјРµРіРµРЅ'}

**РЎРРџРђРўРўРђРњРђ:**
{university.description or 'РљУ©СЂСЃРµС‚С–Р»РјРµРіРµРЅ'}

---

**РўРђРџРЎР«Р РњРђ:** 
РўУ©РјРµРЅРґРµРіС– JSON С„РѕСЂРјР°С‚С‹РЅРґР° Р¶Р°СѓР°Рї Р±РµСЂС–ТЈС–Р·:

{{
  "overall_rating": <0-10 Р°СЂР°Р»С‹Т“С‹РЅРґР° Р¶Р°Р»РїС‹ СЂРµР№С‚РёРЅРі>,
  "categories": {{
    "academic_level": <0-10, Р°РєР°РґРµРјРёСЏР»С‹Т› РґРµТЈРіРµР№>,
    "infrastructure": <0-10, РёРЅС„СЂР°СЃС‚СЂСѓРєС‚СѓСЂР°>,
    "employment": <0-10, Р¶Т±РјС‹СЃТ›Р° РѕСЂРЅР°Р»Р°СЃСѓ>,
    "international": <0-10, С…Р°Р»С‹Т›Р°СЂР°Р»С‹Т› Р±Р°Р№Р»Р°РЅС‹СЃС‚Р°СЂ>,
    "student_life": <0-10, СЃС‚СѓРґРµРЅС‚С‚С–Рє У©РјС–СЂ>,
    "affordability": <0-10, Т›Р°СЂР¶С‹Р»С‹Т› Т›РѕР»Р¶РµС‚С–РјРґС–Р»С–Рє>
  }},
  "strengths": [<3 Р±Р°СЃС‚С‹ Р°СЂС‚С‹Т›С€С‹Р»С‹Т›>],
  "weaknesses": [<2 Р¶РµС‚С–СЃРїРµСѓС€С–Р»С–Рє>],
  "recommendation": "<1 Р°Р±Р·Р°С†Р»С‹Т› Т±СЃС‹РЅС‹СЃ>",
  "ideal_for": [<Т›Р°РЅРґР°Р№ СЃС‚СѓРґРµРЅС‚С‚РµСЂРіРµ СЃУ™Р№РєРµСЃ РєРµР»РµРґС–>]
}}

РњРђТўР«Р—Р”Р«: РўРµРє Т›Р°РЅР° Т›РѕР» Р¶РµС‚С–РјРґС– РґРµСЂРµРєС‚РµСЂРіРµ СЃТЇР№РµРЅС–ТЈС–Р·. Р–Р°Р»Т“Р°РЅ Р°Т›РїР°СЂР°С‚ Т›РѕСЃРїР°ТЈС‹Р·.
"""

    async def compare_universities_ai(
            self,
            university_ids: List[int],
            db: AsyncSession,
            user_preferences: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """
        РЈРЅРёРІРµСЂСЃРёС‚РµС‚С‚РµСЂРґС– AI Р°СЂТ›С‹Р»С‹ СЃР°Р»С‹СЃС‚С‹СЂСѓ
        user_preferences: {budget, interests, score, city_preference}
        """

        if len(university_ids) < 2:
            return {"error": "РљРµРј РґРµРіРµРЅРґРµ 2 СѓРЅРёРІРµСЂСЃРёС‚РµС‚ РєРµСЂРµРє"}

        if len(university_ids) > 5:
            return {"error": "РњР°РєСЃРёРјСѓРј 5 СѓРЅРёРІРµСЂСЃРёС‚РµС‚ СЃР°Р»С‹СЃС‚С‹СЂСѓТ“Р° Р±РѕР»Р°РґС‹"}

        # РЈРЅРёРІРµСЂСЃРёС‚РµС‚С‚РµСЂ РґРµСЂРµРєС‚РµСЂС–РЅ Р¶РёРЅР°Сѓ
        unis_query = select(University).where(University.id.in_(university_ids))
        unis_result = await db.execute(unis_query)
        universities = unis_result.scalars().all()

        # УСЂР±С–СЂ СѓРЅРёРІРµСЂСЃРёС‚РµС‚ ТЇС€С–РЅ С‚РѕР»С‹Т› РґРµСЂРµРєС‚РµСЂ
        uni_data = []
        for uni in universities:
            programs_count = await db.scalar(
                select(func.count(Program.id)).where(Program.university_id == uni.id)
            )

            avg_price = await db.scalar(
                select(func.avg(Program.price)).where(
                    Program.university_id == uni.id,
                    Program.price.isnot(None)
                )
            ) or 0

            min_price = await db.scalar(
                select(func.min(Program.price)).where(
                    Program.university_id == uni.id,
                    Program.price.isnot(None)
                )
            ) or 0

            uni_data.append({
                "id": uni.id,
                "name": uni.name_ru,
                "city": uni.city,
                "type": uni.type,
                "rating": uni.rating,
                "students": uni.total_students,
                "programs": programs_count,
                "avg_price": avg_price,
                "min_price": min_price,
                "employment": uni.employment_rate,
                "has_dormitory": uni.has_dormitory,
                "description": uni.description
            })

        # РЎР°Р»С‹СЃС‚С‹СЂСѓ РїСЂРѕРјРїС‚С‹
        comparison_prompt = self._build_comparison_prompt(uni_data, user_preferences)

        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "РЎС–Р· СѓРЅРёРІРµСЂСЃРёС‚РµС‚С‚РµСЂРґС– СЃР°Р»С‹СЃС‚С‹СЂР°С‚С‹РЅ РєРµТЈРµСЃС€С– Р±РѕР»Р°РјС‹Р·. "
                        "РЎС‚СѓРґРµРЅС‚С‚С–ТЈ Т›Р°Р¶РµС‚С‚С–Р»С–РєС‚РµСЂС–РЅРµ СЃР°Р№ РµТЈ Р¶Р°Т›СЃС‹ РЅТ±СЃТ›Р°РЅС‹ С‚Р°Р±С‹ТЈС‹Р·. "
                        "Р–Р°СѓР°РїС‚С‹ JSON С„РѕСЂРјР°С‚С‹РЅРґР° Р±РµСЂС–ТЈС–Р·."
                    )
                },
                {"role": "user", "content": comparison_prompt}
            ],
            temperature=0.4,
            response_format={"type": "json_object"}
        )

        comparison_result = json.loads(response.choices[0].message.content)

        return comparison_result

    def _build_comparison_prompt(
            self,
            universities: List[Dict],
            user_prefs: Optional[Dict]
    ) -> str:
        """РЎР°Р»С‹СЃС‚С‹СЂСѓ РїСЂРѕРјРїС‚С‹РЅ Т›Т±СЂР°СЃС‚С‹СЂСѓ"""

        unis_text = "\n\n".join([
            f"""
**{i + 1}. {uni['name']}**
- ID: {uni['id']}
- ТљР°Р»Р°: {uni['city']}
- РўТЇСЂС–: {uni['type']}
- Р РµР№С‚РёРЅРі: {uni['rating']}/10
- РЎС‚СѓРґРµРЅС‚С‚РµСЂ: {uni['students'] or 'Р‘РµР»РіС–СЃС–Р·'}
- Р‘Р°Т“РґР°СЂР»Р°РјР°Р»Р°СЂ: {uni['programs']}
- РћСЂС‚Р°С€Р° РѕТ›Сѓ Р°Т›С‹СЃС‹: {uni['avg_price']:,.0f} в‚ё
- РњРёРЅРёРјР°Р»РґС‹ РѕТ›Сѓ Р°Т›С‹СЃС‹: {uni['min_price']:,.0f} в‚ё
- РўСЂСѓРґРѕСѓСЃС‚СЂРѕР№СЃС‚РІРѕ: {uni['employment'] or 'Р‘РµР»РіС–СЃС–Р·'}%
- Р–Р°С‚Р°Т›С…Р°РЅР°: {"Р‘Р°СЂ" if uni['has_dormitory'] else "Р–РѕТ›"}
            """
            for i, uni in enumerate(universities)
        ])

        prefs_text = ""
        if user_prefs:
            prefs_text = f"""
**РЎРўРЈР”Р•РќРў ТљРђР›РђРЈР›РђР Р«:**
- Р‘СЋРґР¶РµС‚: {user_prefs.get('budget', 'РљУ©СЂСЃРµС‚С–Р»РјРµРіРµРЅ')}
- ТљС‹Р·С‹Т“СѓС€С‹Р»С‹Т›С‚Р°СЂ: {user_prefs.get('interests', 'РљУ©СЂСЃРµС‚С–Р»РјРµРіРµРЅ')}
- Р•РќРў Р±Р°Р»Р»РґР°СЂС‹: {user_prefs.get('score', 'РљУ©СЂСЃРµС‚С–Р»РјРµРіРµРЅ')}
- ТљР°Р»Р°СѓС‹ Р±РѕР№С‹РЅС€Р° Т›Р°Р»Р°: {user_prefs.get('city_preference', 'РљУ©СЂСЃРµС‚С–Р»РјРµРіРµРЅ')}
            """

        return f"""
РўУ©РјРµРЅРґРµРіС– СѓРЅРёРІРµСЂСЃРёС‚РµС‚С‚РµСЂРґС– СЃР°Р»С‹СЃС‚С‹СЂС‹Рї, СЃС‚СѓРґРµРЅС‚ ТЇС€С–РЅ РµТЈ Р¶Р°Т›СЃС‹ РЅТ±СЃТ›Р°РЅС‹ Р°РЅС‹Т›С‚Р°ТЈС‹Р·:

{unis_text}

{prefs_text}

**РўРђРџРЎР«Р РњРђ:**
JSON С„РѕСЂРјР°С‚С‹РЅРґР° Р¶Р°СѓР°Рї Р±РµСЂС–ТЈС–Р·:

{{
  "recommended_university_id": <РµТЈ Р¶Р°Т›СЃС‹ РЅТ±СЃТ›Р° ID>,
  "ranking": [
    {{"university_id": <id>, "rank": 1, "score": 95, "reason": "СЃРµР±РµР±С–"}},
    ...
  ],
  "comparison_table": {{
    "academic": {{"winner_id": <id>, "analysis": "С‚Р°Р»РґР°Сѓ"}},
    "price": {{"winner_id": <id>, "analysis": "С‚Р°Р»РґР°Сѓ"}},
    "infrastructure": {{"winner_id": <id>, "analysis": "С‚Р°Р»РґР°Сѓ"}},
    "location": {{"winner_id": <id>, "analysis": "С‚Р°Р»РґР°Сѓ"}}
  }},
  "final_recommendation": "<С‚РѕР»С‹Т› Т±СЃС‹РЅС‹СЃ 2-3 Р°Р±Р·Р°С†>",
  "alternatives": [
    {{"university_id": <id>, "reason": "РЅРµРіРµ Р±Р°Р»Р°РјР° Р±РѕР»С‹Рї С‚Р°Р±С‹Р»Р°РґС‹"}}
  ]
}}

РЎС‚СѓРґРµРЅС‚С‚С–ТЈ Т›Р°Р»Р°СѓР»Р°СЂС‹РЅ РµСЃРєРµСЂС–Рї, РѕР±СЉРµРєС‚РёРІС‚С– С‚Р°Р»РґР°Сѓ Р¶Р°СЃР°ТЈС‹Р·.
"""

    async def get_personalized_recommendations(
            self,
            user_profile: Dict[str, Any],
            db: AsyncSession,
            limit: int = 5
    ) -> Dict[str, Any]:
        """
        Р–РµРєРµР»РµРЅРґС–СЂС–Р»РіРµРЅ Т±СЃС‹РЅС‹СЃС‚Р°СЂ Р°Р»Сѓ
        user_profile: {
            score: int (Р•РќРў Р±Р°Р»Р»РґР°СЂС‹),
            budget: int (Р±СЋРґР¶РµС‚),
            interests: str (Т›С‹Р·С‹Т“СѓС€С‹Р»С‹Т›С‚Р°СЂ),
            preferred_city: str (Т›Р°Р»Р°СѓС‹ Т›Р°Р»Р°),
            degree: str (bachelor/master/phd),
            need_dormitory: bool
        }
        """

        # Р‘Р°Р·Р°Р»С‹Т› С„РёР»СЊС‚СЂР°С†РёСЏ
        query = select(University)

        if user_profile.get('preferred_city'):
            query = query.where(University.city == user_profile['preferred_city'])

        if user_profile.get('need_dormitory'):
            query = query.where(University.has_dormitory == True)

        # РўРѕРї 15 СѓРЅРёРІРµСЂСЃРёС‚РµС‚С‚С– Р°Р»Сѓ (AI РєРµР№С–РЅС–СЂРµРє С‚ТЇР·РµС‚РµРґС–)
        query = query.order_by(University.rating.desc()).limit(15)

        result = await db.execute(query)
        candidates = result.scalars().all()

        if not candidates:
            return {"error": "РљСЂРёС‚РµСЂРёР№Р»РµСЂРіРµ СЃУ™Р№РєРµСЃ СѓРЅРёРІРµСЂСЃРёС‚РµС‚ С‚Р°Р±С‹Р»РјР°РґС‹"}

        # УСЂР±С–СЂ РєР°РЅРґРёРґР°С‚ ТЇС€С–РЅ РґРµСЂРµРєС‚РµСЂ
        candidates_data = []
        for uni in candidates:
            programs = await db.execute(
                select(Program).where(Program.university_id == uni.id)
            )
            programs_list = programs.scalars().all()

            # Р‘СЋРґР¶РµС‚РєРµ СЃУ™Р№РєРµСЃ Р±Р°Т“РґР°СЂР»Р°РјР°Р»Р°СЂРґС‹ С„РёР»СЊС‚СЂР»РµСѓ
            affordable_programs = [
                p for p in programs_list
                if p.price and user_profile.get('budget') and p.price <= user_profile['budget']
            ] if user_profile.get('budget') else programs_list

            candidates_data.append({
                "id": uni.id,
                "name": uni.name_ru,
                "city": uni.city,
                "rating": uni.rating,
                "programs_total": len(programs_list),
                "affordable_programs": len(affordable_programs),
                "has_dormitory": uni.has_dormitory,
                "employment_rate": uni.employment_rate,
                "description": uni.description[:300] if uni.description else ""
            })

        # AI Т±СЃС‹РЅС‹СЃС‹РЅ Р°Р»Сѓ
        rec_prompt = self._build_recommendation_prompt(user_profile, candidates_data)

        response = await self.client.chat.completions.create(
            model=self.model,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "РЎС–Р· СЃС‚СѓРґРµРЅС‚С‚РµСЂРіРµ СѓРЅРёРІРµСЂСЃРёС‚РµС‚ С‚Р°ТЈРґР°СѓРґР° РєУ©РјРµРєС‚РµСЃРµС‚С–РЅ РєРµТЈРµСЃС€С– Р±РѕР»Р°РјС‹Р·. "
                        "РћР»Р°СЂРґС‹ТЈ РїСЂРѕС„РёР»С–РЅРµ СЃР°Р№ РµТЈ Р¶Р°Т›СЃС‹ 5 РЅТ±СЃТ›Р°РЅС‹ Т±СЃС‹РЅС‹ТЈС‹Р·."
                    )
                },
                {"role": "user", "content": rec_prompt}
            ],
            temperature=0.5,
            response_format={"type": "json_object"}
        )

        recommendations = json.loads(response.choices[0].message.content)

        return recommendations

    def _build_recommendation_prompt(
            self,
            profile: Dict,
            candidates: List[Dict]
    ) -> str:
        """Т°СЃС‹РЅС‹СЃ РїСЂРѕРјРїС‚С‹РЅ Т›Т±СЂР°СЃС‚С‹СЂСѓ"""

        candidates_text = "\n".join([
            f"{i + 1}. {c['name']} (ID: {c['id']}) - Р РµР№С‚РёРЅРі: {c['rating']}, "
            f"Р‘Р°Т“РґР°СЂР»Р°РјР°Р»Р°СЂ: {c['programs_total']}, "
            f"ТљРѕР»Р¶РµС‚С–РјРґС–: {c['affordable_programs']}, "
            f"Р–Р°С‚Р°Т›С…Р°РЅР°: {'Р‘Р°СЂ' if c['has_dormitory'] else 'Р–РѕТ›'}"
            for i, c in enumerate(candidates)
        ])

        return f"""
**РЎРўРЈР”Р•РќРў РџР РћР¤РР›Р†:**
- Р•РќРў Р±Р°Р»Р»РґР°СЂС‹: {profile.get('score', 'РљУ©СЂСЃРµС‚С–Р»РјРµРіРµРЅ')}
- Р‘СЋРґР¶РµС‚: {profile.get('budget', 'РљУ©СЂСЃРµС‚С–Р»РјРµРіРµРЅ')} в‚ё
- ТљС‹Р·С‹Т“СѓС€С‹Р»С‹Т›С‚Р°СЂ: {profile.get('interests', 'РљУ©СЂСЃРµС‚С–Р»РјРµРіРµРЅ')}
- ТљР°Р»Р°СѓС‹ Т›Р°Р»Р°: {profile.get('preferred_city', 'РљРµР· РєРµР»РіРµРЅ')}
- Р”У™СЂРµР¶Рµ: {profile.get('degree', 'bachelor')}
- Р–Р°С‚Р°Т›С…Р°РЅР° РєРµСЂРµРє: {"РУ™" if profile.get('need_dormitory') else "Р–РѕТ›"}

**РљРђРќР”РР”РђРўРўРђР :**
{candidates_text}

**РўРђРџРЎР«Р РњРђ:**
Р•ТЈ Р¶Р°Т›СЃС‹ 5 СѓРЅРёРІРµСЂСЃРёС‚РµС‚С‚С– С‚Р°ТЈРґР°Рї, JSON С„РѕСЂРјР°С‚С‹РЅРґР° Р¶Р°СѓР°Рї Р±РµСЂС–ТЈС–Р·:

{{
  "top_recommendations": [
    {{
      "university_id": <id>,
      "match_score": <0-100 ТЇР№Р»РµСЃС–РјРґС–Р»С–Рє Р±Р°Р»Р»>,
      "reasons": [<РЅРµРіРµ Т±СЃС‹РЅС‹Р»Р°РґС‹>],
      "pros": [<Р°СЂС‚С‹Т›С€С‹Р»С‹Т›С‚Р°СЂ>],
      "cons": [<РєРµРјС€С–Р»С–РєС‚РµСЂ>],
      "suggested_programs": [<Т±СЃС‹РЅС‹Р»Р°С‚С‹РЅ Р±Р°Т“РґР°СЂР»Р°РјР°Р»Р°СЂ>]
    }}
  ],
  "overall_advice": "<Р¶Р°Р»РїС‹ РєРµТЈРµСЃ>",
  "next_steps": [<РєРµР»РµСЃС– Т›Р°РґР°РјРґР°СЂ>]
}}

РЎС‚СѓРґРµРЅС‚С‚С–ТЈ РјТЇРјРєС–РЅРґС–РєС‚РµСЂС– РјРµРЅ Т›С‹Р·С‹Т“СѓС€С‹Р»С‹Т›С‚Р°СЂС‹РЅ РµСЃРєРµСЂС–ТЈС–Р·.
"""


# API Endpoint ТЇС€С–РЅ Р¶Р°ТЈР° СЂРѕСѓС‚РµСЂ
# app/routers/ai_rating.py

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field
from typing import List, Optional

from app.db.database import get_db
from app.dependencies import get_current_user, has_admin_role
from app.db.models import User
from app.services.ai_rating_service import AIRatingService

router = APIRouter(prefix="/ai-rating", tags=["AI Rating"])


class RatingRequest(BaseModel):
    university_id: int


class CompareRequest(BaseModel):
    university_ids: List[int] = Field(..., min_items=2, max_items=5)
    budget: Optional[int] = None
    interests: Optional[str] = None
    score: Optional[int] = None
    city_preference: Optional[str] = None


class RecommendationRequest(BaseModel):
    score: int = Field(..., ge=0, le=140)
    budget: Optional[int] = Field(None, ge=0)
    interests: str
    preferred_city: Optional[str] = None
    degree: str = "bachelor"
    need_dormitory: bool = False


@router.post("/calculate/{university_id}")
async def calculate_university_rating(
        university_id: int,
        db: AsyncSession = Depends(get_db),
        current_user: User = Depends(get_current_user)
):
    """
    РЈРЅРёРІРµСЂСЃРёС‚РµС‚ ТЇС€С–РЅ AI СЂРµР№С‚РёРЅРіС–РЅ РµСЃРµРїС‚РµСѓ
    (РўРµРє Р°РґРјРёРЅРґРµСЂ ТЇС€С–РЅ)
    """
    if not has_admin_role(current_user):
        raise HTTPException(403, "РўРµРє Р°РґРјРёРЅРґРµСЂ СЂРµР№С‚РёРЅРі РµСЃРµРїС‚РµР№ Р°Р»Р°РґС‹")

    service = AIRatingService()
    result = await service.calculate_ai_rating(university_id, db)

    return result


@router.post("/compare")
async def compare_universities(
        request: CompareRequest,
        db: AsyncSession = Depends(get_db)
):
    """
    РЈРЅРёРІРµСЂСЃРёС‚РµС‚С‚РµСЂРґС– AI Р°СЂТ›С‹Р»С‹ СЃР°Р»С‹СЃС‚С‹СЂСѓ
    """
    service = AIRatingService()

    user_prefs = {
        "budget": request.budget,
        "interests": request.interests,
        "score": request.score,
        "city_preference": request.city_preference
    }

    result = await service.compare_universities_ai(
        request.university_ids,
        db,
        user_prefs
    )

    return result


@router.post("/recommend")
async def get_recommendations(
        request: RecommendationRequest,
        db: AsyncSession = Depends(get_db)
):
    """
    Р–РµРєРµР»РµРЅРґС–СЂС–Р»РіРµРЅ СѓРЅРёРІРµСЂСЃРёС‚РµС‚ Т±СЃС‹РЅС‹СЃС‚Р°СЂС‹РЅ Р°Р»Сѓ
    """
    service = AIRatingService()

    result = await service.get_personalized_recommendations(
        user_profile=request.model_dump(),
        db=db
    )

    return result


@router.post("/batch-calculate")
async def batch_calculate_ratings(
        db: AsyncSession = Depends(get_db),
        current_user: User = Depends(get_current_user)
):
    """
    Р‘Р°СЂР»С‹Т› СѓРЅРёРІРµСЂСЃРёС‚РµС‚С‚РµСЂ ТЇС€С–РЅ СЂРµР№С‚РёРЅРіС‚С– Т›Р°Р№С‚Р° РµСЃРµРїС‚РµСѓ
    (РўРµРє Р°РґРјРёРЅРґРµСЂ ТЇС€С–РЅ)
    """
    if not has_admin_role(current_user):
        raise HTTPException(403, "ТљРѕР» Р¶РµС‚С–РјРґС– РµРјРµСЃ")

    from app.db.models import University
    from sqlalchemy import select

    unis = await db.execute(select(University))
    all_unis = unis.scalars().all()

    service = AIRatingService()
    results = []

    for uni in all_unis[:10]:  # РђР»Т“Р°С€Т›С‹ 10 ТЇС€С–РЅ (demo)
        try:
            result = await service.calculate_ai_rating(uni.id, db)
            results.append({"university_id": uni.id, "status": "success", "rating": result.get("overall_rating")})
        except Exception as e:
            results.append({"university_id": uni.id, "status": "error", "error": str(e)})

    return {"processed": len(results), "results": results}
