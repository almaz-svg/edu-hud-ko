import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Building2,
  Filter,
  GitCompare,
  Grid,
  Heart,
  Home,
  List,
  MapPin,
  Search,
  Star,
  Users,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Briefcase,
  DollarSign,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { favoritesAPI, universitiesAPI } from '../api/axios';
import { useAuth } from '../context/AuthContext';

const TYPE_OPTIONS = [
  { value: '', label: 'All types' },
  { value: 'public', label: 'Public' },
  { value: 'private', label: 'Private' },
  { value: 'international', label: 'International' },
];

const INSTITUTION_KIND_OPTIONS = [
  { value: '', label: 'All institutions' },
  { value: 'university', label: 'Universities' },
  { value: 'college', label: 'Colleges' },
];

const SORT_OPTIONS = [
  { value: 'rating', label: 'By rating' },
  { value: 'students', label: 'By students' },
  { value: 'name', label: 'By name' },
];

const TYPE_LABELS = {
  public: 'Public',
  private: 'Private',
  international: 'International',
};

const INSTITUTION_KIND_LABELS = {
  university: 'University',
  college: 'College',
};

function readFilters(searchParams) {
  return {
    query: searchParams.get('query') || '',
    city: searchParams.get('city') || '',
    type: searchParams.get('type') || '',
    institution_kind: searchParams.get('institution_kind') || '',
    min_rating: searchParams.get('min_rating') || '',
    max_price: searchParams.get('max_price') || '',
    has_dormitory: searchParams.get('has_dormitory') === 'true',
    sort_by: searchParams.get('sort_by') || 'rating',
    sort_order: searchParams.get('sort_order') || 'desc',
    page: Number(searchParams.get('page') || '1'),
  };
}

function formatMoney(value) {
  if (value == null) {
    return 'Not specified';
  }

  return `${value.toLocaleString()} KZT`;
}

function formatType(value) {
  return TYPE_LABELS[value] || value || 'Unknown';
}

function formatInstitutionKind(value) {
  return INSTITUTION_KIND_LABELS[value] || 'Institution';
}

