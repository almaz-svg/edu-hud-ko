import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import {
  Search,
  Star,
  Bot,
  GitCompare,
  Heart,
  ArrowRight,
  GraduationCap,
  Menu,
  X,
  Sparkles,
  CheckCircle,
  TrendingUp,
  MapPin,
  Check,
} from 'lucide-react';
import { useLanguage } from '../context/useLanguage';
import { usePageTranslations } from '../utils/usePageTranslations';
import { cn } from '../utils/cn';

/* ─── Design tokens ─────────────────────────────────────────────────────── */
const C = {
  bg: '#0B132B',
  card: '#111827',
  blue: '#1E3A8A',
  gold: '#D4AF37',
  goldDark: '#B8942A',
  text: '#F8FAFC',
  muted: '#94A3B8',
};

/* ─── Translations ───────────────────────────────────────────────────────── */
const messages = {
  ru: {
    navFeatures: 'Возможности',
    navUniversities: 'Университеты',
    navAI: 'ИИ',
    navCompare: 'Сравнение',
    logIn: 'Войти',
    register: 'Регистрация',

    badge: 'ПОИСК УНИВЕРСИТЕТОВ НА ОСНОВЕ ИИ',
    tagline: 'НАЙДИ СВОЁ БУДУЩЕЕ',
    heroDesc:
      'Исследуйте 200+ университетов и колледжей по всему Казахстану. Получайте персональные ИИ-рекомендации, сравнивайте учреждения и уверенно планируйте академическое будущее.',
    searchPlaceholder: 'Поиск университетов, программ...',
    searchBtn: 'Найти',
    filterAll: 'Все',
    getStarted: 'Начать бесплатно',
    alreadyLogIn: 'Войти',

    statUniversities: 'Университетов',
    statPrograms: 'Программ',
    statStudents: 'Студентов',
    statCities: 'Городов',

    topUnisTitle: 'Лучшие университеты',
    topUnisSubtitle: 'Ведущие учреждения Казахстана',
    viewAll: 'Смотреть все',

    featuresEverything: 'ВСЁ, ЧТО НУЖНО',
    featuresTitle: 'Мощные возможности',
    featuresDesc: 'Все инструменты для правильного выбора университета — на одной платформе.',

    featCatalogTitle: 'Умный каталог',
    featCatalogDesc: 'Фильтруйте 200+ университетов по городу, цене, общежитию и рейтингу.',
    featAITitle: 'Рекомендации ИИ',
    featAIDesc: 'Получайте персональные подборки на основе продвинутых алгоритмов ИИ.',
    featCompareTitle: 'Сравнение бок о бок',
    featCompareDesc: 'Сравнивайте университеты по рейтингу, программам, ценам и многому другому.',
    featFavTitle: 'Избранное',
    featFavDesc: 'Сохраняйте и возвращайтесь к своему списку учреждений в любое время.',
    featCareerTitle: 'Карьерный гид',
    featCareerDesc: 'Откройте свои сильные стороны и найдите подходящий академический путь.',
    featLiveTitle: 'Актуальные данные',
    featLiveDesc: 'Свежая информация о приёме, стоимости и наличии мест.',

    aiBadge: 'РЕКОМЕНДАЦИИ ИИ',
    aiTitle: 'Умные подборки,\nтолько для вас',
    aiDesc:
      'Наш ИИ анализирует ваши предпочтения и цели, чтобы предложить наиболее релевантные университеты и программы — экономя часы исследований.',
    aiPoint1: 'Персональный рейтинг университетов',
    aiPoint2: 'Оценка соответствия программы вашим интересам',
    aiPoint3: 'Прогноз вероятности поступления',
    aiGetRec: 'Получить рекомендации',

    aiPanelHello: 'Привет,',
    aiPanelFound: 'Мы нашли',
    aiPanelMatches: 'идеальных совпадения для вас',
    aiPanelBtn: 'Получить рекомендации',

    compareBadge: 'СРАВНЕНИЕ БОК О БОК',
    compareTitle: 'Принимайте\nосознанное решение',
    compareDesc:
      'Сравнивайте университеты по ключевым критериям — рейтинги, стоимость, общежитие и программы — в одном понятном представлении.',
    comparePoint1: 'Сравнение до 3 университетов одновременно',
    comparePoint2: 'Цены, рейтинги и условия бок о бок',
    comparePoint3: 'Сохраните сравнение на потом',
    compareBtn: 'Попробовать сравнение',

    tableRating: 'Рейтинг',
    tablePrice: 'Цена',
    tableDormitory: 'Общежитие',

    ctaTitle: 'Начните свой путь сегодня',
    ctaDesc:
      'Тысячи студентов нашли идеальный университет с EduHub. Бесплатно, без кредитной карты.',
    ctaAlready: 'Уже есть аккаунт',

    footerRights: '© 2026 University EduHub. Все права защищены.',
  },

  kz: {
    navFeatures: 'Мүмкіндіктер',
    navUniversities: 'Университеттер',
    navAI: 'ЖИ',
    navCompare: 'Салыстыру',
    logIn: 'Кіру',
    register: 'Тіркелу',

    badge: 'ЖИ НЕГІЗІНДЕГІ УНИВЕРСИТЕТ ІЗДЕУ',
    tagline: 'БОЛАШАҒЫҢДЫ ТАП',
    heroDesc:
      'Қазақстан бойынша 200+ университет пен колледжді зерттеңіз. ЖИ-дің жеке ұсыныстарын алыңыз, оқу орындарын салыстырыңыз және академиялық болашағыңызды сеніммен жоспарлаңыз.',
    searchPlaceholder: 'Университеттер, бағдарламалар...',
    searchBtn: 'Іздеу',
    filterAll: 'Барлығы',
    getStarted: 'Тегін бастау',
    alreadyLogIn: 'Кіру',

    statUniversities: 'Университет',
    statPrograms: 'Бағдарлама',
    statStudents: 'Студент',
    statCities: 'Қала',

    topUnisTitle: 'Үздік университеттер',
    topUnisSubtitle: 'Қазақстанның жетекші оқу орындары',
    viewAll: 'Барлығын қарау',

    featuresEverything: 'ҚАЖЕТ НӘРСЕНІҢ БАРЛЫҒЫ',
    featuresTitle: 'Қуатты мүмкіндіктер',
    featuresDesc:
      'Университет таңдауда дұрыс шешім қабылдауға қажет барлық құралдар — бір платформада.',

    featCatalogTitle: 'Ақылды каталог',
    featCatalogDesc:
      '200+ университетті қала, баға, жатақхана және рейтинг бойынша бір жерде сүзгілеңіз.',
    featAITitle: 'ЖИ ұсыныстары',
    featAIDesc: 'Жетілдірілген ЖИ алгоритмдері негізінде жеке университет іріктемесін алыңыз.',
    featCompareTitle: 'Бірге салыстыру',
    featCompareDesc:
      'Университеттерді рейтинг, бағдарлама, баға және тағы басқа бойынша салыстырыңыз.',
    featFavTitle: 'Таңдаулылар',
    featFavDesc: 'Таңдаулы оқу орындарыңызды кез келген уақытта сақтаңыз және қайта қараңыз.',
    featCareerTitle: 'Мансап нұсқаушысы',
    featCareerDesc: 'Күшті жақтарыңызды ашыңыз және тиімді академиялық жол табыңыз.',
    featLiveTitle: 'Тірі деректер',
    featLiveDesc: 'Қабылдау, баға және орын бойынша әрқашан өзекті ақпарат.',

    aiBadge: 'ЖИ ҰСЫНЫСТАРЫ',
    aiTitle: 'Ақылды іріктеме,\nтек сіз үшін',
    aiDesc:
      'ЖИ сіздің қалауларыңыз бен мақсаттарыңызды талдап, ең өзекті университеттер мен бағдарламаларды ұсынады — зерттеуге сағаттарыңызды үнемдейді.',
    aiPoint1: 'Жеке университет рейтингі',
    aiPoint2: 'Бағдарламаның қызығушылықтарыңызға сәйкестік балы',
    aiPoint3: 'Қабылдану ықтималдығының болжамы',
    aiGetRec: 'Ұсыныс алу',

    aiPanelHello: 'Сәлем,',
    aiPanelFound: 'Сіз үшін',
    aiPanelMatches: 'мінсіз нұсқа табылды',
    aiPanelBtn: 'Ұсыныс алу',

    compareBadge: 'БІР ҚАРАУДА САЛЫСТЫРУ',
    compareTitle: 'Саналы шешім\nқабылдаңыз',
    compareDesc:
      'Университеттерді негізгі критерийлер бойынша салыстырыңыз — рейтинг, баға, жатақхана және бағдарламалар — бір анық көріністе.',
    comparePoint1: 'Бір уақытта 3 университетке дейін салыстыру',
    comparePoint2: 'Баға, рейтинг және жағдайлар бірге',
    comparePoint3: 'Салыстыруды кейінге сақтаңыз',
    compareBtn: 'Салыстыруды байқап көру',

    tableRating: 'Рейтинг',
    tablePrice: 'Баға',
    tableDormitory: 'Жатақхана',

    ctaTitle: 'Бүгін жолыңызды бастаңыз',
    ctaDesc:
      'Мыңдаған студент EduHub арқылы өз идеал университетін тапты. Тегін, несие картасы қажет емес.',
    ctaAlready: 'Аккаунтым бар',

    footerRights: '© 2026 University EduHub. Барлық құқықтар қорғалған.',
  },

  en: {
    navFeatures: 'Features',
    navUniversities: 'Universities',
    navAI: 'AI',
    navCompare: 'Compare',
    logIn: 'Log In',
    register: 'Register',

    badge: 'AI-POWERED UNIVERSITY SEARCH',
    tagline: 'FIND YOUR FUTURE',
    heroDesc:
      'Explore 200+ universities and colleges across Kazakhstan. Get AI-powered recommendations, compare institutions, and plan your academic future with confidence.',
    searchPlaceholder: 'Search universities, programs...',
    searchBtn: 'Search',
    filterAll: 'All',
    getStarted: 'Get Started Free',
    alreadyLogIn: 'Log In',

    statUniversities: 'Universities',
    statPrograms: 'Programs',
    statStudents: 'Students',
    statCities: 'Cities',

    topUnisTitle: 'Top Universities',
    topUnisSubtitle: "Kazakhstan's leading institutions",
    viewAll: 'View all',

    featuresEverything: 'EVERYTHING YOU NEED',
    featuresTitle: 'Powerful Features',
    featuresDesc: 'All the tools you need to make the right university choice — in one platform.',

    featCatalogTitle: 'Smart Catalog',
    featCatalogDesc: 'Filter 200+ universities by city, price, dormitory, and rating in one place.',
    featAITitle: 'AI Recommendations',
    featAIDesc: 'Get personalized university matches powered by advanced AI algorithms.',
    featCompareTitle: 'Side-by-Side Compare',
    featCompareDesc: 'Compare universities across ratings, programs, pricing, and more at a glance.',
    featFavTitle: 'My Favorites',
    featFavDesc: 'Save and revisit your shortlisted universities whenever you need.',
    featCareerTitle: 'Career Guide',
    featCareerDesc: 'Discover your strengths and find the right academic path forward.',
    featLiveTitle: 'Live Data',
    featLiveDesc: 'Always up-to-date information on admissions, tuition, and availability.',

    aiBadge: 'AI RECOMMENDATIONS',
    aiTitle: 'Smart Matches,\nJust for You',
    aiDesc:
      'Our AI analyzes your preferences, academic interests, and goals to surface the most relevant universities and programs — saving you hours of research.',
    aiPoint1: 'Personalized university ranking',
    aiPoint2: 'Program fit score based on your interests',
    aiPoint3: 'Admission probability insights',
    aiGetRec: 'Get Recommendations',

    aiPanelHello: 'Hello,',
    aiPanelFound: 'We found',
    aiPanelMatches: 'perfect matches for you',
    aiPanelBtn: 'Get Recommendations',

    compareBadge: 'COMPARE SIDE BY SIDE',
    compareTitle: 'Make an Informed\nDecision',
    compareDesc:
      'Compare universities across key criteria — ratings, tuition, dormitory availability, and programs — all in a single, clear view.',
    comparePoint1: 'Compare up to 3 universities at once',
    comparePoint2: 'See pricing, ratings and facilities side by side',
    comparePoint3: 'Save your comparison for later',
    compareBtn: 'Try Comparison',

    tableRating: 'Rating',
    tablePrice: 'Price',
    tableDormitory: 'Dormitory',

    ctaTitle: 'Start Your Journey Today',
    ctaDesc:
      'Join thousands of students who found their perfect university with EduHub. Free to use, no credit card required.',
    ctaAlready: 'Already have an account',

    footerRights: '© 2026 University EduHub. All rights reserved.',
  },
};

