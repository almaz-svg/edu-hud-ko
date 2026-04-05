import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { adminAPI } from '../../api/axios';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';
import { usePageTranslations } from '../../utils/usePageTranslations';

const messages = {
  ru: {
    heading: 'Проверка древа талантов',
    subheading: 'Просматривайте отправленные доказательства, подтверждайте прогресс по узлам и возвращайте записи на доработку.',
    back: 'Назад',
    noAccess: 'Только администратор может работать с проверкой дерева талантов.',
    filters: {
      all: 'Все',
      pending_review: 'На проверке',
      verified: 'Подтверждено',
      rejected: 'Отклонено',
      in_progress: 'В работе',
      available: 'Доступно',
    },
    metrics: {
      pending: 'Ожидают проверки',
      verified: 'Подтверждено',
      rejected: 'Отклонено',
      total: 'Всего записей',
    },
    queueTitle: 'Очередь доказательств',
    queueText: 'Слева список записей, справа детальная карточка выбранного узла.',
    detailTitle: 'Карточка узла',
    detailText: 'Здесь можно открыть артефакт, просмотреть заметки пользователя и принять решение.',
    empty: 'Пока нет записей под выбранный фильтр.',
    selectHint: 'Выберите запись из очереди, чтобы увидеть детали и выполнить review.',
    fields: {
      user: 'Пользователь',
      node: 'Узел',
      stage: 'Этап',
      status: 'Статус',
      proof: 'Тип доказательства',
      submitted: 'Отправлено',
      updated: 'Обновлено',
      artifact: 'Артефакт',
      notes: 'Заметки пользователя',
      reviewComment: 'Комментарий ревью',
      score: 'Оценка',
      reviewer: 'Проверил',
    },
    proof: {
      test_result: 'Результат теста',
      project_link: 'Ссылка на проект',
      certificate: 'Сертификат',
      mentor_review: 'Проверка ментора',
    },
    status: {
      available: 'Доступно',
      in_progress: 'В работе',
      pending_review: 'На проверке',
      verified: 'Подтверждено',
      rejected: 'Отклонено',
    },
    actions: {
      refresh: 'Обновить',
      openArtifact: 'Открыть доказательство',
      approve: 'Подтвердить',
      reject: 'Отклонить',
      saving: 'Сохранение...',
      loading: 'Загрузка...',
    },
    placeholders: {
      reviewComment: 'Коротко напишите, что подтверждено или чего не хватает для следующей попытки.',
    },
    errors: {
      load: 'Не удалось загрузить очередь проверки.',
      review: 'Не удалось сохранить решение. Попробуйте еще раз.',
    },
  },
  kz: {
    heading: 'Таланттар ағашын тексеру',
    subheading: 'Жіберілген дәлелдерді қарап, түйіндер бойынша прогресті растаңыз немесе пысықтауға қайтарыңыз.',
    back: 'Артқа',
    noAccess: 'Таланттар ағашын тексеру бөліміне тек әкімші кіре алады.',
    filters: {
      all: 'Барлығы',
      pending_review: 'Тексеруде',
      verified: 'Расталған',
      rejected: 'Қайтарылған',
      in_progress: 'Орындалуда',
      available: 'Қолжетімді',
    },
    metrics: {
      pending: 'Тексеруді күтуде',
      verified: 'Расталған',
      rejected: 'Қайтарылған',
      total: 'Барлық жазба',
    },
    queueTitle: 'Дәлелдер кезегі',
    queueText: 'Сол жақта жазбалар тізімі, оң жақта таңдалған түйіннің толық карточкасы.',
    detailTitle: 'Түйін карточкасы',
    detailText: 'Мұнда артефактты ашып, пайдаланушы ескертпесін қарап, шешім қабылдауға болады.',
    empty: 'Таңдалған фильтр бойынша әзірге жазба жоқ.',
    selectHint: 'Толық ақпарат пен review көру үшін кезектен бір жазбаны таңдаңыз.',
    fields: {
      user: 'Пайдаланушы',
      node: 'Түйін',
      stage: 'Кезең',
      status: 'Күйі',
      proof: 'Дәлел түрі',
      submitted: 'Жіберілген',
      updated: 'Жаңартылған',
      artifact: 'Артефакт',
      notes: 'Пайдаланушы ескертпесі',
      reviewComment: 'Review пікірі',
      score: 'Баға',
      reviewer: 'Тексерген',
    },
    proof: {
      test_result: 'Тест нәтижесі',
      project_link: 'Жоба сілтемесі',
      certificate: 'Сертификат',
      mentor_review: 'Ментор тексеруі',
    },
    status: {
      available: 'Қолжетімді',
      in_progress: 'Орындалуда',
      pending_review: 'Тексеруде',
      verified: 'Расталған',
      rejected: 'Қайтарылған',
    },
    actions: {
      refresh: 'Жаңарту',
      openArtifact: 'Дәлелді ашу',
      approve: 'Растау',
      reject: 'Қайтару',
      saving: 'Сақталуда...',
      loading: 'Жүктелуде...',
    },
    placeholders: {
      reviewComment: 'Не расталғанын немесе келесі қадамға не жетіспейтінін қысқаша жазыңыз.',
    },
    errors: {
      load: 'Тексеру кезегін жүктеу мүмкін болмады.',
      review: 'Шешімді сақтау мүмкін болмады. Қайта көріңіз.',
    },
  },
  en: {
    heading: 'Talent Tree Review',
    subheading: 'Review submitted proof, confirm progress on talent-tree nodes, or send records back for improvement.',
    back: 'Back',
    noAccess: 'Only administrators can access the talent-tree review area.',
    filters: {
      all: 'All',
      pending_review: 'Pending',
      verified: 'Verified',
      rejected: 'Rejected',
      in_progress: 'In progress',
      available: 'Available',
    },
    metrics: {
      pending: 'Awaiting review',
      verified: 'Verified',
      rejected: 'Rejected',
      total: 'Total records',
    },
    queueTitle: 'Proof queue',
    queueText: 'Browse the list on the left and review the selected node on the right.',
    detailTitle: 'Node card',
    detailText: 'Open the artifact, inspect user notes, and make the review decision here.',
    empty: 'No records match the selected filter yet.',
    selectHint: 'Pick a queue item to inspect its full details and review it.',
    fields: {
      user: 'User',
      node: 'Node',
      stage: 'Stage',
      status: 'Status',
      proof: 'Proof type',
      submitted: 'Submitted',
      updated: 'Updated',
      artifact: 'Artifact',
      notes: 'User notes',
      reviewComment: 'Review comment',
      score: 'Score',
      reviewer: 'Reviewed by',
    },
    proof: {
      test_result: 'Test result',
      project_link: 'Project link',
      certificate: 'Certificate',
      mentor_review: 'Mentor review',
    },
    status: {
      available: 'Available',
      in_progress: 'In progress',
      pending_review: 'Pending review',
      verified: 'Verified',
      rejected: 'Rejected',
    },
    actions: {
      refresh: 'Refresh',
      openArtifact: 'Open proof',
      approve: 'Approve',
      reject: 'Reject',
      saving: 'Saving...',
      loading: 'Loading...',
    },
    placeholders: {
      reviewComment: 'Briefly explain what is confirmed or what the student should improve next.',
    },
    errors: {
      load: 'Could not load the review queue.',
      review: 'Could not save the decision. Please try again.',
    },
  },
};

