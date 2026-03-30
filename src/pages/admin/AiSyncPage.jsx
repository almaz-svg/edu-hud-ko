import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, BarChart3, CheckCircle2, Database, GraduationCap, MessageSquare, RefreshCw, Wrench } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { adminAPI } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { usePageTranslations } from '../../utils/usePageTranslations';

const messages = {
  ru: {
    heading: 'Центр синхронизации',
    subheading: 'Управление реестрами, website ETL, аналитикой и базой знаний в одном месте',
    noAccess: 'Только администратор может запускать синхронизацию.',
    back: 'Назад',
    options: 'Параметры enrichment',
    analyticsInfoTitle: 'Как работает синхронизация HH.kz',
    analyticsInfoText: 'Если модуль Болжам открыт впервые и таблицы еще пустые, система сама поднимает демо-историю. Кнопка HH.kz ниже нужна для live-обновления вакансий, зарплат и навыков в фоне.',
    limit: 'Лимит обработки',
    force: 'Игнорировать last_enriched_at',
    actions: {
      sync: 'Sync registry',
      enrich: 'Enrich websites',
      combined: 'Sync + Enrich',
      analytics: 'Sync HH.kz analytics',
      graduates: 'Sync graduates',
      ai: 'Knowledge Sync',
    },
    descriptions: {
      sync: 'Обновляет официальный реестр вузов и колледжей из доступных источников и дополняет их структурированными данными.',
      enrich: 'Собирает программы, стоимость, гранты и общежития с официальных сайтов.',
      combined: 'Сначала обновляет реестр, затем запускает enrichment сайтов.',
      analytics: 'Запускает live-синхронизацию модуля Болжам с HH.kz. Демо-набор создается автоматически только для первого запуска.',
      graduates: 'Собирает направления, специальности и список учебных заведений по данным выпускников.',
      ai: 'Пересобирает базу знаний для консультанта и поиска.',
    },
    running: 'Выполняется...',
    completed: 'Операция завершена',
    failed: 'Операция завершилась с ошибкой',
    report: 'Отчет',
    emptyReport: 'После запуска здесь появится подробный отчет.',
    sourceHealth: 'Source health',
    sourceHealthText: 'Показывает, какой источник сейчас отвечает, какой пустой и какой требует JavaScript.',
    sourceHealthIdle: 'Проверка источников отключена по умолчанию, чтобы не нагружать админку и внешние сайты. Запустите её вручную по кнопке.',
    loadHealth: 'Запустить health',
    refreshHealth: 'Обновить health',
    kind: 'Тип',
    items: 'Записей',
    pages: 'Страниц',
    latency: 'Задержка',
    note: 'Примечание',
    checkedAt: 'Проверено',
    status: {
      working: 'Работает',
      synced: 'Синхронизирован',
      empty: 'Пусто',
      requires_js: 'Нужен JS',
      error: 'Ошибка',
      pending: 'Ожидание',
      parsed: 'Разобран',
    },
  },
  kz: {
    heading: 'Синхрондау орталығы',
    subheading: 'Реестрлерді, website ETL, аналитиканы және білім базасын бір жерден басқару',
    noAccess: 'Синхрондауды тек әкімші іске қоса алады.',
    back: 'Артқа',
    options: 'Enrichment баптаулары',
    analyticsInfoTitle: 'HH.kz синхрондауы қалай жұмыс істейді',
    analyticsInfoText: 'Егер Болжам модулі алғаш рет ашылса және кестелер бос болса, жүйе демо-тарихты өзі толтырады. Төмендегі HH.kz батырмасы бос жұмыс орындары, жалақы және дағдылар бойынша live-жинауды фондық режимде іске қосады.',
    limit: 'Өңдеу лимиті',
    force: 'last_enriched_at параметрін елемеу',
    actions: {
      sync: 'Sync registry',
      enrich: 'Enrich websites',
      combined: 'Sync + Enrich',
      analytics: 'HH.kz аналитикасын sync',
      graduates: 'Түлектер sync',
      ai: 'Knowledge Sync',
    },
    descriptions: {
      sync: 'Қолжетімді дереккөздерден ЖОО мен колледж тізілімін жаңартып, құрылымдалған деректермен толықтырады.',
      enrich: 'Ресми сайттардан бағдарламалар, бағалар, гранттар және жатақхана деректерін жинайды.',
      combined: 'Алдымен реестрді жаңартады, кейін сайт enrichment іске қосады.',
      analytics: 'Болжам модулін HH.kz-тен live деректермен жаңартады. Демо-жинақ тек алғашқы ашылғанда автоматты түрде жасалады.',
      graduates: 'Түлектер дерегі бойынша бағыттар, мамандықтар және мекемелер тізімін жинайды.',
      ai: 'Кеңесші мен іздеу үшін білім базасын қайта құрады.',
    },
    running: 'Орындалуда...',
    completed: 'Операция аяқталды',
    failed: 'Операция қате аяқталды',
    report: 'Есеп',
    emptyReport: 'Іске қосқаннан кейін толық есеп осында көрінеді.',
    sourceHealth: 'Source health',
    sourceHealthText: 'Қай дереккөз қазір жауап беріп тұрғанын, қайсысы бос екенін және қайсысына JavaScript керек екенін көрсетеді.',
    sourceHealthIdle: 'Дереккөз health тексеруі әдепкіде сөндірілген, себебі админка мен сыртқы сайттарға артық жүктеме түсірмейміз. Оны батырмамен қолмен іске қосыңыз.',
    loadHealth: 'Health іске қосу',
    refreshHealth: 'Health жаңарту',
    kind: 'Түрі',
    items: 'Жазбалар',
    pages: 'Беттер',
    latency: 'Кідіріс',
    note: 'Ескерту',
    checkedAt: 'Тексерілген уақыт',
    status: {
      working: 'Жұмыс істеп тұр',
      synced: 'Синхрондалған',
      empty: 'Бос',
      requires_js: 'JS керек',
      error: 'Қате',
      pending: 'Күту',
      parsed: 'Талданған',
    },
  },
  en: {
    heading: 'Sync center',
    subheading: 'Manage official registries, website ETL, analytics, and the knowledge base in one place',
    noAccess: 'Only administrators can run sync actions.',
    back: 'Back',
    options: 'Enrichment options',
    analyticsInfoTitle: 'How HH.kz sync works',
    analyticsInfoText: 'When Bolzham is opened for the first time and the analytics tables are empty, the app seeds demo history automatically. The HH.kz action below is for live background refresh of vacancies, salaries, and skills.',
    limit: 'Processing limit',
    force: 'Ignore last_enriched_at',
    actions: {
      sync: 'Sync registry',
      enrich: 'Enrich websites',
      combined: 'Sync + Enrich',
      analytics: 'Sync HH.kz analytics',
      graduates: 'Sync graduates',
      ai: 'Knowledge Sync',
    },
    descriptions: {
      sync: 'Refreshes the institutions registry from available sources and adds structured source data.',
      enrich: 'Collects programs, tuition, grants and dormitory data from official websites.',
      combined: 'Runs registry sync first and then website enrichment.',
      analytics: 'Runs a live HH.kz refresh for the Bolzham labor-market module. Demo history is only auto-seeded for the first launch.',
      graduates: 'Collects directions, specialties, and institution lists for the graduate analytics module.',
      ai: 'Rebuilds the knowledge base for the advisor and search.',
    },
    running: 'Running...',
    completed: 'Operation completed',
    failed: 'Operation failed',
    report: 'Report',
    emptyReport: 'A detailed report will appear here after you run an action.',
    sourceHealth: 'Source health',
    sourceHealthText: 'Shows which source is currently healthy, which is empty, and which one requires JavaScript.',
    sourceHealthIdle: 'Source health is disabled by default so the admin page does not immediately load external sources. Run it manually when needed.',
    loadHealth: 'Run health',
    refreshHealth: 'Refresh health',
    kind: 'Kind',
    items: 'Items',
    pages: 'Pages',
    latency: 'Latency',
    note: 'Note',
    checkedAt: 'Checked at',
    status: {
      working: 'Working',
      synced: 'Synced',
      empty: 'Empty',
      requires_js: 'Requires JS',
      error: 'Error',
      pending: 'Pending',
      parsed: 'Parsed',
    },
  },
};

