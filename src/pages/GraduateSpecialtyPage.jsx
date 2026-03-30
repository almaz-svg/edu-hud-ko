import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  Globe,
  GraduationCap,
  MapPin,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { graduateAnalyticsAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { getGraduateAnalyticsMockSpecialtyDetail } from '../data/graduateAnalyticsMock';
import { cn } from '../utils/cn';
import { useLanguage } from '../context/useLanguage';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    badge: 'Профиль специальности',
    back: 'Назад к витрине',
    source: 'Открыть источник',
    loading: 'Загружаем страницу специальности...',
    error: 'Не удалось загрузить страницу специальности.',
    institutions: 'Учреждений',
    cities: 'Городов',
    employment: 'Средний сигнал трудоустройства',
    students: 'Средний студенческий контекст',
    direction: 'Направление',
    outlook: 'Профиль выпускника',
    description: 'Описание',
    cityChart: 'География специальности',
    cityChartHint: 'Сколько учреждений по этой специальности попадает в базу по городам.',
    employmentChart: 'Лидеры по трудоустройству',
    employmentChartHint: 'Учреждения с самым сильным сигналом по трудоустройству выпускников в текущем снапшоте.',
    studentsChart: 'Где самый большой контекст студентов',
    studentsChartHint: 'Учреждения, где по базе виден самый крупный студенческий масштаб.',
    institutionsTable: 'Учреждения по специальности',
    institution: 'Учреждение',
    city: 'Город',
    level: 'Уровень',
    website: 'Сайт',
    programs: 'Программ',
    openSite: 'Открыть',
    na: 'н/д',
    related: 'Соседние специальности',
  },
  kz: {
    badge: 'Мамандық профилі',
    back: 'Витринаға оралу',
    source: 'Дереккөзді ашу',
    loading: 'Мамандық беті жүктелуде...',
    error: 'Мамандық бетін жүктеу мүмкін болмады.',
    institutions: 'Мекеме',
    cities: 'Қала',
    employment: 'Жұмысқа орналасу сигналы',
    students: 'Студенттік контекст',
    direction: 'Бағыт',
    outlook: 'Түлек профилі',
    description: 'Сипаттама',
    cityChart: 'Мамандық географиясы',
    cityChartHint: 'Бұл мамандық бойынша базаға түскен мекемелердің қалалар бойынша саны.',
    employmentChart: 'Жұмысқа орналасу көшбасшылары',
    employmentChartHint: 'Ағымдағы снапшотта жұмысқа орналасу сигналы ең жоғары мекемелер.',
    studentsChart: 'Студенттік масштаб ең үлкен жерлер',
    studentsChartHint: 'База бойынша студенттік контексті ең үлкен мекемелер.',
    institutionsTable: 'Мамандық бойынша мекемелер',
    institution: 'Мекеме',
    city: 'Қала',
    level: 'Деңгей',
    website: 'Сайт',
    programs: 'Бағдарлама',
    openSite: 'Ашу',
    na: 'жоқ',
    related: 'Ұқсас мамандықтар',
  },
  en: {
    badge: 'Specialty profile',
    back: 'Back to showcase',
    source: 'Open source',
    loading: 'Loading specialty page...',
    error: 'Could not load the specialty page.',
    institutions: 'Institutions',
    cities: 'Cities',
    employment: 'Average employment signal',
    students: 'Average student context',
    direction: 'Direction',
    outlook: 'Graduate profile',
    description: 'Description',
    cityChart: 'Specialty geography',
    cityChartHint: 'How many institutions for this specialty are currently present in the dataset by city.',
    employmentChart: 'Employment leaders',
    employmentChartHint: 'Institutions with the strongest graduate-employment signal in the current snapshot.',
    studentsChart: 'Largest student context',
    studentsChartHint: 'Institutions with the largest student footprint in the dataset.',
    institutionsTable: 'Institutions for this specialty',
    institution: 'Institution',
    city: 'City',
    level: 'Level',
    website: 'Website',
    programs: 'Programs',
    openSite: 'Open',
    na: 'n/a',
    related: 'Related specialties',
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
  ru: 'Показаны демонстрационные данные по специальности, пока реальный sync еще не закончен.',
  kz: 'Нақты sync аяқталғанша мамандық бойынша демонстрациялық деректер көрсетілді.',
  en: 'Showing demo specialty data until the real sync is complete.',
};

