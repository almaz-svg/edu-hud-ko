import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Bot, ClipboardCheck, Compass, Heart, MapPin, Sparkles, Star, Users } from 'lucide-react';
import { universitiesAPI } from '../api/axios';
import KazakhstanInstitutionsMap from '../components/home/KazakhstanInstitutionsMap';
import { Card } from '../components/ui/Card';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    heroBadge: 'Живые данные и карта учреждений',
    heading: 'Платформа аналитики вузов и колледжей Казахстана',
    subheading: 'Каталог, избранное, сравнение, AI-помощник, профгид и интерактивная карта всех учреждений в одной системе.',
    openCatalog: 'Открыть каталог',
    openAssistant: 'Открыть AI чат',
    stats: { institutions: 'Учреждений', programs: 'Программ', students: 'Студентов', cities: 'Городов' },
    sections: { quickStart: 'Быстрый старт', featuredTools: 'Ключевые инструменты', map: 'Карта Казахстана' },
    quickStart: { catalog: 'Изучить каталог', favorites: 'Открыть избранное', compare: 'Сравнить учреждения', assistant: 'Задать вопрос AI' },
    tools: {
      assistant: { title: 'AI ассистент', description: 'Ответы по вузам, программам, общежитиям и маршрутам выбора.' },
      guide: { title: 'Профгид', description: 'Адаптивный сценарий профориентации на основе ваших ответов.' },
      validator: { title: 'Career Validator', description: 'Проверка резюме и интервью с учетом роли и навыков.' },
    },
  },
  kz: {
    heroBadge: 'Тірі деректер және мекемелер картасы',
    heading: 'Қазақстан ЖОО мен колледж аналитикасы платформасы',
    subheading: 'Каталог, таңдаулылар, салыстыру, AI көмекші, кәсіп гиді және барлық мекемелердің интерактивті картасы бір жүйеде.',
    openCatalog: 'Каталогты ашу',
    openAssistant: 'AI чатты ашу',
    stats: { institutions: 'Мекеме', programs: 'Бағдарлама', students: 'Студент', cities: 'Қала' },
    sections: { quickStart: 'Жылдам бастау', featuredTools: 'Негізгі құралдар', map: 'Қазақстан картасы' },
    quickStart: { catalog: 'Каталогты зерттеу', favorites: 'Таңдаулыларды ашу', compare: 'Мекемелерді салыстыру', assistant: 'AI-ға сұрақ қою' },
    tools: {
      assistant: { title: 'AI көмекші', description: 'ЖОО, бағдарламалар, жатақхана және таңдау траекториясы бойынша жауаптар.' },
      guide: { title: 'Кәсіп гиді', description: 'Жауаптарыңызға сүйенген бейімделетін бағдар.' },
      validator: { title: 'Career Validator', description: 'Рөл мен дағдыларға сай резюме тексеруі және interview.' },
    },
  },
  en: {
    heroBadge: 'Live data and institutions map',
    heading: 'Kazakhstan universities and colleges analytics platform',
    subheading: 'Catalog, favorites, comparison, AI assistant, career guidance, and an interactive map of all institutions in one system.',
    openCatalog: 'Open catalog',
    openAssistant: 'Open AI chat',
    stats: { institutions: 'Institutions', programs: 'Programs', students: 'Students', cities: 'Cities' },
    sections: { quickStart: 'Quick start', featuredTools: 'Featured tools', map: 'Kazakhstan map' },
    quickStart: { catalog: 'Browse catalog', favorites: 'Open favorites', compare: 'Compare institutions', assistant: 'Ask AI' },
    tools: {
      assistant: { title: 'AI assistant', description: 'Answers about institutions, programs, dormitories, and selection paths.' },
      guide: { title: 'Career Guide', description: 'Adaptive guidance based on your answers and context.' },
      validator: { title: 'Career Validator', description: 'Resume validation and interview flow adjusted to role and skills.' },
    },
  },
};