/* ─── Static data ───────────────────────────────────────────────────────── */
const UNIVERSITIES = [
  {
    id: 1,
    name: 'Satbayev University',
    city: 'Almaty',
    rating: 4.6,
    image:
      'https://images.pexels.com/photos/31085764/pexels-photo-31085764.jpeg?auto=compress&cs=tinysrgb&w=600',
  },
  {
    id: 2,
    name: 'KazNU',
    city: 'Almaty',
    rating: 4.8,
    image:
      'https://images.pexels.com/photos/7406300/pexels-photo-7406300.jpeg?auto=compress&cs=tinysrgb&w=600',
  },
  {
    id: 3,
    name: 'KIMEP',
    city: 'Almaty',
    rating: 4.7,
    image:
      'https://images.pexels.com/photos/449094/pexels-photo-449094.jpeg?auto=compress&cs=tinysrgb&w=600',
  },
  {
    id: 4,
    name: 'AlmaU',
    city: 'Astana',
    rating: 4.4,
    image:
      'https://images.pexels.com/photos/27706770/pexels-photo-27706770.jpeg?auto=compress&cs=tinysrgb&w=600',
  },
];

const AI_MATCHES = [
  { num: 1, label: 'IT', progress: 85 },
  { num: 3, label: 'Business', progress: 60 },
  { num: 4, label: 'Data Science', progress: 35 },
];

