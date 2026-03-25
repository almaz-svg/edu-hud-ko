import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from './LanguageContext';
import { useLanguage } from './useLanguage';

const LanguageProbe = () => {
  const { language } = useLanguage();
  return <div>{language}</div>;
};

describe('LanguageProvider', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window.navigator, 'language', {
      value: 'ru-RU',
      configurable: true,
    });
  });

  it('uses browser language when nothing is stored', () => {
    Object.defineProperty(window.navigator, 'language', {
      value: 'en-US',
      configurable: true,
    });

    render(
      <LanguageProvider>
        <LanguageProbe />
      </LanguageProvider>
    );

    expect(screen.getByText('en')).toBeInTheDocument();
  });

  it('restores saved language from localStorage', () => {
    localStorage.setItem('app_language', 'kz');

    render(
      <LanguageProvider>
        <LanguageProbe />
      </LanguageProvider>
    );

    expect(screen.getByText('kz')).toBeInTheDocument();
  });
});
