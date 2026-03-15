import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import {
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
    officialPreviewText: 'Этот блок собран автоматически из официального сайта учреждения и помогает быстро увидеть найденные сигналы до полной ручной верификации.',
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
    officialPreviewText: 'Бұл блок мекеменің ресми сайтынан автоматты түрде жиналды және толық қолмен тексеруге дейін негізгі сигналдарды тез көруге көмектеседі.',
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
    officialPreviewText: 'This block is collected automatically from the official website and helps you quickly inspect extracted signals before full manual verification.',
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
    degree: {
      bachelor: 'Bachelor',
      master: 'Master',
      phd: 'PhD',
      college: 'College program',
      residency: 'Residency',
    },
  },
};

function formatMoney(value) {
  if (value == null) {
    return 'n/a';
  }
  return `${value.toLocaleString()} KZT`;
}

function formatDate(value) {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

const UniversityDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const { t, localizeEntityField } = usePageTranslations('universityDetail', messages);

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

  const typeLabel = useMemo(() => ({
    public: t('public'),
    private: t('private'),
    international: t('international'),
  }[uni?.type] || uni?.type || t('public')), [t, uni?.type]);

  if (isLoading) {
    return <div className="py-16 text-center text-slate-500">{t('loading')}</div>;
  }

  if (!uni) {
    return <div className="py-16 text-center text-slate-500">{t('notFound')}</div>;
  }

  const preview = uni.etl_preview;
  const previewPrograms = preview?.programs_preview || [];
  const previewGrants = preview?.grants_preview || [];
  const previewDormitory = preview?.dormitory_summary;
  const displayedPrograms = uni.programs?.length ? uni.programs : [];
  const institutionKindLabel = uni.institution_kind === 'college' ? t('college') : t('university');

  return (
    <div className="space-y-8 pb-10">
      <section className="overflow-hidden rounded-3xl bg-linear-to-br from-slate-950 via-slate-900 to-cyan-900 text-white shadow-xl shadow-slate-900/20">
        <div className="grid gap-6 px-6 py-8 lg:grid-cols-[120px_1fr_auto] lg:items-end">
          <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-white/10 p-4 backdrop-blur-sm">
            {uni.logo_url ? (
              <img src={uni.logo_url} alt={localizeEntityField(uni)} className="h-full w-full rounded-2xl object-contain" />
            ) : (
              <Building2 className="h-12 w-12 text-white/80" />
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-100">{institutionKindLabel}</span>
              <span className="rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-100">{typeLabel}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {formatRating(uni.rating)}
              </span>
            </div>
            <h1 className="mt-4 text-4xl font-bold tracking-tight">{localizeEntityField(uni)}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-200">
              <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" />{uni.city}</span>
              {uni.website && <span className="inline-flex items-center gap-2"><Globe className="h-4 w-4" />{uni.website.replace(/^https?:\/\//, '')}</span>}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 lg:justify-end">
            <button
              type="button"
              onClick={() => favoriteMutation.mutate()}
              disabled={favoriteMutation.isPending}
              className={cn(
                'inline-flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition',
                isFavorite ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-white/15 bg-white/10 text-white hover:bg-white/15',
                favoriteMutation.isPending && 'cursor-wait opacity-70'
              )}
            >
              <Heart className={cn('h-4 w-4', isFavorite && 'fill-current')} />
              {isFavorite ? t('removeFavorite') : t('addFavorite')}
            </button>
            {uni.website && (
              <a
                href={uni.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
              >
                <ExternalLink className="h-4 w-4" />
                {t('visitSite')}
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard icon={School} label={t('students')} value={uni.total_students ? uni.total_students.toLocaleString() : 'n/a'} />
        <MetricCard icon={CheckCircle2} label={t('employment')} value={uni.employment_rate != null ? `${uni.employment_rate}%` : 'n/a'} />
        <MetricCard icon={RefreshCw} label={t('founded')} value={uni.founded_year || 'n/a'} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.45fr_0.95fr]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-900">{t('about')}</h2>
            <Card className="border-slate-200 p-6 shadow-sm">
              <p className="whitespace-pre-line text-sm leading-7 text-slate-600">{uni.description || uni.mission || 'n/a'}</p>
            </Card>
          </section>

          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900">{t('programs')}</h2>
              <span className="text-sm text-slate-400">{displayedPrograms.length || previewPrograms.length}</span>
            </div>
            {displayedPrograms.length ? (
              <div className="space-y-3">
                {displayedPrograms.map((program) => (
                  <Card key={program.id} className="border-slate-200 p-4 shadow-sm">
                    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">{localizeEntityField(program)}</h3>
                        <div className="mt-1 text-sm text-slate-500">{t(`degree.${program.degree}`, program.degree)}</div>
                      </div>
                      <div className="text-sm font-semibold text-slate-700">{program.price != null ? `${formatMoney(program.price)} ${t('pricePerYear')}` : 'n/a'}</div>
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="border-slate-200 p-6 shadow-sm">
                <p className="text-sm text-slate-500">{t('noPrograms')}</p>
                {previewPrograms.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {previewPrograms.map((program) => (
                      <span key={program} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">{program}</span>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-900">{t('officialPreview')}</h2>
            <Card className="space-y-5 border-slate-200 p-6 shadow-sm">
              <p className="text-sm leading-7 text-slate-600">{t('officialPreviewText')}</p>
              {preview ? (
                <div className="space-y-5">
                  <div className="grid gap-4 md:grid-cols-2">
                    <PreviewBox title={t('tuition')} icon={Wallet}>
                      <div className="text-sm text-slate-700">{formatMoney(preview.tuition_min)} - {formatMoney(preview.tuition_max)}</div>
                      {(preview.tuition_mentions || []).slice(0, 2).map((item) => (
                        <p key={item} className="mt-2 text-xs leading-6 text-slate-500">{item}</p>
                      ))}
                    </PreviewBox>
                    <PreviewBox title={t('dormitory')} icon={Building2}>
                      {previewDormitory ? (
                        <div className="space-y-2 text-sm text-slate-700">
                          <div>{previewDormitory.description || 'n/a'}</div>
                          <div>{formatMoney(previewDormitory.price_per_month)} / month</div>
                        </div>
                      ) : <div className="text-sm text-slate-500">n/a</div>}
                    </PreviewBox>
                  </div>

                  <PreviewBox title={t('grants')} icon={Sparkles}>
                    {previewGrants.length ? (
                      <div className="space-y-2">
                        {previewGrants.map((grant) => (
                          <div key={grant} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">{grant}</div>
                        ))}
                      </div>
                    ) : <div className="text-sm text-slate-500">n/a</div>}
                  </PreviewBox>

                  <PreviewBox title={t('sourcePages')} icon={Globe}>
                    {(preview.source_pages || []).length ? (
                      <div className="flex flex-col gap-2">
                        {preview.source_pages.map((url) => (
                          <a key={url} href={url} target="_blank" rel="noreferrer" className="truncate text-sm text-sky-700 hover:text-sky-800 hover:underline">{url}</a>
                        ))}
                      </div>
                    ) : <div className="text-sm text-slate-500">n/a</div>}
                  </PreviewBox>
                </div>
              ) : (
                <div className="text-sm text-slate-500">{t('noPreview')}</div>
              )}
            </Card>
          </section>
        </div>

        <div className="space-y-6">
          <Card className="border-slate-200 p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-900">{t('contacts')}</h2>
            <div className="space-y-3 text-sm text-slate-600">
              <ContactRow icon={Phone} value={uni.phone || uni.admission_phone || 'n/a'} />
              <ContactRow icon={MapPin} value={uni.address || uni.city || 'n/a'} />
              <ContactRow icon={Globe} value={uni.email || uni.website || 'n/a'} />
            </div>
          </Card>

          <Card className="border-slate-200 p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-900">{t('dataFreshness')}</h2>
            <div className="space-y-3 text-sm text-slate-600">
              <FreshnessRow label={t('registrySync')} value={formatDate(uni.last_synced_at)} />
              <FreshnessRow label={t('websiteEtl')} value={formatDate(uni.last_enriched_at)} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

const MetricCard = ({ icon, label, value }) => {
  const IconComponent = icon;
  return (
    <Card className="border-slate-200 p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-slate-500">{label}</div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{value}</div>
        </div>
        <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
          <IconComponent className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
};

const ContactRow = ({ icon, value }) => {
  const IconComponent = icon;
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-xl bg-slate-100 p-2 text-slate-500"><IconComponent className="h-4 w-4" /></div>
      <div className="flex-1 break-words">{value}</div>
    </div>
  );
};

const FreshnessRow = ({ label, value }) => (
  <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
    <span>{label}</span>
    <span className="font-medium text-slate-900">{value || 'n/a'}</span>
  </div>
);

const PreviewBox = ({ title, icon, children }) => {
  const IconComponent = icon;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
        <IconComponent className="h-4 w-4 text-slate-500" />
        {title}
      </div>
      {children}
    </div>
  );
};

export default UniversityDetail;
