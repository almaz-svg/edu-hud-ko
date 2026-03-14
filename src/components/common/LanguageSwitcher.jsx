import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useLanguage } from '../../context/useLanguage';

const LanguageSwitcher = ({ compact = false }) => {
  const { language, setLanguage, languageOptions } = useLanguage();

  return (
    <div className={cn(
      'inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm',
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
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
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

