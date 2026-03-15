import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Briefcase, Building2, ChevronLeft, ChevronRight, DollarSign, Eye, Filter, GitCompare, Grid, Heart, Home, Landmark, List, MapPin, Search, Sparkles, Star, Users, X } from 'lucide-react';
import { favoritesAPI, universitiesAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/useLanguage';
import { formatRating } from '../utils/formatRating';
import { cn } from '../utils/cn';

const COPY = {
  ru: {
    badge: 'Живой каталог', title: 'Каталог вузов и колледжей', subtitle: 'Подбирайте города, стоимость, формат и рейтинг без хаоса и лишних переходов.',
    helper: 'Соберите shortlist, сохраните сильные варианты и отправьте их в сравнение, когда будете готовы.',
    institutions: 'Учреждений', cities: 'Городов', compare: 'В сравнении', filtersActive: 'Активных фильтров', results: 'результатов', filters: 'Фильтры', reset: 'Сбросить',
    search: 'Поиск', searchPh: 'Название учреждения', city: 'Город', allCities: 'Все города', type: 'Тип', kind: 'Формат', rating: 'Мин. рейтинг',
    maxPrice: 'Макс. цена', any: 'Любая', dorm: 'Есть общежитие', sort: 'Сортировка', order: 'Порядок', desc: 'По убыванию', asc: 'По возрастанию',
    error: 'Не удалось загрузить каталог.', emptyTitle: 'Ничего не найдено', emptyText: 'Измените фильтры или сбросьте поиск.', prev: 'Назад', next: 'Вперед',
    page: 'Страница', of: 'из', details: 'Подробнее', addFav: 'Добавить в избранное', removeFav: 'Убрать из избранного', reg: 'Реестр', etl: 'Сайт ETL',
    programs: 'Программы', price: 'Стоимость', students: 'Студенты', employment: 'Трудоустройство', dormShort: 'Общежитие', na: 'н/д', notSpecified: 'Не указано',
    compareBtn: 'Сравнить', compareLimit: 'Можно сравнивать не более 4 учреждений.', compareMin: 'Выберите минимум 2 учреждения.',
    typeAll: 'Все типы', public: 'Государственный', private: 'Частный', international: 'Международный', unknown: 'Не указано',
    kindAll: 'Все учреждения', universities: 'Университеты', colleges: 'Колледжи', university: 'Университет', college: 'Колледж',
    sortRating: 'По рейтингу', sortStudents: 'По студентам', sortName: 'По названию',
    openFilters: 'Открыть фильтры', closeFilters: 'Закрыть фильтры', clearCompare: 'Очистить сравнение',
    filterHint: 'Комбинируйте город, формат, рейтинг и стоимость, чтобы быстро сузить выдачу.'
  },
  kz: {
    badge: 'Тірі каталог', title: 'ЖОО мен колледждер каталогы', subtitle: 'Қала, баға, формат және рейтингті артық ауысусыз таңдаңыз.',
    helper: 'Shortlist жинап, мықты нұсқаларды сақтап, дайын кезде салыстыруға жіберіңіз.',
    institutions: 'Мекеме', cities: 'Қала', compare: 'Салыстыруда', filtersActive: 'Белсенді сүзгі', results: 'нәтиже', filters: 'Сүзгілер', reset: 'Тазалау',
    search: 'Іздеу', searchPh: 'Мекеме атауы', city: 'Қала', allCities: 'Барлық қалалар', type: 'Түрі', kind: 'Формат', rating: 'Мин. рейтинг',
    maxPrice: 'Макс. баға', any: 'Кез келгені', dorm: 'Жатақхана бар', sort: 'Сұрыптау', order: 'Реті', desc: 'Кему ретімен', asc: 'Өсу ретімен',
    error: 'Каталогты жүктеу мүмкін болмады.', emptyTitle: 'Ештеңе табылмады', emptyText: 'Сүзгілерді өзгертіңіз немесе тазалаңыз.', prev: 'Артқа', next: 'Алға',
    page: 'Бет', of: 'ішінен', details: 'Толығырақ', addFav: 'Таңдаулыға қосу', removeFav: 'Таңдаулыдан алып тастау', reg: 'Реестр', etl: 'Сайт ETL',
    programs: 'Бағдарламалар', price: 'Құны', students: 'Студенттер', employment: 'Жұмысқа орналасу', dormShort: 'Жатақхана', na: 'жоқ', notSpecified: 'Көрсетілмеген',
    compareBtn: 'Салыстыру', compareLimit: 'Ең көбі 4 мекемені салыстыруға болады.', compareMin: 'Кемінде 2 мекемені таңдаңыз.',
    typeAll: 'Барлық түрлер', public: 'Мемлекеттік', private: 'Жекеменшік', international: 'Халықаралық', unknown: 'Көрсетілмеген',
    kindAll: 'Барлық мекемелер', universities: 'Университеттер', colleges: 'Колледждер', university: 'Университет', college: 'Колледж',
    sortRating: 'Рейтинг бойынша', sortStudents: 'Студент саны бойынша', sortName: 'Атауы бойынша',
    openFilters: 'Сүзгілерді ашу', closeFilters: 'Сүзгілерді жабу', clearCompare: 'Салыстыруды тазалау',
    filterHint: 'Қала, формат, рейтинг пен бағаны біріктіріп, іздеуді жылдам тарылтыңыз.'
  },
  en: {
    badge: 'Live catalog', title: 'Universities and colleges catalog', subtitle: 'Explore city, price, format, and rating in one calm, focused flow.',
    helper: 'Build a shortlist, save strong options, and send them into comparison when you are ready.',
    institutions: 'Institutions', cities: 'Cities', compare: 'In compare', filtersActive: 'Active filters', results: 'results', filters: 'Filters', reset: 'Reset',
    search: 'Search', searchPh: 'Institution name', city: 'City', allCities: 'All cities', type: 'Type', kind: 'Institution', rating: 'Min rating',
    maxPrice: 'Max price', any: 'Any', dorm: 'Dormitory available', sort: 'Sort by', order: 'Order', desc: 'Descending', asc: 'Ascending',
    error: 'Failed to load the catalog.', emptyTitle: 'No institutions found', emptyText: 'Adjust filters or reset the search.', prev: 'Previous', next: 'Next',
    page: 'Page', of: 'of', details: 'Details', addFav: 'Add to favorites', removeFav: 'Remove from favorites', reg: 'Registry', etl: 'Website ETL',
    programs: 'Programs', price: 'Price', students: 'Students', employment: 'Employment', dormShort: 'Dormitory', na: 'n/a', notSpecified: 'Not specified',
    compareBtn: 'Compare', compareLimit: 'You can compare up to 4 institutions.', compareMin: 'Select at least 2 institutions.',
    typeAll: 'All types', public: 'Public', private: 'Private', international: 'International', unknown: 'Unknown',
    kindAll: 'All institutions', universities: 'Universities', colleges: 'Colleges', university: 'University', college: 'College',
    sortRating: 'By rating', sortStudents: 'By students', sortName: 'By name',
    openFilters: 'Open filters', closeFilters: 'Close filters', clearCompare: 'Clear comparison',
    filterHint: 'Combine city, format, rating, and price to narrow the results quickly.'
  },
};

const readFilters = (searchParams) => ({
  query: searchParams.get('query') || '', city: searchParams.get('city') || '', type: searchParams.get('type') || '', institution_kind: searchParams.get('institution_kind') || '',
  min_rating: searchParams.get('min_rating') || '', max_price: searchParams.get('max_price') || '', has_dormitory: searchParams.get('has_dormitory') === 'true',
  sort_by: searchParams.get('sort_by') || 'rating', sort_order: searchParams.get('sort_order') || 'desc', page: Number(searchParams.get('page') || '1'),
});

const createParams = (filters) => {
  const params = { sort_by: filters.sort_by, sort_order: filters.sort_order, page: filters.page, per_page: 12 };
  if (filters.query) params.query = filters.query;
  if (filters.city) params.city = filters.city;
  if (filters.type) params.type = filters.type;
  if (filters.institution_kind) params.institution_kind = filters.institution_kind;
  if (filters.min_rating) params.min_rating = Number(filters.min_rating);
  if (filters.max_price) params.max_price = Number(filters.max_price);
  if (filters.has_dormitory) params.has_dormitory = true;
  return params;
};

const Metric = ({ label, value }) => (
  <div className="student-hero-panel rounded-[1.5rem] px-4 py-4">
    <div className="text-xs font-semibold uppercase tracking-[0.2em] app-text-muted">{label}</div>
    <div className="mt-3 text-2xl font-bold text-[color:var(--text)]">{value}</div>
  </div>
);

const Field = ({ icon, label, children }) => {
  const IconComponent = icon;
  return <div className="space-y-2"><label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] app-text-muted"><IconComponent className="h-3.5 w-3.5" />{label}</label>{children}</div>;
};