/* ─── Small reusable components ─────────────────────────────────────────── */

const useCounter = (target, inView) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let current = 0;
    const step = target / 80;
    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [target, inView]);
  return count;
};

const StatItem = ({ value, suffix, label, inView }) => {
  const count = useCounter(value, inView);
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-4xl font-bold" style={{ color: C.gold }}>
        {count}{suffix}
      </span>
      <span className="text-sm" style={{ color: C.muted }}>{label}</span>
    </div>
  );
};

const StarRating = ({ rating }) => (
  <div className="flex items-center gap-1">
    <Star className="h-3.5 w-3.5 fill-current" style={{ color: C.gold }} />
    <span className="text-sm font-semibold" style={{ color: C.gold }}>{rating}</span>
  </div>
);

const UniCard = ({ university }) => (
  <motion.div
    whileHover={{ y: -5, scale: 1.02 }}
    transition={{ duration: 0.2 }}
    className="relative overflow-hidden rounded-2xl cursor-pointer group"
  >
    <img
      src={university.image}
      alt={university.name}
      className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-110"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B] via-[#0B132B]/60 to-transparent" />
    <div className="absolute bottom-0 left-0 right-0 p-4">
      <div className="font-bold text-white">{university.name}</div>
      <div className="mt-1"><StarRating rating={university.rating} /></div>
    </div>
    <div
      className="absolute top-3 right-3 rounded-full px-2.5 py-1 text-xs font-medium flex items-center gap-1"
      style={{ background: 'rgba(30,58,138,0.85)', color: C.text, backdropFilter: 'blur(8px)' }}
    >
      <MapPin className="h-3 w-3" />
      {university.city}
    </div>
  </motion.div>
);

