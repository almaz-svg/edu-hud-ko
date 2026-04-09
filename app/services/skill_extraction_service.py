from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.services.text_normalization_service import TextNormalizationService

try:
    from rapidfuzz import fuzz
except ImportError:  # pragma: no cover
    fuzz = None


DATA_PATH = Path(__file__).resolve().parents[1] / 'data' / 'nlp' / 'skill_taxonomy.json'


class SkillExtractionService:
    @staticmethod
    @lru_cache(maxsize=1)
    def _load_taxonomy() -> list[dict[str, Any]]:
        payload = json.loads(DATA_PATH.read_text(encoding='utf-8'))
        return payload.get('skills', [])

    @staticmethod
    def _find_alias_match(alias: str, normalized_text: str) -> tuple[int, int] | None:
        alias = alias.strip().lower()
        if not alias:
            return None

        if re.search(r'[^a-zа-я0-9 ]', alias):
            index = normalized_text.find(alias)
            return (index, index + len(alias)) if index >= 0 else None

        pattern = re.compile(rf'(?<![a-zа-я0-9]){re.escape(alias)}(?![a-zа-я0-9])')
        match = pattern.search(normalized_text)
        if not match:
            return None
        return match.start(), match.end()

    @staticmethod
    def _extract_fragment(text: str, start: int, end: int) -> str:
        left = max(0, start - 30)
        right = min(len(text), end + 30)
        return text[left:right].strip()

    @staticmethod
    def extract_skills(text: str) -> list[dict[str, Any]]:
        normalized_text = TextNormalizationService.compact_for_matching(text)
        if not normalized_text:
            return []

        results_by_name: dict[str, dict[str, Any]] = {}
        lines = TextNormalizationService.split_non_empty_lines(text)

        for entry in SkillExtractionService._load_taxonomy():
            canonical_name = entry['name']
            aliases = [canonical_name, *(entry.get('aliases') or [])]
            best_match: dict[str, Any] | None = None

            for alias in aliases:
                alias_normalized = TextNormalizationService.compact_for_matching(alias)
                match = SkillExtractionService._find_alias_match(alias_normalized, normalized_text)
                if match:
                    start, end = match
                    confidence = 0.99 if canonical_name.lower() == alias_normalized else 0.95
                    candidate = {
                        'skill_name': canonical_name,
                        'match_type': 'exact' if confidence > 0.98 else 'alias',
                        'confidence': confidence,
                        'source_fragment': SkillExtractionService._extract_fragment(normalized_text, start, end),
                        'category': entry.get('category'),
                    }
                    if best_match is None or candidate['confidence'] > best_match['confidence']:
                        best_match = candidate
                    continue

                if fuzz and len(alias_normalized) >= 5:
                    best_score = 0
                    best_line = None
                    for line in lines:
                        line_normalized = TextNormalizationService.compact_for_matching(line)
                        score = fuzz.partial_ratio(alias_normalized, line_normalized)
                        if score > best_score:
                            best_score = score
                            best_line = line.strip()
                    if best_score >= 92 and best_line:
                        candidate = {
                            'skill_name': canonical_name,
                            'match_type': 'fuzzy',
                            'confidence': round(best_score / 100, 2),
                            'source_fragment': best_line[:120],
                            'category': entry.get('category'),
                        }
                        if best_match is None or candidate['confidence'] > best_match['confidence']:
                            best_match = candidate

            if best_match:
                current = results_by_name.get(canonical_name)
                if current is None or best_match['confidence'] > current['confidence']:
                    results_by_name[canonical_name] = best_match

        return sorted(results_by_name.values(), key=lambda item: (-item['confidence'], item['skill_name']))
