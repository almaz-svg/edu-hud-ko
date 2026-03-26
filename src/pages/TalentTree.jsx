import { Fragment, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  Compass,
  GraduationCap,
  Loader2,
  Network,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { skillsAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { useLanguage } from '../context/useLanguage';
import { cn } from '../utils/cn';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    badge: 'Персональное древо талантов',
    title: 'Рост от школьника до сильного специалиста',
    subtitle:
      'Маршрут строится по вашим тестам, профилю и каталогу профессий. Общие ветки усиливают несколько карьерных направлений сразу.',
    overview: {
      catalog: 'Профессий в каталоге',
      targets: 'Целевых ролей',
      tests: 'Завершено тестов',
      completion: 'Заполненность дерева',
    },
    ready: 'Готово к персонализации',
    heroCard: 'Дерево уже умеет строить личный маршрут. Сейчас подтверждение идет через тесты, но контракт подготовлен и под проекты, сертификаты и ручную проверку.',
    profile: 'Профиль роста',
    professions: 'Финальные профессии',
    proof: 'Способы подтверждения',
    tree: 'Карта веток',
    treeLead: 'Сначала сигналы и база, затем общие ветки и только потом специализация по нескольким целям.',
    actions: 'Следующие шаги',
    sources: 'Источники персонализации',
    traits: 'Ключевые черты',
    motivators: 'Мотиваторы',
    watchouts: 'Риски',
    startGuide: 'Пройти профгид',
    startValidator: 'Пройти validator',
    openAnalytics: 'Открыть Болжам',
    loading: 'Собираем персональное древо...',
    error: 'Не удалось загрузить древо талантов. Попробуйте обновить страницу.',
    noData: 'Пока нет данных',
    fit: 'совпадение',
    demand: 'индекс спроса',
    salary: 'средняя зарплата',
    sharedSkills: 'Общие ветки',
    uniqueSkills: 'Своя специализация',
    activeNow: 'Доступно сейчас',
    planned: 'Подготовлено на будущее',
    currentProof: 'Текущее подтверждение',
    lane: 'Трек',
    statuses: {
      verified: 'Подтверждено',
      in_progress: 'В процессе',
      available: 'Доступно',
      recommended: 'Рекомендуется',
      goal: 'Цель',
      locked: 'Закрыто',
    },
  },
  kz: {
    badge: 'Жеке таланттар ағашы',
    title: 'Оқушыдан мықты маманға дейінгі өсу',
    subtitle:
      'Маршрут сіздің тесттеріңізге, профиліңізге және мамандықтар каталогына сүйеніп құрылады. Ортақ тармақтар бірнеше бағытты қатар күшейтеді.',
    overview: {
      catalog: 'Каталогтағы мамандықтар',
      targets: 'Мақсатты рөлдер',
      tests: 'Аяқталған тесттер',
      completion: 'Ағаш толымдылығы',
    },
    ready: 'Жекелендіруге дайын',
    heroCard: 'Ағаш жеке маршрут құра алады. Қазір растау тесттер арқылы жүреді, бірақ жоба, сертификат және қолмен тексеру үшін де негіз дайын.',
    profile: 'Өсу профилі',
    professions: 'Финал мамандықтар',
    proof: 'Растау тәсілдері',
    tree: 'Тармақ картасы',
    treeLead: 'Алдымен сигнал мен база, содан кейін ортақ тармақтар, сосын ғана бірнеше мақсатқа арналған мамандану.',
    actions: 'Келесі қадамдар',
    sources: 'Жекелендіру көздері',
    traits: 'Негізгі сипаттар',
    motivators: 'Мотиваторлар',
    watchouts: 'Тәуекелдер',
    startGuide: 'Кәсіп гидінен өту',
    startValidator: 'Validator өту',
    openAnalytics: 'Болжам ашу',
    loading: 'Жеке таланттар ағашы жиналып жатыр...',
    error: 'Таланттар ағашын жүктеу мүмкін болмады. Бетті жаңартып көріңіз.',
    noData: 'Әзірге дерек жоқ',
    fit: 'сәйкестік',
    demand: 'сұраныс индексі',
    salary: 'орташа жалақы',
    sharedSkills: 'Ортақ тармақтар',
    uniqueSkills: 'Жеке мамандану',
    activeNow: 'Қазір қолжетімді',
    planned: 'Кейін қосылады',
    currentProof: 'Қазіргі растау',
    lane: 'Трек',
    statuses: {
      verified: 'Расталған',
      in_progress: 'Процесте',
      available: 'Қолжетімді',
      recommended: 'Ұсынылады',
      goal: 'Мақсат',
      locked: 'Жабық',
    },
  },
  en: {
    badge: 'Personal talent tree',
    title: 'Growth from student to strong specialist',
    subtitle:
      'The route is built from your tests, profile, and the profession catalog. Shared branches strengthen several career directions at once.',
    overview: {
      catalog: 'Professions in catalog',
      targets: 'Target roles',
      tests: 'Completed tests',
      completion: 'Tree completion',
    },
    ready: 'Ready for personalization',
    heroCard: 'The tree already builds a personal route. Proof runs through tests for now, but the contract is ready for projects, certificates, and manual review too.',
    profile: 'Growth profile',
    professions: 'End professions',
    proof: 'Proof methods',
    tree: 'Branch map',
    treeLead: 'Signals and foundation come first, then shared branches, and only after that the specialization for several goals.',
    actions: 'Next steps',
    sources: 'Personalization sources',
    traits: 'Dominant traits',
    motivators: 'Motivators',
    watchouts: 'Watchouts',
    startGuide: 'Take career guide',
    startValidator: 'Take validator',
    openAnalytics: 'Open Bolzham',
    loading: 'Building your personal talent tree...',
    error: 'Could not load the talent tree. Please refresh and try again.',
    noData: 'No data yet',
    fit: 'fit',
    demand: 'demand index',
    salary: 'average salary',
    sharedSkills: 'Shared branches',
    uniqueSkills: 'Unique specialization',
    activeNow: 'Active now',
    planned: 'Planned next',
    currentProof: 'Current proof',
    lane: 'Track',
    statuses: {
      verified: 'Verified',
      in_progress: 'In progress',
      available: 'Available',
      recommended: 'Recommended',
      goal: 'Goal',
      locked: 'Locked',
    },
  },
};

