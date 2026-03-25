import { useCallback, useEffect, useMemo, useState } from 'react';
import { LanguageContext } from './LanguageContextValue';

const LANGUAGE_OPTIONS = [
  { code: 'ru', shortLabel: 'RU', label: 'Русский' },
  { code: 'kz', shortLabel: 'KZ', label: 'Қазақша' },
  { code: 'en', shortLabel: 'EN', label: 'English' },
];
const LANGUAGE_ALIASES = {
  ru: 'ru',
  'ru-ru': 'ru',
  russian: 'ru',
  kz: 'kz',
  kk: 'kz',
  'kk-kz': 'kz',
  kazakh: 'kz',
  en: 'en',
  'en-us': 'en',
  'en-gb': 'en',
  english: 'en',
};

function resolveByPath(object, path) {
  return path.split('.').reduce((acc, key) => (acc && acc[key] != null ? acc[key] : undefined), object);
}

function resolveInitialLanguage() {
  if (typeof window === 'undefined') {
    return 'ru';
  }

  const storedLanguage = window.localStorage.getItem('app_language');
  if (storedLanguage && LANGUAGE_ALIASES[storedLanguage.toLowerCase()]) {
    return LANGUAGE_ALIASES[storedLanguage.toLowerCase()];
  }

  const browserLanguage = window.navigator.language || window.navigator.languages?.[0] || 'ru';
  return LANGUAGE_ALIASES[browserLanguage.toLowerCase()] || LANGUAGE_ALIASES[browserLanguage.slice(0, 2).toLowerCase()] || 'ru';
}

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(resolveInitialLanguage);
  const [messages, setMessages] = useState({});

  useEffect(() => {
    localStorage.setItem('app_language', language);
    document.documentElement.lang = language === 'kz' ? 'kk' : language;
  }, [language]);

  const t = useMemo(() => (
    (path, fallback = path) => resolveByPath(messages[language] || {}, path) ?? fallback
  ), [language, messages]);

  const registerMessages = useCallback((pageId, pageMessages) => {
    setMessages((prev) => ({
      ...prev,
      ru: { ...(prev.ru || {}), [pageId]: pageMessages.ru || {} },
      kz: { ...(prev.kz || {}), [pageId]: pageMessages.kz || {} },
      en: { ...(prev.en || {}), [pageId]: pageMessages.en || {} },
    }));
  }, []);

  const localizeEntityField = useCallback((entity, baseField = 'name') => {
    if (!entity) return '';
    const preferredField = `${baseField}_${language}`;
    const fallbackFields = [`${baseField}_ru`, `${baseField}_kz`, `${baseField}_en`, baseField, 'title', 'name'];
    return entity[preferredField] || fallbackFields.map((field) => entity[field]).find(Boolean) || '';
  }, [language]);

  const value = useMemo(() => ({ language, setLanguage, languageOptions: LANGUAGE_OPTIONS, t, registerMessages, localizeEntityField }), [language, t, registerMessages, localizeEntityField]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};
