import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  GraduationCap,
  Languages,
  Menu,
  MessageSquare,
  Search,
  SunMoon,
  TrendingUp,
  X,
} from 'lucide-react';
import { universitiesAPI } from '../api/axios';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import ThemeToggle from '../components/common/ThemeToggle';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { cn } from '../utils/cn';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    brandLead: 'Платформа выбора университетов и карьерной аналитики',
    nav: ['Возможности', 'Маршрут', 'Болжам', 'Старт'],
    buttons: {
      login: 'Войти',
      register: 'Регистрация',
      openPlatform: 'Открыть платформу',
      openAnalytics: 'Открыть Болжам',
      openCatalog: 'Открыть каталог',
      start: 'Начать бесплатно',
    },
    hero: {
      badge: 'Каталог, AI и рынок труда в одном месте',
      title: 'Выбирайте университет и карьерное направление без лишнего шума',
      text: 'EduHub Ecosystem объединяет каталог, AI-инструменты, древо талантов и карьерную аналитику в одном спокойном интерфейсе.',
      points: [
        'Каталог учреждений, карта и сравнение',
        'Цифровой консультант, профгид, древо талантов и валидатор карьеры',
        'Три языка и светлая или темная тема по умолчанию',
      ],
      panelTitle: 'Что уже внутри',
      panel: [
        'Болжам: зарплаты, спрос и навыки по профессиям',
        'Путь от поиска до shortlist и подготовки к резюме',
        'Единый интерфейс для студентов, родителей и админов',
      ],
      hint: 'После входа можно сразу перейти в каталог, аналитику и AI-модули.',
    },
    stats: ['Учреждений', 'Программ', 'Студентов', 'Городов'],
    features: {
      badge: 'Основные модули',
      title: 'Платформа построена вокруг решений, а не вокруг лишних экранов',
      text: 'Сначала вы смотрите данные, потом задаете вопросы, а затем принимаете решение.',
      cards: [
        ['Умный каталог', 'Фильтруйте университеты и колледжи по городу, цене, общежитию и рейтингу.'],
        ['Цифровой консультант', 'Получайте понятные объяснения по программам, поступлению и учебной нагрузке.'],
        ['Профгид', 'Мягкий сценарий профориентации помогает увидеть сильные стороны и интересы.'],
        ['Болжам', 'Новый модуль показывает спрос на профессии, зарплаты и ключевые навыки.'],
      ],
    },
    journey: {
      badge: 'Путь пользователя',
      title: 'Понятный маршрут без информационной перегрузки',
      text: 'Лендинг плавно переводит пользователя от знакомства к действию.',
      steps: [
        ['Сузьте круг', 'Откройте каталог, карту и сравнение, чтобы быстро убрать слабые варианты.'],
        ['Проверьте гипотезы', 'Используйте AI, профгид, древо талантов и валидатор карьеры, чтобы проверить выбранное направление.'],
        ['Сверьтесь с рынком', 'Откройте Болжам и поймите, какие навыки и направления реально востребованы.'],
      ],
    },
    analytics: {
      badge: 'Болжам',
      title: 'Смотрите не только на вуз, но и на рынок труда',
      text: 'Карьерная аналитика помогает сопоставить интерес к специальности с зарплатами, вакансиями и навыками.',
      bullets: [
        'Фильтры по профессии, региону и горизонту',
        'Графики по зарплатам и динамике вакансий',
        'Навыки, которые чаще всего встречаются в объявлениях',
      ],
      previewTitle: 'Что видно на одном экране',
      salaryLabel: 'Медианная зарплата',
      skillsTitle: 'Частые навыки',
    },
    preferences: {
      badge: 'Комфорт по умолчанию',
      title: 'Новый фронт сразу дружелюбен к разным пользователям',
      text: 'Язык берется из браузера, тема из системной настройки, и все можно поменять вручную.',
      cards: [
        ['Три языка', 'Русский, Қазақша и English доступны на новом интерфейсе по умолчанию.'],
        ['Светлая и темная тема', 'Тема определяется автоматически и затем сохраняется между сессиями.'],
        ['Единый стиль', 'Публичный лендинг и внутренние инструменты теперь выглядят как одна система.'],
      ],
    },
    cta: {
      title: 'Начните с понятного первого шага',
      text: 'Осмотритесь на лендинге, затем откройте платформу и соберите маршрут из каталога, AI и Болзама.',
      note: 'Без тяжелого онбординга и без лишних экранов на старте.',
    },
    footer: {
      text: 'EduHub Ecosystem объединяет каталог, AI, древо талантов и карьерную аналитику в одной среде.',
      rights: '© 2026 EduHub Ecosystem. Все права защищены.',
    },
  },
  kz: {
    brandLead: 'Университет таңдау және мансап аналитикасы платформасы',
    nav: ['Мүмкіндіктер', 'Маршрут', 'Болжам', 'Бастау'],
    buttons: {
      login: 'Кіру',
      register: 'Тіркелу',
      openPlatform: 'Платформаны ашу',
      openAnalytics: 'Болжамды ашу',
      openCatalog: 'Каталогты ашу',
      start: 'Тегін бастау',
    },
    hero: {
      badge: 'Каталог, AI және еңбек нарығы бір жерде',
      title: 'Университет пен мансап бағытын артық шуылсыз таңдаңыз',
      text: 'EduHub Ecosystem каталогты, AI құралдарын, таланттар ағашын және мансап аналитикасын бір интерфейсте біріктіреді.',
      points: [
        'Мекемелер каталогы, карта және салыстыру',
        'Цифрлық кеңесші, кәсіп гиді, таланттар ағашы және мансап валидаторы',
        'Үш тіл және әдепкіде жарық не қараңғы тақырып',
      ],
      panelTitle: 'Платформа ішінде не бар',
      panel: [
        'Болжам: мамандықтар бойынша жалақы, сұраныс және дағдылар',
        'Іздеуден shortlist пен түйіндемеге дейінгі маршрут',
        'Студенттерге, ата-аналарға және әкімшілерге бір интерфейс',
      ],
      hint: 'Кіргеннен кейін каталогқа, аналитикаға және AI модульдеріне бірден өтуге болады.',
    },
    stats: ['Мекеме', 'Бағдарлама', 'Студент', 'Қала'],
    features: {
      badge: 'Негізгі модульдер',
      title: 'Платформа артық экрандарға емес, нақты шешімдерге сүйенеді',
      text: 'Алдымен деректерді көресіз, кейін сұрақ қоясыз, содан соң шешім қабылдайсыз.',
      cards: [
        ['Ақылды каталог', 'Университеттер мен колледждерді қала, баға, жатақхана және рейтинг бойынша сүзгіден өткізіңіз.'],
        ['Цифрлық кеңесші', 'Бағдарламалар, түсу және оқу жүктемесі туралы түсінікті жауап алыңыз.'],
        ['Кәсіби гид', 'Жұмсақ бағдарлау сценарийі қызығушылық пен күшті жақтарды көруге көмектеседі.'],
        ['Болжам', 'Жаңа модуль сұранысты, жалақыны және негізгі дағдыларды көрсетеді.'],
      ],
    },
    journey: {
      badge: 'Пайдаланушы жолы',
      title: 'Ақпараттық артық жүктемесіз түсінікті маршрут',
      text: 'Лендинг пайдаланушыны танысудан нақты әрекетке дейін біртіндеп алып келеді.',
      steps: [
        ['Ауқымды тарылтыңыз', 'Каталогты, картаны және салыстыруды ашып, әлсіз нұсқаларды тез алып тастаңыз.'],
        ['Гипотезаларды тексеріңіз', 'AI, кәсіп гиді, таланттар ағашы және мансап валидаторы арқылы бағытты қайта тексеріңіз.'],
        ['Нарықпен салыстырыңыз', 'Болжамды ашып, қай дағдылар мен бағыттардың шын сұраныста екенін түсініңіз.'],
      ],
    },
    analytics: {
      badge: 'Болжам',
      title: 'Тек ЖОО-ға емес, еңбек нарығына да қараңыз',
      text: 'Мансап аналитикасы қызығушылықты жалақымен, бос орындармен және дағдылармен салыстыруға көмектеседі.',
      bullets: [
        'Мамандық, аймақ және уақыт көкжиегі бойынша фильтрлер',
        'Жалақы мен бос орын динамикасының графиктері',
        'Хабарландыруларда жиі кездесетін дағдылар тізімі',
      ],
      previewTitle: 'Бір экранда көрінетіні',
      salaryLabel: 'Медианалық жалақы',
      skillsTitle: 'Жиі кездесетін дағдылар',
    },
    preferences: {
      badge: 'Әдепкідегі ыңғайлылық',
      title: 'Жаңа фронт әртүрлі қолданушыларға бірден ыңғайлы',
      text: 'Тіл браузерден, тақырып жүйелік баптаудан алынады және екеуі де бір батырмамен өзгереді.',
      cards: [
        ['Үш тіл', 'Русский, Қазақша және English жаңа интерфейсте бірден қолжетімді.'],
        ['Жарық және қараңғы тақырып', 'Тақырып автоматты түрде анықталып, кейін сессиялар арасында сақталады.'],
        ['Біртұтас стиль', 'Публичный лендинг пен ішкі құралдар енді бір өнім сияқты көрінеді.'],
      ],
    },
    cta: {
      title: 'Түсінікті алғашқы қадамнан бастаңыз',
      text: 'Алдымен лендингпен танысып, кейін платформаны ашып, каталог, AI және Болжам арқылы маршрутыңызды жинаңыз.',
      note: 'Күрделі онбордингсіз және артық экрандарсыз.',
    },
    footer: {
      text: 'EduHub Ecosystem каталогты, AI, таланттар ағашы мен мансап аналитикасын бір ортаға біріктіреді.',
      rights: '© 2026 EduHub Ecosystem. Барлық құқықтар қорғалған.',
    },
  },
  en: {
    brandLead: 'University choice and career analytics platform',
    nav: ['Features', 'Journey', 'Bolzham', 'Start'],
    buttons: {
      login: 'Log in',
      register: 'Register',
      openPlatform: 'Open platform',
      openAnalytics: 'Open Bolzham',
      openCatalog: 'Open catalog',
      start: 'Start free',
    },
    hero: {
      badge: 'Catalog, AI, and labor-market insight in one place',
      title: 'Choose a university and career direction without the noise',
      text: 'EduHub Ecosystem brings catalog exploration, guided tools, the talent tree, and career analytics into one calm interface.',
      points: [
        'Institution catalog, map, and comparison',
        'Digital advisor, career guide, the talent tree, and Career Validator',
        'Three languages and light or dark theme by default',
      ],
      panelTitle: 'What is already inside',
      panel: [
        'Bolzham: salaries, demand, and skills by profession',
        'A route from search to shortlist and resume prep',
        'One interface for students, families, and admins',
      ],
      hint: 'After sign-in you can jump straight into the catalog, analytics, and AI modules.',
    },
    stats: ['Institutions', 'Programs', 'Students', 'Cities'],
    features: {
      badge: 'Core modules',
      title: 'The platform is built around decisions, not around extra screens',
      text: 'You start with data, then ask questions, and only then move toward a decision.',
      cards: [
        ['Smart catalog', 'Filter universities and colleges by city, tuition, dormitory, and rating.'],
        ['Digital advisor', 'Get plain-language explanations about programs, admission, and workload.'],
        ['Career guide', 'A gentle orientation flow helps reveal strengths and interests.'],
        ['Bolzham', 'The new module shows demand, salary signals, and top skills.'],
      ],
    },
    journey: {
      badge: 'User journey',
      title: 'A clear route without information overload',
      text: 'The landing page moves the user from context to action step by step.',
      steps: [
        ['Narrow the field', 'Open the catalog, map, and comparison tools to remove weak options quickly.'],
        ['Test the hypothesis', 'Use AI, the career guide, the talent tree, and Career Validator to pressure-test the direction.'],
        ['Check the market', 'Open Bolzham to understand which skills and paths are actually in demand.'],
      ],
    },
    analytics: {
      badge: 'Bolzham',
      title: 'Look not only at a university, but also at the labor market',
      text: 'Career analytics helps connect your interest in a field with salary ranges, vacancies, and the skills employers ask for.',
      bullets: [
        'Filters by profession, region, and forecast horizon',
        'Charts for salary ranges and vacancy dynamics',
        'Top skills extracted from job-market signals',
      ],
      previewTitle: 'What one screen can show',
      salaryLabel: 'Median salary',
      skillsTitle: 'Frequent skills',
    },
    preferences: {
      badge: 'Comfort by default',
      title: 'The new frontend is friendly to different users right away',
      text: 'Language follows the browser, theme follows the system setting, and both can still be changed in one click.',
      cards: [
        ['Three languages', 'Русский, Қазақша, and English are available across the new interface by default.'],
        ['Light and dark theme', 'Theme is detected automatically and then persisted between sessions.'],
        ['One visual system', 'The public landing and internal tools now feel like one product.'],
      ],
    },
    cta: {
      title: 'Start with one clear first step',
      text: 'Explore the landing page, then open the platform and build your route with the catalog, AI, and Bolzham.',
      note: 'No heavy onboarding and no noisy first-run experience.',
    },
    footer: {
      text: 'EduHub Ecosystem brings catalog exploration, AI, the talent tree, and career analytics into one workspace.',
      rights: '© 2026 EduHub Ecosystem. All rights reserved.',
    },
  },
};

