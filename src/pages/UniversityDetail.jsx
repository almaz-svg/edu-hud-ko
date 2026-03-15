import { useState, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe,
  Heart,
  MapPin,
  Phone,
  RefreshCw,
  School,
  Sparkles,
  Star,
  Wallet,
  Edit2,
  Check,
  X
} from 'lucide-react';
import { favoritesAPI, universitiesAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { formatRating } from '../utils/formatRating';
import { cn } from '../utils/cn';
import { useAuth } from '../context/AuthContext';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    loading: 'Загрузка данных учреждения...',
    notFound: 'Учреждение не найдено.',
    institution: 'Учреждение',
    university: 'Университет',
    college: 'Колледж',
    public: 'Государственный',
    private: 'Частный',
    international: 'Международный',
    addFavorite: 'Добавить в избранное',
    removeFavorite: 'Убрать из избранного',
    visitSite: 'Перейти на сайт',
    about: 'Об учреждении',
    contacts: 'Контакты',
    programs: 'Программы',
    officialPreview: 'ETL preview с официального сайта',
    officialPreviewText: 'Этот блок собирается автоматически из официального сайта и помогает быстро увидеть полезные сигналы до полной ручной проверки.',
    sourcePages: 'Источник',
    dormitory: 'Общежитие',
    grants: 'Гранты и стипендии',
    tuition: 'Стоимость',
    dataFreshness: 'Свежесть данных',
    registrySync: 'Синхронизация реестра',
    websiteEtl: 'Website ETL',
    noPrograms: 'Пока нет структурированных программ. Ниже показан preview из ETL.',
    noPreview: 'ETL preview для этого учреждения пока не собран.',
    students: 'Студенты',
    founded: 'Основан',
    employment: 'Трудоустройство',
    pricePerYear: 'в год',
    quickFacts: 'Быстрые ориентиры',
    heroLead: 'Собрали в одном месте основную информацию, контакты, программы и сигналы с официального сайта, чтобы выбор был спокойнее.',
    backToCatalog: 'Назад к каталогу',
    overview: 'Что важно знать сейчас',
    noDescription: 'Описание пока не заполнено. Ниже доступны структурированные данные, контакты и ETL preview.',
    availability: 'Доступность',
    dormitoryAvailable: 'Общежитие подтверждено',
    dormitoryUnknown: 'Данные об общежитии уточняются',
    grantsAvailable: 'Есть сигналы по грантам',
    grantsUnknown: 'Грантовые данные уточняются',
    monthly: 'в месяц',
    na: 'n/a',
    degree: {
      bachelor: 'Бакалавриат',
      master: 'Магистратура',
      phd: 'Докторантура',
      college: 'Программа колледжа',
      residency: 'Резидентура',
    },
  },
  kz: {
    loading: 'Мекеме деректері жүктелуде...',
    notFound: 'Мекеме табылмады.',
    institution: 'Мекеме',
    university: 'Университет',
    college: 'Колледж',
    public: 'Мемлекеттік',
    private: 'Жекеменшік',
    international: 'Халықаралық',
    addFavorite: 'Таңдаулыға қосу',
    removeFavorite: 'Таңдаулыдан алып тастау',
    visitSite: 'Сайтқа өту',
    about: 'Мекеме туралы',
    contacts: 'Байланыс',
    programs: 'Бағдарламалар',
    officialPreview: 'Ресми сайттан ETL preview',
    officialPreviewText: 'Бұл блок ресми сайттан автоматты түрде жиналады және толық қолмен тексеруге дейін маңызды сигналдарды тез көруге көмектеседі.',
    sourcePages: 'Дереккөз',
    dormitory: 'Жатақхана',
    grants: 'Гранттар мен шәкіртақылар',
    tuition: 'Құны',
    dataFreshness: 'Дерек өзектілігі',
    registrySync: 'Реестр синхрондауы',
    websiteEtl: 'Website ETL',
    noPrograms: 'Құрылымдалған бағдарламалар әзірге жоқ. Төменде ETL preview көрсетіледі.',
    noPreview: 'Бұл мекеме үшін ETL preview әлі жиналмаған.',
    students: 'Студенттер',
    founded: 'Құрылған',
    employment: 'Жұмысқа орналасу',
    pricePerYear: 'жылына',
    quickFacts: 'Жылдам бағдарлар',
    heroLead: 'Негізгі ақпаратты, байланыстарды, бағдарламаларды және ресми сайттан алынған сигналдарды бір жерде жинадық.',
    backToCatalog: 'Каталогқа оралу',
    overview: 'Қазір білу маңызды',
    noDescription: 'Сипаттама әлі толтырылмаған. Төменде құрылымдалған деректер, байланыстар және ETL preview берілген.',
    availability: 'Қолжетімділік',
    dormitoryAvailable: 'Жатақхана бар',
    dormitoryUnknown: 'Жатақхана деректері нақтылануда',
    grantsAvailable: 'Грант бойынша сигналдар бар',
    grantsUnknown: 'Грант деректері нақтылануда',
    monthly: 'айына',
    na: 'n/a',
    degree: {
      bachelor: 'Бакалавриат',
      master: 'Магистратура',
      phd: 'Докторантура',
      college: 'Колледж бағдарламасы',
      residency: 'Резидентура',
    },
  },
  en: {
    loading: 'Loading institution data...',
    notFound: 'Institution not found.',
    institution: 'Institution',
    university: 'University',
    college: 'College',
    public: 'Public',
    private: 'Private',
    international: 'International',
    addFavorite: 'Add to favorites',
    removeFavorite: 'Remove from favorites',
    visitSite: 'Visit website',
    about: 'About the institution',
    contacts: 'Contacts',
    programs: 'Programs',
    officialPreview: 'Official website ETL preview',
    officialPreviewText: 'This block is collected automatically from the official website and helps you inspect useful signals before full manual verification.',
    sourcePages: 'Source pages',
    dormitory: 'Dormitory',
    grants: 'Grants and scholarships',
    tuition: 'Tuition',
    dataFreshness: 'Data freshness',
    registrySync: 'Registry sync',
    websiteEtl: 'Website ETL',
    noPrograms: 'No structured programs yet. The ETL preview is shown below.',
    noPreview: 'No ETL preview has been collected for this institution yet.',
    students: 'Students',
    founded: 'Founded',
    employment: 'Employment',
    pricePerYear: 'per year',
    quickFacts: 'Quick facts',
    heroLead: 'We gathered the main details, contacts, programs, and official-site signals in one place so the decision feels calmer.',
    backToCatalog: 'Back to catalog',
    overview: 'What matters right now',
    noDescription: 'No description has been added yet. Structured data, contacts, and the ETL preview are still available below.',
    availability: 'Availability',
    dormitoryAvailable: 'Dormitory confirmed',
    dormitoryUnknown: 'Dormitory data is being clarified',
    grantsAvailable: 'Grant signals available',
    grantsUnknown: 'Grant data is being clarified',
    monthly: 'per month',
    na: 'n/a',
    degree: {
      bachelor: 'Bachelor',
      master: 'Master',
      phd: 'PhD',
      college: 'College program',
      residency: 'Residency',
    },
  },
};