const FeatureCard = ({ icon: Icon, title, description, accent }) => {
  const isGold = accent === 'gold';
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="rounded-2xl border p-6"
      style={{
        background: 'rgba(17,24,39,0.75)',
        borderColor: isGold ? 'rgba(212,175,55,0.25)' : 'rgba(30,58,138,0.35)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <div
        className="inline-flex h-12 w-12 items-center justify-center rounded-xl"
        style={{
          background: isGold
            ? 'linear-gradient(135deg,rgba(212,175,55,0.18),rgba(212,175,55,0.04))'
            : 'linear-gradient(135deg,rgba(30,58,138,0.4),rgba(30,58,138,0.08))',
          border: `1px solid ${isGold ? 'rgba(212,175,55,0.3)' : 'rgba(30,58,138,0.5)'}`,
        }}
      >
        <Icon className="h-5 w-5" style={{ color: isGold ? C.gold : '#60A5FA' }} />
      </div>
      <h3 className="mt-4 text-base font-bold" style={{ color: C.text }}>{title}</h3>
      <p className="mt-2 text-sm leading-6" style={{ color: C.muted }}>{description}</p>
    </motion.div>
  );
};

/* ─── Dark language switcher ─────────────────────────────────────────────── */
const DarkLangSwitcher = () => {
  const { language, setLanguage, languageOptions } = useLanguage();
  return (
    <div
      className="inline-flex items-center gap-1 rounded-xl p-1"
      style={{ background: 'rgba(30,58,138,0.25)', border: '1px solid rgba(30,58,138,0.4)' }}
    >
      {languageOptions.map((opt) => {
        const active = opt.code === language;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLanguage(opt.code)}
            title={opt.label}
            aria-label={opt.label}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition"
            style={
              active
                ? { background: C.gold, color: '#0B132B' }
                : { color: C.muted }
            }
          >
            {opt.shortLabel}
            {active && <Check className="h-3 w-3" />}
          </button>
        );
      })}
    </div>
  );
};

