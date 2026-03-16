import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Bot,
  ClipboardCheck,
  Compass,
  Heart,
  MapPin,
  Search,
  Sparkles,
  Star,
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
    heading: 'Спокойно выберите свой следующий шаг в образовании',
    subheading: 'EduHub помогает школьникам, абитуриентам и родителям исследовать вузы и колледжи без хаоса: сравнивать варианты, сохранять сильные находки и получать понятные AI-подсказки.',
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
      featuredTools: 'Поддержка выбора',
      map: 'Карта учреждений',
    },
    quickStartLead: 'EduHub помогает двигаться от первого интереса к осознанному выбору без лишней тревоги.',
    quickStart: {
      catalog: 'Исследовать каталог',
      catalogText: 'Отберите города, стоимость, общежитие и рейтинг в одном месте.',
      favorites: 'Собрать избранное',
      favoritesText: 'Сохраняйте варианты, к которым хотите вернуться позже.',
      compare: 'Сравнить варианты',
      compareText: 'Увидьте различия по рейтингам, программам и стоимости.',
      assistant: 'Задать вопрос AI',
      assistantText: 'Получите объяснение простым языком без перегруза цифрами.',
    },
    tools: {
      assistant: {
        title: 'AI ассистент',
        description: 'Помогает быстро разобраться в программах, общежитиях, траекториях поступления и учебной нагрузке.',
      },
      guide: {
        title: 'Профгид',
        description: 'Мягкий сценарий профориентации, который помогает понять сильные стороны и интересы.',
      },
      validator: {
        title: 'Career Validator',
        description: 'Практический модуль для проверки резюме и подготовки к интервью без ощущения экзамена.',
      },
    },
    mapTitle: 'Посмотрите географию возможностей',
    mapText: 'Карта помогает быстро увидеть, где сосредоточены сильные университеты и колледжи, а затем перейти в каталог и сузить выбор.',
    // mapLead: 'Карта вынесена в отдельный полноширинный блок, чтобы на больших экранах география возможностей читалась как самостоятельный инструмент, а не как вложенная карточка.',
    mapSteps: [
      'Найдите интересные города и кластеры программ',
      'Откройте каталог и сохраните сильные варианты',
      'Перейдите к сравнению и уточните решение',
    ],
    toolsLead: 'Сначала исследуйте данные, затем задавайте вопросы и только потом переходите к решению.',
  },
  kz: {
    heroBadge: 'Тірі деректер және мекемелер картасы',
    heading: 'Білімдегі келесі қадамыңызды сабырмен таңдаңыз',
    subheading: 'EduHub мектеп оқушыларына, талапкерлерге және ата-аналарға ЖОО мен колледждерді ретсіздіксіз зерттеуге көмектеседі: нұсқаларды салыстыруға, мықты таңдауларды сақтауға және түсінікті AI кеңесін алуға мүмкіндік береді.',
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
      featuredTools: 'Таңдауды қолдау',
      map: 'Мекемелер картасы',
    },
    quickStartLead: 'EduHub алғашқы қызығушылықтан саналы таңдауға дейін артық уайымсыз жетуге көмектеседі.',
    quickStart: {
      catalog: 'Каталогты зерттеу',
      catalogText: 'Қала, баға, жатақхана және рейтинг бойынша сүзгілерді бір жерден қолданыңыз.',
      favorites: 'Таңдаулыларды жинау',
      favoritesText: 'Кейін қайта қарағыңыз келетін нұсқаларды сақтаңыз.',
      compare: 'Нұсқаларды салыстыру',
      compareText: 'Рейтинг, бағдарлама және баға бойынша айырмашылықтарды көріңіз.',
      assistant: 'AI-ға сұрақ қою',
      assistantText: 'Артық жүктемесіз, қарапайым тілмен түсіндірме алыңыз.',
    },
    tools: {
      assistant: {
        title: 'AI көмекші',
        description: 'Бағдарламалар, жатақхана, түсу жолдары және оқу жүктемесі бойынша тез түсінуге көмектеседі.',
      },
      guide: {
        title: 'Кәсіп гиді',
        description: 'Қызығушылық пен күшті жақтарды түсінуге көмектесетін жұмсақ профориентация сценарийі.',
      },
      validator: {
        title: 'Career Validator',
        description: 'Резюмені тексеруге және interview-ге дайындалуға арналған практикалық модуль.',
      },
    },
    mapTitle: 'Мүмкіндіктер географиясын қараңыз',
    mapText: 'Карта мықты университеттер мен колледждер шоғырланған қалаларды тез көруге, кейін каталогқа өтіп таңдауды нақтылауға көмектеседі.',
    mapLead: 'Карта үлкен экрандарда мүмкіндіктер географиясы анық көрінуі үшін жеке толық енді блокқа шығарылды.',
    mapSteps: [
      'Қызықты қалалар мен бағдарлама кластерлерін табыңыз',
      'Каталогқа өтіп, мықты нұсқаларды сақтаңыз',
      'Салыстыруға өтіп, шешімді нақтылаңыз',
    ],
    toolsLead: 'Әуелі деректерді зерттеп, кейін сұрақ қойып, содан соң ғана шешімге көшіңіз.',
  },
  en: {
    heroBadge: 'Live data and institutions map',
    heading: 'Choose your next step in education with more clarity',
    subheading: 'EduHub helps students, applicants, and parents explore universities and colleges without chaos: compare options, save strong candidates, and get clear AI guidance.',
    openCatalog: 'Open catalog',
    openAssistant: 'Talk to AI',
    stats: {
      institutions: 'Institutions',
      programs: 'Programs',
      students: 'Students',
      cities: 'Cities',
    },
    sections: {
      quickStart: 'Where to begin',
      featuredTools: 'Decision support',
      map: 'Institutions map',
    },
    quickStartLead: 'EduHub helps you move from first curiosity to a more confident decision without extra anxiety.',
    quickStart: {
      catalog: 'Browse the catalog',
      catalogText: 'Filter by city, tuition, dormitory, and rating in one place.',
      favorites: 'Build your shortlist',
      favoritesText: 'Save options you want to revisit later.',
      compare: 'Compare options',
      compareText: 'See differences in ratings, programs, and pricing quickly.',
      assistant: 'Ask AI',
      assistantText: 'Get plain-language guidance without drowning in numbers.',
    },
    tools: {
      assistant: {
        title: 'AI assistant',
        description: 'Explains programs, dormitories, admission routes, and workload in a simple format.',
      },
      guide: {
        title: 'Career Guide',
        description: 'A gentle guidance flow that helps reveal strengths, interests, and possible directions.',
      },
      validator: {
        title: 'Career Validator',
        description: 'A practical module for resume review and interview prep without the feeling of an exam.',
      },
    },
    mapTitle: 'Explore the geography of opportunities',
    mapText: 'Use the map to see where strong universities and colleges are concentrated, then jump into the catalog and narrow your options.',
    mapLead: 'The map now lives in a dedicated full-width block so it reads like a primary exploration tool rather than a nested side card.',
    mapSteps: [
      'Find interesting cities and program clusters',
      'Open the catalog and save strong options',
      'Move to comparison and refine the final choice',
    ],
    toolsLead: 'First explore the data, then ask questions, and only after that move toward a decision.',
  },
};

