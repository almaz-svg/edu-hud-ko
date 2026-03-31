import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  LineChart as LineChartIcon,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { useLanguage } from '../context/useLanguage';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    badge: 'Болжам',
    title: 'Аналитика рынка труда и прогноз по профессиям',
    subtitle: 'Смотрите динамику вакансий, вилку зарплат и ключевые навыки по профессиям в Казахстане и крупных городах.',
    profession: 'Профессия',
    city: 'Город / регион',
    searchProfession: 'Найти профессию',
    searchCity: 'Найти город',
    searchPlaceholderProfession: 'Начните вводить название профессии',
    searchPlaceholderCity: 'Начните вводить город',
    averageSalary: 'Средняя зарплата',
    vacancies: 'Открытые вакансии',
    competition: 'Уровень конкуренции',
    competitionHint: 'Ниже индекс, тем легче вход на рынок.',
    salaryRange: 'Распределение зарплат',
    salaryRangeHint: 'Минимум, медиана и максимум по текущему срезу.',
    demandTrend: 'Динамика спроса',
    demandTrendHint: 'Как меняется количество вакансий по месяцам.',
    topSkills: 'Топ навыков',
    topSkillsHint: 'Чаще всего встречаются в вакансиях по выбранной профессии.',
    demandIndex: 'Индекс спроса',
    currentSnapshot: 'Актуальный срез',
    noData: 'Нет данных для выбранных фильтров.',
    error: 'Не удалось загрузить аналитику. Проверьте, что backend поднят и миграции применены.',
    loading: 'Загружаем аналитику…',
    filtersLoading: 'Готовим фильтры…',
    selectValue: 'Выберите значение',
    chart: {
      min: 'Минимум',
      median: 'Медиана',
      max: 'Максимум',
      vacancies: 'Вакансии',
      month: 'Месяц',
      percent: '% упоминаний',
    },
    competitionLabels: {
      low: 'Низкая',
      medium: 'Средняя',
      high: 'Высокая',
    },
  },
  kz: {
    badge: 'Болжам',
    title: 'Мамандықтар бойынша еңбек нарығының аналитикасы',
    subtitle: 'Қазақстан мен ірі қалалардағы сұраныс динамикасын, жалақы диапазонын және негізгі дағдыларды қараңыз.',
    profession: 'Мамандық',
    city: 'Қала / өңір',
    searchProfession: 'Мамандықты табу',
    searchCity: 'Қаланы табу',
    searchPlaceholderProfession: 'Мамандық атауын жаза бастаңыз',
    searchPlaceholderCity: 'Қала атауын жаза бастаңыз',
    averageSalary: 'Орташа жалақы',
    vacancies: 'Ашық вакансиялар',
    competition: 'Бәсеке деңгейі',
    competitionHint: 'Индекс неғұрлым төмен болса, нарыққа кіру соғұрлым жеңіл.',
    salaryRange: 'Жалақы диапазоны',
    salaryRangeHint: 'Ағымдағы срез бойынша минимум, медиана және максимум.',
    demandTrend: 'Сұраныс динамикасы',
    demandTrendHint: 'Ай сайын вакансия саны қалай өзгеретінін көрсетеді.',
    topSkills: 'Топ дағдылар',
    topSkillsHint: 'Таңдалған мамандық бойынша вакансияларда жиі кездеседі.',
    demandIndex: 'Сұраныс индексі',
    currentSnapshot: 'Ағымдағы срез',
    noData: 'Таңдалған фильтрлер бойынша дерек жоқ.',
    error: 'Аналитиканы жүктеу мүмкін болмады. Backend іске қосылғанын және миграциялар орындалғанын тексеріңіз.',
    loading: 'Аналитика жүктелуде…',
    filtersLoading: 'Фильтрлер дайындалуда…',
    selectValue: 'Мәнді таңдаңыз',
    chart: {
      min: 'Минимум',
      median: 'Медиана',
      max: 'Максимум',
      vacancies: 'Вакансиялар',
      month: 'Ай',
      percent: '% үлесі',
    },
    competitionLabels: {
      low: 'Төмен',
      medium: 'Орташа',
      high: 'Жоғары',
    },
  },
  en: {
    badge: 'Bolzham',
    title: 'Labor market analytics and profession forecast',
    subtitle: 'Track vacancy trends, salary ranges, and top skills across Kazakhstan and major cities.',
    profession: 'Profession',
    city: 'City / region',
    searchProfession: 'Find a profession',
    searchCity: 'Find a city',
    searchPlaceholderProfession: 'Start typing a profession',
    searchPlaceholderCity: 'Start typing a city',
    averageSalary: 'Average salary',
    vacancies: 'Open vacancies',
    competition: 'Competition level',
    competitionHint: 'Lower index means an easier market entry.',
    salaryRange: 'Salary distribution',
    salaryRangeHint: 'Minimum, median, and maximum for the latest snapshot.',
    demandTrend: 'Demand trend',
    demandTrendHint: 'How vacancy count changes month by month.',
    topSkills: 'Top skills',
    topSkillsHint: 'Most common skills in vacancies for the selected profession.',
    demandIndex: 'Demand index',
    currentSnapshot: 'Current snapshot',
    noData: 'No data found for the selected filters.',
    error: 'Could not load analytics. Make sure the backend is running and migrations are applied.',
    loading: 'Loading analytics…',
    filtersLoading: 'Preparing filters…',
    selectValue: 'Select a value',
    chart: {
      min: 'Minimum',
      median: 'Median',
      max: 'Maximum',
      vacancies: 'Vacancies',
      month: 'Month',
      percent: '% mentions',
    },
    competitionLabels: {
      low: 'Low',
      medium: 'Medium',
      high: 'High',
    },
  },
};

