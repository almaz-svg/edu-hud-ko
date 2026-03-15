import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, MapPin, Star } from 'lucide-react';
import { favoritesAPI } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { formatRating } from '../utils/formatRating';
import { usePageTranslations } from '../utils/usePageTranslations';

const messages = {
  ru: {
    loginTitle: 'Войдите в систему',
    loginText: 'Чтобы сохранять учреждения в избранное и возвращаться к ним позже.',
    loginButton: 'Войти в аккаунт',
    loading: 'Загрузка избранного...',
    error: 'Ошибка загрузки данных',
    title: 'Мое избранное',
    empty: 'Вы пока ничего не добавили в избранное.',
    openCatalog: 'Перейти в каталог',
    details: 'Подробнее',
  },
  kz: {
    loginTitle: 'Жүйеге кіріңіз',
    loginText: 'Мекемелерді таңдаулыға сақтап, кейін қайта оралу үшін.',
    loginButton: 'Аккаунтқа кіру',
    loading: 'Таңдаулылар жүктелуде...',
    error: 'Деректерді жүктеу қатесі',
    title: 'Менің таңдаулыларым',
    empty: 'Сіз әлі таңдаулыға ештеңе қоспадыңыз.',
    openCatalog: 'Каталогқа өту',
    details: 'Толығырақ',
  },
  en: {
    loginTitle: 'Log in',
    loginText: 'Save institutions to favorites and come back to them later.',
    loginButton: 'Log in',
    loading: 'Loading favorites...',
    error: 'Failed to load data',
    title: 'My favorites',
    empty: 'You have not added anything to favorites yet.',
    openCatalog: 'Open catalog',
    details: 'Details',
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
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-4 text-center">
        <div className="mb-4 rounded-full bg-slate-100 p-4"><Heart className="h-8 w-8 text-slate-400" /></div>
        <h2 className="mb-2 text-2xl font-bold text-slate-900">{t('loginTitle')}</h2>
        <p className="mb-6 max-w-md text-slate-500">{t('loginText')}</p>
        <button onClick={() => navigate('/login')} className="rounded-xl bg-primary-600 px-8 py-2.5 font-semibold text-white transition hover:bg-primary-700">
          {t('loginButton')}
        </button>
      </div>
    );
  }

  if (isLoading) return <div className="p-8 text-center text-slate-500">{t('loading')}</div>;
  if (isError) return <div className="p-8 text-center text-red-500">{t('error')}</div>;

  return (
    <div className="min-h-screen">
      <h1 className="mb-8 flex items-center gap-3 text-3xl font-bold text-slate-900">
        {t('title')} <span className="text-lg font-normal text-slate-400">({favorites?.length || 0})</span>
      </h1>

      {favorites?.length === 0 ? (
        <Card className="border-2 border-dashed py-16 text-center">
          <p className="mb-6 text-lg text-slate-500">{t('empty')}</p>
          <button onClick={() => navigate('/catalog')} className="font-medium text-primary-600 hover:underline">
            {t('openCatalog')} →
          </button>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {favorites.map((uni) => (
            <Card
              key={uni.id}
              hover
              padding="p-0"
              onClick={() => navigate(`/university/${uni.id}`)}
              className="group flex h-full cursor-pointer flex-col"
            >
              <div className="relative h-32 overflow-hidden bg-slate-100">
                <div className="absolute inset-0 bg-primary-900/10"></div>
                {uni.logo_url && (
                  <img src={uni.logo_url} className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105" alt={localizeEntityField(uni)} />
                )}
                <div className="absolute right-3 top-3 flex items-center gap-1 rounded-lg bg-white/90 px-2 py-1 text-xs font-bold shadow-sm backdrop-blur">
                  <Star className="h-3 w-3 fill-current text-orange-400" /> {formatRating(uni.rating)}
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <h3 className="mb-1 line-clamp-2 text-lg font-bold text-slate-900 transition group-hover:text-primary-600">{localizeEntityField(uni)}</h3>
                <div className="mb-4 flex items-center gap-2 text-sm text-slate-500">
                  <MapPin className="h-3.5 w-3.5" />
                  {uni.city}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-sm font-medium text-slate-400 transition group-hover:text-primary-600">{t('details')}</span>
                  <ArrowRight className="h-4 w-4 text-primary-600 transition group-hover:translate-x-1" />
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
