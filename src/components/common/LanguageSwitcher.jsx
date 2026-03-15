import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useLanguage } from '../../context/useLanguage';

const LanguageSwitcher = ({ compact = false }) => {
  const { language, setLanguage, languageOptions } = useLanguage();

  return (
    <div className={cn(
      'inline-flex items-center gap-1 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] p-1 shadow-sm',
      compact && 'rounded-xl'
    )}>
      {languageOptions.map((option) => {
        const active = option.code === language;
        return (
          <button
            key={option.code}
            type="button"
            onClick={() => setLanguage(option.code)}
            className={cn(
              'inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold transition',
              active
                ? 'bg-[color:var(--accent-strong)] text-white shadow-sm'
                : 'text-[color:var(--muted)] hover:bg-[color:var(--surface-muted)] hover:text-[color:var(--text)]'
            )}
            title={option.label}
            aria-label={option.label}
          >
            <span>{option.shortLabel}</span>
            {active && <Check className="h-3.5 w-3.5" />}
          </button>
        );
      })}
    </div>
  );
};

export default LanguageSwitcher;

