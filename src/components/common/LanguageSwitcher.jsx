import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useLanguage } from '../../context/useLanguage';

const LanguageSwitcher = ({ compact = false }) => {
  const { language, setLanguage, languageOptions } = useLanguage();

  return (
    <div className={cn(
      'inline-flex max-w-full items-center gap-1 rounded-2xl border border-(--border) bg-(--surface-solid) p-1 shadow-sm',
      compact && 'gap-0.5 rounded-[1rem]'
    )}>
      {languageOptions.map((option) => {
        const active = option.code === language;
        return (
          <button
            key={option.code}
            type="button"
            onClick={() => setLanguage(option.code)}
            className={cn(
              'inline-flex items-center gap-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition',
              compact && 'rounded-[0.85rem] px-2.5',
              active
                ? 'bg-(--accent-strong) text-white shadow-sm'
                : 'text-(--muted) hover:bg-(--surface-muted) hover:text-(--text)'
            )}
            title={option.label}
            aria-label={option.label}
          >
            <span>{option.shortLabel}</span>
            {active && <Check className={cn('h-3.5 w-3.5', compact && 'h-3 w-3')} />}
          </button>
        );
      })}
    </div>
  );
};

export default LanguageSwitcher;