const statusClassName = (status) => ({
  working: 'bg-emerald-50 text-emerald-700',
  synced: 'bg-emerald-50 text-emerald-700',
  empty: 'bg-amber-50 text-amber-700',
  requires_js: 'bg-violet-50 text-violet-700',
  error: 'bg-rose-50 text-rose-700',
  pending: 'bg-slate-100 text-slate-600',
  parsed: 'bg-sky-50 text-sky-700',
}[status] || 'bg-slate-100 text-slate-600');

const AiSyncPage = () => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { t } = usePageTranslations('aiSync', messages);
  const [limit, setLimit] = useState(50);
  const [force, setForce] = useState(false);
  const [report, setReport] = useState(null);
  const [activeAction, setActiveAction] = useState('');
  const [healthRequested, setHealthRequested] = useState(false);

  const healthQuery = useQuery({
    queryKey: ['admin-source-health'],
    queryFn: () => adminAPI.getSourceHealth().then((response) => response.data),
    enabled: false,
    staleTime: 30_000,
  });

  const mutation = useMutation({
    mutationFn: async (action) => {
      setActiveAction(action);
      if (action === 'sync') {
        return adminAPI.syncOfficialData();
      }
      if (action === 'enrich') {
        return adminAPI.enrichOfficialData({ limit, force });
      }
      if (action === 'combined') {
        return adminAPI.syncOfficialData({ include_enrichment: true, enrichment_limit: limit, force_enrichment: force });
      }
      if (action === 'analytics') {
        return adminAPI.syncMarketAnalytics();
      }
      if (action === 'graduates') {
        return adminAPI.syncGraduateAnalytics({ limit });
      }
      return adminAPI.syncAIKnowledge();
    },
    onSuccess: (response) => {
      setReport(response.data);
    },
    onError: (error) => {
      setReport({ error: error.response?.data || error.message || 'Unknown error' });
    },
  });

  if (!isAdmin) {
    return <div className="rounded-3xl border border-amber-200 bg-amber-50 px-6 py-10 text-center text-amber-800">{t('noAccess')}</div>;
  }

  const actions = [
    { key: 'sync', icon: Database, title: t('actions.sync'), description: t('descriptions.sync'), color: 'from-sky-500 to-blue-500' },
    { key: 'enrich', icon: Wrench, title: t('actions.enrich'), description: t('descriptions.enrich'), color: 'from-emerald-500 to-teal-500' },
    { key: 'combined', icon: RefreshCw, title: t('actions.combined'), description: t('descriptions.combined'), color: 'from-violet-500 to-fuchsia-500' },
    { key: 'analytics', icon: BarChart3, title: t('actions.analytics'), description: t('descriptions.analytics'), color: 'from-amber-500 to-orange-500' },
    { key: 'graduates', icon: GraduationCap, title: t('actions.graduates'), description: t('descriptions.graduates'), color: 'from-cyan-500 to-sky-600' },
    { key: 'ai', icon: MessageSquare, title: t('actions.ai'), description: t('descriptions.ai'), color: 'from-slate-800 to-slate-950' },
  ];
  const healthItems = healthQuery.data?.sources || [];
  const handleHealthFetch = () => {
    setHealthRequested(true);
    healthQuery.refetch();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{t('heading')}</h1>
          <p className="mt-2 text-sm text-slate-500">{t('subheading')}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('back')}
        </button>
      </div>

      <Card className="border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">{t('options')}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-[220px_1fr] md:items-center">
          <label className="text-sm font-medium text-slate-700">{t('limit')}</label>
          <input
            type="number"
            min="1"
            max="500"
            value={limit}
            onChange={(event) => setLimit(Number(event.target.value) || 1)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-900"
          />
          <label className="text-sm font-medium text-slate-700">{t('force')}</label>
          <label className="inline-flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <input type="checkbox" checked={force} onChange={(event) => setForce(event.target.checked)} />
            {t('force')}
          </label>
        </div>
      </Card>

      <Card className="border-slate-200 p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('analyticsInfoTitle')}</h2>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500">{t('analyticsInfoText')}</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {actions.map((action) => {
          const running = mutation.isPending && activeAction === action.key;
          return (
            <Card key={action.key} className="overflow-hidden border-slate-200 p-0 shadow-sm">
              <div className={`bg-linear-to-br ${action.color} px-5 py-5 text-white`}>
                <action.icon className={`h-7 w-7 ${running ? 'animate-spin' : ''}`} />
                <div className="mt-4 text-xl font-bold">{action.title}</div>
              </div>
              <div className="p-5">
                <p className="text-sm text-slate-500">{action.description}</p>
                <button
                  type="button"
                  onClick={() => mutation.mutate(action.key)}
                  disabled={mutation.isPending}
                  className="mt-6 w-full rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {running ? t('running') : action.title}
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('sourceHealth')}</h2>
            <p className="mt-2 text-sm text-slate-500">{t('sourceHealthText')}</p>
            {healthQuery.data?.checked_at ? (
              <p className="mt-2 text-xs text-slate-400">
                {t('checkedAt')}: {new Date(healthQuery.data.checked_at).toLocaleString()}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleHealthFetch}
            disabled={healthQuery.isFetching}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <RefreshCw className={`h-4 w-4 ${healthQuery.isFetching ? 'animate-spin' : ''}`} />
            {healthRequested ? t('refreshHealth') : t('loadHealth')}
          </button>
        </div>

        {!healthRequested ? (
          <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-6 text-sm text-slate-500">{t('sourceHealthIdle')}</div>
        ) : healthQuery.isFetching ? (
          <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-6 text-sm text-slate-500">{t('running')}</div>
        ) : healthQuery.error ? (
          <div className="mt-4 rounded-2xl bg-rose-50 px-4 py-6 text-sm text-rose-700">{t('failed')}</div>
        ) : (
          <div className="mt-6 grid gap-3 xl:grid-cols-2">
            {healthItems.map((item) => (
              <div key={`${item.label}-${item.url}`} className="rounded-3xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{item.label}</div>
                    <div className="mt-1 break-all text-xs text-slate-500">{item.url}</div>
                  </div>
                  <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusClassName(item.status)}`}>
                    {t(`status.${item.status}`, item.status)}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-4">
                  <Metric label={t('kind')} value={item.kind} />
                  <Metric label={t('items')} value={item.items_found ?? 0} />
                  <Metric label={t('pages')} value={item.pages_fetched ?? item.detail_pages_fetched ?? 0} />
                  <Metric label={t('latency')} value={item.latency_ms ? `${item.latency_ms} ms` : 'n/a'} />
                </div>

                {item.note || item.error ? (
                  <div className="mt-4 rounded-2xl bg-white px-4 py-3 text-xs leading-6 text-slate-600">
                    <span className="font-semibold text-slate-800">{t('note')}: </span>
                    {item.note || item.error}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">{t('report')}</h2>
          {report?.error ? (
            <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-sm font-medium text-rose-700">
              <AlertTriangle className="h-4 w-4" />
              {t('failed')}
            </div>
          ) : report ? (
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {t('completed')}
            </div>
          ) : null}
        </div>

        {report ? (
          <pre className="mt-4 overflow-x-auto rounded-2xl bg-slate-950 p-4 text-xs text-slate-100">{JSON.stringify(report, null, 2)}</pre>
        ) : (
          <div className="mt-4 rounded-2xl bg-slate-50 px-4 py-6 text-sm text-slate-500">{t('emptyReport')}</div>
        )}
      </Card>
    </div>
  );
};

const Metric = ({ label, value }) => (
  <div className="rounded-2xl bg-white px-3 py-3">
    <div className="text-[11px] uppercase tracking-[0.16em] text-slate-400">{label}</div>
    <div className="mt-2 text-sm font-semibold text-slate-900">{value ?? 'n/a'}</div>
  </div>
);

export default AiSyncPage;
