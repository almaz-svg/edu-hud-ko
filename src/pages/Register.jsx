import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, GraduationCap, HeartHandshake, Sparkles, Stars, Target } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import ThemeToggle from '../components/common/ThemeToggle';
import { Card } from '../components/ui/Card';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    heading: 'Создать аккаунт',
    subheading: 'Присоединяйтесь к платформе и сохраняйте подборки, сравнения и карьерные сценарии.',
    fullName: 'Полное имя',
    email: 'Email',
    password: 'Пароль',
    confirmPassword: 'Подтверждение пароля',
    fullNamePlaceholder: 'Айбек Сейдазимов',
    emailPlaceholder: 'student@example.com',
    passwordMismatch: 'Пароли не совпадают',
    registerError: 'Ошибка регистрации',
    submit: 'Зарегистрироваться',
    loading: 'Регистрация...',
    loginPrompt: 'Уже есть аккаунт?',
    loginLink: 'Войти',
    badge: 'Новый аккаунт EduHub',
    featureTitle: 'Что откроется после регистрации',
    features: [
      'Сохранение сильных вариантов и возвращение к ним без повторного поиска.',
      'Сравнение вузов, колледжей и карьерных сценариев в одном пространстве.',
      'Персональная траектория с AI-помощником, профгидом и validator-модулями.',
    ],
    panelTitle: 'Создаем спокойную точку опоры, чтобы выбор будущего был не хаотичным, а осознанным.',
  },
  kz: {
    heading: 'Аккаунт ашу',
    subheading: 'Платформаға қосылып, таңдауларды, салыстыруларды және мансап сценарийлерін сақтаңыз.',
    fullName: 'Толық аты-жөні',
    email: 'Email',
    password: 'Құпиясөз',
    confirmPassword: 'Құпиясөзді растау',
    fullNamePlaceholder: 'Айбек Сейдазимов',
    emailPlaceholder: 'student@example.com',
    passwordMismatch: 'Құпиясөздер сәйкес емес',
    registerError: 'Тіркелу қатесі',
    submit: 'Тіркелу',
    loading: 'Тіркелуде...',
    loginPrompt: 'Аккаунтыңыз бар ма?',
    loginLink: 'Кіру',
    badge: 'EduHub жаңа аккаунты',
    featureTitle: 'Тіркелгеннен кейін не ашылады',
    features: [
      'Мықты нұсқаларды сақтап, оларға қайта іздеусіз оралу.',
      'ЖОО, колледж және мансап сценарийлерін бір кеңістікте салыстыру.',
      'AI көмекші, кәсіп гиді және validator модульдері бар жеке траектория.',
    ],
    panelTitle: 'Болашақты таңдау ретсіз емес, саналы болуы үшін сенімді тірек жасаймыз.',
  },
  en: {
    heading: 'Create account',
    subheading: 'Join the platform and save favorites, comparisons, and career paths.',
    fullName: 'Full name',
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm password',
    fullNamePlaceholder: 'Aibek Seidazimov',
    emailPlaceholder: 'student@example.com',
    passwordMismatch: 'Passwords do not match',
    registerError: 'Registration failed',
    submit: 'Create account',
    loading: 'Creating account...',
    loginPrompt: 'Already have an account?',
    loginLink: 'Log in',
    badge: 'New EduHub account',
    featureTitle: 'What opens after signup',
    features: [
      'Save strong options and return to them without starting over.',
      'Compare institutions and career paths in one calm workspace.',
      'Build a personal route with AI guidance, the career guide, and validator tools.',
    ],
    panelTitle: 'We are building a calmer starting point so choosing the future feels intentional, not chaotic.',
  },
};

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { t } = usePageTranslations('register', messages);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setFormData((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (formData.password !== formData.confirm_password) {
      setError(t('passwordMismatch'));
      return;
    }

    setLoading(true);
    const { confirm_password: confirmPassword, ...registerData } = formData;
    void confirmPassword;

    try {
      const result = await register({ ...registerData, role: 'user' });

      if (result.success) {
        navigate('/home');
        return;
      }

      setError(result.error || t('registerError'));
    } catch (err) {
      setError(err.message || t('registerError'));
    } finally {
      setLoading(false);
    }
  };

  const features = t('features', []);

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl justify-end gap-3">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>

      <div className="mx-auto mt-6 grid max-w-6xl gap-6 lg:grid-cols-[1.02fr_0.98fr]">
        <Card className="student-cta-card px-6 py-8 sm:px-8 sm:py-10">
          <div className="mx-auto max-w-md">
            <div className="mb-8 flex justify-center lg:justify-start">
              <div className="student-icon-badge rounded-[1.4rem] p-4">
                <GraduationCap className="h-8 w-8" />
              </div>
            </div>

            <div className="mb-8">
              <h1 className="text-3xl font-bold text-[color:var(--text)]">{t('heading')}</h1>
              <p className="mt-2 text-sm leading-6 app-text-muted">{t('subheading')}</p>
            </div>

            {error ? (
              <div className="mb-6 rounded-[1.4rem] border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-[color:var(--text)]">{t('fullName')}</label>
                <input
                  name="full_name"
                  type="text"
                  value={formData.full_name}
                  onChange={handleChange}
                  className="student-input rounded-[1.5rem] px-4 py-3.5 text-sm"
                  placeholder={t('fullNamePlaceholder')}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[color:var(--text)]">{t('email')}</label>
                <input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="student-input rounded-[1.5rem] px-4 py-3.5 text-sm"
                  placeholder={t('emailPlaceholder')}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[color:var(--text)]">{t('password')}</label>
                  <input
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="student-input rounded-[1.5rem] px-4 py-3.5 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[color:var(--text)]">{t('confirmPassword')}</label>
                  <input
                    name="confirm_password"
                    type="password"
                    value={formData.confirm_password}
                    onChange={handleChange}
                    className="student-input rounded-[1.5rem] px-4 py-3.5 text-sm"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="student-button-primary inline-flex w-full items-center justify-center gap-3 rounded-2xl px-6 py-4 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-70"
              >
                <span>{loading ? t('loading') : t('submit')}</span>
                {!loading ? <ArrowRight className="h-5 w-5" /> : null}
              </button>
            </form>

            <div className="mt-8 border-t app-border pt-6 text-center text-sm app-text-muted">
              {t('loginPrompt')}{' '}
              <Link to="/login" className="font-semibold text-emerald-700 hover:text-emerald-800">
                {t('loginLink')}
              </Link>
            </div>
          </div>
        </Card>

        <section className="student-hero rounded-[2rem] px-6 py-8 sm:px-8 lg:px-10">
          <div className="student-soft-grid absolute inset-0 opacity-60" />
          <div className="relative z-10 flex h-full flex-col justify-between gap-8">
            <div>
              <div className="student-badge rounded-full px-4 py-2 text-sm font-medium">
                <Stars className="h-4 w-4 text-emerald-600" />
                {t('badge')}
              </div>
              <h2 className="mt-5 text-4xl font-bold tracking-tight text-[color:var(--text)] sm:text-5xl">{t('heading')}</h2>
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
                    const icons = [HeartHandshake, Target, Sparkles];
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
      </div>
    </div>
  );
};

export default Register;