/* ─── Navbar ────────────────────────────────────────────────────────────── */
const Navbar = ({ t }) => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { label: t('navFeatures'), href: '#features' },
    { label: t('navUniversities'), href: '#universities' },
    { label: t('navAI'), href: '#ai' },
    { label: t('navCompare'), href: '#compare' },
  ];

  return (
    <>
      <header
        className="fixed inset-x-0 top-0 z-50 px-4 transition-all duration-300"
        style={{
          background: scrolled ? 'rgba(11,19,43,0.96)' : 'transparent',
          backdropFilter: scrolled ? 'blur(20px)' : 'none',
          borderBottom: scrolled ? '1px solid rgba(30,58,138,0.28)' : 'none',
        }}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between">
          {/* Logo */}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-3"
            aria-label="University EduHub"
          >
            <div
              className="rounded-xl p-2 shadow-lg"
              style={{ background: 'linear-gradient(135deg, #1E3A8A, #3B82F6)' }}
            >
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <div className="text-left">
              <div className="text-base font-bold leading-none text-white">
                UNIVERSITY <span style={{ color: C.gold }}>EDUHUB</span>
              </div>
              <div className="mt-0.5 text-[9px] font-semibold tracking-[0.25em]" style={{ color: C.muted }}>
                {t('tagline')}
              </div>
            </div>
          </button>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-7 md:flex">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium transition hover:opacity-100"
                style={{ color: C.muted }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right: lang switcher + auth buttons */}
          <div className="hidden items-center gap-3 md:flex">
            <DarkLangSwitcher />
            <button
              onClick={() => navigate('/login')}
              className="rounded-xl px-4 py-2 text-sm font-semibold transition hover:bg-white/5"
              style={{ border: '1px solid rgba(248,250,252,0.18)', color: C.text }}
            >
              {t('logIn')}
            </button>
            <button
              onClick={() => navigate('/register')}
              className="rounded-xl px-4 py-2 text-sm font-bold shadow-lg transition hover:opacity-90"
              style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldDark})`, color: '#0B132B' }}
            >
              {t('register')}
            </button>
          </div>

          {/* Hamburger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="rounded-xl p-2 transition md:hidden"
            style={{ background: 'rgba(30,58,138,0.2)', color: C.text }}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed inset-x-0 top-16 z-40 px-4 pb-4 md:hidden"
          style={{ background: 'rgba(11,19,43,0.98)', backdropFilter: 'blur(20px)' }}
        >
          <nav className="flex flex-col gap-1 pt-4">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-xl px-4 py-3 text-sm font-medium"
                style={{ color: C.text }}
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </a>
            ))}

            {/* Language switcher mobile */}
            <div className="mt-3 flex justify-center border-t pt-4" style={{ borderColor: 'rgba(30,58,138,0.3)' }}>
              <DarkLangSwitcher />
            </div>

            <div className="mt-3 flex flex-col gap-2">
              <button
                onClick={() => { navigate('/login'); setMobileOpen(false); }}
                className="w-full rounded-xl py-3 text-sm font-semibold"
                style={{ border: '1px solid rgba(248,250,252,0.18)', color: C.text }}
              >
                {t('logIn')}
              </button>
              <button
                onClick={() => { navigate('/register'); setMobileOpen(false); }}
                className="w-full rounded-xl py-3 text-sm font-bold"
                style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldDark})`, color: '#0B132B' }}
              >
                {t('register')}
              </button>
            </div>
          </nav>
        </motion.div>
      )}
    </>
  );
};