const statusStyles = {
  verified: {
    card: 'border-emerald-200 bg-emerald-50/85 text-emerald-950 shadow-[0_18px_38px_-28px_rgba(16,185,129,0.6)]',
    badge: 'bg-emerald-500/12 text-emerald-700',
  },
  in_progress: {
    card: 'border-sky-200 bg-sky-50/85 text-sky-950 shadow-[0_18px_38px_-28px_rgba(14,165,233,0.58)]',
    badge: 'bg-sky-500/12 text-sky-700',
  },
  available: {
    card: 'border-violet-200 bg-violet-50/85 text-violet-950 shadow-[0_18px_38px_-28px_rgba(139,92,246,0.55)]',
    badge: 'bg-violet-500/12 text-violet-700',
  },
  recommended: {
    card: 'border-amber-200 bg-amber-50/90 text-amber-950 shadow-[0_18px_38px_-28px_rgba(245,158,11,0.52)]',
    badge: 'bg-amber-500/12 text-amber-700',
  },
  goal: {
    card: 'border-fuchsia-200 bg-fuchsia-50/88 text-fuchsia-950 shadow-[0_18px_38px_-28px_rgba(217,70,239,0.52)]',
    badge: 'bg-fuchsia-500/12 text-fuchsia-700',
  },
  locked: {
    card: 'border-slate-200 bg-slate-50/88 text-slate-700',
    badge: 'bg-slate-500/10 text-slate-500',
  },
};

const motionList = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const motionItem = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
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

const MetricCard = ({ icon: Icon, label, value, accent }) => (
  <Card className="student-cta-card rounded-4xl p-5">
    <div className={cn('inline-flex rounded-2xl p-3', accent)}>
      <Icon className="h-5 w-5" />
    </div>
    <div className="mt-4 text-sm uppercase tracking-[0.22em] app-text-muted">{label}</div>
    <div className="mt-3 text-3xl font-bold text-(--text)">{value}</div>
  </Card>
);

const NodeCard = ({ node, statusLabel }) => {
  const state = statusStyles[node.status] || statusStyles.locked;

  return (
    <motion.div
      variants={motionItem}
      className={cn('talent-node rounded-[1.75rem] border px-4 py-4', state.card)}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold leading-6">{node.title}</div>
          {node.description ? <p className="mt-2 text-xs leading-5 opacity-80">{node.description}</p> : null}
        </div>
        <div className={cn('rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]', state.badge)}>
          {statusLabel}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="text-[11px] uppercase tracking-[0.18em] opacity-70">{node.proof_type}</div>
        <div className="text-xs font-semibold">{node.progress_percentage}%</div>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/50">
        <div className="h-full rounded-full bg-linear-to-r from-sky-500 via-cyan-500 to-emerald-500" style={{ width: `${node.progress_percentage}%` }} />
      </div>

      {node.tags?.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {node.tags.slice(0, 3).map((tag) => (
            <span key={`${node.id}-${tag}`} className="rounded-full bg-white/55 px-2.5 py-1 text-[11px] font-medium">
              {tag}
            </span>
          ))}
        </div>
      ) : null}
    </motion.div>
  );
};

