import { Moon, Sun } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useTheme } from '../../context/useTheme';
import { usePageTranslations } from '../../utils/usePageTranslations';

const messages = {
  ru: {
    current: 'Тема',
    light: 'Светлая',
    dark: 'Темная',
    switchToLight: 'Переключить на светлую тему',
    switchToDark: 'Переключить на темную тему',
  },
  kz: {
    current: 'Тақырып',
    light: 'Жарық',
    dark: 'Қараңғы',
    switchToLight: 'Жарық тақырыпқа ауысу',
    switchToDark: 'Қараңғы тақырыпқа ауысу',
  },
  en: {
    current: 'Theme',
    light: 'Light',
    dark: 'Dark',
    switchToLight: 'Switch to light theme',
    switchToDark: 'Switch to dark theme',
  },
};

const ThemeToggle = ({ compact = false }) => {
  const { theme, toggleTheme } = useTheme();
  const { t } = usePageTranslations('themeToggle', messages);
  const isDark = theme === 'dark';
  const title = isDark ? t('switchToLight') : t('switchToDark');

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cn(
        'inline-flex items-center gap-2 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-3 py-2 text-sm font-semibold text-[color:var(--text-soft)] shadow-sm transition hover:bg-[color:var(--surface-muted)] hover:text-[color:var(--text)]',
        compact && 'h-10 w-10 justify-center rounded-xl px-0 py-0'
      )}
      title={title}
      aria-label={title}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {!compact ? (
        <span>
          {t('current')}: {isDark ? t('dark') : t('light')}
        </span>
      ) : null}
    </button>
  );
};

export default ThemeToggle;