const Stat = ({ icon, label, value }) => {
  const IconComponent = icon;
  return <div className="student-pill rounded-2xl px-3 py-3"><div className="flex items-center gap-1 text-[11px] uppercase tracking-wide app-text-muted"><IconComponent className="h-3 w-3" />{label}</div><div className="mt-1 text-sm font-semibold text-[color:var(--text)]">{value}</div></div>;
};

const InstitutionCard = ({ uni, viewMode, isBusy, isInCompare, onToggleFavorite, onToggleCompare, onOpen, copy, localizeEntityField, formatMoney, formatDate, formatType, formatKind }) => {
  // Добавляем состояние для отслеживания ошибки загрузки картинки
  const [imageError, setImageError] = useState(false);
  
  const name = localizeEntityField(uni);
  const students = uni.students_count ? (uni.students_count >= 1000 ? `${(uni.students_count / 1000).toFixed(1)}k` : uni.students_count.toString()) : copy.na;
  
  return (
    <Card className={cn('group overflow-hidden p-0', viewMode === 'list' && 'xl:flex')}>
      <button type="button" onClick={onOpen} className={cn('relative isolate flex overflow-hidden bg-gradient-to-br from-sky-100 via-white to-cyan-100 text-white', viewMode === 'list' ? 'xl:min-h-full xl:w-72 xl:shrink-0' : 'h-52')}>
        
        {/* Обновленный блок вывода картинки с обработчиком onError */}
        {uni.logo_url && !imageError ? (
          <img 
            src={uni.logo_url} 
            alt={name} 
            onError={() => setImageError(true)} 
            className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105" 
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[color:var(--muted)]">
            <Building2 className="h-14 w-14" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-slate-950/15 to-transparent" />
        <div className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-sm backdrop-blur"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{formatRating(uni.rating)}</div>
        <div className="absolute bottom-4 left-4 inline-flex items-center gap-1 rounded-full bg-black/40 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm"><MapPin className="h-3 w-3" />{uni.city}</div>
      </button>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">{formatKind(uni.institution_kind)}</span>
              <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700">{formatType(uni.type)}</span>
              {uni.has_dormitory && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">{copy.dormShort}</span>}
            </div>
            <h3 className="mt-4 text-xl font-semibold text-[color:var(--text)]">{name}</h3>
          </div>
          <button type="button" onClick={onToggleFavorite} disabled={isBusy} aria-label={uni.is_favorite ? copy.removeFav : copy.addFav} className={cn('inline-flex h-10 w-10 items-center justify-center rounded-xl border transition', uni.is_favorite ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100' : 'border-[color:var(--border)] bg-[color:var(--surface-solid)] app-text-muted hover:bg-[color:var(--surface-muted)] hover:text-[color:var(--text)]', isBusy && 'cursor-wait opacity-70')}><Heart className={cn('h-4 w-4', uni.is_favorite && 'fill-current')} /></button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat icon={BookOpen} label={copy.programs} value={uni.programs_count ?? 0} />
          <Stat icon={DollarSign} label={copy.price} value={formatMoney(uni.min_price)} />
          <Stat icon={Users} label={copy.students} value={students} />
          <Stat icon={Briefcase} label={copy.employment} value={uni.employment_rate != null ? `${uni.employment_rate}%` : copy.na} />
        </div>
        {(uni.last_synced_at || uni.last_enriched_at) && <div className="mt-4 flex flex-wrap gap-2 text-xs">{uni.last_synced_at && <span className="student-pill rounded-full px-3 py-1.5">{copy.reg}: {formatDate(uni.last_synced_at)}</span>}{uni.last_enriched_at && <span className="rounded-full bg-cyan-50 px-3 py-1.5 text-cyan-700">{copy.etl}: {formatDate(uni.last_enriched_at)}</span>}</div>}
        <div className="mt-5 flex gap-2 border-t app-border pt-5">
          <button type="button" onClick={onOpen} className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[color:var(--accent-strong)] px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95"><Eye className="h-4 w-4" />{copy.details}</button>
          <button type="button" onClick={onToggleCompare} className={cn('inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium transition', isInCompare ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-[color:var(--border)] bg-[color:var(--surface-solid)] text-[color:var(--text-soft)] hover:bg-[color:var(--surface-muted)]')}><GitCompare className="h-4 w-4" />{copy.compareBtn}</button>
        </div>
      </div>
    </Card>
  );
};

const Catalog = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { language, localizeEntityField } = useLanguage();
  const copy = COPY[language] || COPY.ru;
  const locale = language === 'kz' ? 'kk-KZ' : language === 'ru' ? 'ru-RU' : 'en-US';
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => readFilters(searchParams));
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [favoriteBusyId, setFavoriteBusyId] = useState(null);
  const [compareNotice, setCompareNotice] = useState('');
  const [compareList, setCompareList] = useState(() => {
    const saved = localStorage.getItem('universityCompareIds');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });

  useEffect(() => {
    setFilters(readFilters(searchParams));
  }, [searchParams]);

  useEffect(() => {
    if (!compareNotice) return undefined;

    const timeoutId = window.setTimeout(() => {
      setCompareNotice('');
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [compareNotice]);

  useEffect(() => {
    if (!showFilters) {
      document.body.style.overflow = '';
      return undefined;
    }

    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [showFilters]);

  const params = useMemo(() => createParams(filters), [filters]);
  const typeOptions = [{ value: '', label: copy.typeAll }, { value: 'public', label: copy.public }, { value: 'private', label: copy.private }, { value: 'international', label: copy.international }];
  const kindOptions = [{ value: '', label: copy.kindAll }, { value: 'university', label: copy.universities }, { value: 'college', label: copy.colleges }];
  const sortOptions = [{ value: 'rating', label: copy.sortRating }, { value: 'students', label: copy.sortStudents }, { value: 'name', label: copy.sortName }];

  const { data: catalogData, isLoading, isError } = useQuery({ queryKey: ['catalog', params, isAuthenticated], queryFn: () => universitiesAPI.getAll(params).then((res) => res.data) });
  const { data: citiesData } = useQuery({ queryKey: ['catalog-cities'], queryFn: () => universitiesAPI.getCities().then((res) => res.data) });

  const favoriteMutation = useMutation({
    mutationFn: async ({ universityId, isFavorite }) => {
      if (!isAuthenticated) throw new Error('AUTH_REQUIRED');
      setFavoriteBusyId(universityId);
      return isFavorite ? favoritesAPI.removeFromFavorites(universityId) : favoritesAPI.addToFavorites(universityId);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['catalog'] }); queryClient.invalidateQueries({ queryKey: ['favorites'] }); },
    onError: (error) => { if (error.message === 'AUTH_REQUIRED') navigate('/login'); },
    onSettled: () => setFavoriteBusyId(null),
  });

  const universities = catalogData?.universities || [];
  const cities = citiesData?.cities || [];
  const page = catalogData?.page || filters.page;
  const totalPages = catalogData?.total_pages || 1;
  const activeFiltersCount = [filters.query, filters.city, filters.type, filters.institution_kind, filters.min_rating, filters.max_price].filter(Boolean).length + (filters.has_dormitory ? 1 : 0);

  const updateFilters = (patch) => {
    const next = { ...filters, ...patch, page: Object.prototype.hasOwnProperty.call(patch, 'page') ? patch.page : 1 };
    const nextParams = new URLSearchParams();
    Object.entries(next).forEach(([key, value]) => { if (value !== '' && value !== false && value != null) nextParams.set(key, String(value)); });
    setSearchParams(nextParams);
  };

  const formatMoney = (value) => value == null ? copy.notSpecified : `${Number(value).toLocaleString(locale)} KZT`;
  const formatDate = (value) => value ? new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value)) : null;
  const formatType = (value) => ({ public: copy.public, private: copy.private, international: copy.international }[value] || copy.unknown);
  const formatKind = (value) => ({ university: copy.university, college: copy.college }[value] || copy.kind);

  const toggleCompare = (id) => {
    const next = new Set(compareList);
    if (next.has(id)) next.delete(id);
    else if (next.size < 4) next.add(id);
    else { setCompareNotice(copy.compareLimit); return; }
    setCompareList(next);
    localStorage.setItem('universityCompareIds', JSON.stringify(Array.from(next)));
  };

  const openCompare = () => {
    if (compareList.size < 2) { setCompareNotice(copy.compareMin); return; }
    navigate(`/compare?ids=${Array.from(compareList).join(',')}`);
  };

  const clearCompare = () => {
    setCompareList(new Set());
    localStorage.setItem('universityCompareIds', JSON.stringify([]));
  };

  return (
    <div className="space-y-6">
      <section className="student-hero rounded-[2rem] px-6 py-8 sm:px-8">
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1.25fr_0.85fr] lg:items-end">
          <div className="max-w-3xl">
            <div className="student-hero-chip inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
              <Sparkles className="h-4 w-4 text-sky-500" />
              {copy.badge}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[color:var(--text)] sm:text-5xl">{copy.title}</h1>
            <p className="mt-3 text-sm leading-7 app-text-muted sm:text-base">{copy.subtitle}</p>
            <p className="mt-3 max-w-2xl text-sm leading-7 app-text-muted">{copy.helper}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Metric label={copy.institutions} value={catalogData?.total || universities.length} />
            <Metric label={copy.cities} value={cities.length} />
            <Metric label={copy.compare} value={compareList.size} />
            <Metric label={copy.filtersActive} value={activeFiltersCount} />
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="student-pill rounded-full px-4 py-2 text-sm font-medium"><span className="font-semibold text-[color:var(--text)]">{catalogData?.total || 0}</span> {copy.results}</span>
          {activeFiltersCount > 0 && <span className="student-pill rounded-full px-4 py-2 text-sm font-medium">{copy.filters}: <span className="font-semibold text-[color:var(--text)]">{activeFiltersCount}</span></span>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] p-1 shadow-sm">
            <button type="button" onClick={() => setViewMode('grid')} className={cn('rounded-xl p-2 transition', viewMode === 'grid' ? 'bg-[color:var(--accent-strong)] text-white' : 'app-text-muted hover:bg-[color:var(--surface-muted)] hover:text-[color:var(--text)]')}><Grid className="h-4 w-4" /></button>
            <button type="button" onClick={() => setViewMode('list')} className={cn('rounded-xl p-2 transition', viewMode === 'list' ? 'bg-[color:var(--accent-strong)] text-white' : 'app-text-muted hover:bg-[color:var(--surface-muted)] hover:text-[color:var(--text)]')}><List className="h-4 w-4" /></button>
          </div>
          {compareList.size > 0 && <>
            <button type="button" onClick={openCompare} className="inline-flex items-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"><GitCompare className="h-4 w-4" />{copy.compareBtn} ({compareList.size})</button>
            <button type="button" onClick={clearCompare} className="inline-flex items-center gap-2 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-4 py-2.5 text-sm font-medium text-[color:var(--text-soft)] transition hover:bg-[color:var(--surface-muted)]"><X className="h-4 w-4" />{copy.clearCompare}</button>
          </>}
          <button type="button" onClick={() => setShowFilters(true)} className="inline-flex items-center gap-2 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-4 py-2.5 text-sm font-medium text-[color:var(--text-soft)] transition hover:bg-[color:var(--surface-muted)] lg:hidden"><Filter className="h-4 w-4" />{copy.openFilters}</button>
        </div>
      </div>

      {compareNotice && (
        <Card className="flex items-start justify-between gap-3 border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <div>{compareNotice}</div>
          <button type="button" onClick={() => setCompareNotice('')} className="rounded-lg p-1 transition hover:bg-amber-100">
            <X className="h-4 w-4" />
          </button>
        </Card>
      )}

      {showFilters && <button type="button" onClick={() => setShowFilters(false)} className="fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-sm lg:hidden" aria-label={copy.closeFilters} />}

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className={cn('fixed inset-y-0 left-0 z-40 w-full max-w-sm p-4 transition-transform duration-300 lg:static lg:w-auto lg:max-w-none lg:p-0', showFilters ? 'translate-x-0' : '-translate-x-full lg:translate-x-0')}>
          <Card className="space-y-4 p-4 lg:sticky lg:top-24">
            <div className="flex items-center justify-between"><div><div className="flex items-center gap-2 text-sm font-semibold text-[color:var(--text)]"><Filter className="h-4 w-4 text-sky-600" />{copy.filters}</div><p className="mt-2 text-xs leading-6 app-text-muted">{copy.filterHint}</p></div><div className="flex items-center gap-2"><button type="button" onClick={() => setSearchParams(new URLSearchParams())} className="text-xs font-medium text-sky-700 hover:text-sky-800">{copy.reset}</button><button type="button" onClick={() => setShowFilters(false)} className="rounded-lg p-1 app-text-muted transition hover:bg-[color:var(--surface-muted)] hover:text-[color:var(--text)] lg:hidden"><X className="h-4 w-4" /></button></div></div>
            <Field icon={Search} label={copy.search}><input type="text" value={filters.query} onChange={(e) => updateFilters({ query: e.target.value })} placeholder={copy.searchPh} className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-3 py-3 text-sm text-[color:var(--text-soft)] outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10" /></Field>
            <Field icon={MapPin} label={copy.city}><select value={filters.city} onChange={(e) => updateFilters({ city: e.target.value })} className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-3 py-3 text-sm text-[color:var(--text-soft)] outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"><option value="">{copy.allCities}</option>{cities.map((city) => <option key={city.name} value={city.name}>{city.name} ({city.count})</option>)}</select></Field>
            <Field icon={Building2} label={copy.type}><select value={filters.type} onChange={(e) => updateFilters({ type: e.target.value })} className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-3 py-3 text-sm text-[color:var(--text-soft)] outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">{typeOptions.map((option) => <option key={option.value || 'all'} value={option.value}>{option.label}</option>)}</select></Field>
            <Field icon={Landmark} label={copy.kind}><select value={filters.institution_kind} onChange={(e) => updateFilters({ institution_kind: e.target.value })} className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-3 py-3 text-sm text-[color:var(--text-soft)] outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">{kindOptions.map((option) => <option key={option.value || 'all-kinds'} value={option.value}>{option.label}</option>)}</select></Field>
            <Field icon={Star} label={copy.rating}><div className="grid grid-cols-2 gap-2">{[2, 3, 4, 4.5].map((value) => { const active = Number(filters.min_rating) === value; return <button key={value} type="button" onClick={() => updateFilters({ min_rating: active ? '' : String(value) })} className={cn('rounded-2xl border px-3 py-3 text-sm font-medium transition', active ? 'border-amber-300 bg-amber-50 text-amber-700' : 'border-[color:var(--border)] bg-[color:var(--surface-solid)] text-[color:var(--text-soft)] hover:bg-[color:var(--surface-muted)]')}>{value}+</button>; })}</div></Field>
            <Field icon={DollarSign} label={copy.maxPrice}><select value={filters.max_price} onChange={(e) => updateFilters({ max_price: e.target.value })} className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-3 py-3 text-sm text-[color:var(--text-soft)] outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"><option value="">{copy.any}</option><option value="1000000">1,000,000 KZT</option><option value="2000000">2,000,000 KZT</option><option value="3000000">3,000,000 KZT</option><option value="5000000">5,000,000 KZT</option></select></Field>
            <label className="student-pill flex items-center gap-3 rounded-2xl px-4 py-3 text-sm"><input type="checkbox" checked={filters.has_dormitory} onChange={(e) => updateFilters({ has_dormitory: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-sky-600" /><Home className="h-4 w-4 text-sky-600" />{copy.dorm}</label>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1"><Field icon={Briefcase} label={copy.sort}><select value={filters.sort_by} onChange={(e) => updateFilters({ sort_by: e.target.value })} className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-3 py-3 text-sm text-[color:var(--text-soft)] outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">{sortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></Field><Field icon={ChevronRight} label={copy.order}><select value={filters.sort_order} onChange={(e) => updateFilters({ sort_order: e.target.value })} className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-3 py-3 text-sm text-[color:var(--text-soft)] outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"><option value="desc">{copy.desc}</option><option value="asc">{copy.asc}</option></select></Field></div>
          </Card>
        </aside>
        <div className="space-y-4">
          {isLoading ? <div className={cn('grid gap-4', viewMode === 'grid' ? 'md:grid-cols-2 xl:grid-cols-2' : 'grid-cols-1')}>{Array.from({ length: 6 }).map((_, i) => <div key={`catalog-skeleton-${i}`} className="h-80 animate-pulse rounded-[1.75rem] border border-[color:var(--border)] bg-[color:var(--surface-solid)]" />)}</div> : isError ? <Card className="p-10 text-center text-sm text-rose-600">{copy.error}</Card> : universities.length === 0 ? <Card className="student-cta-card p-10 text-center"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100"><Search className="h-7 w-7 text-slate-400" /></div><h2 className="text-xl font-semibold text-[color:var(--text)]">{copy.emptyTitle}</h2><p className="mt-2 text-sm app-text-muted">{copy.emptyText}</p></Card> : <><div className={cn('grid gap-4', viewMode === 'grid' ? 'md:grid-cols-2 xl:grid-cols-2' : 'grid-cols-1')}>{universities.map((uni) => <InstitutionCard key={uni.id} uni={uni} viewMode={viewMode} isBusy={favoriteBusyId === uni.id && favoriteMutation.isPending} isInCompare={compareList.has(uni.id)} onToggleFavorite={() => favoriteMutation.mutate({ universityId: uni.id, isFavorite: Boolean(uni.is_favorite) })} onToggleCompare={() => toggleCompare(uni.id)} onOpen={() => navigate(`/university/${uni.id}`)} copy={copy} localizeEntityField={localizeEntityField} formatMoney={formatMoney} formatDate={formatDate} formatType={formatType} formatKind={formatKind} />)}</div><div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-solid)] px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"><button type="button" onClick={() => updateFilters({ page: Math.max(1, page - 1) })} disabled={page <= 1} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[color:var(--border)] px-3 py-2 text-sm font-medium text-[color:var(--text-soft)] transition hover:bg-[color:var(--surface-muted)] disabled:cursor-not-allowed disabled:opacity-50"><ChevronLeft className="h-4 w-4" />{copy.prev}</button><div className="text-center text-sm app-text-muted">{copy.page} <span className="font-semibold text-[color:var(--text)]">{page}</span> {copy.of} <span className="font-semibold text-[color:var(--text)]">{totalPages}</span></div><button type="button" onClick={() => updateFilters({ page: Math.min(totalPages, page + 1) })} disabled={page >= totalPages} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[color:var(--border)] px-3 py-2 text-sm font-medium text-[color:var(--text-soft)] transition hover:bg-[color:var(--surface-muted)] disabled:cursor-not-allowed disabled:opacity-50">{copy.next}<ChevronRight className="h-4 w-4" /></button></div></>}
        </div>
      </div>
    </div>
  );
};

export default Catalog;