function formatFreshness(value) {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

function createCatalogParams(filters) {
  const params = {
    sort_by: filters.sort_by,
    sort_order: filters.sort_order,
    page: filters.page,
    per_page: 12,
  };

  if (filters.query) {
    params.query = filters.query;
  }
  if (filters.city) {
    params.city = filters.city;
  }
  if (filters.type) {
    params.type = filters.type;
  }
  if (filters.institution_kind) {
    params.institution_kind = filters.institution_kind;
  }
  if (filters.min_rating) {
    params.min_rating = Number(filters.min_rating);
  }
  if (filters.max_price) {
    params.max_price = Number(filters.max_price);
  }
  if (filters.has_dormitory) {
    params.has_dormitory = true;
  }

  return params;
}

const Catalog = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => readFilters(searchParams));
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [favoriteBusyId, setFavoriteBusyId] = useState(null);
  const [compareList, setCompareList] = useState(() => {
    const saved = localStorage.getItem('universityCompareIds');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });

  useEffect(() => {
    setFilters(readFilters(searchParams));
  }, [searchParams]);

  const catalogParams = useMemo(() => createCatalogParams(filters), [filters]);

  const { data: catalogData, isLoading, isError } = useQuery({
    queryKey: ['catalog', catalogParams, isAuthenticated],
    queryFn: () => universitiesAPI.getAll(catalogParams).then((res) => res.data),
  });

  const { data: citiesData } = useQuery({
    queryKey: ['catalog-cities'],
    queryFn: () => universitiesAPI.getCities().then((res) => res.data),
  });

  const favoriteMutation = useMutation({
    mutationFn: async ({ universityId, isFavorite }) => {
      if (!isAuthenticated) {
        throw new Error('AUTH_REQUIRED');
      }

      setFavoriteBusyId(universityId);
      return isFavorite
        ? favoritesAPI.removeFromFavorites(universityId)
        : favoritesAPI.addToFavorites(universityId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
    onError: (error) => {
      if (error.message === 'AUTH_REQUIRED') {
        navigate('/login');
      }
    },
    onSettled: () => {
      setFavoriteBusyId(null);
    },
  });

  const universities = catalogData?.universities || [];
  const cities = citiesData?.cities || [];

  const updateFilters = (patch) => {
    const nextFilters = {
      ...filters,
      ...patch,
      page: Object.prototype.hasOwnProperty.call(patch, 'page') ? patch.page : 1,
    };

    const params = new URLSearchParams();
    Object.entries(nextFilters).forEach(([key, value]) => {
      if (value === '' || value === false || value == null) {
        return;
      }
      params.set(key, String(value));
    });

    setSearchParams(params);
  };

  const resetFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const toggleCompare = (universityId) => {
    const next = new Set(compareList);

    if (next.has(universityId)) {
      next.delete(universityId);
    } else if (next.size < 4) {
      next.add(universityId);
    } else {
      window.alert('You can compare up to 4 institutions at a time.');
      return;
    }

    setCompareList(next);
    localStorage.setItem('universityCompareIds', JSON.stringify(Array.from(next)));
  };

  const goToCompare = () => {
    if (compareList.size < 2) {
      window.alert('Select at least 2 institutions for comparison.');
      return;
    }

    navigate(`/compare?ids=${Array.from(compareList).join(',')}`);
  };

  const page = catalogData?.page || filters.page;
  const totalPages = catalogData?.total_pages || 1;

  return (
    <div className="min-h-screen space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-sky-700 via-blue-700 to-cyan-600 px-6 py-8 text-white shadow-xl shadow-sky-900/15">
        <div className="absolute -right-16 -top-12 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-cyan-300/15 blur-3xl" />

        <div className="relative z-10 grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur-sm">
              <Landmark className="h-4 w-4" />
              Live catalog from backend data
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Institutions Catalog</h1>
              <p className="mt-2 max-w-2xl text-sm text-blue-50 sm:text-base">
                Search universities and colleges from the shared database, save favorites, and compare institutions side by side.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <HeroMetric label="Institutions" value={catalogData?.total || universities.length} />
            <HeroMetric label="Cities" value={cities.length} />
            <HeroMetric label="Compare" value={compareList.size} />
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-slate-600">
          <span className="font-semibold text-slate-900">{catalogData?.total || 0}</span> results
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={cn(
                'rounded-lg p-2 transition',
                viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
              )}
              aria-label="Grid view"
            >
              <Grid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'rounded-lg p-2 transition',
                viewMode === 'list' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
              )}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          {compareList.size > 0 && (
            <button
              type="button"
              onClick={goToCompare}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <GitCompare className="h-4 w-4" />
              Compare ({compareList.size})
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 lg:hidden"
          >
            <Filter className="h-4 w-4" />
            Filters
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside
          className={cn(
            'space-y-4',
            showFilters ? 'block' : 'hidden lg:block'
          )}
        >
          <Card className="space-y-4 border-slate-200 p-4 shadow-sm lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Filter className="h-4 w-4 text-sky-600" />
                Filters
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-medium text-sky-700 hover:text-sky-800"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
                  aria-label="Close filters"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <FilterField icon={Search} label="Search">
              <input
                type="text"
                value={filters.query}
                onChange={(event) => updateFilters({ query: event.target.value })}
                placeholder="Institution name"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
              />
            </FilterField>

            <FilterField icon={MapPin} label="City">
              <select
                value={filters.city}
                onChange={(event) => updateFilters({ city: event.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
              >
                <option value="">All cities</option>
                {cities.map((city) => (
                  <option key={city.name} value={city.name}>
                    {city.name} ({city.count})
                  </option>
                ))}
              </select>
            </FilterField>

            <FilterField icon={Building2} label="Type">
              <select
                value={filters.type}
                onChange={(event) => updateFilters({ type: event.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
              >
                {TYPE_OPTIONS.map((option) => (
                  <option key={option.value || 'all'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FilterField>

            <FilterField icon={Landmark} label="Institution">
              <select
                value={filters.institution_kind}
                onChange={(event) => updateFilters({ institution_kind: event.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
              >
                {INSTITUTION_KIND_OPTIONS.map((option) => (
                  <option key={option.value || 'all-institutions'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FilterField>

            <FilterField icon={Star} label="Minimum rating">
              <div className="grid grid-cols-2 gap-2">
                {[3, 5, 7, 9].map((value) => {
                  const active = Number(filters.min_rating) === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => updateFilters({ min_rating: active ? '' : String(value) })}
                      className={cn(
                        'rounded-xl border px-3 py-2 text-sm font-medium transition',
                        active
                          ? 'border-amber-300 bg-amber-50 text-amber-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      )}
                    >
                      {value}+
                    </button>
                  );
                })}
              </div>
            </FilterField>

            <FilterField icon={DollarSign} label="Max annual price">
              <select
                value={filters.max_price}
                onChange={(event) => updateFilters({ max_price: event.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
              >
                <option value="">Any</option>
                <option value="1000000">1,000,000 KZT</option>
                <option value="2000000">2,000,000 KZT</option>
                <option value="3000000">3,000,000 KZT</option>
                <option value="5000000">5,000,000 KZT</option>
              </select>
            </FilterField>

            <label className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={filters.has_dormitory}
                onChange={(event) => updateFilters({ has_dormitory: event.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-sky-600"
              />
              <Home className="h-4 w-4 text-sky-600" />
              Dormitory available
            </label>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              <FilterField icon={Briefcase} label="Sort by">
                <select
                  value={filters.sort_by}
                  onChange={(event) => updateFilters({ sort_by: event.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </FilterField>

              <FilterField icon={ChevronRight} label="Order">
                <select
                  value={filters.sort_order}
                  onChange={(event) => updateFilters({ sort_order: event.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10"
                >
                  <option value="desc">Descending</option>
                  <option value="asc">Ascending</option>
                </select>
              </FilterField>
            </div>
          </Card>
        </aside>

        <div className="space-y-4">
          {isLoading ? (
            <div className={cn('grid gap-4', viewMode === 'grid' ? 'md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1')}>
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-72 rounded-3xl border border-slate-200 bg-white animate-pulse" />
              ))}
            </div>
          ) : isError ? (
            <Card className="p-10 text-center text-sm text-red-600">
              Failed to load the catalog. Check backend availability and try again.
            </Card>
          ) : universities.length === 0 ? (
            <Card className="p-10 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                <Search className="h-7 w-7 text-slate-400" />
              </div>
              <h2 className="text-xl font-semibold text-slate-900">No institutions found</h2>
              <p className="mt-2 text-sm text-slate-500">Try adjusting filters or reset the search.</p>
            </Card>
          ) : (
            <>
              <div className={cn('grid gap-4', viewMode === 'grid' ? 'md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1')}>
                {universities.map((uni) => (
                  <InstitutionCard
                    key={uni.id}
                    uni={uni}
                    viewMode={viewMode}
                    isBusy={favoriteBusyId === uni.id && favoriteMutation.isPending}
                    isInCompare={compareList.has(uni.id)}
                    onToggleFavorite={() =>
                      favoriteMutation.mutate({
                        universityId: uni.id,
                        isFavorite: Boolean(uni.is_favorite),
                      })
                    }
                    onToggleCompare={() => toggleCompare(uni.id)}
                    onOpen={() => navigate(`/university/${uni.id}`)}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                <button
                  type="button"
                  onClick={() => updateFilters({ page: Math.max(1, page - 1) })}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                <div className="text-sm text-slate-600">
                  Page <span className="font-semibold text-slate-900">{page}</span> of{' '}
                  <span className="font-semibold text-slate-900">{totalPages}</span>
                </div>

                <button
                  type="button"
                  onClick={() => updateFilters({ page: Math.min(totalPages, page + 1) })}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const HeroMetric = ({ label, value }) => (
  <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-4 backdrop-blur-sm">
    <div className="text-2xl font-bold">{value}</div>
    <div className="mt-1 text-xs uppercase tracking-[0.2em] text-blue-100">{label}</div>
  </div>
);

const FilterField = ({ icon, label, children }) => {
  const IconComponent = icon;

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
        <IconComponent className="h-3.5 w-3.5" />
        {label}
      </label>
      {children}
    </div>
  );
};

const InstitutionCard = ({
  uni,
  viewMode,
  isBusy,
  isInCompare,
  onToggleFavorite,
  onToggleCompare,
  onOpen,
}) => {
  const studentsLabel = uni.students_count
    ? uni.students_count >= 1000
      ? `${(uni.students_count / 1000).toFixed(1)}k`
      : uni.students_count.toString()
    : 'n/a';
  const syncedLabel = formatFreshness(uni.last_synced_at);
  const enrichedLabel = formatFreshness(uni.last_enriched_at);

  return (
    <Card
      className={cn(
        'overflow-hidden border-slate-200 p-0 shadow-sm transition hover:-translate-y-1 hover:shadow-lg',
        viewMode === 'list' && 'md:flex'
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          'relative flex items-center justify-center overflow-hidden bg-linear-to-br from-slate-900 via-slate-800 to-sky-800 text-white',
          viewMode === 'list' ? 'md:w-64 md:shrink-0' : 'h-44'
        )}
      >
        {uni.logo_url ? (
          <img src={uni.logo_url} alt={uni.name} className="h-full w-full object-cover opacity-80" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Building2 className="h-14 w-14 text-white/70" />
          </div>
        )}
        <div className="absolute inset-0 bg-slate-950/25" />
        <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-sm">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          {uni.rating.toFixed(1)}
        </div>
        <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-xs font-medium backdrop-blur-sm">
          <MapPin className="h-3 w-3" />
          {uni.city}
        </div>
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{uni.name}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">
                {formatInstitutionKind(uni.institution_kind)}
              </span>
              <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700">
                {formatType(uni.type)}
              </span>
              {uni.has_dormitory && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                  Dormitory
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleFavorite}
            disabled={isBusy}
            className={cn(
              'inline-flex h-10 w-10 items-center justify-center rounded-xl border transition',
              uni.is_favorite
                ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50',
              isBusy && 'cursor-wait opacity-70'
            )}
            aria-label={uni.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart className={cn('h-4 w-4', uni.is_favorite && 'fill-current')} />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatChip icon={BookOpen} label="Programs" value={uni.programs_count ?? 0} />
          <StatChip icon={DollarSign} label="Price" value={formatMoney(uni.min_price)} />
          <StatChip icon={Users} label="Students" value={studentsLabel} />
          <StatChip
            icon={Briefcase}
            label="Employment"
            value={uni.employment_rate != null ? `${uni.employment_rate}%` : 'n/a'}
          />
        </div>

        {(syncedLabel || enrichedLabel) && (
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
            {syncedLabel && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1">
                Registry sync: {syncedLabel}
              </span>
            )}
            {enrichedLabel && (
              <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-cyan-700">
                Website ETL: {enrichedLabel}
              </span>
            )}
          </div>
        )}

        <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Eye className="h-4 w-4" />
            Details
          </button>

          <button
            type="button"
            onClick={onToggleCompare}
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition',
              isInCompare
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            )}
          >
            <GitCompare className="h-4 w-4" />
            Compare
          </button>
        </div>
      </div>
    </Card>
  );
};

const StatChip = ({ icon, label, value }) => {
  const IconComponent = icon;

  return (
    <div className="rounded-2xl bg-slate-50 px-3 py-2">
      <div className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-slate-400">
        <IconComponent className="h-3 w-3" />
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold text-slate-900">{value}</div>
    </div>
  );
};

export default Catalog;


