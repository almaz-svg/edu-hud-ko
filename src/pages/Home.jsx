import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Compass,
  GraduationCap,
  Heart,
  MapPin,
  MessageSquare,
  Search,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import { universitiesAPI } from '../api/axios';
import KazakhstanInstitutionsMap from '../components/home/KazakhstanInstitutionsMap';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    heroBadge: 'Живые данные и карта учреждений',
    heading: 'Выбирайте следующий шаг в образовании спокойнее и точнее',
    subheading: 'EduHub Ecosystem помогает исследовать университеты и колледжи, сравнивать варианты, сохранять сильные находки и использовать AI-инструменты без информационного хаоса.',
    openCatalog: 'Открыть каталог',
    openAssistant: 'Поговорить с AI',
    stats: {
      institutions: 'Учреждений',
      programs: 'Программ',
      students: 'Студентов',
      cities: 'Городов',
    },
    sections: {
      quickStart: 'С чего начать',
      featuredTools: 'Инструменты выбора',
      map: 'Карта учреждений',
    },
    quickStartLead: 'Маршрут можно собрать постепенно: от первого интереса к осознанному выбору.',
    quickStart: {
      catalog: 'Изучить каталог',
      catalogText: 'Фильтруйте учреждения по городу, стоимости, общежитию и рейтингу.',
      favorites: 'Собрать избранное',
      favoritesText: 'Сохраняйте сильные варианты и возвращайтесь к ним позже.',
      compare: 'Сравнить варианты',
      compareText: 'Смотрите различия по программам, цене и общему профилю.',
      assistant: 'Спросить консультанта',
      assistantText: 'Получайте объяснения простым языком и без перегруза.',
    },
    tools: {
      assistant: {
        title: 'AI ассистент',
        description: 'Помогает быстро разобраться в программах, общежитиях, поступлении и учебной нагрузке.',
      },
      guide: {
        title: 'Профгид',
        description: 'Мягкий сценарий профориентации, который помогает увидеть сильные стороны и интересы.',
      },
      analytics: {
        title: 'Болжам',
        description: 'Новая аналитика рынка труда с зарплатами, спросом и навыками по профессиям.',
      },
      validator: {
        title: 'Валидатор карьеры',
        description: 'Практический модуль для подготовки к резюме и интервью без ощущения экзамена.',
      },
    },
    mapTitle: 'Посмотрите географию возможностей',
    mapText: 'Карта помогает быстро понять, где сосредоточены сильные университеты и колледжи, а потом сузить выбор уже в каталоге.',
    mapSteps: [
      'Найдите интересные города и кластеры программ',
      'Сохраните сильные варианты в избранное',
      'Перейдите к сравнению и уточните решение',
    ],
    toolsLead: 'Сначала смотрите данные, затем задавайте вопросы, и только после этого принимайте решение.',
  },
  kz: {
    heroBadge: 'Тірі деректер және мекемелер картасы',
    heading: 'Білімдегі келесі қадамды сабырмен әрі нақты таңдаңыз',
    subheading: 'EduHub Ecosystem университеттер мен колледждерді зерттеуге, нұсқаларды салыстыруға, мықты таңдауларды сақтауға және AI-құралдарды түсінікті қолдануға көмектеседі.',
    openCatalog: 'Каталогты ашу',
    openAssistant: 'AI-мен сөйлесу',
    stats: {
      institutions: 'Мекеме',
      programs: 'Бағдарлама',
      students: 'Студент',
      cities: 'Қала',
    },
    sections: {
      quickStart: 'Неден бастауға болады',
      featuredTools: 'Таңдау құралдары',
      map: 'Мекемелер картасы',
    },
    quickStartLead: 'Маршрутты кезең-кезеңімен құруға болады: алғашқы қызығушылықтан саналы таңдауға дейін.',
    quickStart: {
      catalog: 'Каталогты зерттеу',
      catalogText: 'Қала, баға, жатақхана және рейтинг бойынша сүзгілерді қолданыңыз.',
      favorites: 'Таңдаулыларды жинау',
      favoritesText: 'Мықты нұсқаларды сақтап, кейін қайта оралыңыз.',
      compare: 'Нұсқаларды салыстыру',
      compareText: 'Бағдарлама, баға және жалпы профиль бойынша айырмашылықты көріңіз.',
      assistant: 'Кеңесшіге сұрақ қою',
      assistantText: 'Қарапайым тілмен түсіндірме алыңыз.',
    },
    tools: {
      assistant: {
        title: 'Цифрлық кеңесші',
        description: 'Бағдарламалар, жатақхана, түсу және оқу жүктемесі бойынша тез түсінуге көмектеседі.',
      },
      guide: {
        title: 'Кәсіп гиді',
        description: 'Қызығушылық пен күшті жақтарды ашуға көмектесетін жұмсақ бағыттау сценарийі.',
      },
      analytics: {
        title: 'Болжам',
        description: 'Мамандықтар бойынша жалақы, сұраныс және дағдылар аналитикасы.',
      },
      validator: {
        title: 'Мансап валидаторы',
        description: 'Резюме мен интервьюге дайындалуға арналған практикалық модуль.',
      },
    },
    mapTitle: 'Мүмкіндіктер географиясын қараңыз',
    mapText: 'Карта мықты университеттер мен колледждер шоғырланған қалаларды тез көруге, кейін каталогта таңдауды нақтылауға көмектеседі.',
    mapSteps: [
      'Қызықты қалалар мен бағдарлама кластерлерін табыңыз',
      'Мықты нұсқаларды таңдаулыларға сақтаңыз',
      'Салыстыруға өтіп, шешімді нақтылаңыз',
    ],
    toolsLead: 'Алдымен деректерді зерттеңіз, кейін сұрақ қойыңыз, содан соң ғана шешімге келіңіз.',
  },
  en: {
    heroBadge: 'Live data and institutions map',
    heading: 'Choose your next step in education with more clarity',
    subheading: 'EduHub Ecosystem helps you explore universities and colleges, compare options, save strong candidates, and use guided tools without information overload.',
    openCatalog: 'Open catalog',
    openAssistant: 'Open advisor',
    stats: {
      institutions: 'Institutions',
      programs: 'Programs',
      students: 'Students',
      cities: 'Cities',
    },
    sections: {
      quickStart: 'Where to begin',
      featuredTools: 'Decision tools',
      map: 'Institutions map',
    },
    quickStartLead: 'Build your route step by step, from first curiosity to a confident decision.',
    quickStart: {
      catalog: 'Browse the catalog',
      catalogText: 'Filter institutions by city, tuition, dormitory, and rating.',
      favorites: 'Build a shortlist',
      favoritesText: 'Save strong options and return to them later.',
      compare: 'Compare options',
      compareText: 'See differences in programs, pricing, and profile quickly.',
      assistant: 'Ask the advisor',
      assistantText: 'Get clear explanations without drowning in details.',
    },
    tools: {
      assistant: {
        title: 'Digital advisor',
        description: 'Explains programs, dormitories, admission paths, and workload in a simple format.',
      },
      guide: {
        title: 'Career Guide',
        description: 'A gentle guidance flow that helps reveal strengths and interests.',
      },
      analytics: {
        title: 'Bolzham',
        description: 'New labor-market analytics with salaries, demand, and top skills by profession.',
      },
      validator: {
        title: 'Career Validator',
        description: 'A practical module for resume and interview preparation without the exam feeling.',
      },
    },
    mapTitle: 'Explore the geography of opportunities',
    mapText: 'Use the map to see where strong institutions are concentrated, then move into the catalog and narrow your selection.',
    mapSteps: [
      'Find interesting cities and program clusters',
      'Save strong options to favorites',
      'Move to comparison and refine the final choice',
    ],
    toolsLead: 'Explore the data first, ask questions second, and only then move toward a decision.',
  },
};

