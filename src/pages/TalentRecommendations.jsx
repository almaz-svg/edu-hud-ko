import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Compass, Lightbulb, ShieldCheck, Target, TrendingUp, Trophy } from 'lucide-react';
import { skillsAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    title: 'Персонализированные рекомендации',
    subtitle:
      'Здесь собраны карьерные направления, ростовой профиль и следующие шаги. Страницу древа талантов оставляем только для самой карты навыков.',
    summary: 'Общий вектор',
    profile: 'Профиль роста',
    professions: 'Рекомендуемые роли',
    nextActions: 'Следующие шаги',
    sources: 'Источники персонализации',
    traits: 'Ключевые черты',
    motivators: 'Мотиваторы',
    watchouts: 'Риски',
    noData: 'Пока нет данных',
    fit: 'совпадение',
    demand: 'индекс спроса',
    salary: 'средняя зарплата',
    sharedSkills: 'Общие ветки',
    uniqueSkills: 'Своя специализация',
    overview: {
      targets: 'Целевых ролей',
      tests: 'Завершено тестов',
      completion: 'Заполненность дерева',
    },
  },
  kz: {
    title: 'Жекелендірілген ұсыныстар',
    subtitle:
      'Мұнда мансаптық бағыттар, өсу профилі және келесі қадамдар жиналған. Таланттар ағашы бетінде тек дағдылар картасының өзі қалады.',
    summary: 'Жалпы бағыт',
    profile: 'Өсу профилі',
    professions: 'Ұсынылатын рөлдер',
    nextActions: 'Келесі қадамдар',
    sources: 'Жекелендіру көздері',
    traits: 'Негізгі сипаттар',
    motivators: 'Мотиваторлар',
    watchouts: 'Тәуекелдер',
    noData: 'Әзірге дерек жоқ',
    fit: 'сәйкестік',
    demand: 'сұраныс индексі',
    salary: 'орташа жалақы',
    sharedSkills: 'Ортақ тармақтар',
    uniqueSkills: 'Жеке мамандану',
    overview: {
      targets: 'Мақсатты рөлдер',
      tests: 'Аяқталған тесттер',
      completion: 'Ағаш толықтығы',
    },
  },
  en: {
    title: 'Personalized recommendations',
    subtitle:
      'Career directions, growth profile, and next steps live here now so the talent-tree page can stay focused on the skill map itself.',
    summary: 'Overall vector',
    profile: 'Growth profile',
    professions: 'Recommended roles',
    nextActions: 'Next steps',
    sources: 'Personalization sources',
    traits: 'Dominant traits',
    motivators: 'Motivators',
    watchouts: 'Watchouts',
    noData: 'No data yet',
    fit: 'fit',
    demand: 'demand index',
    salary: 'average salary',
    sharedSkills: 'Shared branches',
    uniqueSkills: 'Unique specialization',
    overview: {
      targets: 'Target roles',
      tests: 'Completed tests',
      completion: 'Tree completion',
    },
  },
};

const localeByLanguage = {
  ru: 'ru-RU',
  kz: 'kk-KZ',
  en: 'en-US',
};

const formatMoney = (value, language) => {
  if (!value) {
    return '—';
  }

  return `${new Intl.NumberFormat(localeByLanguage[language] || 'ru-RU').format(value)} ₸`;
};

const OverviewCard = ({ icon: Icon, label, value }) => (
  <div className="rounded-3xl border app-border bg-white/78 px-4 py-4 shadow-(--card-shadow)">
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="text-[11px] uppercase tracking-[0.18em] app-text-muted">{label}</div>
        <div className="mt-4 text-2xl font-bold text-(--text)">{value}</div>
      </div>
      <div className="student-icon-badge rounded-2xl p-2.5">
        <Icon className="h-4 w-4" />
      </div>
    </div>
  </div>
);

