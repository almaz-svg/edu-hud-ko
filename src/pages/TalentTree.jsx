import { Fragment, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileBadge2,
  Focus,
  GraduationCap,
  Loader2,
  Lock,
  Network,
  Save,
  ScrollText,
  Send,
  ShieldCheck,
  Target,
  Trophy,
} from 'lucide-react';
import { skillsAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    badge: 'Персональное древо талантов',
    title: 'Рост от школьника до сильного специалиста',
    subtitle:
      'Маршрут собирается из ваших тестов, профиля и каталога профессий. Общие ветки усиливают сразу несколько карьерных направлений.',
    ready: 'Готово к персонализации',
    heroCard:
      'Дерево уже умеет строить личный маршрут. Теперь прогресс по узлам можно сохранять отдельно: тестами, ссылками на проекты, сертификатами и отправкой на ручную проверку.',
    profile: 'Профиль роста',
    professions: 'Финальные профессии',
    proof: 'Способы подтверждения',
    tree: 'Маршрутная доска',
    treeLead:
      'Общие ветки питают несколько карьерных ролей сразу, а финальная специализация открывается только после базового слоя.',
    treeHint:
      'Используйте этапы, стрелки и режимы доски, чтобы исследовать маршрут без неудобного браузерного зума.',
    focusNode: 'Узел фокуса',
    focusLead:
      'Выберите узел на карте и сохраните по нему прогресс. Для тестовых узлов данные подтягиваются автоматически, а для практических веток уже можно отправлять доказательства.',
    actions: 'Следующие шаги',
    sources: 'Источники персонализации',
    traits: 'Ключевые черты',
    motivators: 'Мотиваторы',
    watchouts: 'Риски',
    startGuide: 'Пройти профгид',
    startValidator: 'Пройти validator',
    openAnalytics: 'Открыть Болжам',
    loading: 'Собираем персональное древо...',
    error: 'Не удалось загрузить древо талантов. Обновите страницу и попробуйте снова.',
    noData: 'Пока нет данных',
    fit: 'совпадение',
    demand: 'индекс спроса',
    salary: 'средняя зарплата',
    sharedSkills: 'Общие ветки',
    uniqueSkills: 'Своя специализация',
    activeNow: 'Доступно сейчас',
    planned: 'Подготовлено',
    currentProof: 'Текущее подтверждение',
    lane: 'Трек',
    jumpToEnd: 'К финальным веткам',
    viewCompact: 'Обзор',
    viewStandard: 'Маршрут',
    viewFocus: 'Детали',
    scrollLeft: 'Влево',
    scrollRight: 'Вправо',
    proofMethod: 'Способ подтверждения',
    progressLabel: 'Прогресс узла',
    artifact: 'Ссылка или артефакт',
    notes: 'Комментарий',
    saveDraft: 'Сохранить прогресс',
    sendReview: 'Отправить на проверку',
    saved: 'Прогресс по узлу сохранен.',
    submitted: 'Узел отправлен на проверку.',
    saveError: 'Не удалось сохранить прогресс по узлу.',
    autoNode:
      'Этот узел синхронизируется автоматически результатами тестов. Чтобы продвинуть его, пройдите профгид или валидатор карьеры.',
    goalNode:
      'Это целевая точка маршрута. Она открывается через предыдущие узлы и отдельного ручного обновления не требует.',
    lockedNode:
      'Сначала раскройте предыдущие ветки дерева. Как только появится база, этот узел станет доступным для ручного прогресса.',
    verifiedNode:
      'Узел уже подтвержден. Ниже показаны последние сохраненные данные и источник подтверждения.',
    pendingNode:
      'По этому узлу уже отправлено доказательство. Сейчас он ждет ручной проверки, поэтому редактирование временно недоступно.',
    selectPlaceholder: 'Выберите узел на карте',
    artifactPlaceholder: 'Например: GitHub, Behance, Google Drive, номер сертификата',
    notesPlaceholder: 'Что именно вы сделали по этому узлу и какой результат получили',
    overview: {
      catalog: 'Профессий в каталоге',
      targets: 'Целевых ролей',
      tests: 'Завершено тестов',
      completion: 'Заполненность дерева',
    },
    statuses: {
      verified: 'Подтверждено',
      in_progress: 'В процессе',
      pending_review: 'На проверке',
      available: 'Доступно',
      recommended: 'Рекомендуется',
      goal: 'Цель',
      locked: 'Закрыто',
      rejected: 'Нужно доработать',
    },
  },
  kz: {
    badge: 'Жеке таланттар ағашы',
    title: 'Оқушыдан мықты маманға дейінгі өсу',
    subtitle:
      'Маршрут сіздің тесттеріңізге, профиліңізге және мамандықтар каталогына сүйеніп құрылады. Ортақ тармақтар бірнеше бағытты қатар күшейтеді.',
    ready: 'Жекелендіруге дайын',
    heroCard:
      'Ағаш жеке маршрут құра алады. Енді түйіндердің прогресін бөлек сақтауға болады: тесттермен, жоба сілтемелерімен, сертификаттармен және қолмен тексеруге жіберу арқылы.',
    profile: 'Өсу профилі',
    professions: 'Финал мамандықтар',
    proof: 'Растау тәсілдері',
    tree: 'Маршрут тақтасы',
    treeLead:
      'Ортақ тармақтар бірнеше мансаптық бағытты қатар күшейтеді, ал финал мамандану базалық қабаттан кейін ғана ашылады.',
    treeHint:
      'Маршрутты браузер зумын қолданбай қарау үшін кезеңдерді, жебелерді және тақта режимдерін пайдаланыңыз.',
    focusNode: 'Фокус түйіні',
    focusLead:
      'Картадан түйінді таңдаңыз да, сол бойынша прогресті сақтаңыз. Тест түйіндері автоматты түрде синхрондалады, ал практикалық тармақтарға дәлелдер жіберуге болады.',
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
    planned: 'Дайындалған',
    currentProof: 'Қазіргі растау',
    lane: 'Трек',
    jumpToEnd: 'Финал тармақтарға өту',
    viewCompact: 'Шолу',
    viewStandard: 'Маршрут',
    viewFocus: 'Деталь',
    scrollLeft: 'Солға',
    scrollRight: 'Оңға',
    proofMethod: 'Растау тәсілі',
    progressLabel: 'Түйін прогресі',
    artifact: 'Сілтеме немесе артефакт',
    notes: 'Түсініктеме',
    saveDraft: 'Прогресті сақтау',
    sendReview: 'Тексеруге жіберу',
    saved: 'Түйін бойынша прогресс сақталды.',
    submitted: 'Түйін тексеруге жіберілді.',
    saveError: 'Түйін прогресін сақтау мүмкін болмады.',
    autoNode:
      'Бұл түйін тест нәтижелерімен автоматты синхрондалады. Оны ілгерілету үшін кәсіп гиді немесе мансап валидаторы өтіңіз.',
    goalNode:
      'Бұл маршруттың мақсат нүктесі. Ол алдыңғы түйіндер арқылы ашылады және бөлек қолмен жаңартуды қажет етпейді.',
    lockedNode:
      'Алдымен ағаштың алдыңғы тармақтарын ашыңыз. База пайда болған соң бұл түйін қолмен прогреске қолжетімді болады.',
    verifiedNode:
      'Бұл түйін әлдеқашан расталған. Төменде соңғы сақталған дерек пен растау көзі көрсетілген.',
    pendingNode:
      'Бұл түйін бойынша дәлел жіберілген. Қазір ол қолмен тексеруді күтіп тұр, сондықтан редакциялау уақытша жабық.',
    selectPlaceholder: 'Картадан түйін таңдаңыз',
    artifactPlaceholder: 'Мысалы: GitHub, Behance, Google Drive, сертификат нөмірі',
    notesPlaceholder: 'Осы түйін бойынша не істегеніңізді және қандай нәтиже алғаныңызды жазыңыз',
    overview: {
      catalog: 'Каталогтағы мамандықтар',
      targets: 'Мақсатты рөлдер',
      tests: 'Аяқталған тесттер',
      completion: 'Ағаш толықтығы',
    },
    statuses: {
      verified: 'Расталған',
      in_progress: 'Процесте',
      pending_review: 'Тексеруде',
      available: 'Қолжетімді',
      recommended: 'Ұсынылады',
      goal: 'Мақсат',
      locked: 'Жабық',
      rejected: 'Пысықтау керек',
    },
  },
  en: {
    badge: 'Personal talent tree',
    title: 'Growth from student to strong specialist',
    subtitle:
      'The route is built from your tests, profile, and the profession catalog. Shared branches strengthen several career directions at once.',
    ready: 'Ready for personalization',
    heroCard:
      'The tree already builds a personal route. You can now save node progress separately with tests, project links, certificates, and manual review submissions.',
    profile: 'Growth profile',
    professions: 'End professions',
    proof: 'Proof methods',
    tree: 'Route board',
    treeLead:
      'Shared branches feed several career roles at once, and the final specialization opens only after the base layer is active.',
    treeHint:
      'Use stages, arrows, and board modes to inspect the route without awkward browser zoom.',
    focusNode: 'Focus node',
    focusLead:
      'Pick any node from the map and save progress for it. Test nodes sync automatically, while practical branches already accept evidence.',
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
    planned: 'Prepared',
    currentProof: 'Current proof',
    lane: 'Track',
    jumpToEnd: 'Jump to end branches',
    viewCompact: 'Overview',
    viewStandard: 'Route',
    viewFocus: 'Detail',
    scrollLeft: 'Left',
    scrollRight: 'Right',
    proofMethod: 'Proof method',
    progressLabel: 'Node progress',
    artifact: 'Link or artifact',
    notes: 'Comment',
    saveDraft: 'Save progress',
    sendReview: 'Send for review',
    saved: 'Node progress saved.',
    submitted: 'Node submitted for review.',
    saveError: 'Could not save node progress.',
    autoNode:
      'This node is synced automatically from platform tests. To move it forward, complete the career guide or Career Validator.',
    goalNode:
      'This is a route goal node. It opens through the previous steps and does not need a separate manual update.',
    lockedNode:
      'Open the earlier branches first. Once the foundation is active, this node becomes available for manual progress updates.',
    verifiedNode:
      'This node is already verified. The latest saved proof details are shown below.',
    pendingNode:
      'Evidence for this node has already been submitted. It is waiting for manual review, so editing is temporarily disabled.',
    selectPlaceholder: 'Choose a node on the map',
    artifactPlaceholder: 'For example: GitHub, Behance, Google Drive, certificate number',
    notesPlaceholder: 'Describe what you have done for this node and what result you achieved',
    overview: {
      catalog: 'Professions in catalog',
      targets: 'Target roles',
      tests: 'Completed tests',
      completion: 'Tree completion',
    },
    statuses: {
      verified: 'Verified',
      in_progress: 'In progress',
      pending_review: 'Under review',
      available: 'Available',
      recommended: 'Recommended',
      goal: 'Goal',
      locked: 'Locked',
      rejected: 'Needs revision',
    },
  },
};

