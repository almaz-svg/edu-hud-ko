import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BadgeCheck,
  Compass,
  GraduationCap,
  Loader2,
  Lock,
  Network,
  Save,
  Send,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import { skillsAPI } from '../api/axios';
import { useTheme } from '../context/useTheme';
import { cn } from '../utils/cn';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    title: 'Древо талантов',
    treeHint: 'Нажмите на поинт навыка, чтобы открыть детали и способы подтверждения в центре дерева.',
    loading: 'Собираем персональное древо...',
    error: 'Не удалось загрузить древо талантов. Обновите страницу и попробуйте снова.',
    noData: 'Пока нет данных',
    closeDetail: 'Закрыть детали',
    stage: 'Этап',
    lane: 'Трек',
    proof: 'Способы подтверждения',
    activeNow: 'Доступно сейчас',
    planned: 'Подготовлено',
    currentProof: 'Текущее подтверждение',
    proofMethod: 'Способ подтверждения',
    progressLabel: 'Прогресс узла',
    artifact: 'Ссылка или артефакт',
    notes: 'Комментарий',
    saveDraft: 'Сохранить прогресс',
    sendReview: 'Отправить на проверку',
    saved: 'Прогресс по узлу сохранен.',
    submitted: 'Узел отправлен на проверку.',
    saveError: 'Не удалось сохранить прогресс по узлу.',
    selectPlaceholder: 'Выберите поинт на карте',
    artifactPlaceholder: 'Например: GitHub, Behance, Google Drive, номер сертификата',
    notesPlaceholder: 'Что именно вы сделали по этому узлу и какой результат получили',
    autoNode:
      'Этот узел синхронизируется автоматически результатами тестов. Чтобы продвинуть его, пройдите профгид или валидатор карьеры.',
    goalNode:
      'Это целевая точка маршрута. Она открывается через предыдущие ветки и отдельного ручного обновления не требует.',
    lockedNode:
      'Сначала раскройте предыдущие ветки дерева. Как только появится база, этот узел станет доступным для ручного прогресса.',
    verifiedNode:
      'Узел уже подтвержден. Ниже показаны последние сохраненные данные и источник подтверждения.',
    pendingNode:
      'По этому узлу уже отправлено доказательство. Сейчас он ждет ручной проверки, поэтому редактирование временно недоступно.',
    startGuide: 'Пройти профгид',
    startValidator: 'Пройти validator',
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
    title: 'Таланттар ағашы',
    treeHint: 'Дағды нүктесін басып, ағаштың ортасында оның детальдары мен растау тәсілдерін ашыңыз.',
    loading: 'Жеке таланттар ағашы жиналып жатыр...',
    error: 'Таланттар ағашын жүктеу мүмкін болмады. Бетті жаңартып көріңіз.',
    noData: 'Әзірге дерек жоқ',
    closeDetail: 'Детальдарды жабу',
    stage: 'Кезең',
    lane: 'Трек',
    proof: 'Растау тәсілдері',
    activeNow: 'Қазір қолжетімді',
    planned: 'Дайындалған',
    currentProof: 'Қазіргі растау',
    proofMethod: 'Растау тәсілі',
    progressLabel: 'Түйін прогресі',
    artifact: 'Сілтеме немесе артефакт',
    notes: 'Түсініктеме',
    saveDraft: 'Прогресті сақтау',
    sendReview: 'Тексеруге жіберу',
    saved: 'Түйін бойынша прогресс сақталды.',
    submitted: 'Түйін тексеруге жіберілді.',
    saveError: 'Түйін прогресін сақтау мүмкін болмады.',
    selectPlaceholder: 'Картадан нүкте таңдаңыз',
    artifactPlaceholder: 'Мысалы: GitHub, Behance, Google Drive, сертификат нөмірі',
    notesPlaceholder: 'Осы түйін бойынша не істегеніңізді және қандай нәтиже алғаныңызды жазыңыз',
    autoNode:
      'Бұл түйін тест нәтижелерімен автоматты синхрондалады. Оны ілгерілету үшін кәсіп гиді немесе мансап валидаторы өтіңіз.',
    goalNode:
      'Бұл маршруттың мақсат нүктесі. Ол алдыңғы тармақтар арқылы ашылады және бөлек қолмен жаңартуды қажет етпейді.',
    lockedNode:
      'Алдымен ағаштың алдыңғы тармақтарын ашыңыз. База пайда болған соң бұл түйін қолмен прогреске қолжетімді болады.',
    verifiedNode:
      'Бұл түйін әлдеқашан расталған. Төменде соңғы сақталған дерек пен растау көзі көрсетілген.',
    pendingNode:
      'Бұл түйін бойынша дәлел жіберілген. Қазір ол қолмен тексеруді күтіп тұр, сондықтан редакциялау уақытша жабық.',
    startGuide: 'Кәсіп гидінен өту',
    startValidator: 'Validator өту',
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
    title: 'Talent tree',
    treeHint: 'Click a skill point to open its detail and proof methods in the center of the tree.',
    loading: 'Building your personal talent tree...',
    error: 'Could not load the talent tree. Please refresh and try again.',
    noData: 'No data yet',
    closeDetail: 'Close details',
    stage: 'Stage',
    lane: 'Track',
    proof: 'Proof methods',
    activeNow: 'Active now',
    planned: 'Prepared',
    currentProof: 'Current proof',
    proofMethod: 'Proof method',
    progressLabel: 'Node progress',
    artifact: 'Link or artifact',
    notes: 'Comment',
    saveDraft: 'Save progress',
    sendReview: 'Send for review',
    saved: 'Node progress saved.',
    submitted: 'Node submitted for review.',
    saveError: 'Could not save node progress.',
    selectPlaceholder: 'Choose a point on the map',
    artifactPlaceholder: 'For example: GitHub, Behance, Google Drive, certificate number',
    notesPlaceholder: 'Describe what you have done for this node and what result you achieved',
    autoNode:
      'This node is synced automatically from platform tests. To move it forward, complete the career guide or Career Validator.',
    goalNode:
      'This is a route goal node. It opens through the previous branches and does not need a separate manual update.',
    lockedNode:
      'Open the earlier branches first. Once the foundation is active, this node becomes available for manual progress updates.',
    verifiedNode:
      'This node is already verified. The latest saved proof details are shown below.',
    pendingNode:
      'Evidence for this node has already been submitted. It is waiting for manual review, so editing is temporarily disabled.',
    startGuide: 'Take career guide',
    startValidator: 'Take validator',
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