const MetricCard = ({ icon, label, value }) => {
  const Icon = icon;

  return (
    <div className="student-hero-panel rounded-3xl p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-(--muted)">{label}</div>
          <div className="mt-3 text-2xl font-bold text-(--text) sm:text-3xl">{value}</div>
        </div>
        <div className="rounded-2xl bg-white/75 p-3 text-sky-700 shadow-sm">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
};

const QuickStartCard = ({ icon, title, description, onClick, tone }) => {
  const Icon = icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className="student-cta-card group flex h-full flex-col rounded-[1.75rem] p-5 text-left transition duration-300 hover:-translate-y-1 hover:shadow-hover"
    >
      <div className={cn('inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-lg', tone)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="mt-5 text-lg font-semibold text-(--text)">{title}</div>
      <p className="mt-2 flex-1 text-sm leading-6 app-text-muted">{description}</p>
      <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-sky-700">
        <span>{title}</span>
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
      </div>
    </button>
  );
};

const ToolCard = ({ icon, title, description, onClick, gradient }) => {
  const Icon = icon;

  return (
    <Card className="overflow-hidden p-0">
      <div className={cn('px-6 py-6 text-white', gradient)}>
        <div className="inline-flex rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
          <Icon className="h-6 w-6" />
        </div>
        <div className="mt-5 text-xl font-bold">{title}</div>
      </div>
      <div className="p-6">
        <p className="text-sm leading-6 app-text-muted">{description}</p>
        <button
          type="button"
          onClick={onClick}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-(--accent-strong) px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95"
        >
          <ArrowRight className="h-4 w-4" />
          {title}
        </button>
      </div>
    </Card>
  );
};

const FALLBACK_STUDENTS_TOTAL = '152 000+';

const Home = () => {
  const navigate = useNavigate();
  const { t } = usePageTranslations('homePage', messages);

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: () => universitiesAPI.getStats().then((res) => res.data),
  });

  const { data: mapData } = useQuery({
    queryKey: ['institutions-map'],
    queryFn: () => universitiesAPI.getMapData().then((res) => res.data),
  });

  const metricCards = [
    { label: t('stats.institutions'), value: stats?.total_universities || 0, icon: BookOpen },
    { label: t('stats.programs'), value: stats?.total_programs || 0, icon: GraduationCap },
    { label: t('stats.students'), value: stats?.total_students ? stats.total_students.toLocaleString() : FALLBACK_STUDENTS_TOTAL, icon: Users },
    { label: t('stats.cities'), value: stats?.total_cities || 0, icon: MapPin },
  ];

  const quickStart = [
    {
      title: t('quickStart.catalog'),
      description: t('quickStart.catalogText'),
      icon: Search,
      action: () => navigate('/catalog'),
      tone: 'bg-linear-to-br from-sky-500 to-cyan-500',
    },
    {
      title: t('quickStart.favorites'),
      description: t('quickStart.favoritesText'),
      icon: Heart,
      action: () => navigate('/favorites'),
      tone: 'bg-linear-to-br from-rose-500 to-pink-500',
    },
    {
      title: t('quickStart.compare'),
      description: t('quickStart.compareText'),
      icon: Star,
      action: () => navigate('/compare'),
      tone: 'bg-linear-to-br from-amber-500 to-orange-500',
    },
    {
      title: t('quickStart.assistant'),
      description: t('quickStart.assistantText'),
      icon: MessageSquare,
      action: () => navigate('/ai-chat'),
      tone: 'bg-linear-to-br from-violet-500 to-fuchsia-500',
    },
  ];

  const tools = [
    {
      icon: MessageSquare,
      title: t('tools.assistant.title'),
      description: t('tools.assistant.description'),
      path: '/ai-chat',
      gradient: 'bg-linear-to-br from-sky-500 via-cyan-500 to-teal-500',
    },
    {
      icon: Compass,
      title: t('tools.guide.title'),
      description: t('tools.guide.description'),
      path: '/career-guide',
      gradient: 'bg-linear-to-br from-violet-500 via-fuchsia-500 to-pink-500',
    },
    {
      icon: TrendingUp,
      title: t('tools.analytics.title'),
      description: t('tools.analytics.description'),
      path: '/career-analytics',
      gradient: 'bg-linear-to-br from-amber-500 via-orange-500 to-rose-500',
    },
    {
      icon: ClipboardCheck,
      title: t('tools.validator.title'),
      description: t('tools.validator.description'),
      path: '/career-validator',
      gradient: 'bg-linear-to-br from-emerald-500 via-teal-500 to-cyan-500',
    },
  ];

  return (
    <div className="space-y-8">
      <section className="student-hero rounded-4xl px-6 py-8 sm:px-8 sm:py-10 lg:px-10">
        <div className="student-soft-grid absolute inset-0 opacity-70" />
        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.2fr_0.9fr]">
          <div className="max-w-3xl">
            <div className="student-hero-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
              <GraduationCap className="h-4 w-4 text-sky-500" />
              {t('heroBadge')}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-(--text) sm:text-5xl">{t('heading')}</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 app-text-muted sm:text-base">{t('subheading')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/catalog')}
                className="inline-flex items-center gap-2 rounded-2xl bg-(--accent-strong) px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95"
              >
                {t('openCatalog')}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/ai-chat')}
                className="inline-flex items-center gap-2 rounded-2xl border border-(--border) bg-white/70 px-5 py-3 text-sm font-semibold text-(--text-soft) transition hover:bg-white"
              >
                {t('openAssistant')}
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {metricCards.map((metric) => (
              <MetricCard key={metric.label} icon={metric.icon} label={metric.label} value={metric.value} />
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-(--text)">{t('sections.quickStart')}</h2>
          <p className="mt-2 text-sm app-text-muted">{t('quickStartLead')}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {quickStart.map((item) => (
            <QuickStartCard
              key={item.title}
              icon={item.icon}
              title={item.title}
              description={item.description}
              onClick={item.action}
              tone={item.tone}
            />
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
              <MapPin className="h-4 w-4 text-sky-600" />
              {t('sections.map')}
            </div>
            <h2 className="mt-4 text-3xl font-bold text-(--text)">{t('mapTitle')}</h2>
            <p className="mt-3 text-sm leading-7 app-text-muted">{t('mapText')}</p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/catalog')}
            className="student-button-primary inline-flex items-center gap-2 self-start rounded-2xl px-5 py-3 text-sm font-semibold"
          >
            {t('openCatalog')}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <Card className="overflow-hidden p-0">
          <div className="p-4 sm:p-5 lg:p-6">
            <KazakhstanInstitutionsMap mapData={mapData} />
          </div>
        </Card>

        <div className="grid gap-3 lg:grid-cols-3">
          {t('mapSteps', []).map((step, index) => (
            <div key={step} className="student-pill rounded-2xl px-4 py-4 text-sm font-medium">
              {index + 1}. {step}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-(--text)">{t('sections.featuredTools')}</h2>
          <p className="mt-2 text-sm app-text-muted">{t('toolsLead')}</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {tools.map((tool) => (
            <ToolCard
              key={tool.title}
              icon={tool.icon}
              title={tool.title}
              description={tool.description}
              gradient={tool.gradient}
              onClick={() => navigate(tool.path)}
            />
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;