/* ─── Main page ─────────────────────────────────────────────────────────── */
const LandingPage = () => {
  const navigate = useNavigate();
  const { t } = usePageTranslations('landingPage', messages);
  const [activeFilter, setActiveFilter] = useState('all');

  const statsRef = useRef(null);
  const statsInView = useInView(statsRef, { once: true, margin: '-60px' });

  const STATS = [
    { value: 200, suffix: '+', label: t('statUniversities') },
    { value: 1500, suffix: '+', label: t('statPrograms') },
    { value: 500, suffix: 'K+', label: t('statStudents') },
    { value: 20, suffix: '+', label: t('statCities') },
  ];

  const FILTERS = [
    { key: 'all', label: t('filterAll') },
    { key: 'almaty', label: 'Almaty' },
    { key: 'astana', label: 'Astana' },
    { key: 'it', label: 'IT' },
    { key: 'business', label: 'Business' },
    { key: 'science', label: 'Science' },
  ];

  const FEATURES = [
    { icon: Search, title: t('featCatalogTitle'), description: t('featCatalogDesc'), accent: 'blue' },
    { icon: Bot, title: t('featAITitle'), description: t('featAIDesc'), accent: 'gold' },
    { icon: GitCompare, title: t('featCompareTitle'), description: t('featCompareDesc'), accent: 'blue' },
    { icon: Heart, title: t('featFavTitle'), description: t('featFavDesc'), accent: 'gold' },
    { icon: TrendingUp, title: t('featCareerTitle'), description: t('featCareerDesc'), accent: 'blue' },
    { icon: Sparkles, title: t('featLiveTitle'), description: t('featLiveDesc'), accent: 'gold' },
  ];

  const COMPARISON_ROWS = [
    { label: t('tableRating'), values: ['★ 4.6', '★ 4.8', '★ 4.7'] },
    { label: t('tablePrice'), values: ['1.2M', '1.5M', '3.0M'] },
    { label: t('tableDormitory'), values: ['✓', '✓', '✗'] },
  ];

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ background: C.bg, color: C.text }}>
      <Navbar t={t} />

      {/* ══════════════════════════════════════════════════════════════ HERO */}
      <section className="relative flex min-h-screen flex-col justify-center pt-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-40 right-0 h-[700px] w-[700px] rounded-full opacity-20"
            style={{ background: 'radial-gradient(circle, #1E3A8A 0%, transparent 65%)' }}
          />
          <div
            className="absolute -bottom-20 -left-40 h-[500px] w-[500px] rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, #D4AF37 0%, transparent 65%)' }}
          />
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: 'radial-gradient(rgba(30,58,138,0.9) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          />
          <svg
            className="absolute bottom-0 left-0 w-full"
            viewBox="0 0 1440 90"
            preserveAspectRatio="none"
            style={{ height: 90 }}
            aria-hidden="true"
          >
            <path d="M0,60 C360,110 720,10 1080,60 C1260,86 1380,30 1440,55 L1440,90 L0,90Z" fill="rgba(30,58,138,0.07)" />
            <path d="M0,75 C400,25 850,95 1200,45 C1330,22 1400,75 1440,75 L1440,90 L0,90Z" fill="rgba(212,175,55,0.04)" />
          </svg>
        </div>

        <div className="relative mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">

            {/* Left */}
            <div>
              <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <div
                  className="mb-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold tracking-wider"
                  style={{ background: 'rgba(212,175,55,0.10)', border: '1px solid rgba(212,175,55,0.28)', color: C.gold }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {t('badge')}
                </div>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.08 }}
                className="text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl"
              >
                <span className="text-white">UNIVERSITY</span>
                <br />
                <span style={{ color: C.gold }}>EDUHUB</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.18 }}
                className="mt-3 text-sm font-semibold tracking-[0.32em]"
                style={{ color: C.muted }}
              >
                {t('tagline')}
              </motion.p>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.26 }}
                className="mt-6 max-w-lg text-base leading-7"
                style={{ color: C.muted }}
              >
                {t('heroDesc')}
              </motion.p>

              {/* Search bar */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.34 }}
                className="mt-8 flex items-center gap-3 rounded-2xl px-4 py-3 cursor-pointer"
                style={{
                  background: 'rgba(17,24,39,0.88)',
                  border: '1px solid rgba(30,58,138,0.4)',
                  backdropFilter: 'blur(12px)',
                }}
                onClick={() => navigate('/register')}
                role="button"
                aria-label={t('searchPlaceholder')}
              >
                <Search className="h-5 w-5 shrink-0" style={{ color: C.muted }} />
                <span className="flex-1 text-sm" style={{ color: 'rgba(148,163,184,0.6)' }}>
                  {t('searchPlaceholder')}
                </span>
                <button
                  className="rounded-xl px-4 py-2 text-sm font-bold transition hover:opacity-90"
                  style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldDark})`, color: '#0B132B' }}
                  tabIndex={-1}
                >
                  {t('searchBtn')}
                </button>
              </motion.div>

              {/* Filter pills */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.42 }}
                className="mt-4 flex flex-wrap gap-2"
              >
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setActiveFilter(f.key)}
                    className="rounded-full px-4 py-1.5 text-sm font-medium transition hover:opacity-90"
                    style={
                      activeFilter === f.key
                        ? { background: C.gold, color: '#0B132B' }
                        : { background: 'rgba(30,58,138,0.18)', color: C.muted, border: '1px solid rgba(30,58,138,0.3)' }
                    }
                  >
                    {f.label}
                  </button>
                ))}
              </motion.div>

              {/* CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
                className="mt-8 flex flex-wrap gap-4"
              >
                <button
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-base font-bold shadow-lg transition hover:opacity-90 active:scale-95"
                  style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldDark})`, color: '#0B132B' }}
                >
                  {t('getStarted')}
                  <ArrowRight className="h-5 w-5" />
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-base font-bold transition hover:bg-white/5"
                  style={{ border: '1px solid rgba(248,250,252,0.22)', color: C.text }}
                >
                  {t('logIn')}
                </button>
              </motion.div>
            </div>

            {/* Right — university cards */}
            <motion.div
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="relative hidden lg:block"
            >
              <div className="grid grid-cols-2 gap-3">
                {UNIVERSITIES.map((uni, i) => (
                  <motion.div
                    key={uni.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.4 + i * 0.1 }}
                  >
                    <UniCard university={uni} />
                  </motion.div>
                ))}
              </div>
              <div
                className="absolute -inset-6 -z-10 rounded-3xl opacity-25"
                style={{ background: 'radial-gradient(ellipse, #1E3A8A 0%, transparent 68%)' }}
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════ STATS */}
      <section ref={statsRef} className="relative py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div
            className="rounded-2xl border px-8 py-10"
            style={{
              background: 'rgba(17,24,39,0.7)',
              borderColor: 'rgba(30,58,138,0.3)',
              backdropFilter: 'blur(16px)',
            }}
          >
            <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
              {STATS.map((s) => (
                <StatItem key={s.label} {...s} inView={statsInView} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════ TOP UNIVERSITIES */}
      <section id="universities" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex items-end justify-between"
          >
            <div>
              <h2 className="text-3xl font-bold text-white sm:text-4xl">{t('topUnisTitle')}</h2>
              <p className="mt-2 text-sm" style={{ color: C.muted }}>{t('topUnisSubtitle')}</p>
            </div>
            <button
              onClick={() => navigate('/register')}
              className="hidden items-center gap-1.5 text-sm font-semibold transition hover:opacity-80 md:flex"
              style={{ color: C.gold }}
            >
              {t('viewAll')} <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {UNIVERSITIES.map((uni, i) => (
              <motion.div
                key={uni.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <UniCard university={uni} />
              </motion.div>
            ))}
          </div>

          <div className="mt-6 text-center md:hidden">
            <button
              onClick={() => navigate('/register')}
              className="inline-flex items-center gap-2 text-sm font-semibold"
              style={{ color: C.gold }}
            >
              {t('viewAll')} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════ FEATURES */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <div
              className="mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold"
              style={{ background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.25)', color: C.gold }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t('featuresEverything')}
            </div>
            <h2 className="text-3xl font-bold text-white sm:text-4xl">{t('featuresTitle')}</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-7" style={{ color: C.muted }}>
              {t('featuresDesc')}
            </p>
          </motion.div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat, i) => (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
              >
                <FeatureCard {...feat} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════ AI RECOMMENDATIONS */}
      <section id="ai" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2">

            {/* Description */}
            <motion.div
              initial={{ opacity: 0, x: -28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div
                className="mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold"
                style={{ background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.25)', color: C.gold }}
              >
                <Bot className="h-3.5 w-3.5" />
                {t('aiBadge')}
              </div>
              <h2 className="text-3xl font-bold text-white sm:text-4xl" style={{ whiteSpace: 'pre-line' }}>
                {t('aiTitle')}
              </h2>
              <p className="mt-4 text-sm leading-7" style={{ color: C.muted }}>{t('aiDesc')}</p>
              <ul className="mt-6 space-y-3">
                {[t('aiPoint1'), t('aiPoint2'), t('aiPoint3')].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm" style={{ color: C.muted }}>
                    <CheckCircle className="h-4 w-4 shrink-0" style={{ color: C.gold }} />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate('/register')}
                className="mt-8 inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold shadow-lg transition hover:opacity-90"
                style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldDark})`, color: '#0B132B' }}
              >
                {t('aiGetRec')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </motion.div>

            {/* AI Panel preview */}
            <motion.div
              initial={{ opacity: 0, x: 28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="relative"
            >
              <div
                className="rounded-2xl border p-6"
                style={{
                  background: 'linear-gradient(145deg, rgba(17,24,39,0.96), rgba(11,19,43,0.92))',
                  borderColor: 'rgba(30,58,138,0.4)',
                  backdropFilter: 'blur(20px)',
                }}
              >
                <div className="text-xs font-bold tracking-wider" style={{ color: C.gold }}>
                  {t('aiBadge')}
                </div>
                <div className="mt-4 flex items-start justify-between">
                  <div>
                    <div className="text-xl font-bold text-white">
                      {t('aiPanelHello')} <span style={{ color: C.gold }}>Aidan!</span>
                    </div>
                    <div className="mt-1 text-sm" style={{ color: C.muted }}>
                      {t('aiPanelFound')}{' '}
                      <span className="font-bold" style={{ color: C.gold }}>3</span>{' '}
                      {t('aiPanelMatches')}
                    </div>
                  </div>
                  <div className="rounded-xl p-2" style={{ background: 'rgba(30,58,138,0.3)' }}>
                    <Bot className="h-7 w-7" style={{ color: '#60A5FA' }} />
                  </div>
                </div>

                <div className="mt-7 space-y-5">
                  {AI_MATCHES.map((item) => (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2 text-white">
                          <span style={{ color: C.muted }}>{item.num}.</span>
                          {item.label}
                        </div>
                        <span className="text-xs" style={{ color: C.muted }}>{item.progress}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full" style={{ background: 'rgba(30,58,138,0.25)' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${item.progress}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 1, delay: 0.2 }}
                          className="h-full rounded-full"
                          style={{ background: `linear-gradient(90deg, #1E3A8A, ${C.gold})` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => navigate('/register')}
                  className="mt-7 w-full rounded-2xl py-3 text-sm font-bold shadow-md transition hover:opacity-90"
                  style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldDark})`, color: '#0B132B' }}
                >
                  {t('aiPanelBtn')}
                </button>
              </div>
              <div
                className="absolute -inset-4 -z-10 rounded-3xl opacity-20"
                style={{ background: 'radial-gradient(ellipse, #D4AF37 0%, transparent 70%)' }}
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════ COMPARISON */}
      <section id="compare" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2">

            {/* Table preview */}
            <motion.div
              initial={{ opacity: 0, x: -28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="relative"
            >
              <div
                className="overflow-hidden rounded-2xl border"
                style={{ background: 'rgba(17,24,39,0.88)', borderColor: 'rgba(30,58,138,0.35)', backdropFilter: 'blur(12px)' }}
              >
                <div className="px-5 py-4 text-xs font-bold tracking-wider" style={{ color: C.gold }}>
                  {t('compareBadge')}
                </div>
                <table className="w-full">
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(30,58,138,0.28)' }}>
                      <th className="px-5 py-3 text-left" style={{ width: '30%' }} />
                      {['SATBAYEV', 'KAZNU', 'KIMEP'].map((h) => (
                        <th key={h} className="px-4 py-3 text-center text-xs font-bold" style={{ color: C.text }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.label} style={{ borderBottom: '1px solid rgba(30,58,138,0.14)' }}>
                        <td className="px-5 py-4 text-sm" style={{ color: C.muted }}>{row.label}</td>
                        {row.values.map((val, j) => (
                          <td
                            key={j}
                            className="px-4 py-4 text-center text-sm font-semibold"
                            style={{
                              color:
                                val === '✓' ? '#4ADE80'
                                  : val === '✗' ? '#F87171'
                                    : val.startsWith('★') ? C.gold
                                      : C.text,
                            }}
                          >
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div
                className="absolute -inset-4 -z-10 rounded-3xl opacity-20"
                style={{ background: 'radial-gradient(ellipse, #1E3A8A 0%, transparent 68%)' }}
              />
            </motion.div>

            {/* Description */}
            <motion.div
              initial={{ opacity: 0, x: 28 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div
                className="mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold"
                style={{ background: 'rgba(30,58,138,0.15)', border: '1px solid rgba(30,58,138,0.4)', color: '#60A5FA' }}
              >
                <GitCompare className="h-3.5 w-3.5" />
                {t('compareBadge')}
              </div>
              <h2 className="text-3xl font-bold text-white sm:text-4xl" style={{ whiteSpace: 'pre-line' }}>
                {t('compareTitle')}
              </h2>
              <p className="mt-4 text-sm leading-7" style={{ color: C.muted }}>{t('compareDesc')}</p>
              <ul className="mt-6 space-y-3">
                {[t('comparePoint1'), t('comparePoint2'), t('comparePoint3')].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm" style={{ color: C.muted }}>
                    <CheckCircle className="h-4 w-4 shrink-0" style={{ color: '#60A5FA' }} />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate('/register')}
                className="mt-8 inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold shadow-lg transition hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #1E3A8A, #3B82F6)', color: '#ffffff' }}
              >
                {t('compareBtn')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════ CTA BANNER */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="relative overflow-hidden rounded-3xl px-8 py-20 text-center"
            style={{
              background:
                'linear-gradient(135deg, rgba(30,58,138,0.45) 0%, rgba(11,19,43,0.96) 50%, rgba(212,175,55,0.18) 100%)',
              border: '1px solid rgba(212,175,55,0.22)',
            }}
          >
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-25"
              style={{ background: 'radial-gradient(circle, #D4AF37, transparent)' }}
            />
            <div
              className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full opacity-20"
              style={{ background: 'radial-gradient(circle, #1E3A8A, transparent)' }}
            />
            <div className="relative">
              <GraduationCap className="mx-auto mb-5 h-14 w-14" style={{ color: C.gold }} />
              <h2 className="text-3xl font-bold text-white sm:text-4xl lg:text-5xl">{t('ctaTitle')}</h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 sm:text-base" style={{ color: C.muted }}>
                {t('ctaDesc')}
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <button
                  onClick={() => navigate('/register')}
                  className="inline-flex items-center gap-2 rounded-2xl px-8 py-4 text-base font-bold shadow-xl transition hover:opacity-90 active:scale-95"
                  style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldDark})`, color: '#0B132B' }}
                >
                  {t('getStarted')}
                  <ArrowRight className="h-5 w-5" />
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="inline-flex items-center gap-2 rounded-2xl px-8 py-4 text-base font-bold transition hover:bg-white/5"
                  style={{ border: '1px solid rgba(248,250,252,0.2)', color: C.text }}
                >
                  {t('ctaAlready')}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════ FOOTER */}
      <footer className="border-t py-8" style={{ borderColor: 'rgba(30,58,138,0.22)' }}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-3">
              <div className="rounded-xl p-2" style={{ background: 'linear-gradient(135deg, #1E3A8A, #3B82F6)' }}>
                <GraduationCap className="h-5 w-5 text-white" />
              </div>
              <div className="text-sm font-bold text-white">
                UNIVERSITY <span style={{ color: C.gold }}>EDUHUB</span>
              </div>
            </div>
            <p className="text-xs" style={{ color: C.muted }}>{t('footerRights')}</p>
            <div className="flex gap-5">
              <button onClick={() => navigate('/login')} className="text-xs transition hover:opacity-80" style={{ color: C.muted }}>
                {t('logIn')}
              </button>
              <button onClick={() => navigate('/register')} className="text-xs transition hover:opacity-80" style={{ color: C.muted }}>
                {t('register')}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