const statusStyles = {
  verified: {
    card: 'border-emerald-200 bg-emerald-50/85 text-emerald-950 shadow-[0_18px_38px_-28px_rgba(16,185,129,0.58)]',
    badge: 'bg-emerald-500/12 text-emerald-700',
  },
  in_progress: {
    card: 'border-sky-200 bg-sky-50/85 text-sky-950 shadow-[0_18px_38px_-28px_rgba(14,165,233,0.58)]',
    badge: 'bg-sky-500/12 text-sky-700',
  },
  pending_review: {
    card: 'border-amber-200 bg-amber-50/90 text-amber-950 shadow-[0_18px_38px_-28px_rgba(245,158,11,0.54)]',
    badge: 'bg-amber-500/12 text-amber-700',
  },
  available: {
    card: 'border-violet-200 bg-violet-50/85 text-violet-950 shadow-[0_18px_38px_-28px_rgba(139,92,246,0.5)]',
    badge: 'bg-violet-500/12 text-violet-700',
  },
  recommended: {
    card: 'border-fuchsia-200 bg-fuchsia-50/85 text-fuchsia-950 shadow-[0_18px_38px_-28px_rgba(217,70,239,0.48)]',
    badge: 'bg-fuchsia-500/12 text-fuchsia-700',
  },
  goal: {
    card: 'border-slate-900 bg-slate-950 text-white shadow-[0_18px_38px_-26px_rgba(15,23,42,0.55)]',
    badge: 'bg-white/14 text-white',
  },
  rejected: {
    card: 'border-rose-200 bg-rose-50/88 text-rose-950 shadow-[0_18px_38px_-28px_rgba(244,63,94,0.48)]',
    badge: 'bg-rose-500/12 text-rose-700',
  },
  locked: {
    card: 'border-slate-200 bg-slate-50/88 text-slate-700',
    badge: 'bg-slate-500/10 text-slate-500',
  },
};