const MetricCard = ({ icon, label, value }) => {
  const Icon = icon;

  return (
    <div className="student-hero-panel rounded-3xl p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">{label}</div>
          <div className="mt-3 text-2xl font-bold text-[color:var(--text)] sm:text-3xl">{value}</div>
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
      <div className="mt-5 text-lg font-semibold text-[color:var(--text)]">{title}</div>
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
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[color:var(--accent-strong)] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95"
        >
          <ArrowRight className="h-4 w-4" />
          {title}
        </button>
      </div>
    </Card>
  );
};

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
    { label: t('stats.programs'), value: stats?.total_programs || 0, icon: Sparkles },
    { label: t('stats.students'), value: stats?.total_students ? stats.total_students.toLocaleString() : '0', icon: Users },
    { label: t('stats.cities'), value: stats?.total_cities || 0, icon: MapPin },
  ];

  const quickStart = [
    {
      title: t('quickStart.catalog'),
      description: t('quickStart.catalogText'),
      icon: Search,
      action: () => navigate('/catalog'),
      tone: 'bg-gradient-to-br from-sky-500 to-cyan-500',
    },
    {
      title: t('quickStart.favorites'),
      description: t('quickStart.favoritesText'),
      icon: Heart,
      action: () => navigate('/favorites'),
      tone: 'bg-gradient-to-br from-rose-500 to-pink-500',
    },
    {
      title: t('quickStart.compare'),
      description: t('quickStart.compareText'),
      icon: Star,
      action: () => navigate('/compare'),
      tone: 'bg-gradient-to-br from-amber-500 to-orange-500',
    },
    {
      title: t('quickStart.assistant'),
      description: t('quickStart.assistantText'),
      icon: Bot,
      action: () => navigate('/ai-chat'),
      tone: 'bg-gradient-to-br from-violet-500 to-fuchsia-500',
    },
  ];

  const tools = [
    {
      icon: Bot,
      title: t('tools.assistant.title'),
      description: t('tools.assistant.description'),
      path: '/ai-chat',
      gradient: 'bg-gradient-to-br from-sky-500 via-cyan-500 to-teal-500',
    },
    {
      icon: Compass,
      title: t('tools.guide.title'),
      description: t('tools.guide.description'),
      path: '/career-guide',
      gradient: 'bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500',
    },
    {
      icon: ClipboardCheck,
      title: t('tools.validator.title'),
      description: t('tools.validator.description'),
      path: '/career-validator',
      gradient: 'bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500',
    },
  ];

  return (
    <div className="space-y-8">
      <section className="student-hero rounded-[2rem] px-6 py-8 sm:px-8 sm:py-10 lg:px-10">
        <div className="student-soft-grid absolute inset-0 opacity-70" />
        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.2fr_0.9fr]">
          <div className="max-w-3xl">
            <div className="student-hero-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
              <Sparkles className="h-4 w-4 text-sky-500" />
              {t('heroBadge')}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[color:var(--text)] sm:text-5xl">{t('heading')}</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 app-text-muted sm:text-base">{t('subheading')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/catalog')}
                className="inline-flex items-center gap-2 rounded-2xl bg-[color:var(--accent-strong)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95"
              >
                {t('openCatalog')}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/ai-chat')}
                className="inline-flex items-center gap-2 rounded-2xl border border-[color:var(--border)] bg-white/70 px-5 py-3 text-sm font-semibold text-[color:var(--text-soft)] transition hover:bg-white"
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
          <h2 className="text-2xl font-bold text-[color:var(--text)]">{t('sections.quickStart')}</h2>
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
            <h2 className="mt-4 text-3xl font-bold text-[color:var(--text)]">{t('mapTitle')}</h2>
            <p className="mt-3 text-sm leading-7 app-text-muted">{t('mapText')}</p>
            <p className="mt-3 text-sm leading-7 app-text-muted">{t('mapLead')}</p>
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
          <h2 className="text-2xl font-bold text-[color:var(--text)]">{t('sections.featuredTools')}</h2>
          <p className="mt-2 text-sm app-text-muted">{t('toolsLead')}</p>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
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
