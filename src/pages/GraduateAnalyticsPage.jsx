import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Filter, GraduationCap, MapPin, Search, TrendingUp } from 'lucide-react';
import { graduateAnalyticsAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import {
  getGraduateAnalyticsMockFilters,
  getGraduateAnalyticsMockSpecialties,
} from '../data/graduateAnalyticsMock';
import { cn } from '../utils/cn';
import { useLanguage } from '../context/useLanguage';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    badge: 'Выпускники',
    title: 'Специальности и траектории выпускников',
    subtitle: 'Отдельная витрина по каждой специальности: где учиться, в каких городах она представлена и какие сигналы по трудоустройству и студенческому контексту уже есть в базе.',
    search: 'Поиск специальности',
    searchPlaceholder: 'Например: информационные системы, сервис, журналистика',
    level: 'Уровень',
    direction: 'Направление',
    allLevels: 'Все уровни',
    allDirections: 'Все направления',
    university: 'ВУЗ',
    college: 'Колледж',
    totalSpecialties: 'Специальности',
    directionCount: 'Направления',
    institutionsCoverage: 'Охват учреждений',
    avgEmployment: 'Средний сигнал трудоустройства',
    institutions: 'Учреждений',
    cities: 'Городов',
    matched: 'Сопоставлено',
    employment: 'Трудоустройство',
    open: 'Открыть страницу',
    empty: 'Данных пока нет. Запустите sync выпускников из админки.',
    loading: 'Загружаем витрину специальностей...',
    error: 'Не удалось загрузить список специальностей.',
    prev: 'Назад',
    next: 'Далее',
    page: 'Страница',
    of: 'из',
  },
  kz: {
    badge: 'Түлектер',
    title: 'Мамандықтар және түлек траекториялары',
    subtitle: 'Әр мамандық үшін жеке бет: қайда оқу керек, қай қалаларда бар және база бойынша жұмысқа орналасу мен студенттік контекст сигналдары қандай.',
    search: 'Мамандықты іздеу',
    searchPlaceholder: 'Мысалы: ақпараттық жүйелер, сервис, журналистика',
    level: 'Деңгей',
    direction: 'Бағыт',
    allLevels: 'Барлық деңгей',
    allDirections: 'Барлық бағыт',
    university: 'ЖОО',
    college: 'Колледж',
    totalSpecialties: 'Мамандықтар',
    directionCount: 'Бағыттар',
    institutionsCoverage: 'Мекеме қамтуы',
    avgEmployment: 'Жұмысқа орналасу сигналы',
    institutions: 'Мекеме',
    cities: 'Қала',
    matched: 'Сәйкестендірілді',
    employment: 'Жұмысқа орналасу',
    open: 'Бетті ашу',
    empty: 'Әзірге дерек жоқ. Әкімші бөлімінен түлектер sync іске қосыңыз.',
    loading: 'Мамандықтар витринасы жүктелуде...',
    error: 'Мамандықтар тізімін жүктеу мүмкін болмады.',
    prev: 'Артқа',
    next: 'Келесі',
    page: 'Бет',
    of: 'ішінен',
  },
  en: {
    badge: 'Graduates',
    title: 'Specialties and graduate pathways',
    subtitle: 'A dedicated page for every specialty: where to study, where it is available, and which employment and student-context signals are already present in the dataset.',
    search: 'Search specialty',
    searchPlaceholder: 'For example: information systems, service, journalism',
    level: 'Level',
    direction: 'Direction',
    allLevels: 'All levels',
    allDirections: 'All directions',
    university: 'University',
    college: 'College',
    totalSpecialties: 'Specialties',
    directionCount: 'Directions',
    institutionsCoverage: 'Institution coverage',
    avgEmployment: 'Average employment signal',
    institutions: 'Institutions',
    cities: 'Cities',
    matched: 'Matched',
    employment: 'Employment',
    open: 'Open page',
    empty: 'No data yet. Run the graduate sync from the admin area.',
    loading: 'Loading specialty showcase...',
    error: 'Could not load specialties.',
    prev: 'Previous',
    next: 'Next',
    page: 'Page',
    of: 'of',
  },
};

const formatNumber = (value, language) => {
  if (value == null) return '—';
  return new Intl.NumberFormat(language === 'kz' ? 'kk-KZ' : language, { maximumFractionDigits: 0 }).format(value);
};

const formatPercent = (value, language) => {
  if (value == null) return '—';
  return `${new Intl.NumberFormat(language === 'kz' ? 'kk-KZ' : language, { maximumFractionDigits: 1 }).format(value)}%`;
};

const FALLBACK_NOTICE = {
  ru: 'Показаны демонстрационные данные, пока реальный сбор выпускников еще не завершен.',
  kz: 'Нақты жинақ аяқталғанша демонстрациялық деректер көрсетіліп тұр.',
  en: 'Showing demo graduate data until the real sync finishes.',
};

