import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, GraduationCap, HeartHandshake, MapPinned, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import ThemeToggle from '../components/common/ThemeToggle';
import { usePageTranslations } from '../utils/usePageTranslations';
import Card from '../components/ui/Card'; // <-- Добавил недостающий импорт Card

const messages = {
  ru: {
    heading: 'С возвращением',
    subheading: 'Войдите в аккаунт и продолжите путь с сохраненными вузами, сравнениями и AI-подсказками.',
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
    badge: 'Личный кабинет EduHub',
    featureTitle: 'Что вы получите после входа',
    features: [
      'Личный shortlist и быстрый возврат к сильным вариантам.',
      'Сравнение вузов и колледжей без потери выбранных карточек.',
      'AI-помощник, профгид и карьерные сценарии в одном месте.',
    ],
    panelTitle: 'Путь в будущее проще, когда выбор не нужно держать в голове.',
    slowBackendWarning: 'Сервер просыпается (это может занять до минуты). Пожалуйста, подождите...', // <-- Новое
  },
  kz: {
    heading: 'Қайта қош келдіңіз',
    subheading: 'Аккаунтқа кіріп, сақталған ЖОО, салыстырулар және AI кеңестерімен жолды жалғастырыңыз.',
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
    badge: 'EduHub жеке кабинеті',
    featureTitle: 'Кіргеннен кейін не аласыз',
    features: [
      'Жеке shortlist және мықты нұсқаларға жылдам оралу.',
      'Таңдалған карточкаларды жоғалтпай ЖОО мен колледждерді салыстыру.',
      'AI көмекші, кәсіп гиді және мансап сценарийлері бір жерде.',
    ],
    panelTitle: 'Таңдауды ойда ұстамай жасауға болатын кезде болашаққа қадам жеңілдейді.',
    slowBackendWarning: 'Сервер оянуда (бұл бір минутқа дейін созылуы мүмкін). Күте тұрыңыз...', // <-- Новое
  },
  en: {
    heading: 'Welcome back',
    subheading: 'Sign in and continue with saved institutions, comparisons, and AI guidance.',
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
    badge: 'EduHub account',
    featureTitle: 'What you unlock after login',
    features: [
      'A personal shortlist and faster return to strong options.',
      'University and college comparison without losing selected cards.',
      'AI assistant, career guide, and future-planning flows in one place.',
    ],
    panelTitle: 'The future feels calmer when your options are organized for you.',
    slowBackendWarning: 'The server is waking up (this may take up to a minute). Please wait...', // <-- Новое
  },
};

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slowBackendWarning, setSlowBackendWarning] = useState(false); // <-- Стейт для предупреждения
  const { login } = useAuth();
  const navigate = useNavigate();
  const { t } = usePageTranslations('login', messages);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    setSlowBackendWarning(false); // Сбрасываем варнинг при новой попытке

    // Запускаем таймер: если ответа нет 3 секунды, показываем юзеру, что сервер "просыпается"
    const warningTimer = setTimeout(() => {
      setSlowBackendWarning(true);
    }, 3000);

    try {
      const result = await login(email, password);
      
      // Если ответ пришел быстрее (или наконец-то пришел), отменяем таймер
      clearTimeout(warningTimer);

      if (result.success) {
        navigate('/home');
      } else {
        setError(result.error || t('defaultError'));
      }
    } catch (err) {
      clearTimeout(warningTimer);
      // Если axios выкинет нашу кастомную ошибку о таймауте, мы её тут поймаем
      setError(err.message || t('defaultError'));
    } finally {
      setLoading(false);
      setSlowBackendWarning(false); // Убираем желтую плашку после завершения запроса
    }
  };

  const features = t('features', []);

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl justify-end gap-3">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>

      <div className="mx-auto mt-6 grid max-w-6xl gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <section className="student-hero rounded-[2rem] px-6 py-8 sm:px-8 lg:px-10">
          <div className="student-soft-grid absolute inset-0 opacity-60" />
          <div className="relative z-10 flex h-full flex-col justify-between gap-8">
            <div>
              <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                <Sparkles className="h-4 w-4 text-sky-600" />
                {t('badge')}
              </div>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-[color:var(--text)] sm:text-5xl">{t('heading')}</h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 app-text-muted sm:text-base">{t('subheading')}</p>
            </div>

            <div className="grid gap-4">
              <div className="student-hero-panel rounded-[1.8rem] p-5">
                <div className="text-lg font-semibold text-[color:var(--text)]">{t('panelTitle')}</div>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.2em] app-text-muted">{t('featureTitle')}</div>
                <div className="mt-4 space-y-3">
                  {features.map((feature, index) => {
                    const icons = [HeartHandshake, MapPinned, GraduationCap];
                    const Icon = icons[index] || Sparkles;
                    return (
                      <div key={feature} className="student-cta-card rounded-[1.6rem] p-4">
                        <div className="flex items-start gap-3">
                          <div className="student-icon-badge rounded-2xl p-2.5">
                            <Icon className="h-4 w-4" />
                          </div>
                          <p className="text-sm leading-6 app-text-soft">{feature}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        <Card className="student-cta-card px-6 py-8 sm:px-8 sm:py-10">
          <div className="mx-auto max-w-md">
            <div className="mb-8 flex justify-center lg:hidden">
              <div className="student-icon-badge rounded-[1.4rem] p-4">
                <GraduationCap className="h-8 w-8" />
              </div>
            </div>

            <div className="mb-8 text-center lg:text-left">
              <h2 className="text-3xl font-bold text-[color:var(--text)]">{t('heading')}</h2>
              <p className="mt-2 text-sm leading-6 app-text-muted">{t('subheading')}</p>
            </div>

            {/* Блок для отображения красной ошибки */}
            {error && (
              <div className="mb-6 rounded-[1.4rem] border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            {/* Блок для отображения желтого предупреждения о долгом старте бэкенда */}
            {slowBackendWarning && (
              <div className="mb-6 rounded-[1.4rem] border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-700">
                {t('slowBackendWarning')}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-[color:var(--text)]">{t('email')}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="student-input rounded-[1.5rem] px-4 py-3.5 text-sm"
                  placeholder={t('emailPlaceholder')}
                  required
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="block text-sm font-semibold text-[color:var(--text)]">{t('password')}</label>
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
                    className="student-input rounded-[1.5rem] px-4 py-3.5 pr-12 text-sm"
                    placeholder={t('passwordPlaceholder')}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 app-text-muted"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="student-button-primary inline-flex w-full items-center justify-center gap-3 rounded-2xl px-6 py-4 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-70"
              >
                <span>{loading ? t('loading') : t('submit')}</span>
                {!loading && <ArrowRight className="h-5 w-5" />}
              </button>
            </form>

            <div className="mt-8 border-t app-border pt-6 text-center text-sm app-text-muted">
              {t('registerPrompt')}{' '}
              <Link to="/register" className="font-semibold text-sky-700 hover:text-sky-800">
                {t('registerLink')}
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Login;