const Home = () => {
  const navigate = useNavigate();
  const { t } = usePageTranslations('homePage', messages);

  const { data: stats } = useQuery({ queryKey: ['stats'], queryFn: () => universitiesAPI.getStats().then((res) => res.data) });
  const { data: mapData } = useQuery({ queryKey: ['institutions-map'], queryFn: () => universitiesAPI.getMapData().then((res) => res.data) });

  const metricCards = [
    { label: t('stats.institutions'), value: stats?.total_universities || 0, icon: BookOpen },
    { label: t('stats.programs'), value: stats?.total_programs || 0, icon: Sparkles },
    { label: t('stats.students'), value: stats?.total_students ? stats.total_students.toLocaleString() : '0', icon: Users },
    { label: t('stats.cities'), value: stats?.total_cities || 0, icon: MapPin },
  ];

  const quickStart = [
    { title: t('quickStart.catalog'), icon: BookOpen, action: () => navigate('/catalog') },
    { title: t('quickStart.favorites'), icon: Heart, action: () => navigate('/favorites') },
    { title: t('quickStart.compare'), icon: Star, action: () => navigate('/compare') },
    { title: t('quickStart.assistant'), icon: Bot, action: () => navigate('/ai-chat') },
  ];

  const tools = [
    { icon: Bot, title: t('tools.assistant.title'), description: t('tools.assistant.description'), path: '/ai-chat', color: 'from-sky-500 to-cyan-500' },
    { icon: Compass, title: t('tools.guide.title'), description: t('tools.guide.description'), path: '/career-guide', color: 'from-violet-500 to-fuchsia-500' },
    { icon: ClipboardCheck, title: t('tools.validator.title'), description: t('tools.validator.description'), path: '/career-validator', color: 'from-emerald-500 to-teal-500' },
  ];

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-linear-to-br from-slate-950 via-slate-900 to-cyan-900 px-6 py-8 text-white shadow-xl shadow-slate-900/20">
        <div className="max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur-sm">
            <Sparkles className="h-4 w-4" />
            {t('heroBadge')}
          </div>
          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">{t('heading')}</h1>
          <p className="mt-4 max-w-3xl text-sm text-slate-200 sm:text-base">{t('subheading')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={() => navigate('/catalog')} className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100">
              {t('openCatalog')}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => navigate('/ai-chat')} className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15">
              {t('openAssistant')}
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metricCards.map((metric) => (
          <Card key={metric.label} className="border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-500">{metric.label}</div>
                <div className="mt-2 text-2xl font-bold text-slate-900">{metric.value}</div>
              </div>
              <div className="rounded-2xl bg-slate-100 p-3 text-slate-700"><metric.icon className="h-5 w-5" /></div>
            </div>
          </Card>
        ))}
      </div>

      <section>
        <h2 className="mb-4 text-xl font-bold text-slate-900">{t('sections.quickStart')}</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {quickStart.map((item) => (
            <button key={item.title} type="button" onClick={item.action} className="rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="inline-flex rounded-2xl bg-slate-100 p-3 text-slate-700"><item.icon className="h-5 w-5" /></div>
              <div className="mt-4 text-base font-semibold text-slate-900">{item.title}</div>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold text-slate-900">{t('sections.map')}</h2>
        <KazakhstanInstitutionsMap mapData={mapData} />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold text-slate-900">{t('sections.featuredTools')}</h2>
        <div className="grid gap-6 lg:grid-cols-3">
          {tools.map((tool) => (
            <Card key={tool.title} className="overflow-hidden border-slate-200 p-0 shadow-sm">
              <div className={`bg-gradient-to-br ${tool.color} px-6 py-6 text-white`}>
                <tool.icon className="h-8 w-8" />
                <div className="mt-4 text-xl font-bold">{tool.title}</div>
              </div>
              <div className="p-6">
                <p className="text-sm text-slate-500">{tool.description}</p>
                <button type="button" onClick={() => navigate(tool.path)} className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
                  <ArrowRight className="h-4 w-4" />
                  {tool.title}
                </button>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;