const MetricCard = ({ icon: Icon, label, value, accent }) => (
  <Card className="student-cta-card overflow-hidden p-0">
    <div className={cn('h-1.5 w-full', accent)} />
    <div className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{label}</div>
          <div className="mt-3 text-3xl font-bold text-(--text)">{value}</div>
        </div>
        <div className="student-icon-badge rounded-2xl p-3">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  </Card>
);

const ChartCard = ({ icon: Icon, title, hint, children }) => (
  <Card className="student-cta-card p-6">
    <div className="flex items-center gap-3">
      <div className="student-icon-badge rounded-2xl p-3">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h2 className="text-xl font-semibold text-(--text)">{title}</h2>
        <p className="mt-1 text-sm app-text-muted">{hint}</p>
      </div>
    </div>
    <div className="mt-6 h-80">{children}</div>
  </Card>
);

const GraduateSpecialtyPage = () => {
  const navigate = useNavigate();
  const { slug } = useParams();
  const { language } = useLanguage();
  const { t } = usePageTranslations('graduateSpecialty', messages);
  const fallbackNotice = FALLBACK_NOTICE[language] || FALLBACK_NOTICE.ru;

  const detailQuery = useQuery({
    queryKey: ['graduate-specialty-detail', slug],
    queryFn: () => graduateAnalyticsAPI.getSpecialtyDetail(slug).then((response) => response.data),
    enabled: Boolean(slug),
  });

  const fallbackDetail = useMemo(() => getGraduateAnalyticsMockSpecialtyDetail(slug), [slug]);
  const usingFallback = !detailQuery.isLoading && !detailQuery.data && Boolean(fallbackDetail);
  const data = detailQuery.data || fallbackDetail;

  return (
    <div className="space-y-8 pb-8">
      <section className="student-hero rounded-4xl px-6 py-8 sm:px-8 lg:px-10">
        <div className="student-soft-grid absolute inset-0 opacity-60" />
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-4xl">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <GraduationCap className="h-4 w-4 text-sky-600" />
              {t('badge')}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-(--text) sm:text-5xl">{data?.name || '...'}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 app-text-muted sm:text-base">{data?.summary || data?.career_outlook || ''}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/graduate-analytics')}
                className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold"
              >
                <ArrowLeft className="h-4 w-4" />
                {t('back')}
              </button>
              {data?.source_url ? (
                <a
                  href={data.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold"
                >
                  <Globe className="h-4 w-4" />
                  {t('source')}
                </a>
              ) : null}
            </div>
          </div>

          <Card className="student-cta-card p-5 lg:min-w-[320px]">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{t('direction')}</div>
            <div className="mt-3 text-xl font-bold text-(--text)">{data?.direction_name || '—'}</div>
            <div className="mt-4 rounded-[1.4rem] student-subtle-panel px-4 py-4">
              <div className="text-xs uppercase tracking-[0.18em] app-text-muted">{t('outlook')}</div>
              <div className="mt-3 text-sm leading-7 text-(--text)">{data?.career_outlook || '—'}</div>
            </div>
          </Card>
        </div>
      </section>

      {detailQuery.isLoading ? (
        <Card className="student-cta-card p-6 text-sm app-text-muted">{t('loading')}</Card>
      ) : null}

      {usingFallback ? (
        <Card className="student-cta-card border border-sky-100 bg-sky-50/80 p-5 text-sm text-sky-800">
          {fallbackNotice}
        </Card>
      ) : null}

      {detailQuery.error && !fallbackDetail ? (
        <Card className="student-cta-card p-6 text-sm text-rose-600">{t('error')}</Card>
      ) : null}

      {data ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard icon={Building2} label={t('institutions')} value={formatNumber(data.metrics.institutions_count, language)} accent="bg-linear-to-r from-sky-500 to-cyan-500" />
            <MetricCard icon={MapPin} label={t('cities')} value={formatNumber(data.metrics.cities_count, language)} accent="bg-linear-to-r from-emerald-500 to-teal-500" />
            <MetricCard icon={BriefcaseBusiness} label={t('employment')} value={formatPercent(data.metrics.average_employment_rate, language)} accent="bg-linear-to-r from-violet-500 to-fuchsia-500" />
            <MetricCard icon={Users} label={t('students')} value={formatNumber(data.metrics.average_students_count, language)} accent="bg-linear-to-r from-amber-500 to-orange-500" />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
            <ChartCard icon={MapPin} title={t('cityChart')} hint={t('cityChartHint')}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.city_distribution}>
                  <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => formatNumber(value, language)} />
                  <Bar dataKey="value" fill="#0284c7" radius={[14, 14, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard icon={TrendingUp} title={t('employmentChart')} hint={t('employmentChartHint')}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.employment_leaders} layout="vertical" margin={{ left: 16 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.12)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="label" width={140} tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => formatPercent(value, language)} />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[0, 14, 14, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
            <ChartCard icon={Users} title={t('studentsChart')} hint={t('studentsChartHint')}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.student_distribution} layout="vertical" margin={{ left: 16 }}>
                  <CartesianGrid stroke="rgba(148,163,184,0.12)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="label" width={140} tick={{ fill: 'var(--muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => formatNumber(value, language)} />
                  <Bar dataKey="value" fill="#f59e0b" radius={[0, 14, 14, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <Card className="student-cta-card p-6">
              <div className="flex items-center gap-3">
                <div className="student-icon-badge rounded-2xl p-3">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-(--text)">{t('description')}</h2>
                  <p className="mt-1 text-sm app-text-muted">{data.direction_name || '—'}</p>
                </div>
              </div>
              <div className="mt-6 space-y-4">
                <div className="rounded-[1.6rem] student-subtle-panel px-5 py-5 text-sm leading-7 text-(--text)">
                  {data.description || data.summary || '—'}
                </div>
                <div className="rounded-[1.6rem] border app-border bg-(--surface-solid) px-5 py-5">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{t('related')}</div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {data.related_specialties.map((item) => (
                      <Link key={item.slug} to={`/graduate-analytics/${item.slug}`} className="student-button-secondary rounded-full px-4 py-2 text-sm font-medium">
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <Card className="student-cta-card overflow-hidden p-0">
            <div className="border-b app-border px-6 py-5">
              <h2 className="text-xl font-semibold text-(--text)">{t('institutionsTable')}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-slate-50/80">
                  <tr className="text-left text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    <th className="px-6 py-4">{t('institution')}</th>
                    <th className="px-6 py-4">{t('city')}</th>
                    <th className="px-6 py-4">{t('level')}</th>
                    <th className="px-6 py-4">{t('students')}</th>
                    <th className="px-6 py-4">{t('employment')}</th>
                    <th className="px-6 py-4">{t('programs')}</th>
                    <th className="px-6 py-4">{t('website')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.institutions.map((row) => (
                    <tr key={`${row.institution_name}-${row.institution_city || 'na'}`} className="border-t app-border text-sm text-(--text)">
                      <td className="px-6 py-4 font-semibold">{row.institution_name}</td>
                      <td className="px-6 py-4">{row.institution_city || t('na')}</td>
                      <td className="px-6 py-4 capitalize">{row.institution_kind || t('na')}</td>
                      <td className="px-6 py-4">{formatNumber(row.total_students, language)}</td>
                      <td className="px-6 py-4">{formatPercent(row.employment_rate, language)}</td>
                      <td className="px-6 py-4">{formatNumber(row.programs_count, language)}</td>
                      <td className="px-6 py-4">
                        {row.website ? (
                          <a href={row.website} target="_blank" rel="noreferrer" className="text-sky-600 hover:underline">
                            {t('openSite')}
                          </a>
                        ) : row.source_record_url ? (
                          <a href={row.source_record_url} target="_blank" rel="noreferrer" className="text-sky-600 hover:underline">
                            {t('source')}
                          </a>
                        ) : (
                          t('na')
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : null}
    </div>
  );
};

export default GraduateSpecialtyPage;