const editableStatuses = ['available', 'in_progress', 'rejected'];

const DEFAULT_FORM_STATE = {
  status: 'in_progress',
  progress_percentage: 60,
  proof_method: 'test_result',
  proof_artifact: '',
  notes: '',
};

const branchPaletteBySector = {
  apex: [
    { rgb: '255 123 92', glow: '255 191 170' },
    { rgb: '255 165 94', glow: '255 210 162' },
    { rgb: '255 98 76', glow: '255 176 160' },
  ],
  right: [
    { rgb: '94 221 255', glow: '198 241 255' },
    { rgb: '114 178 255', glow: '205 228 255' },
    { rgb: '76 236 234', glow: '183 250 246' },
  ],
  left: [
    { rgb: '109 134 170', glow: '182 197 218' },
    { rgb: '122 140 166', glow: '191 201 216' },
    { rgb: '142 152 176', glow: '212 218 231' },
  ],
};

const sectorProfiles = {
  apex: {
    anchor: { x: 0, y: -1 },
    tangent: { x: 1, y: 0 },
    baseRadius: 248,
    depthStep: 172,
    branchSpread: 188,
    clusterSpread: 96,
    depthDrift: { x: 0, y: -16 },
  },
  right: {
    anchor: { x: 0.94, y: 0.45 },
    tangent: { x: -0.45, y: 0.89 },
    baseRadius: 236,
    depthStep: 162,
    branchSpread: 196,
    clusterSpread: 88,
    depthDrift: { x: 32, y: 22 },
  },
  left: {
    anchor: { x: -0.94, y: 0.45 },
    tangent: { x: -0.45, y: -0.89 },
    baseRadius: 236,
    depthStep: 162,
    branchSpread: 196,
    clusterSpread: 88,
    depthDrift: { x: -32, y: 22 },
  },
};

const nodeGlyphByCategory = {
  foundation: GraduationCap,
  goal: Target,
  test: BadgeCheck,
};

const nodeCategoryWeight = {
  test: 0,
  foundation: 1,
  shared: 2,
  goal: 4,
};

const statusRgbMap = {
  verified: '16 185 129',
  pending_review: '251 191 36',
  rejected: '244 63 94',
  locked: '148 163 184',
};

