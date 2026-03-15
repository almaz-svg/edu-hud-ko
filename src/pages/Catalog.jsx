import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Briefcase, Building2, ChevronLeft, ChevronRight, DollarSign, Eye, Filter, GitCompare, Grid, Heart, Home, Landmark, List, MapPin, Search, Star, Users, X } from 'lucide-react';
import { favoritesAPI, universitiesAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/useLanguage';
import { formatRating } from '../utils/formatRating';
import { cn } from '../utils/cn';

const COPY = {
  ru: {
    badge: 'Живой каталог', title: 'Каталог вузов и колледжей', subtitle: 'Поиск, избранное, сравнение и свежесть данных в одном экране.',
    institutions: 'Учреждений', cities: 'Городов', compare: 'В сравнении', results: 'результатов', filters: 'Фильтры', reset: 'Сбросить',
    search: 'Поиск', searchPh: 'Название учреждения', city: 'Город', allCities: 'Все города', type: 'Тип', kind: 'Формат', rating: 'Мин. рейтинг',
    maxPrice: 'Макс. цена', any: 'Любая', dorm: 'Есть общежитие', sort: 'Сортировка', order: 'Порядок', desc: 'По убыванию', asc: 'По возрастанию',
    error: 'Не удалось загрузить каталог.', emptyTitle: 'Ничего не найдено', emptyText: 'Измените фильтры или сбросьте поиск.', prev: 'Назад', next: 'Вперед',
    page: 'Страница', of: 'из', details: 'Подробнее', addFav: 'Добавить в избранное', removeFav: 'Убрать из избранного', reg: 'Реестр', etl: 'Сайт ETL',
    programs: 'Программы', price: 'Стоимость', students: 'Студенты', employment: 'Трудоустройство', dormShort: 'Общежитие', na: 'н/д', notSpecified: 'Не указано',
    compareBtn: 'Сравнить', compareLimit: 'Можно сравнивать не более 4 учреждений.', compareMin: 'Выберите минимум 2 учреждения.',
    typeAll: 'Все типы', public: 'Государственный', private: 'Частный', international: 'Международный', unknown: 'Не указано',
    kindAll: 'Все учреждения', universities: 'Университеты', colleges: 'Колледжи', university: 'Университет', college: 'Колледж',
    sortRating: 'По рейтингу', sortStudents: 'По студентам', sortName: 'По названию'
  },
  kz: {
    badge: 'Тірі каталог', title: 'ЖОО мен колледждер каталогы', subtitle: 'Іздеу, таңдаулылар, салыстыру және дерек өзектілігі бір экранда.',
    institutions: 'Мекеме', cities: 'Қала', compare: 'Салыстыруда', results: 'нәтиже', filters: 'Сүзгілер', reset: 'Тазалау',
    search: 'Іздеу', searchPh: 'Мекеме атауы', city: 'Қала', allCities: 'Барлық қалалар', type: 'Түрі', kind: 'Формат', rating: 'Мин. рейтинг',
    maxPrice: 'Макс. баға', any: 'Кез келгені', dorm: 'Жатақхана бар', sort: 'Сұрыптау', order: 'Реті', desc: 'Кему ретімен', asc: 'Өсу ретімен',
    error: 'Каталогты жүктеу мүмкін болмады.', emptyTitle: 'Ештеңе табылмады', emptyText: 'Сүзгілерді өзгертіңіз немесе тазалаңыз.', prev: 'Артқа', next: 'Алға',
    page: 'Бет', of: 'ішінен', details: 'Толығырақ', addFav: 'Таңдаулыға қосу', removeFav: 'Таңдаулыдан алып тастау', reg: 'Реестр', etl: 'Сайт ETL',
    programs: 'Бағдарламалар', price: 'Құны', students: 'Студенттер', employment: 'Жұмысқа орналасу', dormShort: 'Жатақхана', na: 'жоқ', notSpecified: 'Көрсетілмеген',
    compareBtn: 'Салыстыру', compareLimit: 'Ең көбі 4 мекемені салыстыруға болады.', compareMin: 'Кемінде 2 мекемені таңдаңыз.',
    typeAll: 'Барлық түрлер', public: 'Мемлекеттік', private: 'Жекеменшік', international: 'Халықаралық', unknown: 'Көрсетілмеген',
    kindAll: 'Барлық мекемелер', universities: 'Университеттер', colleges: 'Колледждер', university: 'Университет', college: 'Колледж',
    sortRating: 'Рейтинг бойынша', sortStudents: 'Студент саны бойынша', sortName: 'Атауы бойынша'
  },
  en: {
    badge: 'Live catalog', title: 'Universities and colleges catalog', subtitle: 'Search, favorites, comparison, and data freshness in one screen.',
    institutions: 'Institutions', cities: 'Cities', compare: 'In compare', results: 'results', filters: 'Filters', reset: 'Reset',
    search: 'Search', searchPh: 'Institution name', city: 'City', allCities: 'All cities', type: 'Type', kind: 'Institution', rating: 'Min rating',
    maxPrice: 'Max price', any: 'Any', dorm: 'Dormitory available', sort: 'Sort by', order: 'Order', desc: 'Descending', asc: 'Ascending',
    error: 'Failed to load the catalog.', emptyTitle: 'No institutions found', emptyText: 'Adjust filters or reset the search.', prev: 'Previous', next: 'Next',
    page: 'Page', of: 'of', details: 'Details', addFav: 'Add to favorites', removeFav: 'Remove from favorites', reg: 'Registry', etl: 'Website ETL',
    programs: 'Programs', price: 'Price', students: 'Students', employment: 'Employment', dormShort: 'Dormitory', na: 'n/a', notSpecified: 'Not specified',
    compareBtn: 'Compare', compareLimit: 'You can compare up to 4 institutions.', compareMin: 'Select at least 2 institutions.',
    typeAll: 'All types', public: 'Public', private: 'Private', international: 'International', unknown: 'Unknown',
    kindAll: 'All institutions', universities: 'Universities', colleges: 'Colleges', university: 'University', college: 'College',
    sortRating: 'By rating', sortStudents: 'By students', sortName: 'By name'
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
  <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-4 backdrop-blur-sm"><div className="text-2xl font-bold">{value}</div><div className="mt-1 text-xs uppercase tracking-[0.2em] text-blue-100">{label}</div></div>
);

const Field = ({ icon, label, children }) => {
  const IconComponent = icon;
  return <div className="space-y-2"><label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500"><IconComponent className="h-3.5 w-3.5" />{label}</label>{children}</div>;
};

const Stat = ({ icon, label, value }) => {
  const IconComponent = icon;
  return <div className="rounded-2xl bg-slate-50 px-3 py-2"><div className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-slate-400"><IconComponent className="h-3 w-3" />{label}</div><div className="mt-1 text-sm font-semibold text-slate-900">{value}</div></div>;
};

const InstitutionCard = ({ uni, viewMode, isBusy, isInCompare, onToggleFavorite, onToggleCompare, onOpen, copy, localizeEntityField, formatMoney, formatDate, formatType, formatKind }) => {
  const name = localizeEntityField(uni);
  const students = uni.students_count ? (uni.students_count >= 1000 ? `${(uni.students_count / 1000).toFixed(1)}k` : uni.students_count.toString()) : copy.na;
  return (
    <Card className={cn('overflow-hidden border-slate-200 p-0 shadow-sm transition hover:-translate-y-1 hover:shadow-lg', viewMode === 'list' && 'md:flex')}>
      <button type="button" onClick={onOpen} className={cn('relative flex items-center justify-center overflow-hidden bg-linear-to-br from-slate-900 via-slate-800 to-sky-800 text-white', viewMode === 'list' ? 'md:w-64 md:shrink-0' : 'h-44')}>
        {uni.logo_url ? <img src={uni.logo_url} alt={name} className="h-full w-full object-cover opacity-80" /> : <Building2 className="h-14 w-14 text-white/70" />}
        <div className="absolute inset-0 bg-slate-950/25" />
        <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-sm"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{formatRating(uni.rating)}</div>
        <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-xs font-medium backdrop-blur-sm"><MapPin className="h-3 w-3" />{uni.city}</div>
      </button>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{name}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">{formatKind(uni.institution_kind)}</span>
              <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700">{formatType(uni.type)}</span>
              {uni.has_dormitory && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">{copy.dormShort}</span>}
            </div>
          </div>
          <button type="button" onClick={onToggleFavorite} disabled={isBusy} aria-label={uni.is_favorite ? copy.removeFav : copy.addFav} className={cn('inline-flex h-10 w-10 items-center justify-center rounded-xl border transition', uni.is_favorite ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50', isBusy && 'cursor-wait opacity-70')}><Heart className={cn('h-4 w-4', uni.is_favorite && 'fill-current')} /></button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat icon={BookOpen} label={copy.programs} value={uni.programs_count ?? 0} />
          <Stat icon={DollarSign} label={copy.price} value={formatMoney(uni.min_price)} />
          <Stat icon={Users} label={copy.students} value={students} />
          <Stat icon={Briefcase} label={copy.employment} value={uni.employment_rate != null ? `${uni.employment_rate}%` : copy.na} />
        </div>
        {(uni.last_synced_at || uni.last_enriched_at) && <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">{uni.last_synced_at && <span className="rounded-full bg-slate-100 px-2.5 py-1">{copy.reg}: {formatDate(uni.last_synced_at)}</span>}{uni.last_enriched_at && <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-cyan-700">{copy.etl}: {formatDate(uni.last_enriched_at)}</span>}</div>}
        <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onOpen} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"><Eye className="h-4 w-4" />{copy.details}</button>
          <button type="button" onClick={onToggleCompare} className={cn('inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition', isInCompare ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50')}><GitCompare className="h-4 w-4" />{copy.compareBtn}</button>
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

  return (
    <div className="min-h-screen space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-sky-700 via-blue-700 to-cyan-600 px-6 py-8 text-white shadow-xl shadow-sky-900/15">
        <div className="absolute -right-16 -top-12 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div className="space-y-4"><div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur-sm"><Landmark className="h-4 w-4" />{copy.badge}</div><div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{copy.title}</h1><p className="mt-2 max-w-2xl text-sm text-blue-50 sm:text-base">{copy.subtitle}</p></div></div>
          <div className="grid gap-3 sm:grid-cols-3"><Metric label={copy.institutions} value={catalogData?.total || universities.length} /><Metric label={copy.cities} value={cities.length} /><Metric label={copy.compare} value={compareList.size} /></div>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-slate-600"><span className="font-semibold text-slate-900">{catalogData?.total || 0}</span> {copy.results}</div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm"><button type="button" onClick={() => setViewMode('grid')} className={cn('rounded-lg p-2 transition', viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100')}><Grid className="h-4 w-4" /></button><button type="button" onClick={() => setViewMode('list')} className={cn('rounded-lg p-2 transition', viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100')}><List className="h-4 w-4" /></button></div>
          {compareList.size > 0 && <button type="button" onClick={openCompare} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"><GitCompare className="h-4 w-4" />{copy.compareBtn} ({compareList.size})</button>}
          <button type="button" onClick={() => setShowFilters((prev) => !prev)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 lg:hidden"><Filter className="h-4 w-4" />{copy.filters}</button>
        </div>
      </div>
      {compareNotice && (
        <Card className="flex items-start justify-between gap-3 border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 shadow-sm">
          <div>{compareNotice}</div>
          <button type="button" onClick={() => setCompareNotice('')} className="rounded-lg p-1 text-amber-700 transition hover:bg-amber-100">
            <X className="h-4 w-4" />
          </button>
        </Card>
      )}
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className={cn(showFilters ? 'block' : 'hidden lg:block')}>
          <Card className="space-y-4 border-slate-200 p-4 shadow-sm lg:sticky lg:top-24">
            <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Filter className="h-4 w-4 text-sky-600" />{copy.filters}</div><div className="flex items-center gap-2"><button type="button" onClick={() => setSearchParams(new URLSearchParams())} className="text-xs font-medium text-sky-700 hover:text-sky-800">{copy.reset}</button><button type="button" onClick={() => setShowFilters(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"><X className="h-4 w-4" /></button></div></div>
            <Field icon={Search} label={copy.search}><input type="text" value={filters.query} onChange={(e) => updateFilters({ query: e.target.value })} placeholder={copy.searchPh} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10" /></Field>
            <Field icon={MapPin} label={copy.city}><select value={filters.city} onChange={(e) => updateFilters({ city: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"><option value="">{copy.allCities}</option>{cities.map((city) => <option key={city.name} value={city.name}>{city.name} ({city.count})</option>)}</select></Field>
            <Field icon={Building2} label={copy.type}><select value={filters.type} onChange={(e) => updateFilters({ type: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">{typeOptions.map((option) => <option key={option.value || 'all'} value={option.value}>{option.label}</option>)}</select></Field>
            <Field icon={Landmark} label={copy.kind}><select value={filters.institution_kind} onChange={(e) => updateFilters({ institution_kind: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">{kindOptions.map((option) => <option key={option.value || 'all-kinds'} value={option.value}>{option.label}</option>)}</select></Field>
            <Field icon={Star} label={copy.rating}><div className="grid grid-cols-2 gap-2">{[2, 3, 4, 4.5].map((value) => { const active = Number(filters.min_rating) === value; return <button key={value} type="button" onClick={() => updateFilters({ min_rating: active ? '' : String(value) })} className={cn('rounded-xl border px-3 py-2 text-sm font-medium transition', active ? 'border-amber-300 bg-amber-50 text-amber-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50')}>{value}+</button>; })}</div></Field>
            <Field icon={DollarSign} label={copy.maxPrice}><select value={filters.max_price} onChange={(e) => updateFilters({ max_price: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"><option value="">{copy.any}</option><option value="1000000">1,000,000 KZT</option><option value="2000000">2,000,000 KZT</option><option value="3000000">3,000,000 KZT</option><option value="5000000">5,000,000 KZT</option></select></Field>
            <label className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-3 text-sm text-slate-700"><input type="checkbox" checked={filters.has_dormitory} onChange={(e) => updateFilters({ has_dormitory: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-sky-600" /><Home className="h-4 w-4 text-sky-600" />{copy.dorm}</label>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1"><Field icon={Briefcase} label={copy.sort}><select value={filters.sort_by} onChange={(e) => updateFilters({ sort_by: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10">{sortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></Field><Field icon={ChevronRight} label={copy.order}><select value={filters.sort_order} onChange={(e) => updateFilters({ sort_order: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"><option value="desc">{copy.desc}</option><option value="asc">{copy.asc}</option></select></Field></div>
          </Card>
        </aside>
        <div className="space-y-4">
          {isLoading ? <div className={cn('grid gap-4', viewMode === 'grid' ? 'md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1')}>{Array.from({ length: 6 }).map((_, i) => <div key={`catalog-skeleton-${i}`} className="h-72 animate-pulse rounded-3xl border border-slate-200 bg-white" />)}</div> : isError ? <Card className="p-10 text-center text-sm text-red-600">{copy.error}</Card> : universities.length === 0 ? <Card className="p-10 text-center"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100"><Search className="h-7 w-7 text-slate-400" /></div><h2 className="text-xl font-semibold text-slate-900">{copy.emptyTitle}</h2><p className="mt-2 text-sm text-slate-500">{copy.emptyText}</p></Card> : <><div className={cn('grid gap-4', viewMode === 'grid' ? 'md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1')}>{universities.map((uni) => <InstitutionCard key={uni.id} uni={uni} viewMode={viewMode} isBusy={favoriteBusyId === uni.id && favoriteMutation.isPending} isInCompare={compareList.has(uni.id)} onToggleFavorite={() => favoriteMutation.mutate({ universityId: uni.id, isFavorite: Boolean(uni.is_favorite) })} onToggleCompare={() => toggleCompare(uni.id)} onOpen={() => navigate(`/university/${uni.id}`)} copy={copy} localizeEntityField={localizeEntityField} formatMoney={formatMoney} formatDate={formatDate} formatType={formatType} formatKind={formatKind} />)}</div><div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"><button type="button" onClick={() => updateFilters({ page: Math.max(1, page - 1) })} disabled={page <= 1} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"><ChevronLeft className="h-4 w-4" />{copy.prev}</button><div className="text-sm text-slate-600">{copy.page} <span className="font-semibold text-slate-900">{page}</span> {copy.of} <span className="font-semibold text-slate-900">{totalPages}</span></div><button type="button" onClick={() => updateFilters({ page: Math.min(totalPages, page + 1) })} disabled={page >= totalPages} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">{copy.next}<ChevronRight className="h-4 w-4" /></button></div></>}
        </div>
      </div>
    </div>
  );
};

export default Catalog;
