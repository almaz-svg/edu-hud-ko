import { useMemo, useState } from 'react';
import { Building2, MapPin, RadioTower, School, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/useLanguage';
import { cn } from '../../utils/cn';

const COPY = {
  ru: {
    badge: 'Карта учреждений',
    title: 'Казахстан на одной карте',
    subtitle: 'Все учреждения выводятся по городам, а внутри каждого кластера видны отдельные точки вузов и колледжей.',
    institutions: 'учреждений',
    universities: 'вузов',
    colleges: 'колледжей',
    latest: 'Последнее обновление',
    select: 'Выберите город на карте',
    selectText: 'Справа появится список учреждений, данные ETL и состав кластера.',
    topCities: 'Города-лидеры',
    list: 'Учреждения города',
    noSync: 'нет данных',
  },
  kz: {
    badge: 'Мекемелер картасы',
    title: 'Қазақстан бір картада',
    subtitle: 'Барлық мекемелер қалалар бойынша көрсетіледі, ал әр кластер ішінде ЖОО мен колледждердің жеке нүктелері көрінеді.',
    institutions: 'мекеме',
    universities: 'ЖОО',
    colleges: 'колледж',
    latest: 'Соңғы жаңарту',
    select: 'Картадан қаланы таңдаңыз',
    selectText: 'Оң жақта мекемелер тізімі, ETL деректері және кластер құрамы көрінеді.',
    topCities: 'Көшбасшы қалалар',
    list: 'Қала мекемелері',
    noSync: 'дерек жоқ',
  },
  en: {
    badge: 'Institutions map',
    title: 'Kazakhstan on one map',
    subtitle: 'All institutions are shown by city, and each cluster reveals separate university and college dots.',
    institutions: 'institutions',
    universities: 'universities',
    colleges: 'colleges',
    latest: 'Latest update',
    select: 'Select a city on the map',
    selectText: 'The panel will show institutions, ETL freshness, and cluster composition.',
    topCities: 'Leading cities',
    list: 'City institutions',
    noSync: 'no data',
  },
};

const CITY_ALIASES = {
  'almaty': 'almaty', 'алматы': 'almaty',
  'astana': 'astana', 'нурсултан': 'astana', 'астана': 'astana',
  'shymkent': 'shymkent', 'шимкент': 'shymkent', 'шымкент': 'shymkent',
  'karaganda': 'karaganda', 'караганда': 'karaganda', 'қарағанды': 'karaganda',
  'aktobe': 'aktobe', 'актобе': 'aktobe', 'ақтөбе': 'aktobe',
  'atyrau': 'atyrau', 'атырау': 'atyrau',
  'aktau': 'aktau', 'актау': 'aktau',
  'oral': 'uralsk', 'uralsk': 'uralsk', 'уральск': 'uralsk', 'орал': 'uralsk',
  'kostanay': 'kostanay', 'костанай': 'kostanay', 'қостанай': 'kostanay',
  'petropavl': 'petropavl', 'петропавл': 'petropavl', 'петропавловск': 'petropavl',
  'kokshetau': 'kokshetau', 'кокшетау': 'kokshetau', 'көкшетау': 'kokshetau',
  'pavlodar': 'pavlodar', 'павлодар': 'pavlodar',
  'semey': 'semey', 'семей': 'semey', 'semei': 'semey',
  'oskemen': 'oskemen', 'устькаменогорск': 'oskemen', 'өскемен': 'oskemen',
  'taldykorgan': 'taldykorgan', 'талдыкорган': 'taldykorgan', 'талдықорған': 'taldykorgan',
  'konaev': 'konaev', 'қонаев': 'konaev', 'капчагай': 'konaev',
  'taraz': 'taraz', 'тараз': 'taraz',
  'turkistan': 'turkistan', 'түркістан': 'turkistan', 'туркестан': 'turkistan',
  'kyzylorda': 'kyzylorda', 'кызылорда': 'kyzylorda', 'қызылорда': 'kyzylorda',
  'zhezkazgan': 'zhezkazgan', 'жезказган': 'zhezkazgan', 'жезқазған': 'zhezkazgan', 'jezqazgan': 'zhezkazgan',
};

const CITY_POINTS = {
  uralsk: { x: 112, y: 154 },
  atyrau: { x: 128, y: 292 },
  aktau: { x: 88, y: 416 },
  aktobe: { x: 246, y: 250 },
  kostanay: { x: 356, y: 122 },
  petropavl: { x: 443, y: 64 },
  kokshetau: { x: 492, y: 124 },
  astana: { x: 520, y: 156 },
  pavlodar: { x: 654, y: 114 },
  semey: { x: 719, y: 138 },
  oskemen: { x: 756, y: 143 },
  karaganda: { x: 554, y: 264 },
  zhezkazgan: { x: 456, y: 346 },
  kyzylorda: { x: 395, y: 424 },
  turkistan: { x: 483, y: 484 },
  shymkent: { x: 522, y: 506 },
  taraz: { x: 592, y: 478 },
  konaev: { x: 600, y: 408 },
  almaty: { x: 649, y: 434 },
  taldykorgan: { x: 716, y: 368 },
};

const normalizeCity = (value) => {
  const normalized = (value || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  return CITY_ALIASES[normalized] || normalized;
};

const hashToPoint = (seed) => {
  const input = seed || 'city';
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = ((hash << 5) - hash) + input.charCodeAt(index);
    hash |= 0;
  }
  return {
    x: 220 + (Math.abs(hash) % 360),
    y: 170 + (Math.abs(hash * 7) % 230),
  };
};

const projectLatLng = (latitude, longitude) => {
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  if (latitude < 39 || latitude > 56.8 || longitude < 45 || longitude > 88.5) return null;
  const x = 60 + ((longitude - 45) / (88.5 - 45)) * 690;
  const y = 60 + ((56.8 - latitude) / (56.8 - 39)) * 420;
  return { x, y };
};

const burstPoint = (center, index) => {
  const ring = Math.floor(index / 8);
  const angle = (index % 8) * ((Math.PI * 2) / 8) + (ring * 0.35);
  const radius = 10 + ring * 10;
  return {
    x: center.x + Math.cos(angle) * radius,
    y: center.y + Math.sin(angle) * radius,
  };
};

const latestTimestamp = (items) => items.map((item) => item.last_enriched_at || item.last_synced_at).filter(Boolean).sort().reverse()[0] || null;

const KazakhstanInstitutionsMap = ({ mapData }) => {
  const { language, localizeEntityField } = useLanguage();
  const copy = COPY[language] || COPY.ru;

  const cities = useMemo(() => {
    const grouped = {};
    (mapData?.institutions || []).forEach((institution) => {
      const key = institution.city || 'Unknown';
      if (!grouped[key]) {
        const projected = projectLatLng(institution.latitude, institution.longitude);
        const cityKey = normalizeCity(key);
        grouped[key] = {
          city: key,
          cityKey,
          point: projected || CITY_POINTS[cityKey] || hashToPoint(cityKey),
          institutions: [],
          universitiesCount: 0,
          collegesCount: 0,
        };
      }
      grouped[key].institutions.push(institution);
      if (institution.institution_kind === 'college') {
        grouped[key].collegesCount += 1;
      } else {
        grouped[key].universitiesCount += 1;
      }
    });

    return Object.values(grouped).sort((left, right) => right.institutions.length - left.institutions.length);
  }, [mapData]);

  const [selectedCity, setSelectedCity] = useState(null);
  const activeCity = selectedCity || cities[0] || null;

  return (
    <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
      <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-amber-800">
            <Sparkles className="h-3.5 w-3.5" />
            {copy.badge}
          </div>
          <h2 className="mt-4 text-3xl font-bold text-slate-900">{copy.title}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">{copy.subtitle}</p>
        </div>

        <div className="relative overflow-hidden bg-linear-to-br from-[#f9a31a] via-[#ee9a17] to-[#f8b63f] p-4 sm:p-6">
          <div className="absolute inset-0 opacity-15" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '18px 18px' }} />
          <svg viewBox="0 0 800 540" className="relative z-10 w-full">
            <path d="M18 242 L46 189 L109 110 L150 123 L167 112 L196 120 L223 106 L271 118 L314 93 L380 63 L469 44 L545 55 L640 79 L727 87 L778 119 L748 152 L790 191 L774 242 L798 292 L766 363 L719 379 L700 452 L666 450 L618 470 L582 508 L523 516 L489 474 L411 469 L361 455 L300 457 L255 397 L179 387 L143 433 L101 408 L81 367 L41 350 L25 292 Z" fill="#2e88b4" stroke="#d8ecf6" strokeWidth="4" strokeLinejoin="round" />
            <path d="M171 113 L190 241" fill="none" stroke="#d8ecf6" strokeWidth="3" opacity="0.9" />
            <path d="M302 102 L286 232" fill="none" stroke="#d8ecf6" strokeWidth="3" opacity="0.9" />
            <path d="M379 68 L360 175 L435 191 L507 155" fill="none" stroke="#d8ecf6" strokeWidth="3" opacity="0.9" />
            <path d="M524 57 L520 156 L597 161 L653 118" fill="none" stroke="#d8ecf6" strokeWidth="3" opacity="0.9" />
            <path d="M602 161 L553 264 L663 254 L703 186" fill="none" stroke="#d8ecf6" strokeWidth="3" opacity="0.9" />
            <path d="M362 175 L285 244 L301 395" fill="none" stroke="#d8ecf6" strokeWidth="3" opacity="0.9" />
            <path d="M435 191 L456 344 L393 424" fill="none" stroke="#d8ecf6" strokeWidth="3" opacity="0.9" />
            <path d="M456 344 L584 354 L649 432" fill="none" stroke="#d8ecf6" strokeWidth="3" opacity="0.9" />
            <path d="M584 354 L715 365" fill="none" stroke="#d8ecf6" strokeWidth="3" opacity="0.9" />
            <path d="M489 474 L590 476" fill="none" stroke="#d8ecf6" strokeWidth="3" opacity="0.9" />

            {cities.map((city) => {
              const isActive = activeCity?.city === city.city;
              return (
                <g key={city.city} onMouseEnter={() => setSelectedCity(city)} onClick={() => setSelectedCity(city)} className="cursor-pointer">
                  {city.institutions.map((institution, index) => {
                    const point = burstPoint(city.point, index);
                    const isCollege = institution.institution_kind === 'college';
                    return (
                      <circle
                        key={institution.id}
                        cx={point.x}
                        cy={point.y}
                        r={isCollege ? 2.8 : 3.3}
                        fill={isCollege ? '#fde68a' : '#ffffff'}
                        opacity={isActive ? 1 : 0.86}
                        stroke={isCollege ? '#7c3aed' : '#0f172a'}
                        strokeWidth={isCollege ? 1.2 : 0.8}
                      />
                    );
                  })}
                  <circle cx={city.point.x} cy={city.point.y} r={isActive ? 18 : 14} fill={isActive ? '#0f172a' : '#f8fafc'} stroke="#d8ecf6" strokeWidth="4" />
                  <text x={city.point.x} y={city.point.y + 4} textAnchor="middle" className={cn('fill-slate-900 text-[11px] font-bold', isActive && 'fill-white')}>
                    {city.institutions.length}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="relative z-10 mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-white/90 px-4 py-3 backdrop-blur-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{copy.topCities}</div>
              <div className="mt-2 text-lg font-semibold text-slate-900">{cities.length}</div>
            </div>
            <div className="rounded-2xl bg-white/90 px-4 py-3 backdrop-blur-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{copy.institutions}</div>
              <div className="mt-2 text-lg font-semibold text-slate-900">{mapData?.institutions?.length || 0}</div>
            </div>
            <div className="rounded-2xl bg-white/90 px-4 py-3 backdrop-blur-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">{copy.latest}</div>
              <div className="mt-2 text-sm font-semibold text-slate-900">{latestTimestamp(mapData?.institutions || []) ? new Date(latestTimestamp(mapData?.institutions || [])).toLocaleDateString() : copy.noSync}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          {activeCity ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                    <MapPin className="h-3.5 w-3.5" />
                    {activeCity.city}
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-slate-900">{activeCity.institutions.length} {copy.institutions}</h3>
                </div>
                <div className="rounded-2xl bg-slate-100 px-4 py-3 text-right text-sm text-slate-700">
                  <div>{activeCity.universitiesCount} {copy.universities}</div>
                  <div className="mt-1">{activeCity.collegesCount} {copy.colleges}</div>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{copy.list}</div>
                <div className="max-h-[26rem] space-y-3 overflow-y-auto pr-1">
                  {activeCity.institutions.map((institution) => (
                    <div key={institution.id} className="rounded-3xl border border-slate-200 p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="font-semibold text-slate-900">{localizeEntityField(institution)}</div>
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                            <span className="inline-flex items-center gap-1"><Building2 className="h-4 w-4" />{institution.institution_kind === 'college' ? copy.colleges : copy.universities}</span>
                            <span className="inline-flex items-center gap-1"><RadioTower className="h-4 w-4" />{institution.rating ? `${institution.rating}/10` : '0/10'}</span>
                          </div>
                        </div>
                        <div className="text-right text-xs text-slate-400">
                          <div>{copy.latest}</div>
                          <div className="mt-1 font-semibold text-slate-600">{institution.last_enriched_at || institution.last_synced_at ? new Date(institution.last_enriched_at || institution.last_synced_at).toLocaleDateString() : copy.noSync}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-3xl bg-slate-50 px-5 py-10 text-center">
              <h3 className="text-lg font-semibold text-slate-900">{copy.select}</h3>
              <p className="mt-2 text-sm text-slate-500">{copy.selectText}</p>
            </div>
          )}
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{copy.topCities}</div>
          <div className="mt-4 space-y-3">
            {cities.slice(0, 6).map((city, index) => (
              <button key={city.city} type="button" onClick={() => setSelectedCity(city)} className="flex w-full items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 text-left transition hover:bg-slate-50">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-sm font-bold text-slate-700">{index + 1}</div>
                  <div>
                    <div className="font-semibold text-slate-900">{city.city}</div>
                    <div className="text-sm text-slate-500">{city.universitiesCount} / {city.collegesCount}</div>
                  </div>
                </div>
                <div className="text-sm font-semibold text-slate-900">{city.institutions.length}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default KazakhstanInstitutionsMap;