const EMPTY_FILTERED_NOTICE = {
  ru: 'По текущим фильтрам ничего не найдено.',
  kz: 'Ағымдағы сүзгілер бойынша ештеңе табылмады.',
  en: 'No specialties match the current filters.',
};

const MetricCard = ({ icon: Icon, label, value }) => (
  <Card className="student-cta-card p-5">
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{label}</div>
        <div className="mt-3 text-3xl font-bold text-(--text)">{value}</div>
      </div>
      <div className="student-icon-badge rounded-2xl p-3">
        <Icon className="h-5 w-5" />
      </div>
    </div>
  </Card>
);

const SpecialtyCard = ({ item, copy, language, onOpen }) => (
  <Card className="student-cta-card flex h-full flex-col justify-between p-0">
    <div className="border-b app-border px-5 py-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-700">
            {item.education_level === 'university' ? copy.university : copy.college}
          </div>
          <h2 className="mt-4 text-xl font-bold text-(--text)">{item.name}</h2>
          <p className="mt-2 text-sm app-text-muted">{item.direction_name || copy.allDirections}</p>
        </div>
        <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
          <GraduationCap className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-4 text-sm leading-7 app-text-muted">{item.summary || item.career_outlook || '—'}</p>
    </div>

    <div className="grid gap-3 px-5 py-5 sm:grid-cols-3">
      <StatChip label={copy.institutions} value={formatNumber(item.institutions_count, language)} />
      <StatChip label={copy.cities} value={formatNumber(item.cities_count, language)} />
      <StatChip label={copy.employment} value={formatPercent(item.average_employment_rate, language)} />
    </div>

    <div className="flex items-center justify-between gap-3 border-t app-border px-5 py-4">
      <div className="text-sm app-text-muted">
        {copy.matched}: <span className="font-semibold text-(--text)">{formatNumber(item.matched_institutions_count, language)}</span>
      </div>
      <button type="button" onClick={onOpen} className="student-button-primary rounded-2xl px-4 py-3 text-sm font-semibold">
        {copy.open}
      </button>
    </div>
  </Card>
);

const StatChip = ({ label, value }) => (
  <div className="rounded-[1.4rem] student-subtle-panel px-4 py-4">
    <div className="text-[11px] uppercase tracking-[0.18em] app-text-muted">{label}</div>
    <div className="mt-2 text-lg font-bold text-(--text)">{value}</div>
  </div>
);

const GraduateAnalyticsPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { t } = usePageTranslations('graduateAnalytics', messages);
  const copy = messages[language] || messages.ru;
  const fallbackNotice = FALLBACK_NOTICE[language] || FALLBACK_NOTICE.ru;
  const emptyFilteredNotice = EMPTY_FILTERED_NOTICE[language] || EMPTY_FILTERED_NOTICE.ru;
  const [query, setQuery] = useState('');
  const [educationLevel, setEducationLevel] = useState('');
  const [directionKey, setDirectionKey] = useState('');
  const [page, setPage] = useState(1);

  const filtersQuery = useQuery({
    queryKey: ['graduate-analytics-filters'],
    queryFn: () => graduateAnalyticsAPI.getFilters().then((response) => response.data),
  });

  const listQuery = useQuery({
    queryKey: ['graduate-analytics-list', query, educationLevel, directionKey, page],
    queryFn: () =>
      graduateAnalyticsAPI.getSpecialties({
        query: query || undefined,
        education_level: educationLevel || undefined,
        direction_key: directionKey || undefined,
        page,
        per_page: 12,
      }).then((response) => response.data),
  });

  const fallbackFilters = useMemo(() => getGraduateAnalyticsMockFilters(), []);
  const fallbackList = useMemo(
    () =>
      getGraduateAnalyticsMockSpecialties({
        query,
        educationLevel,
        directionKey,
        page,
        perPage: 12,
      }),
    [directionKey, educationLevel, page, query]
  );

  const queriesSettled = !filtersQuery.isLoading && !listQuery.isLoading;
  const backendTotalSpecialties = filtersQuery.data?.total_specialties || 0;
  const shouldUseFallback =
    queriesSettled &&
    (Boolean(filtersQuery.error) ||
      Boolean(listQuery.error) ||
      (!backendTotalSpecialties && !(listQuery.data?.items?.length || 0)));

  const filtersData = shouldUseFallback ? fallbackFilters : filtersQuery.data;
  const listData = shouldUseFallback ? fallbackList : listQuery.data;
  const specialties = listData?.items || [];
  const institutionCoverage = useMemo(
    () => specialties.reduce((total, item) => total + (item.institutions_count || 0), 0),
    [specialties]
  );
  const averageEmployment = useMemo(() => {
    const values = specialties.map((item) => item.average_employment_rate).filter((value) => value != null);
    if (!values.length) return null;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }, [specialties]);

  const totalPages = listData?.total_pages || 0;
  const currentPage = listData?.page || page;
  const directionCount = filtersData?.directions?.length || 0;
  const hasActiveFilters = Boolean(query.trim() || educationLevel || directionKey);
  const emptyMessage = hasActiveFilters || shouldUseFallback || backendTotalSpecialties > 0 ? emptyFilteredNotice : t('empty');

  return (
    <div className="space-y-8 pb-8">
      <section className="student-hero rounded-4xl px-6 py-8 sm:px-8 lg:px-10">
        <div className="student-soft-grid absolute inset-0 opacity-60" />
        <div className="relative z-10">
          <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
            <GraduationCap className="h-4 w-4 text-sky-600" />
            {t('badge')}
          </div>
          <h1 className="mt-5 max-w-4xl text-4xl font-bold tracking-tight text-(--text) sm:text-5xl">{t('title')}</h1>
          <p className="mt-4 max-w-4xl text-sm leading-7 app-text-muted sm:text-base">{t('subtitle')}</p>

          <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_0.55fr_0.8fr]">
            <label className="student-hero-panel rounded-[1.5rem] px-4 py-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">
                <Search className="h-4 w-4" />
                {t('search')}
              </div>
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder={t('searchPlaceholder')}
                className="mt-3 w-full bg-transparent text-sm text-(--text) outline-none"
              />
            </label>

            <label className="student-hero-panel rounded-[1.5rem] px-4 py-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">
                <Filter className="h-4 w-4" />
                {t('level')}
              </div>
              <select
                value={educationLevel}
                onChange={(event) => {
                  setEducationLevel(event.target.value);
                  setPage(1);
                }}
                className="mt-3 w-full cursor-pointer bg-transparent text-sm text-(--text) outline-none"
              >
                <option value="">{t('allLevels')}</option>
                <option value="university">{t('university')}</option>
                <option value="college">{t('college')}</option>
              </select>
            </label>

            <label className="student-hero-panel rounded-[1.5rem] px-4 py-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">
                <MapPin className="h-4 w-4" />
                {t('direction')}
              </div>
              <select
                value={directionKey}
                onChange={(event) => {
                  setDirectionKey(event.target.value);
                  setPage(1);
                }}
                className="mt-3 w-full cursor-pointer bg-transparent text-sm text-(--text) outline-none"
              >
                <option value="">{t('allDirections')}</option>
                {(filtersData?.directions || []).map((direction) => (
                  <option key={direction.slug} value={direction.slug}>
                    {direction.label} ({direction.count})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={GraduationCap} label={t('totalSpecialties')} value={formatNumber(filtersData?.total_specialties || 0, language)} />
        <MetricCard icon={BarChart3} label={t('directionCount')} value={formatNumber(directionCount, language)} />
        <MetricCard icon={MapPin} label={t('institutionsCoverage')} value={formatNumber(institutionCoverage, language)} />
        <MetricCard icon={TrendingUp} label={t('avgEmployment')} value={formatPercent(averageEmployment, language)} />
      </div>

      {shouldUseFallback ? (
        <Card className="student-cta-card border border-sky-100 bg-sky-50/80 p-5 text-sm text-sky-800">
          {fallbackNotice}
        </Card>
      ) : null}

      {!shouldUseFallback && (filtersQuery.isLoading || listQuery.isLoading) ? (
        <Card className="student-cta-card p-6 text-sm app-text-muted">{t('loading')}</Card>
      ) : null}

      {!shouldUseFallback && listQuery.error ? (
        <Card className="student-cta-card p-6 text-sm text-rose-600">{t('error')}</Card>
      ) : null}

      {!filtersQuery.isLoading && !listQuery.isLoading && !specialties.length ? (
        <Card className="student-cta-card p-6 text-sm app-text-muted">{emptyMessage}</Card>
      ) : null}

      {!!specialties.length && (
        <>
          <div className="grid gap-5 xl:grid-cols-2">
            {specialties.map((item) => (
              <SpecialtyCard
                key={item.slug}
                item={item}
                copy={copy}
                language={language}
                onOpen={() => navigate(`/graduate-analytics/${item.slug}`)}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm app-text-muted">
              {t('page')} {formatNumber(currentPage, language)} {t('of')} {formatNumber(totalPages || 1, language)}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={currentPage <= 1}
                className={cn(
                  'rounded-2xl px-4 py-3 text-sm font-semibold transition',
                  currentPage > 1 ? 'student-button-secondary' : 'cursor-not-allowed border app-border bg-(--surface-muted) text-(--muted)'
                )}
              >
                {t('prev')}
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(totalPages || current, current + 1))}
                disabled={!totalPages || currentPage >= totalPages}
                className={cn(
                  'rounded-2xl px-4 py-3 text-sm font-semibold transition',
                  totalPages && currentPage < totalPages ? 'student-button-primary' : 'cursor-not-allowed border app-border bg-(--surface-muted) text-(--muted)'
                )}
              >
                {t('next')}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default GraduateAnalyticsPage;
