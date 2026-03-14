import { useEffect } from 'react';
import { useLanguage } from '../context/useLanguage';

export const usePageTranslations = (pageId, messages) => {
  const languageContext = useLanguage();
  const { registerMessages } = languageContext;

  useEffect(() => {
    registerMessages(pageId, messages);
  }, [registerMessages, pageId, messages]);

  return {
    ...languageContext,
    t: (key, fallback) => languageContext.t(`${pageId}.${key}`, fallback),
  };
};