const nodeGlyphByCategory = {
  foundation: GraduationCap,
  goal: Target,
  test: BadgeCheck,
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

const viewModes = {
  compact: { width: 280, gap: 'gap-4', scrollStep: 320 },
  standard: { width: 316, gap: 'gap-5', scrollStep: 380 },
  focus: { width: 356, gap: 'gap-6', scrollStep: 430 },
};

const editableStatuses = ['available', 'in_progress', 'rejected'];

const formatMoney = (value, language) => {
  if (!value) {
    return '—';
  }
  return `${new Intl.NumberFormat(localeByLanguage[language] || 'ru-RU').format(value)} ₸`;
};

const normalizeEditableStatus = (status) => {
  if (editableStatuses.includes(status)) {
    return status;
  }
  return 'in_progress';
};

const DEFAULT_FORM_STATE = {
  status: 'in_progress',
  progress_percentage: 60,
  proof_method: 'test_result',
  proof_artifact: '',
  notes: '',
};

const buildFormValues = (node) => {
  if (!node) {
    return { ...DEFAULT_FORM_STATE };
  }

  return {
    status: normalizeEditableStatus(node.status),
    progress_percentage: node.progress_percentage || 60,
    proof_method: node.proof_type || 'test_result',
    proof_artifact: node.proof_artifact || '',
    notes: node.notes || '',
  };
};

const SidebarMetricCard = ({ icon: Icon, label, value }) => (
  <div className="rounded-[1.5rem] border app-border bg-white/75 px-4 py-4 shadow-[var(--card-shadow)]">
    <div className="flex items-start justify-between gap-3">
      <div className="text-[11px] uppercase tracking-[0.18em] app-text-muted">{label}</div>
      <div className="student-icon-badge rounded-2xl p-2.5">
        <Icon className="h-4 w-4" />
      </div>
    </div>
    <div className="mt-4 text-2xl font-bold text-(--text)">{value}</div>
  </div>
);

const NodeCard = ({ node, statusLabel, proofLabel, isSelected, onSelect }) => {
  const state = statusStyles[node.status] || statusStyles.locked;
  const NodeGlyph = nodeGlyphByCategory[node.category] || Network;
  const progress = Math.max(0, Math.min(100, Number(node.progress_percentage) || 0));

  return (
    <motion.button
      type="button"
      variants={motionItem}
      data-testid="talent-tree-node-medallion"
      data-node-status={node.status}
      aria-pressed={isSelected}
      onClick={() => onSelect(node.id)}
      className={cn('talent-node-medallion', isSelected && 'is-selected')}
    >
      <div
        data-testid="talent-tree-node-ring"
        className="talent-node-ring"
        style={{ '--node-progress': `${progress}%` }}
      >
        <div data-testid="talent-tree-node-glyph" className="talent-node-glyph">
          <NodeGlyph className="h-5 w-5" />
        </div>
        <div className="talent-node-progress">{progress}%</div>
      </div>

      <div className="talent-node-copy">
        <div className="talent-node-title">{node.title}</div>
        <div className="talent-node-meta">
          <span className={cn('talent-node-badge', state.badge)}>{statusLabel}</span>
          <span className="talent-node-proof">{proofLabel}</span>
        </div>
        {node.tags?.length ? (
          <div className="talent-node-tags">
            {node.tags.slice(0, 3).map((tag) => (
              <span key={`${node.id}-${tag}`} className="talent-node-tag">
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </motion.button>
  );
};

const ProfessionCard = ({ profession, copy, localizeEntityField, language }) => {
  const name = localizeEntityField(profession);

  return (
    <motion.div
      variants={motionItem}
      className="rounded-[1.9rem] border app-border bg-(--surface-solid) p-5 shadow-[var(--card-shadow)]"
    >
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
          <div className="mt-2 text-lg font-semibold text-(--text)">
            {profession.demand_index ?? '—'}
          </div>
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
              <span
                key={`${profession.slug}-shared-${skill}`}
                className="student-pill rounded-full px-3 py-1 text-xs font-medium"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="text-sm font-semibold text-(--text)">{copy.uniqueSkills}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {(profession.unique_skills?.length ? profession.unique_skills : [copy.noData]).map((skill) => (
              <span
                key={`${profession.slug}-unique-${skill}`}
                className="student-pill rounded-full px-3 py-1 text-xs font-medium"
              >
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
  const { language, localizeEntityField, t } = usePageTranslations('talentTree', messages);
  const queryClient = useQueryClient();
  const viewportRef = useRef(null);
  const stageRefs = useRef({});

  const [viewMode, setViewMode] = useState('standard');
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [formState, setFormState] = useState({ nodeId: null, values: { ...DEFAULT_FORM_STATE } });
  const [feedback, setFeedback] = useState(null);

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
    treeHint: t('treeHint'),
    focusNode: t('focusNode'),
    focusLead: t('focusLead'),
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
    jumpToEnd: t('jumpToEnd'),
    viewCompact: t('viewCompact'),
    viewStandard: t('viewStandard'),
    viewFocus: t('viewFocus'),
    scrollLeft: t('scrollLeft'),
    scrollRight: t('scrollRight'),
    proofMethod: t('proofMethod'),
    progressLabel: t('progressLabel'),
    artifact: t('artifact'),
    notes: t('notes'),
    saveDraft: t('saveDraft'),
    sendReview: t('sendReview'),
    saved: t('saved'),
    submitted: t('submitted'),
    saveError: t('saveError'),
    autoNode: t('autoNode'),
    goalNode: t('goalNode'),
    lockedNode: t('lockedNode'),
    verifiedNode: t('verifiedNode'),
    pendingNode: t('pendingNode'),
    selectPlaceholder: t('selectPlaceholder'),
    artifactPlaceholder: t('artifactPlaceholder'),
    notesPlaceholder: t('notesPlaceholder'),
    overview: {
      catalog: t('overview.catalog'),
      targets: t('overview.targets'),
      tests: t('overview.tests'),
      completion: t('overview.completion'),
    },
    statuses: {
      verified: t('statuses.verified'),
      in_progress: t('statuses.in_progress'),
      pending_review: t('statuses.pending_review'),
      available: t('statuses.available'),
      recommended: t('statuses.recommended'),
      goal: t('statuses.goal'),
      locked: t('statuses.locked'),
      rejected: t('statuses.rejected'),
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

  const proofMethodByCode = useMemo(
    () => Object.fromEntries((treeData.proof_methods || []).map((method) => [method.code, method])),
    [treeData.proof_methods]
  );

  const professionNameBySlug = useMemo(
    () =>
      Object.fromEntries(
        (treeData.target_professions || []).map((profession) => [
          profession.slug,
          localizeEntityField(profession),
        ])
      ),
    [treeData.target_professions, localizeEntityField]
  );

  const stageGroups = useMemo(() => {
    return (treeData.stages || []).map((stage) => {
      const stageNodes = (stage.node_ids || []).map((nodeId) => nodesById[nodeId]).filter(Boolean);
      if (stage.id !== 'specialization') {
        return {
          ...stage,
          groups: [{ key: stage.id, label: null, nodes: stageNodes }],
        };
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

  const orderedNodes = useMemo(
    () => stageGroups.flatMap((stage) => stage.groups.flatMap((group) => group.nodes)),
    [stageGroups]
  );

  const defaultNode = useMemo(
    () =>
      orderedNodes.find(
        (node) =>
          !['test', 'goal'].includes(node.category) &&
          node.status !== 'locked' &&
          node.status !== 'verified'
      ) ||
      orderedNodes.find((node) => node.category !== 'goal') ||
      null,
    [orderedNodes]
  );

  const activeNodeId =
    (selectedNodeId && nodesById[selectedNodeId] ? selectedNodeId : defaultNode?.id) ||
    null;
  const selectedNode = (activeNodeId && nodesById[activeNodeId]) || defaultNode;
  const form = formState.nodeId === activeNodeId ? formState.values : buildFormValues(selectedNode);
  const selectedProofMethod = selectedNode ? proofMethodByCode[form.proof_method] : null;
  const visibleProofMethods = useMemo(() => {
    const allProofMethods = treeData.proof_methods || [];
    const supportedProofTypes = selectedNode?.supported_proof_types || [];
    if (!supportedProofTypes.length) {
      return allProofMethods;
    }

    const supportedSet = new Set(supportedProofTypes);
    return allProofMethods.filter((method) => supportedSet.has(method.code));
  }, [selectedNode, treeData.proof_methods]);
  const canSubmitForReview = Boolean(selectedProofMethod?.requires_review);
  const isReadOnlyNode =
    !selectedNode ||
    selectedNode.category === 'test' ||
    selectedNode.category === 'goal' ||
    selectedNode.status === 'locked' ||
    selectedNode.status === 'pending_review' ||
    selectedNode.status === 'verified';
  const visibleFeedback = feedback?.nodeId === activeNodeId ? feedback : null;
  const handleSelectNode = (nodeId) => {
    setSelectedNodeId(nodeId);
  };
  const updateForm = (updater) => {
    if (!selectedNode || !activeNodeId) {
      return;
    }

    setFormState((current) => {
      const base = current.nodeId === activeNodeId ? current.values : buildFormValues(selectedNode);
      const nextValues = typeof updater === 'function' ? updater(base) : updater;
      return { nodeId: activeNodeId, values: nextValues };
    });
  };

  const progressMutation = useMutation({
    mutationFn: async ({ submitForReview }) => {
      if (!selectedNode) {
        throw new Error(copy.selectPlaceholder);
      }

      const response = await skillsAPI.saveTalentTreeProgress({
        node_id: selectedNode.id,
        stage_id: selectedNode.stage_id,
        status: form.status,
        progress_percentage: Number(form.progress_percentage),
        proof_method: form.proof_method,
        proof_artifact: form.proof_artifact.trim() || null,
        notes: form.notes.trim() || null,
        submit_for_review: submitForReview,
        language,
      });
      return response.data;
    },
    onSuccess: async (_, variables) => {
      setFeedback({
        nodeId: activeNodeId,
        type: 'success',
        text: variables.submitForReview ? copy.submitted : copy.saved,
      });
      await queryClient.invalidateQueries({ queryKey: ['talentTree', language] });
    },
    onError: (error) => {
      setFeedback({
        nodeId: activeNodeId,
        type: 'error',
        text: error?.response?.data?.detail || error?.message || copy.saveError,
      });
    },
  });

  const scrollCanvas = (direction) => {
    if (!viewportRef.current) {
      return;
    }
    viewportRef.current.scrollBy({
      left: direction * viewModes[viewMode].scrollStep,
      behavior: 'smooth',
    });
  };

  const jumpToStage = (stageId) => {
    const stage = stageGroups.find((item) => item.id === stageId);
    const stageNodes = stage ? stage.groups.flatMap((group) => group.nodes) : [];
    const nextFocusedNode =
      stageNodes.find((node) => node.status !== 'locked' && node.category !== 'goal') ||
      stageNodes.find((node) => node.status !== 'locked') ||
      stageNodes[0];

    if (nextFocusedNode) {
      setSelectedNodeId(nextFocusedNode.id);
    }

    const stageElement = stageRefs.current[stageId];
    if (stageElement && typeof stageElement.scrollIntoView === 'function') {
      stageElement.scrollIntoView({
        behavior: 'smooth',
        inline: 'start',
        block: 'nearest',
      });
    }
  };

  const jumpToEnd = () => {
    if (!viewportRef.current) {
      return;
    }
    viewportRef.current.scrollTo({
      left: viewportRef.current.scrollWidth,
      behavior: 'smooth',
    });
  };

  const focusDescription = (() => {
    if (!selectedNode) {
      return copy.selectPlaceholder;
    }
    if (selectedNode.category === 'test') {
      return copy.autoNode;
    }
    if (selectedNode.category === 'goal') {
      return copy.goalNode;
    }
    if (selectedNode.status === 'locked') {
      return copy.lockedNode;
    }
    if (selectedNode.status === 'verified') {
      return copy.verifiedNode;
    }
    if (selectedNode.status === 'pending_review') {
      return copy.pendingNode;
    }
    return selectedNode.description || copy.focusLead;
  })();

  const overviewItems = [
    {
      icon: GraduationCap,
      label: copy.overview.catalog,
      value: treeData.overview?.catalog_professions_count || 0,
    },
    {
      icon: Target,
      label: copy.overview.targets,
      value: treeData.overview?.recommended_professions_count || 0,
    },
    {
      icon: BadgeCheck,
      label: copy.overview.tests,
      value: treeData.overview?.completed_tests || 0,
    },
    {
      icon: Trophy,
      label: copy.overview.completion,
      value: `${Math.round(treeData.overview?.completion_percentage || 0)}%`,
    },
  ];
  const visibleNextActions = treeData.next_actions?.length ? treeData.next_actions : [copy.noData];
  const visibleSourceNotes = treeData.source_notes?.length ? treeData.source_notes : [copy.noData];
  const selectedStage = stageGroups.find((stage) => stage.id === selectedNode?.stage_id) || null;
  const SelectedNodeGlyph = selectedNode ? nodeGlyphByCategory[selectedNode.category] || Network : Network;
  const selectedNodeProgress = Math.max(0, Math.min(100, Number(selectedNode?.progress_percentage) || 0));
  const selectedNodeStatusLabel =
    copy.statuses[selectedNode?.status] || selectedNode?.status || copy.selectPlaceholder;
  const selectedNodeProofLabel =
    (selectedNode?.proof_type && (proofMethodByCode[selectedNode.proof_type]?.label || selectedNode.proof_type)) ||
    copy.noData;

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
    <motion.div className="space-y-6 pb-8" initial="hidden" animate="show" variants={motionList}>
      <motion.section
        variants={motionItem}
        data-testid="talent-tree-hero"
        className="student-hero talent-tree-hero rounded-4xl px-6 py-6 sm:px-8 lg:px-10"
      >
        <div className="student-soft-grid absolute inset-0 opacity-60" />
        <div className="relative z-10 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-4xl">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <Network className="h-4 w-4 text-sky-600" />
              {copy.badge}
            </div>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              {copy.title}
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-200/80 sm:text-base">
              {copy.subtitle}
            </p>
            <div className="mt-5 max-w-3xl rounded-[1.35rem] border border-white/10 bg-white/10 px-4 py-3 text-sm leading-6 text-slate-100/80 backdrop-blur-sm">
              {treeData.profile?.summary || copy.noData}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/career-guide"
                className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
              >
                <Compass className="h-4 w-4" />
                {copy.startGuide}
              </Link>
              <Link
                to="/career-validator"
                className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
              >
                <BadgeCheck className="h-4 w-4" />
                {copy.startValidator}
              </Link>
              <Link
                to="/career-analytics"
                className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
              >
                <ArrowRight className="h-4 w-4" />
                {copy.openAnalytics}
              </Link>
            </div>
          </div>

          <div className="student-hero-panel max-w-md rounded-[2rem] border border-white/10 bg-slate-950/30 px-5 py-5 backdrop-blur-sm">
            <div className="text-[11px] uppercase tracking-[0.26em] text-cyan-200">{copy.ready}</div>
            <div className="mt-3 text-sm leading-7 text-slate-100/75">{copy.heroCard}</div>
          </div>
        </div>
      </motion.section>

      <div className="talent-workspace-grid grid gap-6 xl:grid-cols-[18rem_minmax(0,1fr)_24rem] xl:items-start">
        <motion.aside
          variants={motionItem}
          data-testid="talent-tree-sidebar"
          className="space-y-4 talent-control-rail xl:sticky xl:top-6"
        >
          <Card className="student-cta-card rounded-4xl p-5">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <Trophy className="h-4 w-4 text-sky-600" />
              {copy.profile}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              {overviewItems.map((item) => (
                <SidebarMetricCard
                  key={item.label}
                  icon={item.icon}
                  label={item.label}
                  value={item.value}
                />
              ))}
            </div>
          </Card>

          <Card className="student-cta-card rounded-4xl p-5">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <Network className="h-4 w-4 text-sky-600" />
              {copy.tree}
            </div>
            <div className="mt-4 space-y-3">
              {stageGroups.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => jumpToStage(stage.id)}
                  className={cn(
                    'talent-stage-pill w-full rounded-[1.4rem] px-4 py-4 text-left',
                    selectedNode?.stage_id === stage.id && 'talent-stage-pill-active'
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-[0.18em]">
                        {stage.title}
                      </div>
                      <div
                        className={cn(
                          'mt-2 text-sm leading-6',
                          selectedNode?.stage_id === stage.id ? 'text-white/80' : 'app-text-muted'
                        )}
                      >
                        {stage.subtitle}
                      </div>
                    </div>
                    <div className="text-sm font-semibold">{stage.progress_percentage}%</div>
                  </div>
                  <div
                    className={cn(
                      'mt-3 h-1.5 overflow-hidden rounded-full',
                      selectedNode?.stage_id === stage.id ? 'bg-white/15' : 'bg-slate-200/80'
                    )}
                  >
                    <div
                      className="h-full rounded-full bg-linear-to-r from-sky-500 via-cyan-500 to-emerald-500"
                      style={{ width: `${stage.progress_percentage}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-[1.5rem] border app-border bg-white/75 p-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode('compact')}
                  className={cn(
                    'talent-stage-pill flex-1 rounded-full px-3 py-2 text-xs font-semibold',
                    viewMode === 'compact' && 'talent-stage-pill-active'
                  )}
                >
                  {copy.viewCompact}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('standard')}
                  className={cn(
                    'talent-stage-pill flex-1 rounded-full px-3 py-2 text-xs font-semibold',
                    viewMode === 'standard' && 'talent-stage-pill-active'
                  )}
                >
                  {copy.viewStandard}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('focus')}
                  className={cn(
                    'talent-stage-pill flex-1 rounded-full px-3 py-2 text-xs font-semibold',
                    viewMode === 'focus' && 'talent-stage-pill-active'
                  )}
                >
                  {copy.viewFocus}
                </button>
              </div>
            </div>
          </Card>

          <Card className="student-cta-card rounded-4xl p-5">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <ArrowRight className="h-4 w-4 text-sky-600" />
              {copy.actions}
            </div>
            <div className="mt-4 space-y-3">
              {visibleNextActions.map((item) => (
                <div
                  key={item}
                  className="rounded-[1.5rem] bg-slate-50/75 px-4 py-4 text-sm leading-6 text-(--text-soft)"
                >
                  {item}
                </div>
              ))}
            </div>
          </Card>

          <Card className="student-cta-card rounded-4xl p-5">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <ShieldCheck className="h-4 w-4 text-sky-600" />
              {copy.sources}
            </div>
            <div className="mt-4 space-y-3 text-sm leading-6 app-text-muted">
              {visibleSourceNotes.map((item) => (
                <div key={item} className="rounded-[1.5rem] bg-slate-50/75 px-4 py-4">
                  {item}
                </div>
              ))}
            </div>
          </Card>
        </motion.aside>

        <div className="space-y-6">
          <motion.section
            variants={motionItem}
            data-testid="talent-tree-canvas-panel"
            className="talent-tree-shell rounded-4xl p-5 sm:p-6"
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div>
                  <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                    <Network className="h-4 w-4 text-sky-600" />
                    {copy.tree}
                  </div>
                  <h2 className="mt-4 text-2xl font-semibold text-white">{copy.tree}</h2>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-200/75">{copy.treeLead}</p>
                </div>

                <div className="talent-tree-toolbar rounded-[1.75rem] p-3 sm:p-4">
                  <div className="flex flex-col gap-3">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300/70">
                      {selectedStage?.title || copy.tree}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => scrollCanvas(-1)}
                        className="talent-board-control inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        {copy.scrollLeft}
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCanvas(1)}
                        className="talent-board-control inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold"
                      >
                        {copy.scrollRight}
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div ref={viewportRef} className="talent-tree-viewport snap-x snap-mandatory">
                <div
                  data-testid="talent-tree-board"
                  className={cn('talent-tree-canvas min-w-max', viewModes[viewMode].gap)}
                >
                  {stageGroups.map((stage, index) => (
                    <Fragment key={stage.id}>
                      <motion.div
                        ref={(element) => {
                          stageRefs.current[stage.id] = element;
                        }}
                        variants={motionItem}
                        className="talent-stage-card snap-start rounded-[2rem] p-4 sm:p-5"
                        style={{
                          width: `${viewModes[viewMode].width}px`,
                          minWidth: `${viewModes[viewMode].width}px`,
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-lg font-semibold text-white">{stage.title}</div>
                            <p className="mt-2 text-sm leading-6 text-slate-200/70">{stage.subtitle}</p>
                          </div>
                          <div className="rounded-2xl border border-white/10 bg-slate-950/50 px-3 py-2 text-sm font-semibold text-slate-100">
                            {stage.progress_percentage}%
                          </div>
                        </div>

                        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-950/45">
                          <div
                            className="h-full rounded-full bg-linear-to-r from-sky-500 via-cyan-500 to-emerald-500"
                            style={{ width: `${stage.progress_percentage}%` }}
                          />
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
                                <NodeCard
                                  key={node.id}
                                  node={node}
                                  statusLabel={copy.statuses[node.status] || node.status}
                                  proofLabel={proofMethodByCode[node.proof_type]?.label || node.proof_type}
                                  isSelected={activeNodeId === node.id}
                                  onSelect={handleSelectNode}
                                />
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

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.6rem] border border-white/10 bg-slate-950/40 px-4 py-3 text-xs leading-6 text-slate-200/75 backdrop-blur-sm">
                <div className="flex items-center gap-2">
                  <ScrollText className="h-4 w-4 text-sky-600" />
                  <span>{copy.treeHint}</span>
                </div>
                <button
                  type="button"
                  onClick={jumpToEnd}
                  className="talent-board-muted inline-flex items-center gap-2 rounded-full px-3 py-2 font-semibold"
                >
                  <Focus className="h-4 w-4" />
                  {copy.jumpToEnd}
                </button>
              </div>
            </div>
          </motion.section>

          <section
            data-testid="talent-tree-secondary-content"
            className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]"
          >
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
                      {(treeData.profile?.dominant_traits?.length
                        ? treeData.profile.dominant_traits
                        : [copy.noData]
                      ).map((item) => (
                        <span
                          key={`trait-${item}`}
                          className="student-pill rounded-full px-3 py-1 text-xs font-medium"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-[1.6rem] bg-slate-50/75 px-4 py-4">
                    <div className="text-sm font-semibold text-(--text)">{copy.motivators}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(treeData.profile?.motivators?.length ? treeData.profile.motivators : [copy.noData]).map(
                        (item) => (
                          <span
                            key={`motivator-${item}`}
                            className="student-pill rounded-full px-3 py-1 text-xs font-medium"
                          >
                            {item}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                  <div className="rounded-[1.6rem] bg-slate-50/75 px-4 py-4">
                    <div className="text-sm font-semibold text-(--text)">{copy.watchouts}</div>
                    <div className="mt-3 space-y-2">
                      {(treeData.profile?.watchouts?.length ? treeData.profile.watchouts : [copy.noData]).map(
                        (item) => (
                          <div
                            key={`watchout-${item}`}
                            className="rounded-2xl bg-white/80 px-3 py-3 text-sm leading-6 app-text-soft"
                          >
                            {item}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          </section>
        </div>

        <motion.aside
          variants={motionItem}
          data-testid="talent-tree-focus-panel"
          data-node-status={selectedNode?.status || 'none'}
          className="space-y-4 talent-focus-stack xl:sticky xl:top-6 xl:max-h-[calc(100vh-1.5rem)] xl:overflow-y-auto xl:pr-1"
        >
          <Card className="student-cta-card rounded-4xl p-6">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-4">
                <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                  <FileBadge2 className="h-4 w-4 text-sky-600" />
                  {copy.focusNode}
                </div>

                <div
                  data-testid="talent-tree-focus-summary"
                  data-node-status={selectedNode?.status || 'none'}
                  className="talent-focus-summary rounded-[1.5rem] px-4 py-4"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="talent-focus-ring"
                      style={{ '--node-progress': `${selectedNodeProgress}%` }}
                    >
                      <div className="talent-focus-glyph">
                        <SelectedNodeGlyph className="h-5 w-5" />
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="talent-focus-status">{selectedNodeStatusLabel}</div>
                        {selectedNode?.lane ? (
                          <div className="talent-focus-chip">
                            {copy.lane}: {selectedNode.lane}
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-3 text-2xl font-semibold text-(--text)">
                        {selectedNode?.title || copy.selectPlaceholder}
                      </div>
                      <p className="mt-3 text-sm leading-6 app-text-muted">{focusDescription}</p>

                      {selectedNode ? (
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <div className="talent-focus-chip">
                            {selectedNodeProgress}% {copy.progressLabel.toLowerCase()}
                          </div>
                          <div className="talent-focus-chip">{selectedNodeProofLabel}</div>
                          {selectedNode.updated_at ? (
                            <div className="talent-focus-chip">{selectedNode.updated_at}</div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {selectedNode ? (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {selectedNode.tags?.slice(0, 3).map((tag) => (
                        <span key={`${selectedNode.id}-focus-${tag}`} className="talent-focus-tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              {selectedNode?.review_comment ? (
                <div className="rounded-[1.4rem] bg-amber-50 px-4 py-4 text-sm leading-6 text-amber-800">
                  {selectedNode.review_comment}
                </div>
              ) : null}

              {selectedNode?.category === 'test' ? (
                <div className="flex flex-wrap gap-3">
                  <Link
                    to="/career-guide"
                    className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold"
                  >
                    <Compass className="h-4 w-4" />
                    {copy.startGuide}
                  </Link>
                  <Link
                    to="/career-validator"
                    className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold"
                  >
                    <BadgeCheck className="h-4 w-4" />
                    {copy.startValidator}
                  </Link>
                </div>
              ) : null}

              {selectedNode?.status === 'locked' ? (
                <div className="inline-flex items-center gap-2 rounded-full bg-slate-200/70 px-3 py-2 text-xs font-semibold text-slate-700">
                  <Lock className="h-4 w-4" />
                  {copy.statuses.locked}
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="student-cta-card rounded-4xl p-6">
            <div className="text-sm font-semibold text-(--text)">{copy.progressLabel}</div>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-(--text)">
                    {copy.proofMethod}
                  </span>
                  <select
                    className="student-select rounded-2xl px-4 py-3 text-sm"
                    value={form.proof_method}
                    disabled={isReadOnlyNode}
                    onChange={(event) =>
                      updateForm((current) => ({
                        ...current,
                        proof_method: event.target.value,
                      }))
                    }
                  >
                    {visibleProofMethods.map((method) => (
                      <option key={method.code} value={method.code}>
                        {method.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-(--text)">
                    {copy.progressLabel}
                  </span>
                  <select
                    className="student-select rounded-2xl px-4 py-3 text-sm"
                    value={form.status}
                    disabled={isReadOnlyNode}
                    onChange={(event) =>
                      updateForm((current) => ({
                        ...current,
                        status: event.target.value,
                      }))
                    }
                  >
                    {editableStatuses.map((status) => (
                      <option key={status} value={status}>
                        {copy.statuses[status]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-(--text)">
                  {copy.artifact}
                </span>
                <input
                  className="student-input rounded-2xl px-4 py-3 text-sm"
                  value={form.proof_artifact}
                  disabled={isReadOnlyNode}
                  onChange={(event) =>
                    updateForm((current) => ({
                      ...current,
                      proof_artifact: event.target.value,
                    }))
                  }
                  placeholder={copy.artifactPlaceholder}
                />
              </label>

              <label className="block">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-(--text)">
                    {copy.progressLabel}
                  </span>
                  <span className="text-sm font-semibold text-(--text)">
                    {form.progress_percentage}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  className="w-full accent-sky-600"
                  value={form.progress_percentage}
                  disabled={isReadOnlyNode}
                  onChange={(event) =>
                    updateForm((current) => ({
                      ...current,
                      progress_percentage: Number(event.target.value),
                    }))
                  }
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-(--text)">
                  {copy.notes}
                </span>
                <textarea
                  rows={5}
                  className="student-textarea rounded-2xl px-4 py-3 text-sm"
                  value={form.notes}
                  disabled={isReadOnlyNode}
                  onChange={(event) =>
                    updateForm((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                  placeholder={copy.notesPlaceholder}
                />
              </label>

              {visibleFeedback ? (
                <div
                  className={cn(
                    'rounded-[1.4rem] px-4 py-3 text-sm',
                    visibleFeedback.type === 'success'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  )}
                >
                  {visibleFeedback.text}
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={isReadOnlyNode || progressMutation.isPending}
                  onClick={() => progressMutation.mutate({ submitForReview: false })}
                  className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {copy.saveDraft}
                </button>
                {canSubmitForReview ? (
                  <button
                    type="button"
                    disabled={isReadOnlyNode || progressMutation.isPending}
                    onClick={() => progressMutation.mutate({ submitForReview: true })}
                    className="student-button-secondary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {copy.sendReview}
                  </button>
                ) : null}
              </div>
            </div>
          </Card>

          <Card className="student-cta-card rounded-4xl p-6">
            <div className="text-sm font-semibold text-(--text)">{copy.proof}</div>
            <div className="mt-4 space-y-3">
              {(visibleProofMethods.length ? visibleProofMethods : []).map((method) => (
                <div
                  key={method.code}
                  data-is-current={method.code === form.proof_method}
                  className="talent-proof-method-card rounded-[1.3rem] px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-semibold text-(--text)">{method.label}</div>
                    <div
                      className={cn(
                        'rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]',
                        method.enabled
                          ? 'bg-emerald-500/12 text-emerald-700'
                          : 'bg-slate-500/10 text-slate-500'
                      )}
                    >
                      {method.enabled ? copy.activeNow : copy.planned}
                    </div>
                  </div>
                  <div className="mt-2 text-sm leading-6 app-text-muted">{method.description}</div>
                  {method.code === form.proof_method || method.default_for_now ? (
                    <div className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-700">
                      {copy.currentProof}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>
        </motion.aside>
      </div>
    </motion.div>
  );
};

export default TalentTree;
