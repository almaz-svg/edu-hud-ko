import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Brain,
  ClipboardCheck,
  Compass,
  ExternalLink,
  GitCompare,
  GraduationCap,
  Heart,
  LayoutGrid,
  LogOut,
  Search,
  ShieldCheck,
  Sparkles,
  Globe,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';
import ThreeDTourWidget from '../../components/ui/ThreeDTourWidget';
import { useState } from 'react';
import LanguageSwitcher from '../common/LanguageSwitcher';
import { usePageTranslations } from '../../utils/usePageTranslations';

const messages = {
  ru: {
    title: 'Платформа вузов и колледжей',
    analytics: 'Аналитика образования',
    navigation: 'Навигация',
    tools: 'Инструменты',
    admin: 'Администрирование',
    logout: 'Выйти',
    login: 'Войти в систему',
    menu: {
      home: 'Главная',
      catalog: 'Каталог',
      compare: 'Сравнение',
      favorites: 'Избранное',
      aiChat: 'AI ассистент',
      careerGuide: 'Профгид',
      careerValidator: 'Career Validator',
      boljam: 'Boljam AI',
      adminDashboard: 'Панель управления',
      aiSync: 'Sync + Enrich',
      tour: '3D тур',
    },
  },
  kz: {
    title: 'ЖОО және колледж платформасы',
    analytics: 'Білім аналитикасы',
    navigation: 'Навигация',
    tools: 'Құралдар',
    admin: 'Әкімшілік',
    logout: 'Шығу',
    login: 'Жүйеге кіру',
    menu: {
      home: 'Басты бет',
      catalog: 'Каталог',
      compare: 'Салыстыру',
      favorites: 'Таңдаулылар',
      aiChat: 'AI көмекші',
      careerGuide: 'Кәсіп гиді',
      careerValidator: 'Career Validator',
      boljam: 'Boljam AI',
      adminDashboard: 'Басқару панелі',
      aiSync: 'Sync + Enrich',
      tour: '3D тур',
    },
  },
  en: {
    title: 'Universities and colleges platform',
    analytics: 'Education analytics',
    navigation: 'Navigation',
    tools: 'Tools',
    admin: 'Administration',
    logout: 'Log out',
    login: 'Log in',
    menu: {
      home: 'Home',
      catalog: 'Catalog',
      compare: 'Compare',
      favorites: 'Favorites',
      aiChat: 'AI assistant',
      careerGuide: 'Career Guide',
      careerValidator: 'Career Validator',
      boljam: 'Boljam AI',
      adminDashboard: 'Admin dashboard',
      aiSync: 'Sync + Enrich',
      tour: '3D tour',
    },
  },
};

const Layout = () => {
  const { pathname } = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const [show3DTour, setShow3DTour] = useState(false);
  const { t } = usePageTranslations('layout', messages);

  const primaryItems = [
    { icon: LayoutGrid, label: t('menu.home'), path: '/home' },
    { icon: Search, label: t('menu.catalog'), path: '/catalog' },
    { icon: GitCompare, label: t('menu.compare'), path: '/compare' },
    { icon: Heart, label: t('menu.favorites'), path: '/favorites' },
    { icon: Bot, label: t('menu.aiChat'), path: '/ai-chat' },
    { icon: Brain, label: t('menu.boljam'), path: 'https://boljam.dulaty.kz/', external: true },
  ];

  const toolItems = [
    { icon: Compass, label: t('menu.careerGuide'), path: '/career-guide', accent: 'violet' },
    { icon: ClipboardCheck, label: t('menu.careerValidator'), path: '/career-validator', accent: 'cyan' },
  ];

  const renderNavItem = (item) => {
    const isActive = !item.external && pathname === item.path;
    const baseClass = cn(
      'group flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition',
      isActive
        ? 'bg-slate-900 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    );

    const content = (
      <>
        <div className="flex items-center gap-3">
          <div className={cn(
            'rounded-xl p-2 transition',
            isActive ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-white'
          )}>
            <item.icon className="h-4 w-4" />
          </div>
          <span>{item.label}</span>
        </div>
        {item.external ? <ExternalLink className="h-4 w-4 opacity-60" /> : null}
      </>
    );

    if (item.external) {
      return (
        <a key={item.label} href={item.path} target="_blank" rel="noreferrer" className={baseClass}>
          {content}
        </a>
      );
    }

    return (
      <Link key={item.path} to={item.path} className={baseClass}>
        {content}
      </Link>
    );
  };

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <aside className="fixed z-40 flex h-screen w-80 flex-col border-r border-slate-200 bg-white/92 backdrop-blur-xl">
        <div className="border-b border-slate-100 p-6">
          <div className="flex items-start justify-between gap-3">
            <Link to="/home" className="flex items-center gap-3">
              <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-3 text-white shadow-lg shadow-blue-600/25">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xl font-bold text-slate-900">EduHub</div>
                <div className="text-xs font-medium text-slate-500">{t('analytics')}</div>
              </div>
            </Link>
            <LanguageSwitcher compact />
          </div>
          <p className="mt-4 text-sm text-slate-500">{t('title')}</p>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
          <section>
            <div className="mb-3 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              <BarChart3 className="h-3.5 w-3.5" />
              {t('navigation')}
            </div>
            <div className="space-y-2">{primaryItems.map(renderNavItem)}</div>
          </section>

          <section>
            <div className="mb-3 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              <Sparkles className="h-3.5 w-3.5" />
              {t('tools')}
            </div>
            <div className="space-y-2">
              {toolItems.map((item) => {
                const active = pathname === item.path;
                const accentClass = item.accent === 'cyan'
                  ? active
                    ? 'from-cyan-600 to-blue-600 text-white'
                    : 'from-cyan-50 to-blue-50 text-cyan-700 hover:from-cyan-100 hover:to-blue-100'
                  : active
                    ? 'from-violet-600 to-fuchsia-600 text-white'
                    : 'from-violet-50 to-fuchsia-50 text-violet-700 hover:from-violet-100 hover:to-fuchsia-100';

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl bg-gradient-to-r px-4 py-3 text-sm font-semibold transition',
                      accentClass
                    )}
                  >
                    <div className={cn('rounded-xl p-2', active ? 'bg-white/15' : 'bg-white')}>
                      <item.icon className="h-4 w-4" />
                    </div>
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => setShow3DTour(true)}
                className="flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-semibold text-white transition hover:from-emerald-600 hover:to-teal-600"
              >
                <div className="rounded-xl bg-white/15 p-2">
                  <Globe className="h-4 w-4" />
                </div>
                <span>{t('menu.tour')}</span>
              </button>
            </div>
          </section>

          {isAdmin && (
            <section>
              <div className="mb-3 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t('admin')}
              </div>
              <div className="space-y-2">
                {renderNavItem({ icon: ShieldCheck, label: t('menu.adminDashboard'), path: '/admin' })}
                {renderNavItem({ icon: Bot, label: t('menu.aiSync'), path: '/admin/ai-sync' })}
              </div>
            </section>
          )}
        </nav>

        <div className="border-t border-slate-100 p-4">
          {user ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                  {user.full_name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-900">{user.full_name || user.email}</div>
                  <div className="truncate text-xs text-slate-500">{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-white hover:text-rose-500"
                  title={t('logout')}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <GraduationCap className="h-4 w-4" />
              {t('login')}
            </Link>
          )}
        </div>
      </aside>

      <ThreeDTourWidget isOpen={show3DTour} onClose={() => setShow3DTour(false)} />

      <main className="ml-80 flex-1 overflow-x-hidden p-8 lg:p-10">
        <div className="mx-auto max-w-7xl animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;