const StatCard = ({ label, value }) => (
  <Card className="student-hero-panel rounded-[1.75rem] p-5">
    <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{label}</div>
    <div className="mt-3 text-3xl font-bold text-(--text)">{value}</div>
  </Card>
);

const SectionBadge = ({ icon: Icon, children }) => (
  <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
    <Icon className="h-4 w-4 text-sky-600" />
    {children}
  </div>
);

const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { t } = usePageTranslations('landingPage', messages);

  const { data: stats } = useQuery({
    queryKey: ['landing-stats'],
    queryFn: () => universitiesAPI.getStats().then((response) => response.data),
    staleTime: 300_000,
  });

  const platformPath = isAuthenticated ? '/home' : '/register';
  const analyticsPath = isAuthenticated ? '/career-analytics' : '/login';
  const catalogPath = isAuthenticated ? '/catalog' : '/register';
  const navItems = [
    { href: '#features', label: t('nav.0') },
    { href: '#journey', label: t('nav.1') },
    { href: '#analytics', label: t('nav.2') },
    { href: '#start', label: t('nav.3') },
  ];
  const statCards = [
    { label: t('stats.0'), value: stats?.total_universities ? `${stats.total_universities}+` : '200+' },
    { label: t('stats.1'), value: stats?.total_programs ? `${stats.total_programs}+` : '7 000+' },
    { label: t('stats.2'), value: stats?.total_students ? stats.total_students.toLocaleString() : '120 000+' },
    { label: t('stats.3'), value: stats?.total_cities ? `${stats.total_cities}` : '20+' },
  ];
  const featureRoutes = [catalogPath, isAuthenticated ? '/ai-chat' : '/register', isAuthenticated ? '/career-guide' : '/register', analyticsPath];

  return (
    <div className="min-h-screen px-4 py-4 sm:px-6 lg:px-8">
      <header className="app-header sticky top-4 z-30 mx-auto max-w-7xl rounded-[1.75rem] border px-4 py-3 shadow-sm sm:px-5">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="flex min-w-0 items-center gap-3" onClick={() => setIsMenuOpen(false)}>
            <div className="rounded-2xl bg-linear-to-br from-sky-500 to-cyan-500 p-3 text-white shadow-lg shadow-sky-500/20">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-lg font-bold text-(--text)">EduHub Ecosystem</div>
              <div className="truncate text-xs app-text-muted">{t('brandLead')}</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-5 lg:flex">
            {navItems.map((item) => (
              <a key={item.href} href={item.href} className="text-sm font-medium app-text-muted transition hover:text-(--text)">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 sm:flex">
            <ThemeToggle compact />
            <LanguageSwitcher compact />
            <button type="button" onClick={() => navigate('/login')} className="student-button-secondary rounded-2xl px-4 py-3 text-sm font-semibold">
              {t('buttons.login')}
            </button>
            <button type="button" onClick={() => navigate(platformPath)} className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold">
              {isAuthenticated ? t('buttons.openPlatform') : t('buttons.register')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsMenuOpen((value) => !value)}
            className="rounded-2xl border border-(--border) bg-(--surface-solid) p-3 text-(--text-soft) transition hover:bg-(--surface-muted) sm:hidden"
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {isMenuOpen ? (
          <div className="mt-4 space-y-4 rounded-3xl border border-(--border) bg-(--surface-solid) p-4 sm:hidden">
            <div className="grid gap-2">
              {navItems.map((item) => (
                <a key={item.href} href={item.href} onClick={() => setIsMenuOpen(false)} className="rounded-2xl px-4 py-3 text-sm font-medium app-text-muted transition hover:bg-(--surface-muted) hover:text-(--text)">
                  {item.label}
                </a>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle compact />
              <LanguageSwitcher compact />
            </div>
            <div className="grid gap-2">
              <button type="button" onClick={() => navigate('/login')} className="student-button-secondary rounded-2xl px-4 py-3 text-sm font-semibold">
                {t('buttons.login')}
              </button>
              <button type="button" onClick={() => navigate(platformPath)} className="student-button-primary inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold">
                {isAuthenticated ? t('buttons.openPlatform') : t('buttons.register')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <main className="mx-auto mt-6 flex max-w-7xl flex-col gap-8 pb-12">
        <section className="student-hero rounded-4xl px-6 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12">
          <div className="student-soft-grid absolute inset-0 opacity-70" />
          <div className="relative z-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="max-w-3xl">
              <div className="student-hero-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
              <GraduationCap className="h-4 w-4 text-sky-500" />
                {t('hero.badge')}
              </div>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-(--text) sm:text-5xl lg:text-6xl">{t('hero.title')}</h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 app-text-muted sm:text-base">{t('hero.text')}</p>

              <div className="mt-6 space-y-3">
                {t('hero.points', []).map((item) => (
                  <div key={item} className="flex items-start gap-3 text-sm text-(--text-soft)">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" onClick={() => navigate(platformPath)} className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold">
                  {isAuthenticated ? t('buttons.openPlatform') : t('buttons.start')}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => navigate(analyticsPath)} className="student-button-secondary rounded-2xl px-5 py-3 text-sm font-semibold">
                  {t('buttons.openAnalytics')}
                </button>
              </div>
            </div>

            <div className="grid gap-4">
              <Card className="student-cta-card rounded-[1.75rem] p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">{t('hero.panelTitle')}</div>
                    <div className="mt-3 text-2xl font-bold text-(--text)">EduHub Ecosystem</div>
                  </div>
                  <div className="rounded-2xl bg-linear-to-br from-sky-500 to-cyan-500 p-3 text-white shadow-lg shadow-sky-500/25">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  {t('hero.panel', []).map((item) => (
                    <div key={item} className="student-pill rounded-2xl px-4 py-3 text-sm font-medium">{item}</div>
                  ))}
                </div>

                <p className="mt-6 text-sm leading-7 app-text-muted">{t('hero.hint')}</p>
              </Card>

              <div className="grid gap-4 sm:grid-cols-2">
                {[0, 1].map((index) => (
                  <Card key={index} className="rounded-[1.75rem] p-5">
                    <div className="student-icon-badge inline-flex rounded-2xl p-3">
                      {index === 0 ? <Languages className="h-5 w-5" /> : <SunMoon className="h-5 w-5" />}
                    </div>
                    <div className="mt-4 text-lg font-bold text-(--text)">
                      {index === 0 ? 'RU / KZ / EN' : t('preferences.cards.1.0')}
                    </div>
                    <p className="mt-2 text-sm leading-6 app-text-muted">
                      {index === 0 ? t('preferences.cards.0.1') : t('preferences.cards.1.1')}
                    </p>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {statCards.map((item) => <StatCard key={item.label} label={item.label} value={item.value} />)}
        </section>

        <section id="features" className="space-y-5">
          <div className="max-w-3xl">
            <SectionBadge icon={Compass}>{t('features.badge')}</SectionBadge>
            <h2 className="mt-4 text-3xl font-bold text-(--text) sm:text-4xl">{t('features.title')}</h2>
            <p className="mt-3 text-sm leading-7 app-text-muted">{t('features.text')}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {t('features.cards', []).map((card, index) => (
              <Card key={card[0]} className="student-cta-card rounded-[1.75rem] p-0">
                <div className={cn('bg-linear-to-br px-6 py-6 text-white', [
                  'from-sky-500 via-cyan-500 to-blue-500',
                  'from-violet-500 via-fuchsia-500 to-pink-500',
                  'from-emerald-500 via-teal-500 to-cyan-500',
                  'from-amber-500 via-orange-500 to-rose-500',
                ][index])}>
                  <div className="inline-flex rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
                    {index === 0 ? <Search className="h-6 w-6" /> : index === 1 ? <MessageSquare className="h-6 w-6" /> : index === 2 ? <Compass className="h-6 w-6" /> : <TrendingUp className="h-6 w-6" />}
                  </div>
                  <div className="mt-5 text-xl font-bold">{card[0]}</div>
                </div>
                <div className="p-6">
                  <p className="text-sm leading-7 app-text-muted">{card[1]}</p>
                  <button type="button" onClick={() => navigate(featureRoutes[index])} className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-(--accent-strong) px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95">
                    <ArrowRight className="h-4 w-4" />
                    {card[0]}
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <section id="journey" className="space-y-5">
          <div className="max-w-3xl">
            <SectionBadge icon={Compass}>{t('journey.badge')}</SectionBadge>
            <h2 className="mt-4 text-3xl font-bold text-(--text) sm:text-4xl">{t('journey.title')}</h2>
            <p className="mt-3 text-sm leading-7 app-text-muted">{t('journey.text')}</p>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {t('journey.steps', []).map((card, index) => (
              <Card key={card[0]} className="rounded-[1.75rem] p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="student-icon-badge rounded-2xl p-3">
                    {index === 0 ? <Search className="h-5 w-5" /> : index === 1 ? <Compass className="h-5 w-5" /> : <BarChart3 className="h-5 w-5" />}
                  </div>
                  <div className="rounded-full bg-(--surface-muted) px-3 py-1 text-xs font-semibold text-(--text-soft)">0{index + 1}</div>
                </div>
                <h3 className="mt-6 text-xl font-bold text-(--text)">{card[0]}</h3>
                <p className="mt-3 text-sm leading-7 app-text-muted">{card[1]}</p>
              </Card>
            ))}
          </div>
        </section>

        <section id="analytics" className="grid gap-6 lg:grid-cols-[1fr_0.95fr]">
          <Card className="student-cta-card rounded-4xl p-7 sm:p-8">
            <SectionBadge icon={TrendingUp}>{t('analytics.badge')}</SectionBadge>
            <h2 className="mt-5 text-3xl font-bold text-(--text) sm:text-4xl">{t('analytics.title')}</h2>
            <p className="mt-4 text-sm leading-7 app-text-muted">{t('analytics.text')}</p>

            <div className="mt-6 space-y-3">
              {t('analytics.bullets', []).map((item) => (
                <div key={item} className="flex items-start gap-3 text-sm text-(--text-soft)">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={() => navigate(analyticsPath)} className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold">
                {t('buttons.openAnalytics')}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => navigate(catalogPath)} className="student-button-secondary rounded-2xl px-5 py-3 text-sm font-semibold">
                {t('buttons.openCatalog')}
              </button>
            </div>
          </Card>

          <Card className="overflow-hidden rounded-4xl p-0">
            <div className="bg-linear-to-br from-slate-950 via-slate-900 to-cyan-900 px-6 py-6 text-white">
              <div className="inline-flex rounded-2xl bg-white/10 p-3"><BarChart3 className="h-6 w-6" /></div>
              <div className="mt-4 text-2xl font-bold">{t('analytics.previewTitle')}</div>
            </div>
            <div className="space-y-4 p-6">
              {[
                { name: 'Data Analyst', salary: '470 000 ₸', demand: '+18%' },
                { name: 'Backend Developer', salary: '620 000 ₸', demand: '+22%' },
                { name: 'UX Designer', salary: '510 000 ₸', demand: '+15%' },
              ].map((role) => (
                <div key={role.name} className="rounded-3xl border border-(--border) bg-(--surface-muted) px-4 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-(--text)">{role.name}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.16em] app-text-muted">{t('analytics.salaryLabel')}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-(--text)">{role.salary}</div>
                      <div className="mt-1 text-xs font-semibold text-emerald-600">{role.demand}</div>
                    </div>
                  </div>
                </div>
              ))}

              <div className="rounded-3xl border border-(--border) bg-(--surface-solid) px-4 py-5">
                <div className="text-sm font-semibold text-(--text)">{t('analytics.skillsTitle')}</div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {['SQL', 'Python', 'Power BI', 'REST API', 'Figma', 'Communication'].map((skill) => (
                    <span key={skill} className="student-pill rounded-full px-3 py-2 text-xs font-semibold">{skill}</span>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        </section>

        <section className="space-y-5">
          <div className="max-w-3xl">
            <SectionBadge icon={Languages}>{t('preferences.badge')}</SectionBadge>
            <h2 className="mt-4 text-3xl font-bold text-(--text) sm:text-4xl">{t('preferences.title')}</h2>
            <p className="mt-3 text-sm leading-7 app-text-muted">{t('preferences.text')}</p>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {t('preferences.cards', []).map((card, index) => (
              <Card key={card[0]} className="student-cta-card rounded-[1.75rem] p-6">
                <div className="student-icon-badge inline-flex rounded-2xl p-3">
                  {index === 0 ? <Languages className="h-5 w-5" /> : index === 1 ? <SunMoon className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />}
                </div>
                <h3 className="mt-5 text-xl font-bold text-(--text)">{card[0]}</h3>
                <p className="mt-3 text-sm leading-7 app-text-muted">{card[1]}</p>
              </Card>
            ))}
          </div>
        </section>

        <section id="start">
          <Card className="student-hero rounded-4xl p-0">
            <div className="student-soft-grid absolute inset-0 opacity-70" />
            <div className="relative z-10 grid gap-6 px-6 py-8 sm:px-8 sm:py-10 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="max-w-3xl">
                <h2 className="text-3xl font-bold text-(--text) sm:text-4xl">{t('cta.title')}</h2>
                <p className="mt-4 text-sm leading-7 app-text-muted">{t('cta.text')}</p>
                <p className="mt-3 text-sm text-(--text-soft)">{t('cta.note')}</p>
              </div>
              <div className="flex flex-wrap gap-3 lg:justify-end">
                <button type="button" onClick={() => navigate(platformPath)} className="student-button-primary inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold">
                  {isAuthenticated ? t('buttons.openPlatform') : t('buttons.start')}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => navigate('/login')} className="student-button-secondary rounded-2xl px-5 py-3 text-sm font-semibold">
                  {t('buttons.login')}
                </button>
              </div>
            </div>
          </Card>
        </section>
      </main>

      <footer className="mx-auto max-w-7xl border-t border-(--border) px-2 pb-4 pt-6 sm:px-0">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-(--text)">EduHub Ecosystem</div>
            <p className="mt-1 text-sm app-text-muted">{t('footer.text')}</p>
          </div>
          <div className="text-sm app-text-muted">{t('footer.rights')}</div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