const ProfessionCard = ({ profession, copy, localizeEntityField, language }) => {
  const name = localizeEntityField(profession);

  return (
    <Card className="rounded-[1.9rem] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-lg font-semibold text-(--text)">{name}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="student-pill rounded-full px-3 py-1 text-xs font-medium">
              {profession.market_cluster}
            </span>
            {profession.source ? (
              <span className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                {profession.source}
              </span>
            ) : null}
          </div>
        </div>
        <div className="rounded-2xl bg-slate-950 px-3 py-2 text-sm font-semibold text-white">
          {profession.fit_score}% {copy.fit}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl student-subtle-panel px-4 py-3">
          <div className="text-[11px] uppercase tracking-[0.18em] app-text-muted">{copy.demand}</div>
          <div className="mt-2 text-lg font-semibold text-(--text)">{profession.demand_index ?? '—'}</div>
        </div>
        <div className="rounded-3xl student-subtle-panel px-4 py-3">
          <div className="text-[11px] uppercase tracking-[0.18em] app-text-muted">{copy.salary}</div>
          <div className="mt-2 text-lg font-semibold text-(--text)">
            {formatMoney(profession.average_salary, language)}
          </div>
        </div>
      </div>

      {profession.reasons?.length ? (
        <div className="mt-4 space-y-2">
          {profession.reasons.map((reason) => (
            <div
              key={reason}
              className="rounded-3xl bg-slate-50/70 px-4 py-3 text-sm leading-6 app-text-soft"
            >
              {reason}
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div>
          <div className="text-sm font-semibold text-(--text)">{copy.sharedSkills}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {(profession.shared_skills?.length ? profession.shared_skills : [copy.noData]).map((skill) => (
              <span key={`${profession.slug}-shared-${skill}`} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                {skill}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="text-sm font-semibold text-(--text)">{copy.uniqueSkills}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {(profession.unique_skills?.length ? profession.unique_skills : [copy.noData]).map((skill) => (
              <span key={`${profession.slug}-unique-${skill}`} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                {skill}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};

const TalentRecommendations = () => {
  const { language, localizeEntityField, t } = usePageTranslations('talentRecommendations', messages);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['talentTree', language],
    queryFn: () => skillsAPI.getTalentTree({ language }).then((response) => response.data),
  });

  const copy = {
    title: t('title'),
    subtitle: t('subtitle'),
    summary: t('summary'),
    profile: t('profile'),
    professions: t('professions'),
    nextActions: t('nextActions'),
    sources: t('sources'),
    traits: t('traits'),
    motivators: t('motivators'),
    watchouts: t('watchouts'),
    noData: t('noData'),
    fit: t('fit'),
    demand: t('demand'),
    salary: t('salary'),
    sharedSkills: t('sharedSkills'),
    uniqueSkills: t('uniqueSkills'),
    overview: {
      targets: t('overview.targets'),
      tests: t('overview.tests'),
      completion: t('overview.completion'),
    },
  };

  const treeData = data || {
    overview: {},
    profile: {},
    target_professions: [],
    next_actions: [],
    source_notes: [],
  };

  const overviewItems = useMemo(
    () => [
      {
        icon: Target,
        label: copy.overview.targets,
        value: treeData.overview?.recommended_professions_count || 0,
      },
      {
        icon: Trophy,
        label: copy.overview.completion,
        value: `${Math.round(treeData.overview?.completion_percentage || 0)}%`,
      },
      {
        icon: Compass,
        label: copy.overview.tests,
        value: treeData.overview?.completed_tests || 0,
      },
    ],
    [copy.overview, treeData.overview]
  );

  if (isLoading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="rounded-4xl border app-border bg-(--surface-solid) px-6 py-5 text-sm font-medium text-(--text)">
          {copy.title}...
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-4xl p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <div className="mt-4 text-lg font-semibold text-(--text)">{copy.noData}</div>
      </Card>
    );
  }

  return (
    <div className="space-y-8" data-testid="talent-recommendations-page">
      <section className="student-hero rounded-4xl px-6 py-8 sm:px-8 lg:px-10">
        <div className="student-soft-grid absolute inset-0 opacity-70" />
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="max-w-3xl">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <Lightbulb className="h-4 w-4 text-sky-600" />
              {copy.summary}
            </div>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-(--text) sm:text-5xl">{copy.title}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 app-text-muted sm:text-base">{copy.subtitle}</p>
            <div className="mt-5 max-w-3xl rounded-[1.6rem] border app-border bg-white/65 px-4 py-4 text-sm leading-7 text-(--text-soft)">
              {treeData.profile?.summary || copy.noData}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-1">
            {overviewItems.map((item) => (
              <OverviewCard key={item.label} icon={item.icon} label={item.label} value={item.value} />
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <div>
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <Target className="h-4 w-4 text-sky-600" />
              {copy.professions}
            </div>
          </div>

          <div className="space-y-4">
            {(treeData.target_professions?.length ? treeData.target_professions : []).map((profession) => (
              <ProfessionCard
                key={profession.slug || profession.profession_id}
                profession={profession}
                copy={copy}
                localizeEntityField={localizeEntityField}
                language={language}
              />
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <Card className="rounded-4xl p-6">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <TrendingUp className="h-4 w-4 text-sky-600" />
              {copy.profile}
            </div>

            <div className="mt-5 grid gap-4">
              <div className="rounded-[1.6rem] bg-slate-50/75 px-4 py-4">
                <div className="text-sm font-semibold text-(--text)">{copy.traits}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(treeData.profile?.dominant_traits?.length ? treeData.profile.dominant_traits : [copy.noData]).map(
                    (item) => (
                      <span key={`trait-${item}`} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                        {item}
                      </span>
                    )
                  )}
                </div>
              </div>

              <div className="rounded-[1.6rem] bg-slate-50/75 px-4 py-4">
                <div className="text-sm font-semibold text-(--text)">{copy.motivators}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(treeData.profile?.motivators?.length ? treeData.profile.motivators : [copy.noData]).map(
                    (item) => (
                      <span key={`motivator-${item}`} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                        {item}
                      </span>
                    )
                  )}
                </div>
              </div>

              <div className="rounded-[1.6rem] bg-slate-50/75 px-4 py-4">
                <div className="text-sm font-semibold text-(--text)">{copy.watchouts}</div>
                <div className="mt-3 space-y-2">
                  {(treeData.profile?.watchouts?.length ? treeData.profile.watchouts : [copy.noData]).map((item) => (
                    <div
                      key={`watchout-${item}`}
                      className="rounded-2xl bg-white/80 px-3 py-3 text-sm leading-6 app-text-soft"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card className="rounded-4xl p-6">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <Compass className="h-4 w-4 text-sky-600" />
              {copy.nextActions}
            </div>

            <div className="mt-5 space-y-3">
              {(treeData.next_actions?.length ? treeData.next_actions : [copy.noData]).map((item) => (
                <div key={item} className="rounded-3xl bg-slate-50/80 px-4 py-4 text-sm leading-6 text-(--text-soft)">
                  {item}
                </div>
              ))}
            </div>
          </Card>

          <Card className="rounded-4xl p-6">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <ShieldCheck className="h-4 w-4 text-sky-600" />
              {copy.sources}
            </div>

            <div className="mt-5 space-y-3">
              {(treeData.source_notes?.length ? treeData.source_notes : [copy.noData]).map((item) => (
                <div key={item} className="rounded-3xl bg-slate-50/80 px-4 py-4 text-sm leading-6 text-(--text-soft)">
                  {item}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
};

export default TalentRecommendations;
