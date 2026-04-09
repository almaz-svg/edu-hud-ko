from __future__ import annotations

import html
import re


class TextNormalizationService:
    @staticmethod
    def normalize_text(text: str) -> str:
        if not text:
            return ''

        normalized = html.unescape(text)
        normalized = normalized.replace('\x00', ' ')
        normalized = re.sub(r'<[^>]+>', ' ', normalized)
        normalized = normalized.replace('\u2022', ' ')
        normalized = normalized.replace('\u00a0', ' ')
        normalized = re.sub(r'[\t\r\f\v]+', ' ', normalized)
        normalized = re.sub(r' *\n *', '\n', normalized)
        normalized = re.sub(r'[ ]{2,}', ' ', normalized)
        normalized = re.sub(r'\n{3,}', '\n\n', normalized)
        return normalized.strip()

    @staticmethod
    def compact_for_matching(text: str) -> str:
        compact = TextNormalizationService.normalize_text(text).lower()
        compact = re.sub(r'[ ]{2,}', ' ', compact)
        return compact.strip()

    @staticmethod
    def split_non_empty_lines(text: str) -> list[str]:
        return [line.strip() for line in TextNormalizationService.normalize_text(text).splitlines() if line.strip()]
