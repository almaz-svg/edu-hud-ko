import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Bot, ClipboardCheck, Database, ShieldCheck, Sparkles, Star, Users, Wrench } from 'lucide-react';
import { adminAPI } from '../../api/axios';
import { Card } from '../../components/ui/Card';
import { useAuth } from '../../context/AuthContext';
import { usePageTranslations } from '../../utils/usePageTranslations';

const messages = {
  ru: {
    heading: 'Панель управления',
    subheading: 'Ручное обновление данных, ETL, HH.kz аналитики, AI-инструментов и учетных записей платформы',
    role: 'Администратор',
    noAccess: 'Доступ к административным разделам есть только у администратора.',
    actions: 'Основные действия',
    actionCards: {
      sync: { title: 'Sync + Enrich', description: 'Запустить ручное обновление официальных реестров и enrichment сайтов.' },
      ai: { title: 'AI Sync', description: 'Перестроить базу знаний для AI-ассистента.' },
      review: { title: 'Ревью древа талантов', description: 'Проверять пользовательские доказательства по узлам дерева талантов и подтверждать прогресс.' },
      rating: { title: 'AI Рейтинги', description: 'Поручить ИИ проанализировать и выставить рейтинги 10 новым вузам.' },
      catalog: { title: 'Каталог', description: 'Проверить, как новые данные отображаются в общем каталоге.' },
      users: { title: 'Аккаунты', description: 'Создавать и редактировать пользовательские и админские аккаунты.' },
    },
    metrics: { refresh: 'Ручное обновление', etl: 'Источники', ai: 'AI база знаний', catalog: 'Каталог данных', review: 'Модерация роста' },
    buttons: { open: 'Открыть', openCatalog: 'Открыть каталог', openSyncPage: 'Открыть центр синхронизации', loading: 'Идет оценка ИИ...' },
  },
  kz: {
    heading: 'Басқару панелі',
    subheading: 'Платформа үшін деректерді, ETL, HH.kz аналитикасын, AI құралдарын және аккаунттарды қолмен жаңарту',
    role: 'Әкімші',
    noAccess: 'Әкімшілік бөлімдерге тек әкімші кіре алады.',
    actions: 'Негізгі әрекеттер',
    actionCards: {
      sync: { title: 'Sync + Enrich', description: 'Ресми тізімдер мен сайт enrichment жаңартуын қолмен іске қосу.' },
      ai: { title: 'AI Sync', description: 'AI көмекшісі үшін білім базасын қайта құру.' },
      review: { title: 'Таланттар ағашын тексеру', description: 'Таланттар ағашындағы түйіндер бойынша пайдаланушы дәлелдерін қарап, прогресті растау.' },
      rating: { title: 'AI Рейтингтер', description: '10 жаңа университеттерге AI арқылы талдау жасап, рейтингтер беру.' },
      catalog: { title: 'Каталог', description: 'Жаңа деректердің жалпы каталогта қалай көрінетінін тексеру.' },
      users: { title: 'Аккаунттар', description: 'Пайдаланушы және әкімші аккаунттарын құру мен өңдеу.' },
    },
    metrics: { refresh: 'Қолмен жаңарту', etl: 'Дереккөздер', ai: 'AI білім базасы', catalog: 'Деректер каталогы', review: 'Өсу модерациясы' },
    buttons: { open: 'Ашу', openCatalog: 'Каталогты ашу', openSyncPage: 'Синхрондау орталығын ашу', loading: 'AI бағалауда...' },
  },
  en: {
    heading: 'Admin dashboard',
    subheading: 'Manual refresh of registry data, ETL, HH.kz analytics, AI tools, and platform accounts',
    role: 'Administrator',
    noAccess: 'Only administrators can access admin sections.',
    actions: 'Primary actions',
    actionCards: {
      sync: { title: 'Sync + Enrich', description: 'Run manual official registry sync and website enrichment.' },
      ai: { title: 'AI Sync', description: 'Rebuild the knowledge base for the AI assistant.' },
      review: { title: 'Talent Tree Review', description: 'Review user proof submissions for talent-tree nodes and confirm progress.' },
      rating: { title: 'AI Ratings', description: 'Assign AI to analyze and rate 10 new universities.' },
      catalog: { title: 'Catalog', description: 'Check how the new data appears in the main catalog.' },
      users: { title: 'Accounts', description: 'Create and edit user and admin accounts.' },
    },
    metrics: { refresh: 'Manual refresh', etl: 'Sources', ai: 'AI knowledge base', catalog: 'Data catalog', review: 'Growth moderation' },
    buttons: { open: 'Open', openCatalog: 'Open catalog', openSyncPage: 'Open sync center', loading: 'AI is rating...' },
  },
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAdmin, isSuperAdmin } = useAuth();
  const { t } = usePageTranslations('adminDashboard', messages);

  const ratingMutation = useMutation({
    mutationFn: () => adminAPI.calculateAiRatings(), 
    onSuccess: (res) => {
      alert(res.data?.message || 'Рейтинги успешно обновлены!');
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
    onError: () => {
      alert('Произошла ошибка при расчете рейтингов. Проверьте консоль.');
    }
  });

  if (!isAdmin) {
    return <div className="rounded-3xl border border-amber-200 bg-amber-50 px-6 py-10 text-center text-amber-800">{t('noAccess')}</div>;
  }

  const cards = [
    { icon: Database, title: t('actionCards.sync.title'), description: t('actionCards.sync.description'), action: () => navigate('/admin/ai-sync'), color: 'from-cyan-500 to-blue-500' },
    { icon: Bot, title: t('actionCards.ai.title'), description: t('actionCards.ai.description'), action: () => navigate('/admin/ai-sync'), color: 'from-violet-500 to-fuchsia-500' },
    { icon: ClipboardCheck, title: t('actionCards.review.title'), description: t('actionCards.review.description'), action: () => navigate('/admin/talent-tree-review'), color: 'from-emerald-500 to-teal-500' },
    { icon: Star, title: t('actionCards.rating.title'), description: t('actionCards.rating.description'), action: () => ratingMutation.mutate(), color: 'from-amber-500 to-orange-500', isPending: ratingMutation.isPending },
    { icon: BarChart3, title: t('actionCards.catalog.title'), description: t('actionCards.catalog.description'), action: () => navigate('/catalog'), color: 'from-sky-500 to-cyan-500' },
  ];

  if (isSuperAdmin) {
    cards.push({ icon: Users, title: t('actionCards.users.title'), description: t('actionCards.users.description'), action: () => navigate('/admin/users'), color: 'from-rose-500 to-red-500' });
  }

  const metrics = [
    { label: t('metrics.refresh'), value: 'Sync + Enrich', icon: Wrench },
    { label: t('metrics.etl'), value: 'gov.kz + sites + HH.kz', icon: Sparkles },
    { label: t('metrics.ai'), value: 'Vector DB', icon: Bot },
    { label: t('metrics.catalog'), value: 'Live backend', icon: Database },
    { label: t('metrics.review'), value: 'Talent Tree', icon: ClipboardCheck },
  ];

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-linear-to-br from-slate-950 via-slate-900 to-cyan-900 px-6 py-8 text-white shadow-xl shadow-slate-900/20">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur-sm">
              <ShieldCheck className="h-4 w-4" />
              {t('role')}
            </div>
            <h1 className="mt-4 text-4xl font-bold tracking-tight">{t('heading')}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-200">{t('subheading')}</p>
          </div>
          <button type="button" onClick={() => navigate('/admin/ai-sync')} className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100">
            {t('buttons.openSyncPage')}
          </button>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {metrics.map((metric) => (
          <Card key={metric.label} className="border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-500">{metric.label}</div>
                <div className="mt-2 text-xl font-bold text-slate-900">{metric.value}</div>
              </div>
              <div className="rounded-2xl bg-slate-100 p-3 text-slate-700"><metric.icon className="h-5 w-5" /></div>
            </div>
          </Card>
        ))}
      </div>

      <section>
        <h2 className="mb-4 text-xl font-bold text-slate-900">{t('actions')}</h2>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <Card key={card.title} className="overflow-hidden border-slate-200 p-0 shadow-sm">
              <div className={`bg-linear-to-br ${card.color} px-6 py-6 text-white`}>
                <card.icon className="h-8 w-8" />
                <div className="mt-4 text-xl font-bold">{card.title}</div>
              </div>
              <div className="p-6">
                <p className="text-sm text-slate-500">{card.description}</p>
                <button 
                  type="button" 
                  onClick={card.action} 
                  disabled={card.isPending}
                  className="mt-6 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-wait disabled:opacity-50"
                >
                  {card.isPending 
                    ? t('buttons.loading') 
                    : (card.title === t('actionCards.catalog.title') ? t('buttons.openCatalog') : t('buttons.open'))
                  }
                </button>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
};

export default AdminDashboard;
