from __future__ import annotations

import json
import logging
import re
import joblib
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.services.text_normalization_service import TextNormalizationService

logger = logging.getLogger(__name__)
DATA_PATH = Path(__file__).resolve().parents[1] / 'data' / 'nlp' / 'profession_labels.json'
ARTIFACT_PATH = Path(__file__).resolve().parents[2] / 'artifacts' / 'nlp' / 'profession_classifier.joblib'


class ProfessionClassifierService:
    _ml_pipeline = None
    _ml_loaded = False

    @classmethod
    def _load_ml_pipeline(cls):
        if cls._ml_loaded:
            return cls._ml_pipeline
            
        try:
            if ARTIFACT_PATH.exists():
                cls._ml_pipeline = joblib.load(ARTIFACT_PATH)
                logger.info("Profession classifier ML model loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load ML model: {e}")
            
        cls._ml_loaded = True
        return cls._ml_pipeline

    @staticmethod
    @lru_cache(maxsize=1)
    def _load_profiles() -> list[dict[str, Any]]:
        payload = json.loads(DATA_PATH.read_text(encoding='utf-8'))
        return payload.get('labels', [])

    @staticmethod
    def _contains_keyword(normalized_text: str, keyword: str) -> bool:
        normalized_keyword = TextNormalizationService.compact_for_matching(keyword)
        if not normalized_keyword:
            return False

        if re.search(r'[^a-zа-я0-9 ]', normalized_keyword):
            return normalized_keyword in normalized_text

        pattern = re.compile(rf'(?<![a-zа-я0-9]){re.escape(normalized_keyword)}(?![a-zа-я0-9])')
        return bool(pattern.search(normalized_text))

    @classmethod
    def classify_text(
        cls,
        text: str,
        extracted_skill_names: list[str] | None = None,
        target_profession: str | None = None,
    ) -> dict[str, Any]:
        extracted_skill_names = extracted_skill_names or []
        
        # Try ML Baseline first
        pipeline = cls._load_ml_pipeline()
        if pipeline:
            try:
                probs = pipeline.predict_proba([text])[0]
                classes = pipeline.classes_
                sorted_indices = probs.argsort()[::-1]
                
                predictions = []
                for idx in sorted_indices[:3]:
                    predictions.append({
                        'slug': classes[idx],
                        'name': classes[idx].replace('_', ' ').title(),
                        'confidence': round(float(probs[idx]), 3),
                        'score': round(float(probs[idx] * 10), 2),
                    })
                
                best_class = classes[sorted_indices[0]]
                best_name = best_class.replace('_', ' ').title()
                
                return {
                    'predicted_role_family': best_name,
                    'top_predictions': predictions,
                    'matched_keywords': [],
                    'matched_skills': extracted_skill_names,
                    'adjacent_roles': [],
                    'classifier_mode': 'ml_baseline',
                }
            except Exception as e:
                logger.error(f"ML prediction failed, falling back to rules: {e}")

        # Fallback to Rule-based Baseline
        normalized_text = TextNormalizationService.compact_for_matching(text)
        normalized_target = TextNormalizationService.compact_for_matching(target_profession or '')
        extracted_lookup = {skill.lower() for skill in extracted_skill_names}

        scored_profiles: list[dict[str, Any]] = []
        for profile in cls._load_profiles():
            score = 0.0
            matched_keywords: list[str] = []
            matched_skills: list[str] = []

            for keyword in profile.get('keywords') or []:
                if cls._contains_keyword(normalized_text, keyword):
                    score += 2.5 if len(keyword.split()) > 1 else 1.6
                    matched_keywords.append(keyword)

            for skill_name in profile.get('skills') or []:
                if skill_name.lower() in extracted_lookup:
                    score += 3.0
                    matched_skills.append(skill_name)

            if normalized_target:
                display_name = TextNormalizationService.compact_for_matching(profile.get('display_name', ''))
                if display_name == normalized_target:
                    score += 4.0
                elif any(token and token in display_name for token in normalized_target.split()):
                    score += 1.5

            scored_profiles.append({
                'slug': profile['slug'],
                'display_name': profile['display_name'],
                'score': round(score, 2),
                'matched_keywords': matched_keywords[:5],
                'matched_skills': matched_skills[:5],
                'adjacent_roles': profile.get('adjacent_roles') or [],
            })

        scored_profiles.sort(key=lambda item: item['score'], reverse=True)
        top_profiles = scored_profiles[:3]
        positive_total = sum(max(item['score'], 0.0) for item in top_profiles)

        if positive_total <= 0:
            fallback = top_profiles[0] if top_profiles else {
                'slug': 'unknown',
                'display_name': target_profession or 'Software Engineer',
                'score': 0.0,
                'matched_keywords': [],
                'matched_skills': [],
                'adjacent_roles': [],
            }
            return {
                'predicted_role_family': fallback['display_name'],
                'top_predictions': [{
                    'slug': fallback['slug'],
                    'name': fallback['display_name'],
                    'confidence': 0.34,
                    'score': fallback['score'],
                }],
                'matched_keywords': [],
                'matched_skills': [],
                'adjacent_roles': fallback.get('adjacent_roles') or [],
                'classifier_mode': 'rules',
            }

        predictions = []
        for profile in top_profiles:
            confidence = round(profile['score'] / positive_total, 3) if positive_total else 0.0
            predictions.append({
                'slug': profile['slug'],
                'name': profile['display_name'],
                'confidence': confidence,
                'score': profile['score'],
            })

        best = top_profiles[0]
        return {
            'predicted_role_family': best['display_name'],
            'top_predictions': predictions,
            'matched_keywords': best['matched_keywords'],
            'matched_skills': best['matched_skills'],
            'adjacent_roles': best.get('adjacent_roles') or [],
            'classifier_mode': 'rules',
        }