const localeMap = {
  ru: 'ru-RU',
  kz: 'kk-KZ',
  en: 'en-GB',
};

function formatMoney(value, language, fallback) {
  if (value == null) {
    return fallback;
  }

  return `${new Intl.NumberFormat(localeMap[language] || 'en-GB').format(value)} KZT`;
}

function formatDate(value, language) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(localeMap[language] || 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function extractTuitionRange(university, preview) {
  const prices = (university?.programs || [])
    .map((program) => program.price)
    .filter((price) => price != null);

  if (prices.length > 0) {
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };
  }

  if (preview?.tuition_min != null || preview?.tuition_max != null) {
    return {
      min: preview.tuition_min,
      max: preview.tuition_max,
    };
  }

  return null;
}

const MetricCard = ({ icon, label, value, accentClass = 'from-sky-500 to-cyan-500' }) => {
  const Icon = icon;

  return (
    <Card className="student-cta-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{label}</div>
          <div className="mt-3 text-2xl font-bold text-[color:var(--text)]">{value}</div>
        </div>
        <div className={cn('rounded-2xl bg-gradient-to-br p-3 text-white shadow-lg', accentClass)}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
};

const ContactRow = ({ icon, value }) => {
  const Icon = icon;

  return (
    <div className="flex items-start gap-3 rounded-2xl student-subtle-panel px-4 py-3">
      <div className="student-icon-badge rounded-2xl p-2">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1 break-words text-sm app-text-soft">{value}</div>
    </div>
  );
};

const PreviewBox = ({ title, icon, children }) => {
  const Icon = icon;

  return (
    <div className="rounded-[1.6rem] border app-border bg-[color:var(--surface-solid)] p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[color:var(--text)]">
        <Icon className="h-4 w-4 text-sky-600" />
        {title}
      </div>
      {children}
    </div>
  );
};

const FreshnessRow = ({ label, value, fallback }) => (
  <div className="flex items-center justify-between gap-4 rounded-2xl student-subtle-panel px-4 py-3 text-sm">
    <span className="app-text-muted">{label}</span>
    <span className="font-semibold text-[color:var(--text)]">{value || fallback}</span>
  </div>
);

const UniversityDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();  
  const queryClient = useQueryClient();
  const { t, localizeEntityField, language } = usePageTranslations('universityDetail', messages);

  const [imageError, setImageError] = useState(false);
  const [isEditingLogo, setIsEditingLogo] = useState(false);
  const [logoInput, setLogoInput] = useState('');

  const { data: uni, isLoading } = useQuery({
    queryKey: ['university', id],
    queryFn: () => universitiesAPI.getById(id).then((res) => res.data),
    enabled: Boolean(id),
  });

  const { data: isFavorite = false } = useQuery({
    queryKey: ['isFavorite', id],
    queryFn: () => favoritesAPI.checkIsFavorite(id).then((res) => res.data.is_favorite),
    enabled: Boolean(id) && isAuthenticated,
    retry: false,
  });

  const favoriteMutation = useMutation({
    mutationFn: async () => {
      if (!isAuthenticated) {
        throw new Error('AUTH_REQUIRED');
      }

      return isFavorite ? favoritesAPI.removeFromFavorites(id) : favoritesAPI.addToFavorites(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['isFavorite', id] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
    onError: (error) => {
      if (error.message === 'AUTH_REQUIRED') {
        navigate('/login');
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data) => universitiesAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['university', id] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
      setIsEditingLogo(false);
      setImageError(false); 
    },
  });

  const typeLabel = useMemo(() => ({
    public: t('public'),
    private: t('private'),
    international: t('international'),
  }[uni?.type] || uni?.type || t('public')), [t, uni?.type]);

  if (isLoading) {
    return (
      <Card className="rounded-[2rem] py-16 text-center">
        <div className="text-base font-medium text-[color:var(--text)]">{t('loading')}</div>
      </Card>
    );
  }

  if (!uni) {
    return (
      <Card className="rounded-[2rem] py-16 text-center">
        <div className="text-base font-medium text-[color:var(--text)]">{t('notFound')}</div>
        <button
          type="button"
          onClick={() => navigate('/catalog')}
          className="student-button-secondary mt-5 rounded-2xl px-5 py-3 text-sm font-semibold"
        >
          {t('backToCatalog')}
        </button>
      </Card>
    );
  }

  const preview = uni.etl_preview;
  const previewPrograms = preview?.programs_preview || [];
  const previewGrants = preview?.grants_preview || [];
  const previewDormitory = preview?.dormitory_summary;
  const displayedPrograms = Array.isArray(uni.programs) ? uni.programs : [];
  const institutionKindLabel = uni.institution_kind === 'college' ? t('college') : t('university');
  const tuitionRange = extractTuitionRange(uni, preview);
  const favoriteLabel = isFavorite ? t('removeFavorite') : t('addFavorite');
  const heroTitle = localizeEntityField(uni);
  const description = uni.description || uni.mission || t('noDescription');

  const quickFacts = [
    {
      label: t('students'),
      value: uni.total_students ? uni.total_students.toLocaleString(localeMap[language] || 'en-GB') : t('na'),
      icon: School,
      accentClass: 'from-sky-500 to-cyan-500',
    },
    {
      label: t('employment'),
      value: uni.employment_rate != null ? `${uni.employment_rate}%` : t('na'),
      icon: CheckCircle2,
      accentClass: 'from-emerald-500 to-teal-500',
    },
    {
      label: t('founded'),
      value: uni.founded_year || t('na'),
      icon: RefreshCw,
      accentClass: 'from-violet-500 to-fuchsia-500',
    },
    {
      label: t('tuition'),
      value: tuitionRange
        ? `${formatMoney(tuitionRange.min, language, t('na'))}${tuitionRange.max && tuitionRange.max !== tuitionRange.min ? ` - ${formatMoney(tuitionRange.max, language, t('na'))}` : ''}`
        : t('na'),
      icon: Wallet,
      accentClass: 'from-amber-500 to-orange-500',
    },
  ];

  const availability = [
    {
      icon: Building2,
      label: t('dormitory'),
      value: previewDormitory?.description || (uni.has_dormitory ? t('dormitoryAvailable') : t('dormitoryUnknown')),
    },
    {
      icon: Sparkles,
      label: t('grants'),
      value: previewGrants.length ? t('grantsAvailable') : t('grantsUnknown'),
    },
  ];

  return (
    <div className="space-y-8 pb-10">
      <section className="student-hero rounded-[2rem] px-6 py-8 sm:px-8 lg:px-10">
        <div className="student-soft-grid absolute inset-0 opacity-60" />
        <div className="relative z-10 grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="max-w-3xl">
            <button
              type="button"
              onClick={() => navigate('/catalog')}
              className="student-badge rounded-full px-4 py-2 text-sm font-medium"
            >
              <ArrowLeft className="h-4 w-4 text-sky-600" />
              {t('backToCatalog')}
            </button>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="student-hero-chip rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em]">
                {institutionKindLabel}
              </span>
              <span className="student-hero-chip rounded-full px-4 py-2 text-sm font-medium">
                {typeLabel}
              </span>
              <span className="student-hero-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {formatRating(uni.rating, { empty: t('na') })}
              </span>
            </div>

            <div className="mt-6 flex items-start gap-4">
              <div className="student-hero-panel flex h-20 w-20 shrink-0 items-center justify-center rounded-[1.75rem] p-3 shadow-lg">
                {uni.logo_url ? (
                  <img src={uni.logo_url} alt={heroTitle} className="h-full w-full rounded-[1.2rem] object-contain" />
                ) : (
                  <Building2 className="h-10 w-10 text-sky-700" />
                )}
              </div>
              <div>
                <h1 className="text-4xl font-bold tracking-tight text-[color:var(--text)] sm:text-5xl">{heroTitle}</h1>

                {/* 6. БЛОК РЕДАКТИРОВАНИЯ ЛОГОТИПА (ТОЛЬКО ДЛЯ АДМИНА) */}
                {isAdmin && isEditingLogo ? (
                  <div className="mt-4 flex items-center gap-2 max-w-md">
                    <input
                      type="text"
                      value={logoInput}
                      onChange={(e) => setLogoInput(e.target.value)}
                      placeholder="Вставьте URL новой картинки"
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => updateMutation.mutate({ logo_url: logoInput })}
                      disabled={updateMutation.isPending}
                      className="rounded-xl bg-emerald-500 p-2 text-white transition hover:bg-emerald-600 disabled:opacity-50"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingLogo(false)}
                      className="rounded-xl bg-slate-200 p-2 text-slate-700 transition hover:bg-slate-300"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : isAdmin && (
                  <button
                    type="button"
                    onClick={() => { setIsEditingLogo(true); setLogoInput(uni.logo_url || ''); }}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-600 transition hover:text-sky-800 hover:underline"
                  >
                    <Edit2 className="h-3 w-3" /> Изменить логотип (Admin)
                  </button>
                )}
                {/* КОНЕЦ БЛОКА РЕДАКТИРОВАНИЯ */}

                <p className="mt-4 max-w-2xl text-sm leading-7 app-text-muted sm:text-base">{t('heroLead')}</p>
                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm app-text-soft">
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-sky-600" />
                    {uni.city || t('na')}
                  </span>
                  {uni.website && (
                    <span className="inline-flex items-center gap-2">
                      <Globe className="h-4 w-4 text-sky-600" />
                      {uni.website.replace(/^https?:\/\//, '')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => favoriteMutation.mutate()}
                disabled={favoriteMutation.isPending}
                className={cn(
                  'inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition',
                  isFavorite ? 'bg-rose-600 text-white shadow-lg shadow-rose-500/20' : 'student-button-primary',
                  favoriteMutation.isPending && 'cursor-wait opacity-70'
                )}
              >
                <Heart className={cn('h-4 w-4', isFavorite && 'fill-current')} />
                {favoriteLabel}
              </button>
              {uni.website && (
                <a
                  href={uni.website}
                  target="_blank"
                  rel="noreferrer"
                  className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
                >
                  <ExternalLink className="h-4 w-4" />
                  {t('visitSite')}
                </a>
              )}
            </div>
          </div>

          <div className="student-hero-panel rounded-[2rem] p-6">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">{t('quickFacts')}</div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {quickFacts.map((item) => (
                <MetricCard
                  key={item.label}
                  icon={item.icon}
                  label={item.label}
                  value={item.value}
                  accentClass={item.accentClass}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-8">
          <section>
            <div className="mb-4">
              <h2 className="text-2xl font-bold text-[color:var(--text)]">{t('about')}</h2>
              <p className="mt-2 text-sm app-text-muted">{t('overview')}</p>
            </div>
            <Card className="student-cta-card p-6">
              <p className="whitespace-pre-line text-sm leading-7 app-text-soft">{description}</p>
            </Card>
          </section>

          <section>
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[color:var(--text)]">{t('programs')}</h2>
                <p className="mt-2 text-sm app-text-muted">{displayedPrograms.length || previewPrograms.length}</p>
              </div>
            </div>

            {displayedPrograms.length > 0 ? (
              <div className="space-y-3">
                {displayedPrograms.map((program) => (
                  <Card key={program.id} className="student-cta-card p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <div className="student-badge rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]">
                          <BookOpen className="h-3.5 w-3.5 text-sky-600" />
                          {t(`degree.${program.degree}`, program.degree)}
                        </div>
                        <h3 className="mt-3 text-lg font-semibold text-[color:var(--text)]">
                          {localizeEntityField(program)}
                        </h3>
                      </div>
                      <div className="rounded-[1.4rem] student-subtle-panel px-4 py-3 text-sm font-semibold text-[color:var(--text)]">
                        {program.price != null
                          ? `${formatMoney(program.price, language, t('na'))} ${t('pricePerYear')}`
                          : t('na')}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="student-cta-card p-6">
                <p className="text-sm leading-7 app-text-muted">{t('noPrograms')}</p>
                {previewPrograms.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {previewPrograms.map((program) => (
                      <span key={program} className="student-pill rounded-full px-3 py-1 text-sm font-medium">
                        {program}
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </section>

          <section>
            <div className="mb-4">
              <h2 className="text-2xl font-bold text-[color:var(--text)]">{t('officialPreview')}</h2>
              <p className="mt-2 text-sm leading-6 app-text-muted">{t('officialPreviewText')}</p>
            </div>

            <Card className="student-cta-card space-y-5 p-6">
              {preview ? (
                <>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <PreviewBox title={t('tuition')} icon={Wallet}>
                      <div className="text-sm font-semibold text-[color:var(--text)]">
                        {formatMoney(preview.tuition_min, language, t('na'))} - {formatMoney(preview.tuition_max, language, t('na'))}
                      </div>
                      {(preview.tuition_mentions || []).slice(0, 2).map((item) => (
                        <p key={item} className="mt-2 text-xs leading-6 app-text-muted">{item}</p>
                      ))}
                    </PreviewBox>

                    <PreviewBox title={t('dormitory')} icon={Building2}>
                      {previewDormitory ? (
                        <div className="space-y-2 text-sm app-text-soft">
                          <div>{previewDormitory.description || t('na')}</div>
                          <div className="font-semibold text-[color:var(--text)]">
                            {formatMoney(previewDormitory.price_per_month, language, t('na'))} {t('monthly')}
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm app-text-muted">{t('na')}</div>
                      )}
                    </PreviewBox>
                  </div>

                  <PreviewBox title={t('grants')} icon={Sparkles}>
                    {previewGrants.length > 0 ? (
                      <div className="space-y-2">
                        {previewGrants.map((grant) => (
                          <div key={grant} className="rounded-2xl student-subtle-panel px-4 py-3 text-sm app-text-soft">
                            {grant}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm app-text-muted">{t('na')}</div>
                    )}
                  </PreviewBox>

                  <PreviewBox title={t('sourcePages')} icon={Globe}>
                    {(preview.source_pages || []).length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {preview.source_pages.map((url) => (
                          <a
                            key={url}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="truncate text-sm font-medium text-sky-700 hover:text-sky-800 hover:underline"
                          >
                            {url}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm app-text-muted">{t('na')}</div>
                    )}
                  </PreviewBox>
                </>
              ) : (
                <div className="rounded-[1.6rem] student-subtle-panel px-5 py-5 text-sm app-text-muted">
                  {t('noPreview')}
                </div>
              )}
            </Card>
          </section>
        </div>

        <div className="space-y-6">
          <Card className="student-cta-card p-6">
            <div className="flex items-center gap-2 text-[color:var(--text)]">
              <BadgeCheck className="h-5 w-5 text-sky-600" />
              <h2 className="text-lg font-bold">{t('availability')}</h2>
            </div>
            <div className="mt-4 space-y-3">
              {availability.map((item) => {
                const Icon = item.icon;

                return (
                  <div key={item.label} className="rounded-[1.6rem] student-subtle-panel px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="student-icon-badge rounded-2xl p-2">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[color:var(--text)]">{item.label}</div>
                        <div className="mt-1 text-sm app-text-muted">{item.value}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="student-cta-card p-6">
            <h2 className="text-lg font-bold text-[color:var(--text)]">{t('contacts')}</h2>
            <div className="mt-4 space-y-3">
              <ContactRow icon={Phone} value={uni.phone || uni.admission_phone || t('na')} />
              <ContactRow icon={MapPin} value={uni.address || uni.city || t('na')} />
              <ContactRow icon={Globe} value={uni.email || uni.website || t('na')} />
            </div>
          </Card>

          <Card className="student-cta-card p-6">
            <h2 className="text-lg font-bold text-[color:var(--text)]">{t('dataFreshness')}</h2>
            <div className="mt-4 space-y-3">
              <FreshnessRow label={t('registrySync')} value={formatDate(uni.last_synced_at, language)} fallback={t('na')} />
              <FreshnessRow label={t('websiteEtl')} value={formatDate(uni.last_enriched_at, language)} fallback={t('na')} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default UniversityDetail;