const ProfessionCard = ({ profession, copy, localizeEntityField, language }) => {
  const name = localizeEntityField(profession);

  return (
    <motion.div variants={motionItem} className="rounded-[1.9rem] border app-border bg-(--surface-solid) p-5 shadow-[var(--card-shadow)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-lg font-semibold text-(--text)">{name}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="student-pill rounded-full px-3 py-1 text-xs font-medium">{profession.market_cluster}</span>
            {profession.source ? <span className="student-pill rounded-full px-3 py-1 text-xs font-medium">{profession.source}</span> : null}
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
          <div className="mt-2 text-lg font-semibold text-(--text)">{formatMoney(profession.average_salary, language)}</div>
        </div>
      </div>

      {profession.reasons?.length ? (
        <div className="mt-4 space-y-2">
          {profession.reasons.map((reason) => (
            <div key={reason} className="rounded-3xl bg-slate-50/70 px-4 py-3 text-sm leading-6 app-text-soft">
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
    </motion.div>
  );
};

const TalentTree = () => {
  const { language, localizeEntityField } = useLanguage();
  const { t } = usePageTranslations('talentTree', messages);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['talentTree', language],
    queryFn: async () => {
      const response = await skillsAPI.getTalentTree({ language });
      return response.data;
    },
  });

  const copy = {
    badge: t('badge'),
    title: t('title'),
    subtitle: t('subtitle'),
    ready: t('ready'),
    heroCard: t('heroCard'),
    profile: t('profile'),
    professions: t('professions'),
    proof: t('proof'),
    tree: t('tree'),
    treeLead: t('treeLead'),
    actions: t('actions'),
    sources: t('sources'),
    traits: t('traits'),
    motivators: t('motivators'),
    watchouts: t('watchouts'),
    startGuide: t('startGuide'),
    startValidator: t('startValidator'),
    openAnalytics: t('openAnalytics'),
    loading: t('loading'),
    error: t('error'),
    noData: t('noData'),
    fit: t('fit'),
    demand: t('demand'),
    salary: t('salary'),
    sharedSkills: t('sharedSkills'),
    uniqueSkills: t('uniqueSkills'),
    activeNow: t('activeNow'),
    planned: t('planned'),
    currentProof: t('currentProof'),
    lane: t('lane'),
    overview: {
      catalog: t('overview.catalog'),
      targets: t('overview.targets'),
      tests: t('overview.tests'),
      completion: t('overview.completion'),
    },
    statuses: {
      verified: t('statuses.verified'),
      in_progress: t('statuses.in_progress'),
      available: t('statuses.available'),
      recommended: t('statuses.recommended'),
      goal: t('statuses.goal'),
      locked: t('statuses.locked'),
    },
  };

  const treeData = data || {
    overview: {},
    profile: {},
    stages: [],
    target_professions: [],
    proof_methods: [],
    nodes: [],
    edges: [],
    next_actions: [],
    source_notes: [],
  };

  const nodesById = useMemo(
    () => Object.fromEntries((treeData.nodes || []).map((node) => [node.id, node])),
    [treeData.nodes]
  );

  const professionNameBySlug = useMemo(
    () => Object.fromEntries((treeData.target_professions || []).map((profession) => [profession.slug, localizeEntityField(profession)])),
    [treeData.target_professions, localizeEntityField]
  );

  const stageGroups = useMemo(() => {
    return (treeData.stages || []).map((stage) => {
      const stageNodes = (stage.node_ids || []).map((nodeId) => nodesById[nodeId]).filter(Boolean);
      if (stage.id !== 'specialization') {
        return { ...stage, groups: [{ key: stage.id, label: null, nodes: stageNodes }] };
      }

      const groups = new Map();
      stageNodes.forEach((node) => {
        const lane = node.lane || 'core';
        if (!groups.has(lane)) {
          groups.set(lane, []);
        }
        groups.get(lane).push(node);
      });

      return {
        ...stage,
        groups: Array.from(groups.entries()).map(([lane, nodes]) => ({
          key: lane,
          label: professionNameBySlug[lane] || `${copy.lane}: ${lane}`,
          nodes,
        })),
      };
    });
  }, [treeData.stages, nodesById, professionNameBySlug, copy.lane]);

  if (isLoading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="rounded-4xl border app-border bg-(--surface-solid) px-6 py-5 text-sm font-medium text-(--text)">
          <Loader2 className="mr-3 inline h-4 w-4 animate-spin" />
          {copy.loading}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="student-cta-card rounded-4xl p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <div className="mt-4 text-lg font-semibold text-(--text)">{copy.error}</div>
      </Card>
    );
  }

  return (
    <motion.div className="space-y-8 pb-8" initial="hidden" animate="show" variants={motionList}>
      <motion.section variants={motionItem} className="student-hero rounded-4xl px-6 py-8 sm:px-8 lg:px-10">
        <div className="student-soft-grid absolute inset-0 opacity-60" />
        <div className="relative z-10 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="max-w-4xl">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <Network className="h-4 w-4 text-sky-600" />
              {copy.badge}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-(--text) sm:text-5xl">{copy.title}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 app-text-muted sm:text-base">{copy.subtitle}</p>
            <p className="mt-5 max-w-3xl text-sm leading-7 text-(--text-soft)">{treeData.profile?.summary || copy.noData}</p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/career-guide" className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold">
                <Compass className="h-4 w-4" />
                {copy.startGuide}
              </Link>
              <Link to="/career-validator" className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold">
                <BadgeCheck className="h-4 w-4" />
                {copy.startValidator}
              </Link>
              <Link to="/career-analytics" className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold">
                <ArrowRight className="h-4 w-4" />
                {copy.openAnalytics}
              </Link>
            </div>
          </div>

          <div className="space-y-4">
            <div className="student-hero-panel rounded-[2rem] px-5 py-5">
              <div className="text-[11px] uppercase tracking-[0.26em] text-sky-700">{copy.ready}</div>
              <div className="mt-3 text-sm leading-7 text-(--text-soft)">{copy.heroCard}</div>
            </div>
            <div className="student-hero-panel rounded-[2rem] px-5 py-5">
              <div className="text-[11px] uppercase tracking-[0.26em] text-sky-700">{copy.sources}</div>
              <div className="mt-3 space-y-3 text-sm leading-6 app-text-muted">
                {(treeData.source_notes?.length ? treeData.source_notes : [copy.noData]).map((item) => (
                  <div key={item} className="rounded-3xl bg-white/60 px-4 py-3">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      <motion.div variants={motionList} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={GraduationCap} label={copy.overview.catalog} value={treeData.overview?.catalog_professions_count || 0} accent="student-icon-badge" />
        <MetricCard icon={Target} label={copy.overview.targets} value={treeData.overview?.recommended_professions_count || 0} accent="student-icon-badge" />
        <MetricCard icon={BadgeCheck} label={copy.overview.tests} value={treeData.overview?.completed_tests || 0} accent="student-icon-badge" />
        <MetricCard icon={Trophy} label={copy.overview.completion} value={`${Math.round(treeData.overview?.completion_percentage || 0)}%`} accent="student-icon-badge" />
      </motion.div>

      <div className="grid gap-6 xl:grid-cols-[1.22fr_0.78fr]">
        <div className="space-y-6">
          <motion.div variants={motionItem} className="talent-tree-shell rounded-4xl p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                  <Sparkles className="h-4 w-4 text-sky-600" />
                  {copy.tree}
                </div>
                <h2 className="mt-4 text-2xl font-semibold text-(--text)">{copy.tree}</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 app-text-muted">{copy.treeLead}</p>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto pb-2">
              <div className="flex min-w-max items-start gap-4 xl:gap-6">
                {stageGroups.map((stage, index) => (
                  <Fragment key={stage.id}>
                    <motion.div variants={motionItem} className="talent-stage-card w-[19rem] rounded-[2rem] p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-lg font-semibold text-(--text)">{stage.title}</div>
                          <p className="mt-2 text-sm leading-6 app-text-muted">{stage.subtitle}</p>
                        </div>
                        <div className="rounded-2xl bg-white/70 px-3 py-2 text-sm font-semibold text-(--text)">{stage.progress_percentage}%</div>
                      </div>

                      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/60">
                        <div className="h-full rounded-full bg-linear-to-r from-sky-500 via-cyan-500 to-emerald-500" style={{ width: `${stage.progress_percentage}%` }} />
                      </div>

                      <motion.div variants={motionList} className="mt-5 space-y-4">
                        {stage.groups.map((group) => (
                          <div key={`${stage.id}-${group.key}`} className="space-y-3">
                            {group.label ? (
                              <div className="rounded-2xl bg-slate-950 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">
                                {group.label}
                              </div>
                            ) : null}
                            {group.nodes.map((node) => (
                              <NodeCard key={node.id} node={node} statusLabel={copy.statuses[node.status] || node.status} />
                            ))}
                          </div>
                        ))}
                      </motion.div>
                    </motion.div>

                    {index < stageGroups.length - 1 ? <div className="talent-connector hidden xl:block" /> : null}
                  </Fragment>
                ))}
              </div>
            </div>
          </motion.div>

          <motion.div variants={motionItem} className="grid gap-6 lg:grid-cols-2">
            <Card className="student-cta-card rounded-4xl p-6">
              <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                <ShieldCheck className="h-4 w-4 text-sky-600" />
                {copy.proof}
              </div>
              <div className="mt-5 space-y-3">
                {(treeData.proof_methods?.length ? treeData.proof_methods : []).map((method) => (
                  <div key={method.code} className="rounded-[1.6rem] border app-border bg-(--surface-solid) px-4 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-semibold text-(--text)">{method.label}</div>
                      <div className={cn('rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]', method.enabled ? 'bg-emerald-500/12 text-emerald-700' : 'bg-slate-500/10 text-slate-500')}>
                        {method.enabled ? copy.activeNow : copy.planned}
                      </div>
                    </div>
                    <div className="mt-2 text-sm leading-6 app-text-muted">{method.description}</div>
                    {method.default_for_now ? (
                      <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-700">{copy.currentProof}</div>
                    ) : null}
                  </div>
                ))}
              </div>
            </Card>

            <Card className="student-cta-card rounded-4xl p-6">
              <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                <ArrowRight className="h-4 w-4 text-sky-600" />
                {copy.actions}
              </div>
              <div className="mt-5 space-y-3">
                {(treeData.next_actions?.length ? treeData.next_actions : [copy.noData]).map((item) => (
                  <div key={item} className="rounded-[1.6rem] bg-slate-50/75 px-4 py-4 text-sm leading-6 text-(--text-soft)">
                    {item}
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>
        </div>

        <div className="space-y-6">
          <motion.div variants={motionItem} className="space-y-4">
            <div>
              <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                <Target className="h-4 w-4 text-sky-600" />
                {copy.professions}
              </div>
            </div>

            <motion.div variants={motionList} className="space-y-4">
              {(treeData.target_professions?.length ? treeData.target_professions : []).map((profession) => (
                <ProfessionCard
                  key={profession.slug || profession.profession_id}
                  profession={profession}
                  copy={copy}
                  localizeEntityField={localizeEntityField}
                  language={language}
                />
              ))}
            </motion.div>
          </motion.div>

          <motion.div variants={motionItem}>
            <Card className="student-cta-card rounded-4xl p-6">
              <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                <Trophy className="h-4 w-4 text-sky-600" />
                {copy.profile}
              </div>

              <div className="mt-5 grid gap-4">
                <div className="rounded-[1.6rem] bg-slate-50/75 px-4 py-4">
                  <div className="text-sm font-semibold text-(--text)">{copy.traits}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(treeData.profile?.dominant_traits?.length ? treeData.profile.dominant_traits : [copy.noData]).map((item) => (
                      <span key={`trait-${item}`} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-[1.6rem] bg-slate-50/75 px-4 py-4">
                  <div className="text-sm font-semibold text-(--text)">{copy.motivators}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(treeData.profile?.motivators?.length ? treeData.profile.motivators : [copy.noData]).map((item) => (
                      <span key={`motivator-${item}`} className="student-pill rounded-full px-3 py-1 text-xs font-medium">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-[1.6rem] bg-slate-50/75 px-4 py-4">
                  <div className="text-sm font-semibold text-(--text)">{copy.watchouts}</div>
                  <div className="mt-3 space-y-2">
                    {(treeData.profile?.watchouts?.length ? treeData.profile.watchouts : [copy.noData]).map((item) => (
                      <div key={`watchout-${item}`} className="rounded-2xl bg-white/80 px-3 py-3 text-sm leading-6 app-text-soft">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

export default TalentTree;
