import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Brain,
  ClipboardCheck,
  Compass,
  ExternalLink,
  GitCompare,
  Globe,
  GraduationCap,
  Heart,
  LayoutGrid,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import ThreeDTourWidget from '../../components/ui/ThreeDTourWidget';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';
import LanguageSwitcher from '../common/LanguageSwitcher';
import ThemeToggle from '../common/ThemeToggle';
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
    openMenu: 'Открыть меню',
    closeMenu: 'Закрыть меню',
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
      adminUsers: 'Аккаунты',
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
    openMenu: 'Мәзірді ашу',
    closeMenu: 'Мәзірді жабу',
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
      adminUsers: 'Аккаунттар',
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
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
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
      adminUsers: 'Accounts',
      tour: '3D tour',
    },
  },
};

const Layout = () => {
  const { pathname } = useLocation();
  const { user, logout, isAdmin, isSuperAdmin } = useAuth();
  const [show3DTour, setShow3DTour] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { t } = usePageTranslations('layout', messages);

  useEffect(() => {
    if (!isSidebarOpen) {
      document.body.style.overflow = '';
      return undefined;
    }

    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isSidebarOpen]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsSidebarOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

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
        ? 'bg-[color:var(--accent-strong)] text-white shadow-lg shadow-sky-500/15'
        : 'app-text-muted hover:bg-[color:var(--surface-muted)] hover:text-[color:var(--text)]'
    );

    const content = (
      <>
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'rounded-xl p-2 transition',
              isActive
                ? 'bg-white/15 text-white'
                : 'bg-[color:var(--surface-muted)] text-[color:var(--muted)] group-hover:bg-[color:var(--surface-strong)] group-hover:text-[color:var(--text)]'
            )}
          >
            <item.icon className="h-4 w-4" />
          </div>
          <span>{item.label}</span>
        </div>
        {item.external ? <ExternalLink className="h-4 w-4 opacity-60" /> : null}
      </>
    );

    if (item.external) {
      return (
        <a key={item.label} href={item.path} target="_blank" rel="noreferrer" className={baseClass} onClick={() => setIsSidebarOpen(false)}>
          {content}
        </a>
      );
    }

    return (
      <Link key={item.path} to={item.path} className={baseClass} onClick={() => setIsSidebarOpen(false)}>
        {content}
      </Link>
    );
  };

  return (
    <div className="app-shell flex min-h-screen">
      <button
        type="button"
        aria-label={t('closeMenu')}
        onClick={() => setIsSidebarOpen(false)}
        className={cn(
          'fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm transition lg:hidden',
          isSidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      />

      <aside
        className={cn(
          'app-panel fixed inset-y-0 left-0 z-50 flex w-80 max-w-[calc(100vw-1.5rem)] flex-col border-r transition-transform duration-300 ease-out lg:max-w-none',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="border-b app-border p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">EduHub</div>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] p-2 text-[color:var(--text-soft)] transition hover:bg-[color:var(--surface-muted)] hover:text-[color:var(--text)]"
              aria-label={t('closeMenu')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-start justify-between gap-3">
            <Link to="/home" className="flex items-center gap-3" onClick={() => setIsSidebarOpen(false)}>
              <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-500 p-3 text-white shadow-lg shadow-sky-500/25">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xl font-bold text-[color:var(--text)]">EduHub</div>
                <div className="text-xs font-medium app-text-muted">{t('analytics')}</div>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              <ThemeToggle compact />
              <LanguageSwitcher compact />
            </div>
          </div>

          <p className="mt-4 text-sm app-text-muted">{t('title')}</p>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-6">
          <section>
            <div className="mb-3 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">
              <BarChart3 className="h-3.5 w-3.5" />
              {t('navigation')}
            </div>
            <div className="space-y-2">{primaryItems.map(renderNavItem)}</div>
          </section>

          <section>
            <div className="mb-3 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">
              <Sparkles className="h-3.5 w-3.5" />
              {t('tools')}
            </div>
            <div className="space-y-2">
              {toolItems.map((item) => {
                const active = pathname === item.path;
                
                // Используем !text-... чтобы цвет текста не менялся глобальными стилями в темной теме
                const accentClass = item.accent === 'cyan'
                  ? active
                    ? 'from-cyan-600 to-blue-600 !text-white'
                    : 'from-cyan-50 to-blue-50 !text-cyan-700 hover:from-cyan-100 hover:to-blue-100'
                  : active
                    ? 'from-violet-600 to-fuchsia-600 !text-white'
                    : 'from-violet-50 to-fuchsia-50 !text-violet-700 hover:from-violet-100 hover:to-fuchsia-100';

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsSidebarOpen(false)}
                    className={cn('flex items-center gap-3 rounded-2xl bg-gradient-to-r px-4 py-3 text-sm font-semibold transition', accentClass)}
                  >
                    {/* Фон иконки также жестко фиксируем белым */}
                    <div className={cn('rounded-xl p-2', active ? 'bg-white/15' : '!bg-white')}>
                      <item.icon className="h-4 w-4" />
                    </div>
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setIsSidebarOpen(false);
                  setShow3DTour(true);
                }}
                // Жестко фиксируем !text-white для 3D тура
                className="flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-semibold !text-white transition hover:from-emerald-600 hover:to-teal-600"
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
              <div className="mb-3 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-[0.18em] app-text-muted">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t('admin')}
              </div>
              <div className="space-y-2">
                {renderNavItem({ icon: ShieldCheck, label: t('menu.adminDashboard'), path: '/admin' })}
                {renderNavItem({ icon: Bot, label: t('menu.aiSync'), path: '/admin/ai-sync' })}
                {isSuperAdmin ? renderNavItem({ icon: Users, label: t('menu.adminUsers'), path: '/admin/users' }) : null}
              </div>
            </section>
          )}
        </nav>

        <div className="border-t app-border p-4">
          {user ? (
            <div className="app-muted-panel rounded-2xl border p-4">
              <div className="flex items-center gap-2">
                
                <Link 
                  to="/profile" 
                  onClick={() => setIsSidebarOpen(false)}
                  className="flex flex-1 min-w-0 items-center gap-3 hover:opacity-75 transition-opacity cursor-pointer"
                  title="Мой профиль"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color:var(--accent-strong)] text-sm font-bold text-white shadow-sm">
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt="Avatar" className="h-full w-full object-cover" />
                    ) : (
                      user.full_name?.[0]?.toUpperCase() || user.email.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[color:var(--text)]">
                      {user.full_name || 'Без имени'}
                    </div>
                    <div className="truncate text-xs app-text-muted">{user.email}</div>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={logout}
                  className="shrink-0 rounded-xl p-2 app-text-muted transition hover:bg-[color:var(--surface-solid)] hover:text-rose-500"
                  title={t('logout')}
                >
                  <LogOut className="h-4 w-4" />
                </button>
                
              </div>
            </div>
          ) : (
            <Link
              to="/login"
              onClick={() => setIsSidebarOpen(false)}
              className="flex items-center justify-center gap-2 rounded-2xl bg-[color:var(--accent-strong)] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95"
            >
              <GraduationCap className="h-4 w-4" />
              {t('login')}
            </Link>
          )}
        </div>
      </aside>

      <ThreeDTourWidget isOpen={show3DTour} onClose={() => setShow3DTour(false)} />

      <div className="flex min-h-screen flex-1 flex-col lg:pl-80">
        <header className="app-header sticky top-0 z-30 border-b px-4 py-3 sm:px-6 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] p-3 text-[color:var(--text-soft)] transition hover:bg-[color:var(--surface-muted)] hover:text-[color:var(--text)]"
                aria-label={t('openMenu')}
              >
                <Menu className="h-5 w-5" />
              </button>

              <Link to="/home" className="flex min-w-0 items-center gap-3">
                <div className="rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-500 p-2.5 text-white shadow-lg shadow-sky-500/20">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-base font-bold text-[color:var(--text)]">EduHub</div>
                  <div className="truncate text-xs app-text-muted">{t('analytics')}</div>
                </div>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle compact />
              <LanguageSwitcher compact />
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden px-4 pb-8 pt-6 sm:px-6 lg:p-10">
          <div className="mx-auto max-w-7xl animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
