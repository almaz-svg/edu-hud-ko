import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    heading: 'С возвращением',
    subheading: 'Войдите в аккаунт и продолжите работу с платформой',
    email: 'Электронная почта',
    password: 'Пароль',
    show: 'Показать',
    hide: 'Скрыть',
    emailPlaceholder: 'name@university.kz',
    passwordPlaceholder: 'Введите пароль',
    submit: 'Войти в аккаунт',
    loading: 'Вход...',
    registerPrompt: 'Еще нет аккаунта?',
    registerLink: 'Создать аккаунт',
    defaultError: 'Ошибка входа',
  },
  kz: {
    heading: 'Қайта қош келдіңіз',
    subheading: 'Аккаунтқа кіріп, платформамен жұмысты жалғастырыңыз',
    email: 'Электрондық пошта',
    password: 'Құпиясөз',
    show: 'Көрсету',
    hide: 'Жасыру',
    emailPlaceholder: 'name@university.kz',
    passwordPlaceholder: 'Құпиясөзді енгізіңіз',
    submit: 'Аккаунтқа кіру',
    loading: 'Кіру...',
    registerPrompt: 'Аккаунтыңыз жоқ па?',
    registerLink: 'Аккаунт ашу',
    defaultError: 'Кіру қатесі',
  },
  en: {
    heading: 'Welcome back',
    subheading: 'Sign in and continue working with the platform',
    email: 'Email',
    password: 'Password',
    show: 'Show',
    hide: 'Hide',
    emailPlaceholder: 'name@university.kz',
    passwordPlaceholder: 'Enter your password',
    submit: 'Log in',
    loading: 'Signing in...',
    registerPrompt: 'No account yet?',
    registerLink: 'Create account',
    defaultError: 'Login failed',
  },
};

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { t } = usePageTranslations('login', messages);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);
    if (result.success) {
      navigate('/home');
    } else {
      setError(result.error || t('defaultError'));
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-sky-50 to-white px-4 py-10">
      <div className="mx-auto flex max-w-5xl justify-end">
        <LanguageSwitcher />
      </div>
      <div className="mx-auto mt-8 grid max-w-5xl overflow-hidden rounded-[32px] bg-white shadow-2xl shadow-slate-200/70 lg:grid-cols-[1fr_460px]">
        <section className="hidden bg-linear-to-br from-slate-950 via-sky-900 to-cyan-700 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-3 rounded-full bg-white/10 px-4 py-2 text-sm font-medium backdrop-blur-sm">
              <GraduationCap className="h-4 w-4" />
              EduHub
            </div>
            <h1 className="mt-8 text-4xl font-bold tracking-tight">{t('heading')}</h1>
            <p className="mt-4 max-w-md text-sm text-sky-50">{t('subheading')}</p>
          </div>
          <div className="grid gap-3 text-sm text-sky-50/90">
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-4">AI guidance for universities and colleges</div>
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-4">Favorites, comparison, career guidance and resume validation</div>
          </div>
        </section>

        <section className="p-8 sm:p-10">
          <div className="mb-8 flex justify-center lg:hidden">
            <div className="rounded-2xl bg-slate-900 p-4 text-white shadow-lg">
              <GraduationCap className="h-8 w-8" />
            </div>
          </div>

          <div className="mb-8 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-slate-900">{t('heading')}</h2>
            <p className="mt-2 text-sm text-slate-500">{t('subheading')}</p>
          </div>

          {error && <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">{t('email')}</label>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
                placeholder={t('emailPlaceholder')}
                required
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-sm font-semibold text-slate-700">{t('password')}</label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-xs font-semibold text-sky-700"
                >
                  {showPassword ? t('hide') : t('show')}
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 pr-12 text-slate-900 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
                  placeholder={t('passwordPlaceholder')}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-3 rounded-2xl bg-slate-900 px-6 py-4 text-base font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <span>{loading ? t('loading') : t('submit')}</span>
              {!loading && <ArrowRight className="h-5 w-5" />}
            </button>
          </form>

          <div className="mt-8 border-t border-slate-100 pt-6 text-center text-sm text-slate-500">
            {t('registerPrompt')} {' '}
            <Link to="/register" className="font-semibold text-sky-700 hover:text-sky-800">
              {t('registerLink')}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Login;
