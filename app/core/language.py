from __future__ import annotations

from typing import Literal

SupportedLanguage = Literal['ru', 'kz', 'en']
SUPPORTED_LANGUAGES = {'ru', 'kz', 'en'}


def normalize_language(language: str | None) -> SupportedLanguage:
    if not language:
        return 'ru'

    normalized = language.strip().lower()
    aliases = {
        'ru': 'ru',
        'rus': 'ru',
        'russian': 'ru',
        'kz': 'kz',
        'kk': 'kz',
        'kaz': 'kz',
        'kazakh': 'kz',
        'қазақ': 'kz',
        'en': 'en',
        'eng': 'en',
        'english': 'en',
    }
    return aliases.get(normalized, 'ru')


def language_name(language: str | None) -> str:
    normalized = normalize_language(language)
    return {
        'ru': 'Russian',
        'kz': 'Kazakh',
        'en': 'English',
    }[normalized]


def language_instruction(language: str | None) -> str:
    normalized = normalize_language(language)
    return {
        'ru': 'Respond strictly in Russian.',
        'kz': 'Respond strictly in Kazakh.',
        'en': 'Respond strictly in English.',
    }[normalized]


def pick_text(language: str | None, ru: str, kz: str, en: str) -> str:
    normalized = normalize_language(language)
    if normalized == 'kz':
        return kz
    if normalized == 'en':
        return en
    return ru