const formatDateTime = (value, language) => {
  if (!value) {
    return '—';
  }

  return new Intl.DateTimeFormat(language === 'kz' ? 'kk-KZ' : language === 'ru' ? 'ru-RU' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
};

const statusClassName = (status) => ({
  available: 'bg-slate-100 text-slate-700',
  in_progress: 'bg-sky-50 text-sky-700',
  pending_review: 'bg-amber-50 text-amber-700',
  verified: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-rose-50 text-rose-700',
}[status] || 'bg-slate-100 text-slate-700');

const reviewRelevant = (item) => (
  item.proof_method !== 'test_result'
  || item.status === 'pending_review'
  || item.status === 'verified'
  || item.status === 'rejected'
  || item.submitted_at
  || item.verification_comment
);

const MetricCard = ({ label, value, tone = 'slate' }) => (
  <Card className="border-slate-200 p-5 shadow-sm">
    <div
      className={cn(
        'text-xs font-semibold uppercase tracking-[0.18em]',
        tone === 'amber' ? 'text-amber-700' : tone === 'emerald' ? 'text-emerald-700' : tone === 'rose' ? 'text-rose-700' : 'text-slate-500'
      )}
    >
      {label}
    </div>
    <div className="mt-3 text-3xl font-bold text-slate-900">{value}</div>
  </Card>
);

const DetailField = ({ label, children }) => (
  <div className="rounded-3xl bg-slate-50/80 px-4 py-4">
    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</div>
    <div className="mt-2 text-sm leading-7 text-slate-700">{children}</div>
  </div>
);

const TalentTreeReviewPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAdmin } = useAuth();
  const { t, language } = usePageTranslations('talentTreeReview', messages);
  const [activeFilter, setActiveFilter] = useState('pending_review');
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState({ itemId: null, reviewComment: '', score: '' });

  const queueQuery = useQuery({
    queryKey: ['admin-talent-tree-review'],
    queryFn: () => adminAPI.getTalentTreeReviewQueue({ status: 'all', limit: 200 }).then((response) => response.data),
    enabled: isAdmin,
  });

  const items = useMemo(
    () => (queueQuery.data || []).filter(reviewRelevant),
    [queueQuery.data]
  );

  const filteredItems = useMemo(
    () => items.filter((item) => activeFilter === 'all' || item.status === activeFilter),
    [activeFilter, items]
  );

  const effectiveSelectedId =
    filteredItems.some((item) => item.id === selectedId)
      ? selectedId
      : (filteredItems[0]?.id ?? null);

  const selectedItem = useMemo(
    () => filteredItems.find((item) => item.id === effectiveSelectedId) || null,
    [effectiveSelectedId, filteredItems]
  );

  const reviewComment =
    draft.itemId === effectiveSelectedId
      ? draft.reviewComment
      : (selectedItem?.verification_comment || '');
  const score =
    draft.itemId === effectiveSelectedId
      ? draft.score
      : (selectedItem?.score ?? '');

  const metrics = useMemo(() => ({
    pending: items.filter((item) => item.status === 'pending_review').length,
    verified: items.filter((item) => item.status === 'verified').length,
    rejected: items.filter((item) => item.status === 'rejected').length,
    total: items.length,
  }), [items]);

  const reviewMutation = useMutation({
    mutationFn: ({ progressId, payload }) => adminAPI.reviewTalentTreeProgress(progressId, payload).then((response) => response.data),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['admin-talent-tree-review'] });
      setSelectedId(updated.id);
      setDraft({
        itemId: updated.id,
        reviewComment: updated.verification_comment || '',
        score: updated.score ?? '',
      });
    },
  });

  if (!isAdmin) {
    return <div className="rounded-3xl border border-amber-200 bg-amber-50 px-6 py-10 text-center text-amber-800">{t('noAccess')}</div>;
  }

  const filterOptions = ['pending_review', 'verified', 'rejected', 'in_progress', 'available', 'all'];
  const updateDraft = (patch) => {
    setDraft({
      itemId: effectiveSelectedId,
      reviewComment,
      score,
      ...patch,
    });
  };

  const submitReview = (approved) => {
    if (!selectedItem) {
      return;
    }

    reviewMutation.mutate({
      progressId: selectedItem.id,
      payload: {
        approved,
        verification_comment: reviewComment.trim() || null,
        score: score === '' ? null : Number(score),
      },
    });
  };

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-linear-to-br from-slate-950 via-slate-900 to-cyan-900 px-6 py-8 text-white shadow-xl shadow-slate-900/20">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur-sm">
              <ClipboardCheck className="h-4 w-4" />
              {t('heading')}
            </div>
            <h1 className="mt-4 text-4xl font-bold tracking-tight">{t('heading')}</h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-200">{t('subheading')}</p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('back')}
          </button>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label={t('metrics.pending')} value={metrics.pending} tone="amber" />
        <MetricCard label={t('metrics.verified')} value={metrics.verified} tone="emerald" />
        <MetricCard label={t('metrics.rejected')} value={metrics.rejected} tone="rose" />
        <MetricCard label={t('metrics.total')} value={metrics.total} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {filterOptions.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setActiveFilter(status)}
              className={cn(
                'rounded-full px-4 py-2 text-sm font-semibold transition',
                activeFilter === status
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50'
              )}
            >
              {t(`filters.${status}`)}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => queueQuery.refetch()}
          disabled={queueQuery.isFetching}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <RefreshCw className={cn('h-4 w-4', queueQuery.isFetching && 'animate-spin')} />
          {t('actions.refresh')}
        </button>
      </div>

      {queueQuery.error ? (
        <Card className="border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">{t('errors.load')}</Card>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        <Card className="border-slate-200 p-0 shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <div className="text-lg font-bold text-slate-900">{t('queueTitle')}</div>
            <div className="mt-1 text-sm text-slate-500">{t('queueText')}</div>
          </div>

          <div className="max-h-[70vh] overflow-y-auto p-4">
            {queueQuery.isLoading ? (
              <div className="rounded-3xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">{t('actions.loading')}</div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-3xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">{t('empty')}</div>
            ) : (
              <div className="space-y-3">
                {filteredItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={cn(
                      'w-full rounded-3xl border px-4 py-4 text-left transition',
                        effectiveSelectedId === item.id
                        ? 'border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className={cn('text-sm font-semibold', effectiveSelectedId === item.id ? 'text-white' : 'text-slate-900')}>
                          {item.node_title || item.node_id}
                        </div>
                        <div className={cn('mt-1 text-xs', effectiveSelectedId === item.id ? 'text-slate-200' : 'text-slate-500')}>
                          {item.user_name || item.user_email || `#${item.user_id}`}
                        </div>
                      </div>
                      <span
                        className={cn(
                          'inline-flex rounded-full px-3 py-1 text-xs font-semibold',
                          effectiveSelectedId === item.id ? 'bg-white/15 text-white' : statusClassName(item.status)
                        )}
                      >
                        {t(`status.${item.status}`, item.status)}
                      </span>
                    </div>

                    <div className={cn('mt-3 flex flex-wrap gap-2 text-xs', effectiveSelectedId === item.id ? 'text-slate-200' : 'text-slate-500')}>
                      <span className="rounded-full bg-black/5 px-2.5 py-1">{t(`proof.${item.proof_method}`, item.proof_method)}</span>
                      <span className="rounded-full bg-black/5 px-2.5 py-1">{item.stage_id}</span>
                    </div>

                    <div className={cn('mt-3 text-xs', effectiveSelectedId === item.id ? 'text-slate-300' : 'text-slate-400')}>
                      {formatDateTime(item.submitted_at || item.updated_at, language)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card className="border-slate-200 p-0 shadow-sm">
          <div className="border-b border-slate-200 px-6 py-4">
            <div className="text-lg font-bold text-slate-900">{t('detailTitle')}</div>
            <div className="mt-1 text-sm text-slate-500">{t('detailText')}</div>
          </div>

          {!selectedItem ? (
            <div className="flex min-h-[520px] items-center justify-center px-6 py-10">
              <div className="max-w-md rounded-3xl bg-slate-50 px-6 py-8 text-center text-sm leading-7 text-slate-500">
                {t('selectHint')}
              </div>
            </div>
          ) : (
            <div className="space-y-5 px-6 py-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-2xl font-bold text-slate-900">{selectedItem.node_title || selectedItem.node_id}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={cn('inline-flex rounded-full px-3 py-1 text-xs font-semibold', statusClassName(selectedItem.status))}>
                      {t(`status.${selectedItem.status}`, selectedItem.status)}
                    </span>
                    <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {t(`proof.${selectedItem.proof_method}`, selectedItem.proof_method)}
                    </span>
                  </div>
                </div>

                {selectedItem.proof_artifact ? (
                  <a
                    href={selectedItem.proof_artifact}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {t('actions.openArtifact')}
                  </a>
                ) : null}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <DetailField label={t('fields.user')}>
                  <div className="font-semibold text-slate-900">{selectedItem.user_name || '—'}</div>
                  <div>{selectedItem.user_email || `ID ${selectedItem.user_id}`}</div>
                </DetailField>
                <DetailField label={t('fields.node')}>
                  <div className="font-semibold text-slate-900">{selectedItem.node_title || selectedItem.node_id}</div>
                  <div>{selectedItem.node_category || '—'}</div>
                </DetailField>
                <DetailField label={t('fields.stage')}>{selectedItem.stage_id}</DetailField>
                <DetailField label={t('fields.status')}>{t(`status.${selectedItem.status}`, selectedItem.status)}</DetailField>
                <DetailField label={t('fields.submitted')}>{formatDateTime(selectedItem.submitted_at, language)}</DetailField>
                <DetailField label={t('fields.updated')}>{formatDateTime(selectedItem.updated_at, language)}</DetailField>
              </div>

              <DetailField label={t('fields.artifact')}>
                {selectedItem.proof_artifact ? (
                  <a href={selectedItem.proof_artifact} target="_blank" rel="noreferrer" className="font-semibold text-sky-700 hover:text-sky-800">
                    {selectedItem.proof_artifact}
                  </a>
                ) : (
                  '—'
                )}
              </DetailField>

              <DetailField label={t('fields.notes')}>
                {selectedItem.notes || '—'}
              </DetailField>

              {selectedItem.reviewer_name || selectedItem.reviewer_email ? (
                <DetailField label={t('fields.reviewer')}>
                  <div className="font-semibold text-slate-900">{selectedItem.reviewer_name || '—'}</div>
                  <div>{selectedItem.reviewer_email || `ID ${selectedItem.verified_by}`}</div>
                </DetailField>
              ) : null}

              <div className="grid gap-4 lg:grid-cols-[1fr_180px]">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-900">{t('fields.reviewComment')}</label>
                  <textarea
                    value={reviewComment}
                    onChange={(event) => updateDraft({ reviewComment: event.target.value })}
                    rows={5}
                    placeholder={t('placeholders.reviewComment')}
                    className="w-full rounded-3xl border border-slate-200 px-4 py-4 text-sm text-slate-900 outline-none transition focus:border-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-900">{t('fields.score')}</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={score}
                    onChange={(event) => updateDraft({ score: event.target.value })}
                    className="w-full rounded-3xl border border-slate-200 px-4 py-3.5 text-sm text-slate-900 outline-none transition focus:border-slate-900"
                  />
                </div>
              </div>

              {reviewMutation.error ? (
                <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-700">
                  {t('errors.review')}
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => submitReview(true)}
                  disabled={reviewMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {reviewMutation.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {reviewMutation.isPending ? t('actions.saving') : t('actions.approve')}
                </button>
                <button
                  type="button"
                  onClick={() => submitReview(false)}
                  disabled={reviewMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {reviewMutation.isPending ? <RefreshCw className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                  {reviewMutation.isPending ? t('actions.saving') : t('actions.reject')}
                </button>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                  <div>
                    <div className="font-semibold text-slate-900">{t('detailTitle')}</div>
                    <div className="mt-1 leading-6">{t('detailText')}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default TalentTreeReviewPage;
