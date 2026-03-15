import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, MapPin, Sparkles, Star } from 'lucide-react';
import { favoritesAPI } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { formatRating } from '../utils/formatRating';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    loginTitle: 'Войдите в систему',
    loginText: 'Так вы сможете собирать личный shortlist и возвращаться к нему без повторного поиска.',
    loginButton: 'Войти в аккаунт',
    loading: 'Загрузка избранного...',
    error: 'Ошибка загрузки данных',
    title: 'Мое избранное',
    subtitle: 'Личный список вузов и колледжей, которые уже стоит обсудить, сравнить или изучить подробнее.',
    lead: 'Возвращайтесь к сильным вариантам, когда будете готовы перейти к сравнению или детальному изучению.',
    emptyTitle: 'Избранное пока пусто',
    empty: 'Вы еще не добавили учреждения в личный список.',
    openCatalog: 'Перейти в каталог',
    details: 'Подробнее',
    count: 'сохранено',
  },
  kz: {
    loginTitle: 'Жүйеге кіріңіз',
    loginText: 'Осылайша жеке shortlist жинап, оны қайта іздеусіз аша аласыз.',
    loginButton: 'Аккаунтқа кіру',
    loading: 'Таңдаулылар жүктелуде...',
    error: 'Деректерді жүктеу қатесі',
    title: 'Менің таңдаулыларым',
    subtitle: 'Қайта қарап, салыстырып немесе жақынырақ зерттеуге болатын ЖОО мен колледждердің жеке тізімі.',
    lead: 'Салыстыруға не тереңірек зерттеуге дайын болғанда мықты нұсқаларға қайта оралыңыз.',
    emptyTitle: 'Таңдаулылар әзірге бос',
    empty: 'Сіз әлі жеке тізімге мекеме қоспадыңыз.',
    openCatalog: 'Каталогқа өту',
    details: 'Толығырақ',
    count: 'сақталған',
  },
  en: {
    loginTitle: 'Log in',
    loginText: 'That way you can build a personal shortlist and return to it without starting over.',
    loginButton: 'Log in',
    loading: 'Loading favorites...',
    error: 'Failed to load data',
    title: 'My favorites',
    subtitle: 'A personal shortlist of institutions worth revisiting, comparing, or exploring in more detail.',
    lead: 'Come back to strong options whenever you are ready to compare them or study them more deeply.',
    emptyTitle: 'Your shortlist is empty',
    empty: 'You have not added any institutions yet.',
    openCatalog: 'Open catalog',
    details: 'Details',
    count: 'saved',
  },
};

const Favorites = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { t, localizeEntityField } = usePageTranslations('favoritesPage', messages);

  const { data: favorites, isLoading, isError } = useQuery({
    queryKey: ['favorites'],
    queryFn: () => favoritesAPI.getFavorites().then((res) => res.data),
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <section className="student-hero rounded-[2rem] px-6 py-8 sm:px-8">
          <div className="relative z-10 max-w-2xl">
            <div className="student-hero-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
              <Heart className="h-4 w-4 text-rose-500" />
              {t('title')}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[color:var(--text)]">{t('loginTitle')}</h1>
            <p className="mt-3 text-sm leading-7 app-text-muted sm:text-base">{t('loginText')}</p>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[color:var(--accent-strong)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95"
            >
              {t('loginButton')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (isLoading) {
    return <div className="p-8 text-center app-text-muted">{t('loading')}</div>;
  }

  if (isError) {
    return <div className="p-8 text-center text-rose-500">{t('error')}</div>;
  }

  const items = favorites || [];

  return (
    <div className="space-y-6">
      <section className="student-hero rounded-[2rem] px-6 py-8 sm:px-8">
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div className="max-w-3xl">
            <div className="student-hero-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
              <Sparkles className="h-4 w-4 text-rose-500" />
              {t('title')}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[color:var(--text)]">{t('title')}</h1>
            <p className="mt-3 text-sm leading-7 app-text-muted sm:text-base">{t('subtitle')}</p>
          </div>
          <div className="student-hero-panel rounded-[1.75rem] p-5">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] app-text-muted">{t('count')}</div>
            <div className="mt-3 text-4xl font-bold text-[color:var(--text)]">{items.length}</div>
            <p className="mt-3 text-sm leading-6 app-text-muted">{t('lead')}</p>
          </div>
        </div>
      </section>

      {items.length === 0 ? (
        <Card className="student-cta-card border-2 border-dashed p-10 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-500">
            <Heart className="h-7 w-7" />
          </div>
          <h2 className="text-2xl font-bold text-[color:var(--text)]">{t('emptyTitle')}</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-7 app-text-muted">{t('empty')}</p>
          <button
            type="button"
            onClick={() => navigate('/catalog')}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[color:var(--accent-strong)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95"
          >
            {t('openCatalog')}
            <ArrowRight className="h-4 w-4" />
          </button>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {items.map((uni) => (
            <Card
              key={uni.id}
              hover
              padding="p-0"
              onClick={() => navigate(`/university/${uni.id}`)}
              className="group flex h-full cursor-pointer flex-col overflow-hidden"
            >
              <div className="relative h-40 overflow-hidden bg-gradient-to-br from-sky-100 via-white to-cyan-100">
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/30 to-transparent" />
                {uni.logo_url ? (
                  <img
                    src={uni.logo_url}
                    className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105"
                    alt={localizeEntityField(uni)}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-[color:var(--muted)]">
                    <Heart className="h-12 w-12" />
                  </div>
                )}
                <div className="absolute right-4 top-4 flex items-center gap-1 rounded-xl bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-sm backdrop-blur">
                  <Star className="h-3 w-3 fill-current text-orange-400" />
                  {formatRating(uni.rating)}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="student-pill inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
                  <MapPin className="h-3.5 w-3.5" />
                  {uni.city}
                </div>
                <h3 className="mt-4 line-clamp-2 text-xl font-bold text-[color:var(--text)] transition group-hover:text-sky-600">
                  {localizeEntityField(uni)}
                </h3>
                <div className="mt-auto flex items-center justify-between border-t app-border pt-5">
                  <span className="text-sm font-medium app-text-muted transition group-hover:text-sky-600">{t('details')}</span>
                  <ArrowRight className="h-4 w-4 text-sky-600 transition group-hover:translate-x-1" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Favorites;