const formatMoney = (value, language) => {
  if (value == null) return '—';
  return new Intl.NumberFormat(language === 'kz' ? 'kk-KZ' : language, {
    maximumFractionDigits: 0,
  }).format(value) + ' ₸';
};

const formatNumber = (value, language) => {
  if (value == null) return '—';
  return new Intl.NumberFormat(language === 'kz' ? 'kk-KZ' : language, {
    maximumFractionDigits: 0,
  }).format(value);
};

const formatMonthLabel = (value, language) => {
  if (!value) return '';
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat(language === 'kz' ? 'kk-KZ' : language, { month: 'short' }).format(date);
};

const resolveCompetitionLabel = (value, copy) => {
  if (value <= 3.4) return copy.competitionLabels.low;
  if (value <= 6.7) return copy.competitionLabels.medium;
  return copy.competitionLabels.high;
};

const KpiCard = ({ icon: Icon, title, value, meta, tone }) => (
  <Card className="student-cta-card overflow-hidden p-0">
    <div className={cn('h-1.5 w-full', tone)} />
    <div className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{title}</div>
          <div className="mt-3 text-3xl font-bold text-(--text)">{value}</div>
          {meta ? <div className="mt-2 text-sm app-text-muted">{meta}</div> : null}
        </div>
        <div className="student-icon-badge rounded-2xl p-3">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  </Card>
);

