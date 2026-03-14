import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Bot, Database, RefreshCw, Sparkles, ArrowLeft, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { adminAPI } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { usePageTranslations } from '../../utils/usePageTranslations';

const messages = {
  ru: {
    heading: 'Центр синхронизации',
    subheading: 'Управление реестрами, website ETL и AI knowledge base в одном месте',
    noAccess: 'Только администратор может запускать синхронизацию.',
    back: 'Назад',
    options: 'Параметры enrichment',
    limit: 'Лимит учреждений',
    force: 'Игнорировать last_enriched_at',
    actions: {
      sync: 'Sync registry',
      enrich: 'Enrich websites',
      combined: 'Sync + Enrich',
      ai: 'AI Sync',
    },
    descriptions: {
      sync: 'Обновляет официальный реестр вузов и колледжей из gov.kz.',
      enrich: 'Собирает программы, стоимость, гранты и общежития с официальных сайтов.',
      combined: 'Сначала обновляет реестр, затем запускает enrichment сайтов.',
      ai: 'Пересобирает AI knowledge base для ассистента.',
    },
    running: 'Выполняется...',
    completed: 'Операция завершена',
    failed: 'Операция завершилась с ошибкой',
    report: 'Отчет',
    emptyReport: 'После запуска здесь появится подробный отчет.',
  },
  kz: {
    heading: 'Синхрондау орталығы',
    subheading: 'Реестрлерді, website ETL және AI knowledge base бір жерден басқару',
    noAccess: 'Синхрондауды тек әкімші іске қоса алады.',
    back: 'Артқа',
    options: 'Enrichment баптаулары',
    limit: 'Мекеме лимиті',
    force: 'last_enriched_at параметрін елемеу',
    actions: {
      sync: 'Sync registry',
      enrich: 'Enrich websites',
      combined: 'Sync + Enrich',
      ai: 'AI Sync',
    },
    descriptions: {
      sync: 'gov.kz сайтынан ЖОО мен колледждердің ресми тізілімін жаңартады.',
      enrich: 'Ресми сайттардан бағдарламалар, бағалар, гранттар және жатақхана деректерін жинайды.',
      combined: 'Алдымен реестрді жаңартады, кейін сайт enrichment іске қосады.',
      ai: 'AI көмекшісі үшін knowledge base қайта құрады.',
    },
    running: 'Орындалуда...',
    completed: 'Операция аяқталды',
    failed: 'Операция қате аяқталды',
    report: 'Есеп',
    emptyReport: 'Іске қосқаннан кейін толық есеп осында көрінеді.',
  },
  en: {
    heading: 'Sync center',
    subheading: 'Manage official registries, website ETL and the AI knowledge base in one place',
    noAccess: 'Only administrators can run sync actions.',
    back: 'Back',
    options: 'Enrichment options',
    limit: 'Institution limit',
    force: 'Ignore last_enriched_at',
    actions: {
      sync: 'Sync registry',
      enrich: 'Enrich websites',
      combined: 'Sync + Enrich',
      ai: 'AI Sync',
    },
    descriptions: {
      sync: 'Refreshes the official universities and colleges registry from gov.kz.',
      enrich: 'Collects programs, tuition, grants and dormitory data from official websites.',
      combined: 'Runs registry sync first and then website enrichment.',
      ai: 'Rebuilds the AI assistant knowledge base.',
    },
    running: 'Running...',
    completed: 'Operation completed',
    failed: 'Operation failed',
    report: 'Report',
    emptyReport: 'A detailed report will appear here after you run an action.',
  },
};

const AiSyncPage = () => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { t } = usePageTranslations('aiSync', messages);
  const [limit, setLimit] = useState(50);
  const [force, setForce] = useState(false);
  const [report, setReport] = useState(null);
  const [activeAction, setActiveAction] = useState('');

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
    { key: 'enrich', icon: Sparkles, title: t('actions.enrich'), description: t('descriptions.enrich'), color: 'from-emerald-500 to-teal-500' },
    { key: 'combined', icon: RefreshCw, title: t('actions.combined'), description: t('descriptions.combined'), color: 'from-violet-500 to-fuchsia-500' },
    { key: 'ai', icon: Bot, title: t('actions.ai'), description: t('descriptions.ai'), color: 'from-slate-800 to-slate-950' },
  ];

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

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {actions.map((action) => {
          const running = mutation.isPending && activeAction === action.key;
          return (
            <Card key={action.key} className="overflow-hidden border-slate-200 p-0 shadow-sm">
              <div className={`bg-gradient-to-br ${action.color} px-5 py-5 text-white`}>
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

export default AiSyncPage;
