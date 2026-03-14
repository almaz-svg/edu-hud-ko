import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LanguageSwitcher from '../components/common/LanguageSwitcher';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    heading: 'Создать аккаунт',
    subheading: 'Присоединяйтесь к платформе и сохраняйте подборки, сравнения и карьерные сценарии',
    fullName: 'Полное имя',
    email: 'Email',
    password: 'Пароль',
    confirmPassword: 'Подтверждение пароля',
    fullNamePlaceholder: 'Айбек Сейдазимов',
    passwordMismatch: 'Пароли не совпадают',
    registerError: 'Ошибка регистрации',
    submit: 'Зарегистрироваться',
    loading: 'Регистрация...',
    loginPrompt: 'Уже есть аккаунт?',
    loginLink: 'Войти',
  },
  kz: {
    heading: 'Аккаунт ашу',
    subheading: 'Платформаға қосылып, таңдауларды, салыстыруларды және мансап сценарийлерін сақтаңыз',
    fullName: 'Толық аты-жөні',
    email: 'Email',
    password: 'Құпиясөз',
    confirmPassword: 'Құпиясөзді растау',
    fullNamePlaceholder: 'Айбек Сейдазимов',
    passwordMismatch: 'Құпиясөздер сәйкес емес',
    registerError: 'Тіркелу қатесі',
    submit: 'Тіркелу',
    loading: 'Тіркелуде...',
    loginPrompt: 'Аккаунтыңыз бар ма?',
    loginLink: 'Кіру',
  },
  en: {
    heading: 'Create account',
    subheading: 'Join the platform and save favorites, comparisons and career scenarios',
    fullName: 'Full name',
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm password',
    fullNamePlaceholder: 'Aibek Seidazimov',
    passwordMismatch: 'Passwords do not match',
    registerError: 'Registration failed',
    submit: 'Create account',
    loading: 'Creating account...',
    loginPrompt: 'Already have an account?',
    loginLink: 'Log in',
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
    const result = await register({ ...registerData, role: 'user' });

    if (result.success) {
      navigate('/home');
    } else {
      setError(result.error || t('registerError'));
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-emerald-50 to-white px-4 py-10">
      <div className="mx-auto flex max-w-5xl justify-end">
        <LanguageSwitcher />
      </div>
      <div className="mx-auto mt-8 grid max-w-5xl overflow-hidden rounded-[32px] bg-white shadow-2xl shadow-slate-200/70 lg:grid-cols-[460px_1fr]">
        <section className="p-8 sm:p-10">
          <div className="mb-8 flex justify-center lg:justify-start">
            <div className="rounded-2xl bg-emerald-600 p-4 text-white shadow-lg shadow-emerald-600/25">
              <GraduationCap className="h-8 w-8" />
            </div>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900">{t('heading')}</h1>
            <p className="mt-2 text-sm text-slate-500">{t('subheading')}</p>
          </div>

          {error && <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">{t('fullName')}</label>
              <input
                name="full_name"
                type="text"
                value={formData.full_name}
                onChange={handleChange}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                placeholder={t('fullNamePlaceholder')}
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">{t('email')}</label>
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                placeholder="student@example.com"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">{t('password')}</label>
                <input
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  required
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">{t('confirmPassword')}</label>
                <input
                  name="confirm_password"
                  type="password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-6 py-4 text-base font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <span>{loading ? t('loading') : t('submit')}</span>
              {!loading && <ArrowRight className="h-5 w-5" />}
            </button>
          </form>

          <div className="mt-8 border-t border-slate-100 pt-6 text-center text-sm text-slate-500">
            {t('loginPrompt')} {' '}
            <Link to="/login" className="font-semibold text-emerald-700 hover:text-emerald-800">
              {t('loginLink')}
            </Link>
          </div>
        </section>

        <section className="hidden bg-linear-to-br from-emerald-700 via-teal-700 to-cyan-700 p-10 text-white lg:flex lg:flex-col lg:justify-end">
          <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
            <div className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-50">EduHub</div>
            <div className="mt-4 text-3xl font-bold">{t('heading')}</div>
            <p className="mt-3 text-sm text-emerald-50/90">{t('subheading')}</p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Register;