const SearchableSelect = ({ label, searchLabel, searchPlaceholder, options, value, onChange, displayValue, emptyLabel }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClick = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, []);

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return options;
    return options.filter((option) => displayValue(option).toLowerCase().includes(normalizedQuery));
  }, [displayValue, options, query]);

  return (
    <div className={cn('space-y-2', isOpen && 'relative z-30')} ref={containerRef}>
      <label className="text-sm font-semibold text-(--text)">{label}</label>
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="student-select flex w-full items-center justify-between rounded-[1.4rem] px-4 py-3.5 text-left text-sm"
        >
          <span className="truncate text-(--text)">{value ? displayValue(value) : emptyLabel}</span>
          <ChevronDown className={cn('h-4 w-4 text-(--muted) transition', isOpen && 'rotate-180')} />
        </button>

        {isOpen ? (
          <div className="app-card absolute left-0 right-0 top-[calc(100%+0.5rem)] z-30 rounded-3xl border p-3 shadow-xl">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{searchLabel}</div>
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchPlaceholder}
              className="student-input rounded-2xl px-4 py-3 text-sm"
            />
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
              {filteredOptions.map((option) => {
                const selected = value?.id === option.id;
                return (
                  <button
                    key={option.slug || option.id || 'all'}
                    type="button"
                    onClick={() => {
                      onChange(option);
                      setIsOpen(false);
                      setQuery('');
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm transition',
                      selected ? 'bg-(--accent-strong) text-white' : 'hover:bg-(--surface-muted) text-(--text)'
                    )}
                  >
                    <span className="truncate">{displayValue(option)}</span>
                    {selected ? <Check className="h-4 w-4" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

const CareerAnalytics = () => {
  const { language, localizeEntityField } = useLanguage();
  const { t } = usePageTranslations('careerAnalytics', messages);
  const copy = messages[language] || messages.ru;
  const [selectedProfession, setSelectedProfession] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);

  const { data: filtersData, isLoading: filtersLoading } = useQuery({
    queryKey: ['analytics-filters'],
    queryFn: () => analyticsAPI.getFilters().then((response) => response.data),
  });

  useEffect(() => {
    if (!filtersData || selectedProfession) return;
    const defaultProfession = filtersData.professions.find((item) => item.id === filtersData.default_profession_id) || filtersData.professions[0];
    setSelectedProfession(defaultProfession || null);
    setSelectedCity(filtersData.cities?.[0] || null);
  }, [filtersData, selectedProfession]);

  const { data: forecastData, isLoading, isFetching, error: forecastError } = useQuery({
    queryKey: ['analytics-forecast', selectedProfession?.id, selectedCity?.id ?? null],
    enabled: Boolean(selectedProfession?.id),
    queryFn: () =>
      analyticsAPI.getForecast({
        profession_id: selectedProfession.id,
        ...(selectedCity?.id ? { city_id: selectedCity.id } : {}),
      }).then((response) => response.data),
  });

  const professionLabel = (option) => localizeEntityField(option);
  const cityLabel = (option) => localizeEntityField(option);

  const salaryChartData = useMemo(() => {
    if (!forecastData?.current) return [];
    return [
      { label: copy.chart.min, value: forecastData.current.min_salary, color: '#0f766e' },
      { label: copy.chart.median, value: forecastData.current.median_salary, color: '#0284c7' },
      { label: copy.chart.max, value: forecastData.current.max_salary, color: '#7c3aed' },
    ];
  }, [copy.chart.max, copy.chart.median, copy.chart.min, forecastData?.current]);

  const trendData = useMemo(() => (
    (forecastData?.history || []).map((item) => ({
      ...item,
      monthLabel: formatMonthLabel(item.snapshot_date, language),
    }))
  ), [forecastData?.history, language]);

  const skillsChartData = useMemo(() => (
    [...(forecastData?.top_skills || [])].reverse()
  ), [forecastData?.top_skills]);

  const competitionLabel = resolveCompetitionLabel(forecastData?.current?.competition_index ?? 0, copy);

  return (
    <div className="space-y-8 pb-8">
      {/* Принудительно отключаем скрытие контента, чтобы дропдаун мог выпадать за пределы */}
      <section className="student-hero relative !overflow-visible rounded-4xl px-6 py-8 sm:px-8 lg:px-10" style={{ overflow: 'visible' }}>
        {/* Изолируем фоновую сетку, чтобы она по-прежнему обрезалась скругленными углами */}
        <div className="absolute inset-0 overflow-hidden rounded-4xl pointer-events-none">
          <div className="student-soft-grid absolute inset-0 opacity-65" />
        </div>
        
        <div className="relative z-10 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div>
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <TrendingUp className="h-4 w-4 text-sky-600" />
              {t('badge')}
            </div>
            <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-tight text-(--text) sm:text-5xl">{t('title')}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 app-text-muted sm:text-base">{t('subtitle')}</p>
          </div>

          <Card 
            className="student-cta-card relative z-20 space-y-5 !overflow-visible p-6"
            style={{ overflow: 'visible' }}
          >
            <SearchableSelect
              label={t('profession')}
              searchLabel={t('searchProfession')}
              searchPlaceholder={t('searchPlaceholderProfession')}
              options={filtersData?.professions || []}
              value={selectedProfession}
              onChange={setSelectedProfession}
              displayValue={professionLabel}
              emptyLabel={t('selectValue')}
            />
            <SearchableSelect
              label={t('city')}
              searchLabel={t('searchCity')}
              searchPlaceholder={t('searchPlaceholderCity')}
              options={filtersData?.cities || []}
              value={selectedCity}
              onChange={setSelectedCity}
              displayValue={cityLabel}
              emptyLabel={t('selectValue')}
            />
          </Card>
        </div>
      </section>

      {filtersLoading ? (
        <Card className="student-cta-card p-6 text-sm app-text-muted">{t('filtersLoading')}</Card>
      ) : null}

      {isLoading && !forecastData ? (
        <Card className="student-cta-card p-6 text-sm app-text-muted">{t('loading')}</Card>
      ) : null}

      {forecastError ? (
        <Card className="student-cta-card p-6 text-sm text-rose-600">{t('error')}</Card>
      ) : null}

      {forecastData && !forecastError ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <KpiCard
              icon={TrendingUp}
              title={t('averageSalary')}
              value={formatMoney(forecastData.current.average_salary, language)}
              meta={`${t('currentSnapshot')}: ${formatMonthLabel(forecastData.current.snapshot_date, language)}`}
              tone="bg-white"
            />
            <KpiCard
              icon={BriefcaseBusiness}
              title={t('vacancies')}
              value={formatNumber(forecastData.current.vacancies_count, language)}
              meta={`${t('demandIndex')}: ${forecastData.current.demand_index}`}
              tone="bg-white"
            />
            <KpiCard
              icon={BarChart3}
              title={t('competition')}
              value={`${forecastData.current.competition_index} / 10`}
              meta={`${competitionLabel}. ${t('competitionHint')}`}
              tone="bg-white"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.02fr_0.98fr]">
            <Card className="student-cta-card p-6">
              <div className="flex items-center gap-3">
                <div className="student-icon-badge rounded-2xl p-3">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-(--text)">{t('salaryRange')}</h2>
                  <p className="mt-1 text-sm app-text-muted">{t('salaryRangeHint')}</p>
                </div>
              </div>
              <div className="mt-6 h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salaryChartData}>
                    <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value) => formatMoney(value, language)} />
                    <Bar dataKey="value" radius={[16, 16, 0, 0]}>
                      {salaryChartData.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="student-cta-card p-6">
              <div className="flex items-center gap-3">
                <div className="student-icon-badge rounded-2xl p-3">
                  <LineChartIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-(--text)">{t('demandTrend')}</h2>
                  <p className="mt-1 text-sm app-text-muted">{t('demandTrendHint')}</p>
                </div>
              </div>
              <div className="mt-6 h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis dataKey="monthLabel" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(value, name) => {
                        if (name === 'vacancies_count') return [formatNumber(value, language), copy.chart.vacancies];
                        return [formatMoney(value, language), t('averageSalary')];
                      }}
                    />
                    <Line type="monotone" dataKey="vacancies_count" stroke="#0284c7" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-[0.86fr_1.14fr]">
            <Card className="student-cta-card p-6">
              <div className="flex items-center gap-3">
                <div className="student-icon-badge rounded-2xl p-3">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-(--text)">{t('topSkills')}</h2>
                  <p className="mt-1 text-sm app-text-muted">{t('topSkillsHint')}</p>
                </div>
              </div>
              <div className="mt-6 h-104">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={skillsChartData} layout="vertical" margin={{ left: 16 }}>
                    <CartesianGrid stroke="rgba(148,163,184,0.12)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="skill_name" width={120} tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value) => `${value}%`} />
                    <Bar dataKey="mention_percentage" fill="#0ea5e9" radius={[0, 12, 12, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="student-cta-card p-6">
              <div className="flex items-center gap-3">
                <div className="student-icon-badge rounded-2xl p-3">
                  <LineChartIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-(--text)">{localizeEntityField(forecastData.profession)}</h2>
                  <p className="mt-1 text-sm app-text-muted">{localizeEntityField(forecastData.city)}</p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-[1.6rem] student-subtle-panel p-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.chart.min}</div>
                  <div className="mt-3 text-2xl font-bold text-(--text)">{formatMoney(forecastData.current.min_salary, language)}</div>
                </div>
                <div className="rounded-[1.6rem] student-subtle-panel p-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.chart.median}</div>
                  <div className="mt-3 text-2xl font-bold text-(--text)">{formatMoney(forecastData.current.median_salary, language)}</div>
                </div>
                <div className="rounded-[1.6rem] student-subtle-panel p-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{copy.chart.max}</div>
                  <div className="mt-3 text-2xl font-bold text-(--text)">{formatMoney(forecastData.current.max_salary, language)}</div>
                </div>
                <div className="rounded-[1.6rem] student-subtle-panel p-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{t('demandIndex')}</div>
                  <div className="mt-3 text-2xl font-bold text-(--text)">{forecastData.current.demand_index}</div>
                </div>
              </div>

              <div className="mt-6 rounded-[1.6rem] border app-border bg-(--surface-solid) p-5">
                <div className="text-sm font-semibold text-(--text)">{t('currentSnapshot')}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {forecastData.top_skills.slice(0, 6).map((skill) => (
                    <span key={skill.skill_name} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                      {skill.skill_name}
                    </span>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {isFetching ? <div className="text-sm app-text-muted">{t('loading')}</div> : null}
        </>
      ) : (
        !isLoading && !filtersLoading ? <Card className="student-cta-card p-6 text-sm app-text-muted">{t('noData')}</Card> : null
      )}
    </div>
  );
};

export default CareerAnalytics;