const normalizeEditableStatus = (status) => {
  if (editableStatuses.includes(status)) {
    return status;
  }
  return 'in_progress';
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

const toCssRgb = (rgb, alpha) => `rgb(${rgb} / ${alpha})`;

const resolveAccentRgb = (status, fallbackRgb) => {
  if (['available', 'in_progress', 'recommended', 'goal'].includes(status)) {
    return fallbackRgb;
  }
  return statusRgbMap[status] || fallbackRgb;
};

const getBranchSector = (branchIndex) => {
  if (branchIndex === 0) {
    return 'apex';
  }

  return branchIndex % 2 === 1 ? 'right' : 'left';
};

const getBranchKey = (node, firstStageId) => {
  if (node.category === 'goal' && node.profession_slugs?.length) {
    return node.profession_slugs[0];
  }
  if (node.lane && node.lane !== 'core') {
    return node.lane;
  }
  if (node.category === 'test') {
    return 'discovery';
  }
  if (node.stage_id === firstStageId) {
    return firstStageId || 'foundation';
  }
  if (node.lane) {
    return node.lane;
  }
  return node.stage_id || 'core';
};

const buildConnectorPath = (source, target) => `M ${source.x} ${source.y} L ${target.x} ${target.y}`;

const TalentTreeCanvas = memo(function TalentTreeCanvas({
  viewportRef,
  graphLayout,
  sectorPlanes,
  rayDescriptors,
  branchByKey,
  branchKeyByNodeId,
  nodesById,
  highlightedBranchKey,
  highlightedNodeId,
  visibleEdges,
  orderedNodes,
  selectedNodeId,
  coreGradient,
  isDark,
  onSelectNode,
}) {
  return (
    <div ref={viewportRef} className="talent-tree-cosmos" data-testid="talent-tree-canvas-panel">
      <div
        className="talent-tree-constellation"
        data-testid="talent-tree-board"
        style={{ width: `${graphLayout.width}px`, height: `${graphLayout.height}px` }}
      >
        {sectorPlanes.map((sectorPlane) => (
          <div
            key={`sector-${sectorPlane.sector}`}
            className="talent-tree-sector-plane"
            data-testid="talent-tree-sector-plane"
            data-sector={sectorPlane.sector}
            style={{
              left: `${graphLayout.hubPosition.x}px`,
              top: `${graphLayout.hubPosition.y}px`,
              '--sector-rgb': sectorPlane.accent,
              '--sector-angle': sectorPlane.angle,
              '--sector-length': `${sectorPlane.length}px`,
              '--sector-width': `${sectorPlane.width}px`,
            }}
          />
        ))}

        {rayDescriptors.map((ray) => (
          <div
            key={`ray-${ray.branchKey}`}
            className={cn('talent-tree-branch-ray', highlightedBranchKey === ray.branchKey && 'is-emphasized')}
            style={{
              left: `${graphLayout.hubPosition.x}px`,
              top: `${graphLayout.hubPosition.y}px`,
              '--ray-rgb': ray.rgb,
              '--ray-angle': ray.angle,
              '--ray-length': ray.length,
            }}
          />
        ))}

        <svg
          className="talent-tree-constellation-lines"
          viewBox={`0 0 ${graphLayout.width} ${graphLayout.height}`}
          aria-hidden="true"
        >
          {graphLayout.hubLinks.map((link) => {
            const target = graphLayout.positionsById[link.target];
            const branch = branchByKey[link.branchKey];
            const targetNode = nodesById[link.target];
            if (!target || !branch || !targetNode) {
              return null;
            }

            const lineRgb = resolveAccentRgb(targetNode.status, branch.rgb);
            const path = buildConnectorPath(graphLayout.hubPosition, target);
            const isHighlighted = highlightedBranchKey === branch.key;
            const haloAlpha = targetNode.status === 'locked' ? (isDark ? 0.04 : 0.02) : isDark ? 0.08 : 0.05;
            const lineAlpha =
              targetNode.status === 'locked'
                ? isDark
                  ? 0.2
                  : 0.12
                : isHighlighted
                  ? isDark
                    ? 0.86
                    : 0.52
                  : isDark
                    ? 0.46
                    : 0.28;

            return (
              <g key={`hub-${link.target}`}>
                <path
                  d={path}
                  stroke={toCssRgb(lineRgb, haloAlpha)}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d={path}
                  stroke={toCssRgb(lineRgb, lineAlpha)}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  strokeDasharray={targetNode.status === 'locked' ? '8 10' : undefined}
                />
              </g>
            );
          })}

          {visibleEdges.map((edge) => {
            const source = graphLayout.positionsById[edge.source];
            const target = graphLayout.positionsById[edge.target];
            const targetNode = nodesById[edge.target];
            const sourceBranchKey = branchKeyByNodeId[edge.source];
            const targetBranchKey = branchKeyByNodeId[edge.target];
            const branch = branchByKey[targetBranchKey || sourceBranchKey];

            if (!source || !target || !targetNode || !branch) {
              return null;
            }

            const isCrossBranch =
              Boolean(sourceBranchKey) && Boolean(targetBranchKey) && sourceBranchKey !== targetBranchKey;
            const isHighlighted =
              highlightedBranchKey && (highlightedBranchKey === sourceBranchKey || highlightedBranchKey === targetBranchKey);
            const lineRgb = isCrossBranch ? '148 163 184' : resolveAccentRgb(targetNode.status, branch.rgb);
            const lineWidth = isCrossBranch ? 1.6 : edge.emphasis === 'strong' ? 3.4 : 2.4;
            const path = buildConnectorPath(source, target);
            const haloAlpha = isCrossBranch ? (isDark ? 0.02 : 0.015) : isDark ? 0.08 : 0.05;
            const lineAlpha =
              targetNode.status === 'locked'
                ? isDark
                  ? 0.14
                  : 0.08
                : isCrossBranch
                  ? isDark
                    ? 0.18
                    : 0.12
                  : isHighlighted
                    ? isDark
                      ? 0.76
                      : 0.44
                    : isDark
                      ? 0.38
                      : 0.24;

            return (
              <g key={`${edge.source}-${edge.target}`}>
                {!isCrossBranch ? (
                  <path
                    d={path}
                    stroke={toCssRgb(lineRgb, haloAlpha)}
                    strokeWidth={lineWidth + 5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                ) : null}
                <path
                  d={path}
                  stroke={toCssRgb(lineRgb, lineAlpha)}
                  strokeWidth={lineWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  strokeDasharray={targetNode.status === 'locked' || isCrossBranch ? '7 10' : undefined}
                />
              </g>
            );
          })}
        </svg>

        <div
          className="talent-tree-core"
          data-testid="talent-tree-core"
          style={{
            left: `${graphLayout.hubPosition.x}px`,
            top: `${graphLayout.hubPosition.y}px`,
            '--core-gradient': coreGradient,
          }}
        >
          <div className="talent-tree-core-shell">
            <div className="talent-tree-core-prism">
              <div className="talent-tree-core-center">
                <Network className="h-8 w-8" />
              </div>
            </div>
          </div>
        </div>

        <div>
          {orderedNodes.map((node) => {
            const position = graphLayout.positionsById[node.id];
            const branch = branchByKey[branchKeyByNodeId[node.id]];
            if (!position || !branch) {
              return null;
            }

            const NodeGlyph = nodeGlyphByCategory[node.category] || Network;
            const pointRgb = resolveAccentRgb(node.status, branch.rgb);
            const pointGlowRgb = node.status === 'available' ? branch.glow : pointRgb;
            const isSelected = selectedNodeId === node.id;
            const isGuided = !selectedNodeId && highlightedNodeId === node.id;
            const pointSize =
              node.category === 'goal' ? '5.3rem' : node.category === 'foundation' ? '4.6rem' : '4rem';

            return (
              <button
                key={node.id}
                type="button"
                data-testid="talent-tree-node-medallion"
                data-node-status={node.status}
                aria-pressed={isSelected}
                aria-label={node.title}
                aria-haspopup="dialog"
                onClick={() => onSelectNode(node.id)}
                className={cn('talent-skill-point', isSelected && 'is-selected', isGuided && 'is-guided')}
                style={{
                  left: `${position.x}px`,
                  top: `${position.y}px`,
                  '--point-rgb': pointRgb,
                  '--point-glow-rgb': pointGlowRgb,
                  '--point-size': pointSize,
                }}
              >
                <span className="talent-skill-node" data-testid="talent-tree-node-ring">
                  <span className="talent-skill-node-inner" data-testid="talent-tree-node-glyph">
                    <NodeGlyph className="h-5 w-5" />
                  </span>
                  <span className="talent-skill-progress">{node.progress_percentage || 0}%</span>
                </span>
                <span className="talent-skill-label">{node.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
});

const TalentTree = () => {
  const { language, localizeEntityField, t } = usePageTranslations('talentTree', messages);
  const { theme, isDark } = useTheme();
  const queryClient = useQueryClient();
  const viewportRef = useRef(null);
  const hasCenteredRef = useRef(false);

  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [formState, setFormState] = useState({ nodeId: null, values: { ...DEFAULT_FORM_STATE } });
  const [feedback, setFeedback] = useState(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['talentTree', language],
    queryFn: () => skillsAPI.getTalentTree({ language }).then((response) => response.data),
  });

  const copy = {
    title: t('title'),
    treeHint: t('treeHint'),
    loading: t('loading'),
    error: t('error'),
    noData: t('noData'),
    closeDetail: t('closeDetail'),
    stage: t('stage'),
    lane: t('lane'),
    proof: t('proof'),
    activeNow: t('activeNow'),
    planned: t('planned'),
    currentProof: t('currentProof'),
    proofMethod: t('proofMethod'),
    progressLabel: t('progressLabel'),
    artifact: t('artifact'),
    notes: t('notes'),
    saveDraft: t('saveDraft'),
    sendReview: t('sendReview'),
    saved: t('saved'),
    submitted: t('submitted'),
    saveError: t('saveError'),
    selectPlaceholder: t('selectPlaceholder'),
    artifactPlaceholder: t('artifactPlaceholder'),
    notesPlaceholder: t('notesPlaceholder'),
    autoNode: t('autoNode'),
    goalNode: t('goalNode'),
    lockedNode: t('lockedNode'),
    verifiedNode: t('verifiedNode'),
    pendingNode: t('pendingNode'),
    startGuide: t('startGuide'),
    startValidator: t('startValidator'),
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
    stages: [],
    target_professions: [],
    proof_methods: [],
    nodes: [],
    edges: [],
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
        (treeData.target_professions || []).map((profession) => [profession.slug, localizeEntityField(profession)])
      ),
    [treeData.target_professions, localizeEntityField]
  );

  const stageIndexById = useMemo(
    () => Object.fromEntries((treeData.stages || []).map((stage, index) => [stage.id, index])),
    [treeData.stages]
  );

  const stageTitleById = useMemo(
    () => Object.fromEntries((treeData.stages || []).map((stage) => [stage.id, stage.title])),
    [treeData.stages]
  );

  const firstStageId = treeData.stages?.[0]?.id || null;

  const orderedNodes = useMemo(() => {
    return [...(treeData.nodes || [])].sort((left, right) => {
      const stageDiff = (stageIndexById[left.stage_id] ?? 0) - (stageIndexById[right.stage_id] ?? 0);
      if (stageDiff !== 0) {
        return stageDiff;
      }

      const categoryDiff = (nodeCategoryWeight[left.category] ?? 3) - (nodeCategoryWeight[right.category] ?? 3);
      if (categoryDiff !== 0) {
        return categoryDiff;
      }

      return left.title.localeCompare(right.title);
    });
  }, [treeData.nodes, stageIndexById]);

  const defaultNode = useMemo(
    () =>
      orderedNodes.find(
        (node) =>
          !['test', 'goal'].includes(node.category) &&
          node.status !== 'locked' &&
          node.status !== 'verified'
      ) ||
      orderedNodes.find((node) => node.category !== 'goal') ||
      orderedNodes[0] ||
      null,
    [orderedNodes]
  );

  const branchEntries = useMemo(() => {
    const grouped = new Map();

    orderedNodes.forEach((node) => {
      const branchKey = getBranchKey(node, firstStageId);
      if (!grouped.has(branchKey)) {
        grouped.set(branchKey, []);
      }
      grouped.get(branchKey).push(node);
    });

    const sortedBranches = Array.from(grouped.entries())
      .sort(([leftKey, leftNodes], [rightKey, rightNodes]) => {
        const leftMinStage = Math.min(...leftNodes.map((node) => stageIndexById[node.stage_id] ?? 0));
        const rightMinStage = Math.min(...rightNodes.map((node) => stageIndexById[node.stage_id] ?? 0));

        if (leftKey === firstStageId) {
          return -1;
        }
        if (rightKey === firstStageId) {
          return 1;
        }
        if (leftMinStage !== rightMinStage) {
          return leftMinStage - rightMinStage;
        }
        return leftKey.localeCompare(rightKey);
      });

    const sectorCounts = { apex: 0, right: 0, left: 0 };

    return sortedBranches.map(([key, nodes], index) => {
      const sector = getBranchSector(index);
      const sectorPalette = branchPaletteBySector[sector];
      const sectorSlot = sectorCounts[sector];
      sectorCounts[sector] += 1;

      return {
        key,
        nodes,
        sector,
        sectorSlot,
        ...sectorPalette[sectorSlot % sectorPalette.length],
        label: professionNameBySlug[key] || stageTitleById[key] || `${copy.lane}: ${key}`,
      };
    });
  }, [orderedNodes, firstStageId, stageIndexById, professionNameBySlug, stageTitleById, copy.lane]);

  const branchByKey = useMemo(
    () => Object.fromEntries(branchEntries.map((branch) => [branch.key, branch])),
    [branchEntries]
  );

  const branchKeyByNodeId = useMemo(
    () =>
      Object.fromEntries(
        orderedNodes.map((node) => [node.id, getBranchKey(node, firstStageId)])
      ),
    [orderedNodes, firstStageId]
  );

  const graphLayout = useMemo(() => {
    const center = { x: 1080, y: 860 };
    const rawPositions = {};
    const hubLinks = [];
    const branchCountBySector = branchEntries.reduce(
      (counts, branch) => ({
        ...counts,
        [branch.sector]: (counts[branch.sector] || 0) + 1,
      }),
      { apex: 0, right: 0, left: 0 }
    );

    branchEntries.forEach((branch) => {
      const sectorProfile = sectorProfiles[branch.sector] || sectorProfiles.apex;
      const sectorCount = branchCountBySector[branch.sector] || 1;
      const branchCenterOffset = (branch.sectorSlot - (sectorCount - 1) / 2) * sectorProfile.branchSpread;
      const depthGroups = new Map();

      branch.nodes.forEach((node) => {
        const depth = stageIndexById[node.stage_id] ?? 0;
        if (!depthGroups.has(depth)) {
          depthGroups.set(depth, []);
        }
        depthGroups.get(depth).push(node);
      });

      Array.from(depthGroups.entries())
        .sort(([leftDepth], [rightDepth]) => leftDepth - rightDepth)
        .forEach(([depth, nodesAtDepth], depthIndex) => {
          const sortedCluster = [...nodesAtDepth].sort((left, right) => {
            const categoryDiff = (nodeCategoryWeight[left.category] ?? 3) - (nodeCategoryWeight[right.category] ?? 3);
            if (categoryDiff !== 0) {
              return categoryDiff;
            }
            return left.title.localeCompare(right.title);
          });

          sortedCluster.forEach((node, clusterIndex) => {
            const lateralOffset =
              branchCenterOffset +
              (clusterIndex - (sortedCluster.length - 1) / 2) * sectorProfile.clusterSpread;
            const radius = sectorProfile.baseRadius + depthIndex * sectorProfile.depthStep;

            rawPositions[node.id] = {
              x:
                center.x +
                sectorProfile.anchor.x * radius +
                sectorProfile.tangent.x * lateralOffset +
                sectorProfile.depthDrift.x * depthIndex,
              y:
                center.y +
                sectorProfile.anchor.y * radius +
                sectorProfile.tangent.y * lateralOffset +
                sectorProfile.depthDrift.y * depthIndex,
              branchKey: branch.key,
            };
          });
        });

      const firstNode = branch.nodes[0];
      if (firstNode) {
        hubLinks.push({ source: '__core__', target: firstNode.id, branchKey: branch.key });
      }
    });

    const positions = Object.values(rawPositions);
    const minX = Math.min(center.x, ...positions.map((point) => point.x));
    const maxX = Math.max(center.x, ...positions.map((point) => point.x));
    const minY = Math.min(center.y, ...positions.map((point) => point.y));
    const maxY = Math.max(center.y, ...positions.map((point) => point.y));
    const padding = 420;
    const offsetX = padding - minX;
    const offsetY = padding - minY;

    return {
      width: Math.ceil(maxX - minX + padding * 2),
      height: Math.ceil(maxY - minY + padding * 2),
      hubPosition: { x: center.x + offsetX, y: center.y + offsetY },
      positionsById: Object.fromEntries(
        Object.entries(rawPositions).map(([id, point]) => [
          id,
          {
            ...point,
            x: point.x + offsetX,
            y: point.y + offsetY,
          },
        ])
      ),
      hubLinks,
    };
  }, [branchEntries, stageIndexById]);

  const sectorPlanes = useMemo(() => {
    return ['apex', 'left', 'right']
      .map((sector) => {
        const sectorBranches = branchEntries.filter((branch) => branch.sector === sector);
        const points = sectorBranches.flatMap((branch) =>
          branch.nodes
            .map((node) => graphLayout.positionsById[node.id])
            .filter(Boolean)
        );

        if (!points.length) {
          return null;
        }

        const avgX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
        const avgY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
        const maxDistance =
          Math.max(
            ...points.map((point) =>
              Math.hypot(point.x - graphLayout.hubPosition.x, point.y - graphLayout.hubPosition.y)
            )
          ) + (sector === 'apex' ? 220 : 260);
        const spanX = Math.max(...points.map((point) => point.x)) - Math.min(...points.map((point) => point.x));
        const spanY = Math.max(...points.map((point) => point.y)) - Math.min(...points.map((point) => point.y));
        const width = Math.max(
          sector === 'apex' ? 280 : 340,
          (sector === 'apex' ? spanX : spanY) + (sector === 'apex' ? 260 : 220)
        );
        const accent = sectorBranches[0]?.rgb || '148 163 184';

        return {
          sector,
          accent,
          width,
          length: maxDistance,
          angle: `${Math.atan2(avgY - graphLayout.hubPosition.y, avgX - graphLayout.hubPosition.x)}rad`,
        };
      })
      .filter(Boolean);
  }, [branchEntries, graphLayout.hubPosition, graphLayout.positionsById]);

  const rayDescriptors = useMemo(() => {
    return branchEntries
      .map((branch) => {
        const farthestNodeId = [...branch.nodes]
          .sort(
            (left, right) =>
              (stageIndexById[right.stage_id] ?? 0) - (stageIndexById[left.stage_id] ?? 0) ||
              (nodeCategoryWeight[right.category] ?? 3) - (nodeCategoryWeight[left.category] ?? 3)
          )
          .map((node) => node.id)
          .find((nodeId) => Boolean(graphLayout.positionsById[nodeId]));

        const farthestPosition = farthestNodeId ? graphLayout.positionsById[farthestNodeId] : null;
        if (!farthestPosition) {
          return null;
        }

        const deltaX = farthestPosition.x - graphLayout.hubPosition.x;
        const deltaY = farthestPosition.y - graphLayout.hubPosition.y;

        return {
          branchKey: branch.key,
          rgb: branch.rgb,
          angle: `${Math.atan2(deltaY, deltaX)}rad`,
          length: `${Math.hypot(deltaX, deltaY) + 140}px`,
        };
      })
      .filter(Boolean);
  }, [branchEntries, graphLayout.hubPosition, graphLayout.positionsById, stageIndexById]);

  const selectedNode = selectedNodeId && nodesById[selectedNodeId] ? nodesById[selectedNodeId] : null;
  const highlightedNodeId = selectedNode?.id || defaultNode?.id || null;
  const highlightedBranchKey = highlightedNodeId ? branchKeyByNodeId[highlightedNodeId] : null;
  const visibleEdges = useMemo(() => {
    return (treeData.edges || []).filter((edge) => {
      const sourceBranchKey = branchKeyByNodeId[edge.source];
      const targetBranchKey = branchKeyByNodeId[edge.target];
      const isCrossBranch =
        Boolean(sourceBranchKey) && Boolean(targetBranchKey) && sourceBranchKey !== targetBranchKey;

      if (!isCrossBranch) {
        return true;
      }

      if (selectedNode?.id) {
        return edge.source === selectedNode.id || edge.target === selectedNode.id;
      }

      if (highlightedNodeId) {
        return edge.source === highlightedNodeId || edge.target === highlightedNodeId;
      }

      return false;
    });
  }, [treeData.edges, branchKeyByNodeId, highlightedNodeId, selectedNode?.id]);
  const form = formState.nodeId === selectedNode?.id ? formState.values : buildFormValues(selectedNode);
  const visibleFeedback = feedback?.nodeId === selectedNode?.id ? feedback : null;

  const visibleProofMethods = useMemo(() => {
    if (!selectedNode) {
      return [];
    }

    const supportedProofTypes = selectedNode.supported_proof_types || [];
    if (!supportedProofTypes.length) {
      return treeData.proof_methods || [];
    }

    const supportedSet = new Set(supportedProofTypes);
    return (treeData.proof_methods || []).filter((method) => supportedSet.has(method.code));
  }, [selectedNode, treeData.proof_methods]);

  const selectedProofMethod = selectedNode ? proofMethodByCode[form.proof_method] : null;
  const canSubmitForReview = Boolean(selectedProofMethod?.requires_review);
  const isReadOnlyNode =
    !selectedNode ||
    selectedNode.category === 'test' ||
    selectedNode.category === 'goal' ||
    selectedNode.status === 'locked' ||
    selectedNode.status === 'pending_review' ||
    selectedNode.status === 'verified';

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
    return selectedNode.description || copy.treeHint;
  })();

  const SelectedNodeGlyph = selectedNode ? nodeGlyphByCategory[selectedNode.category] || Network : Network;
  const selectedBranch = selectedNode ? branchByKey[branchKeyByNodeId[selectedNode.id]] : null;
  const selectedNodeProgress = Math.max(0, Math.min(100, Number(selectedNode?.progress_percentage) || 0));
  const selectedNodeStatusLabel =
    copy.statuses[selectedNode?.status] || selectedNode?.status || copy.selectPlaceholder;
  const selectedNodeProofLabel =
    (selectedNode?.proof_type && (proofMethodByCode[selectedNode.proof_type]?.label || selectedNode.proof_type)) ||
    copy.noData;
  const selectedStageLabel = selectedNode?.stage_id ? stageTitleById[selectedNode.stage_id] : null;
  const coreGradient = useMemo(() => {
    const apexColor = branchEntries.find((branch) => branch.sector === 'apex')?.rgb || '255 123 92';
    const rightColor = branchEntries.find((branch) => branch.sector === 'right')?.rgb || '94 221 255';
    const leftColor = branchEntries.find((branch) => branch.sector === 'left')?.rgb || '109 134 170';

    return `conic-gradient(from -24deg, rgb(${apexColor}) 0deg 118deg, rgb(${rightColor}) 118deg 236deg, rgb(${leftColor}) 236deg 360deg)`;
  }, [branchEntries]);

  const updateForm = (updater) => {
    if (!selectedNode) {
      return;
    }

    setFormState((current) => {
      const base = current.nodeId === selectedNode.id ? current.values : buildFormValues(selectedNode);
      const nextValues = typeof updater === 'function' ? updater(base) : updater;
      return { nodeId: selectedNode.id, values: nextValues };
    });
  };

  const handleSelectNode = useCallback((nodeId) => {
    setSelectedNodeId(nodeId);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedNodeId(null);
  }, []);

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
        nodeId: selectedNode?.id,
        type: 'success',
        text: variables.submitForReview ? copy.submitted : copy.saved,
      });
      await queryClient.invalidateQueries({ queryKey: ['talentTree', language] });
    },
    onError: (error) => {
      setFeedback({
        nodeId: selectedNode?.id,
        type: 'error',
        text: error?.response?.data?.detail || error?.message || copy.saveError,
      });
    },
  });

  useEffect(() => {
    setFeedback(null);
  }, [selectedNodeId]);

  useEffect(() => {
    if (!selectedNode) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedNodeId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNode]);

  useEffect(() => {
    if (hasCenteredRef.current || !viewportRef.current || !graphLayout.hubPosition) {
      return;
    }

    const viewport = viewportRef.current;
    const frame = requestAnimationFrame(() => {
      const left = Math.max(graphLayout.hubPosition.x - viewport.clientWidth / 2, 0);
      const top = Math.max(graphLayout.hubPosition.y - viewport.clientHeight / 2, 0);

      if (typeof viewport.scrollTo === 'function') {
        viewport.scrollTo({ left, top });
      } else {
        viewport.scrollLeft = left;
        viewport.scrollTop = top;
      }

      hasCenteredRef.current = true;
    });

    return () => cancelAnimationFrame(frame);
  }, [graphLayout.hubPosition, graphLayout.width, graphLayout.height]);

  if (isLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="rounded-4xl border app-border bg-(--surface-solid) px-6 py-5 text-sm font-medium text-(--text)">
          <Loader2 className="mr-3 inline h-4 w-4 animate-spin" />
          {copy.loading}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="rounded-4xl border app-border bg-(--surface-solid) px-8 py-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <div className="mt-4 text-lg font-semibold text-(--text)">{copy.error}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="talent-tree-page"
      data-testid="talent-tree-page"
      data-tree-theme={theme}
    >
      <div className="talent-tree-page-shell">
        <div className="talent-tree-page-glow talent-tree-page-glow-top" />
        <div className="talent-tree-page-glow talent-tree-page-glow-bottom" />
        <TalentTreeCanvas
          viewportRef={viewportRef}
          graphLayout={graphLayout}
          sectorPlanes={sectorPlanes}
          rayDescriptors={rayDescriptors}
          branchByKey={branchByKey}
          branchKeyByNodeId={branchKeyByNodeId}
          nodesById={nodesById}
          highlightedBranchKey={highlightedBranchKey}
          highlightedNodeId={highlightedNodeId}
          visibleEdges={visibleEdges}
          orderedNodes={orderedNodes}
          selectedNodeId={selectedNode?.id || null}
          coreGradient={coreGradient}
          isDark={isDark}
          onSelectNode={handleSelectNode}
        />

        <AnimatePresence>
          {selectedNode ? (
            <motion.div
              className="talent-tree-detail-layer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <button
                type="button"
                className="talent-tree-detail-backdrop"
                data-testid="talent-tree-detail-backdrop"
                onClick={handleCloseDetail}
                aria-label={copy.closeDetail}
              />

              <motion.section
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 18, scale: 0.98 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                data-testid="talent-tree-detail-panel"
                data-node-status={selectedNode.status}
                data-tree-theme={theme}
                className="talent-tree-detail-panel"
                style={{
                  '--detail-rgb': selectedBranch ? resolveAccentRgb(selectedNode.status, selectedBranch.rgb) : '90 214 255',
                }}
              >
                <button
                  type="button"
                  onClick={handleCloseDetail}
                  className="talent-tree-detail-close"
                  data-testid="talent-tree-detail-close"
                  aria-label={copy.closeDetail}
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="talent-tree-detail-header">
                  <div className="talent-tree-detail-orb">
                    <div className="talent-tree-detail-orb-inner">
                      <SelectedNodeGlyph className="h-6 w-6" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="talent-tree-detail-status">{selectedNodeStatusLabel}</span>
                      {selectedStageLabel ? (
                        <span className="talent-tree-detail-chip">
                          {copy.stage}: {selectedStageLabel}
                        </span>
                      ) : null}
                      {selectedBranch?.label ? (
                        <span className="talent-tree-detail-chip">{selectedBranch.label}</span>
                      ) : null}
                    </div>

                    <h2 className="talent-tree-detail-title mt-4 text-2xl font-semibold">{selectedNode.title}</h2>
                    <p className="talent-tree-detail-copy mt-3 text-sm leading-7">{focusDescription}</p>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="talent-tree-detail-chip">
                        {selectedNodeProgress}% {copy.progressLabel.toLowerCase()}
                      </span>
                      <span className="talent-tree-detail-chip">{selectedNodeProofLabel}</span>
                      {selectedNode.updated_at ? (
                        <span className="talent-tree-detail-chip">{selectedNode.updated_at}</span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {selectedNode.tags?.length ? (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {selectedNode.tags.slice(0, 4).map((tag) => (
                      <span key={`${selectedNode.id}-${tag}`} className="talent-tree-detail-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}

                {selectedNode.review_comment ? (
                  <div className="talent-tree-detail-notice">{selectedNode.review_comment}</div>
                ) : null}

                {selectedNode.category === 'test' ? (
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      to="/career-guide"
                      className="talent-tree-detail-action talent-tree-detail-action-primary"
                    >
                      <Compass className="h-4 w-4" />
                      {copy.startGuide}
                    </Link>
                    <Link
                      to="/career-validator"
                      className="talent-tree-detail-action talent-tree-detail-action-secondary"
                    >
                      <BadgeCheck className="h-4 w-4" />
                      {copy.startValidator}
                    </Link>
                  </div>
                ) : null}

                {selectedNode.status === 'locked' ? (
                  <div className="talent-tree-detail-lock">
                    <Lock className="h-4 w-4" />
                    {copy.statuses.locked}
                  </div>
                ) : null}

                <div className="talent-tree-detail-grid">
                  <label className="block">
                    <span className="talent-tree-detail-label">{copy.proofMethod}</span>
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
                    <span className="talent-tree-detail-label">{copy.progressLabel}</span>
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

                  <label className="block md:col-span-2">
                    <span className="talent-tree-detail-label">{copy.artifact}</span>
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

                  <label className="block md:col-span-2">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="talent-tree-detail-label">{copy.progressLabel}</span>
                      <span className="talent-tree-detail-value text-sm font-semibold">{form.progress_percentage}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      className="talent-tree-detail-range"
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

                  <label className="block md:col-span-2">
                    <span className="talent-tree-detail-label">{copy.notes}</span>
                    <textarea
                      rows={4}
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
                </div>

                {visibleFeedback ? (
                  <div
                    className={cn(
                      'talent-tree-feedback mt-5 rounded-3xl px-4 py-3 text-sm',
                      visibleFeedback.type === 'success'
                        ? 'is-success'
                        : 'is-error'
                    )}
                  >
                    {visibleFeedback.text}
                  </div>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={isReadOnlyNode || progressMutation.isPending}
                    onClick={() => progressMutation.mutate({ submitForReview: false })}
                    className="talent-tree-detail-action talent-tree-detail-action-primary disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {copy.saveDraft}
                  </button>
                  {canSubmitForReview ? (
                    <button
                      type="button"
                      disabled={isReadOnlyNode || progressMutation.isPending}
                      onClick={() => progressMutation.mutate({ submitForReview: true })}
                      className="talent-tree-detail-action talent-tree-detail-action-secondary disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" />
                      {copy.sendReview}
                    </button>
                  ) : null}
                </div>

                <div className="mt-6">
                  <div className="talent-tree-proof-heading text-sm font-semibold">{copy.proof}</div>
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    {visibleProofMethods.length ? (
                      visibleProofMethods.map((method) => (
                        <div
                          key={method.code}
                          className="talent-tree-proof-card"
                          data-is-current={method.code === form.proof_method}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="talent-tree-proof-title font-semibold">{method.label}</div>
                            <div
                              className={cn(
                                'talent-tree-proof-state rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]',
                                method.enabled
                                  ? 'is-enabled'
                                  : 'is-planned'
                              )}
                            >
                              {method.enabled ? copy.activeNow : copy.planned}
                            </div>
                          </div>
                          <div className="talent-tree-proof-copy mt-2 text-sm leading-6">{method.description}</div>
                          {method.code === form.proof_method || method.default_for_now ? (
                            <div className="talent-tree-proof-current mt-3 text-[11px] font-semibold uppercase tracking-[0.18em]">
                              {copy.currentProof}
                            </div>
                          ) : null}
                        </div>
                      ))
                    ) : (
                      <div className="talent-tree-proof-card talent-tree-proof-copy text-sm">{copy.noData}</div>
                    )}
                  </div>
                </div>
              </motion.section>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default TalentTree;
