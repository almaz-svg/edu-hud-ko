import { useMemo, useState } from 'react';
import { Building2, MapPin, RadioTower, School, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/useLanguage';
import { formatRating } from '../../utils/formatRating';
import { cn } from '../../utils/cn';

const COPY = {
  ru: {
    badge: 'Карта учреждений',
    title: 'Казахстан на одной карте',
    subtitle: 'Реальные учреждения группируются по городам, а точки строятся на географической проекции страны вместо условной схемы.',
    institutions: 'учреждений',
    universities: 'вузов',
    colleges: 'колледжей',
    latest: 'Последнее обновление',
    legend: 'Легенда',
    cities: 'Городов',
    select: 'Выберите город на карте',
    selectText: 'Справа появится список учреждений, свежесть ETL и состав кластера.',
    topCities: 'Города-лидеры',
    list: 'Учреждения города',
    noSync: 'нет данных',
    universityLabel: 'Университет',
    collegeLabel: 'Колледж',
    liveNetwork: 'Активные кластеры',
  },
  kz: {
    badge: 'Мекемелер картасы',
    title: 'Қазақстан бір картада',
    subtitle: 'Нақты мекемелер қалалар бойынша топталады, ал нүктелер шартты схема емес, елдің географиялық проекциясында көрсетіледі.',
    institutions: 'мекеме',
    universities: 'ЖОО',
    colleges: 'колледж',
    latest: 'Соңғы жаңарту',
    legend: 'Түсіндірме',
    cities: 'Қала',
    select: 'Картадан қаланы таңдаңыз',
    selectText: 'Оң жақта мекемелер тізімі, ETL жаңалығы және кластер құрамы көрінеді.',
    topCities: 'Көшбасшы қалалар',
    list: 'Қала мекемелері',
    noSync: 'дерек жоқ',
    universityLabel: 'Университет',
    collegeLabel: 'Колледж',
    liveNetwork: 'Белсенді кластерлер',
  },
  en: {
    badge: 'Institutions map',
    title: 'Kazakhstan on one map',
    subtitle: 'Real institutions are grouped by city, and points are placed on a geographic projection instead of a schematic outline.',
    institutions: 'institutions',
    universities: 'universities',
    colleges: 'colleges',
    latest: 'Latest update',
    legend: 'Legend',
    cities: 'Cities',
    select: 'Select a city on the map',
    selectText: 'The panel will show institutions, ETL freshness, and cluster composition.',
    topCities: 'Leading cities',
    list: 'City institutions',
    noSync: 'no data',
    universityLabel: 'University',
    collegeLabel: 'College',
    liveNetwork: 'Active clusters',
  },
};

const KAZAKHSTAN_PATH = 'M473.7 364.8L463.2 368.1L439.2 380.8L431.3 393.8L424.5 393.9L419.5 385.3L396.4 384.7L392.7 369.8L383.8 369.7L385.2 351.4L363.4 338.2L332.2 339.6L310.9 342.2L293.5 325.8L278.6 318.9L250.4 305.9L247.0 304.3L200.2 315.1L200.9 382.2L191.5 383.1L178.8 368.8L166.5 363.7L145.9 367.5L137.8 373.5L136.8 369.1L141.3 361.5L137.8 355.2L116.7 349.0L108.5 332.6L98.5 328.0L97.8 322.1L115.5 323.8L116.2 310.5L131.7 307.6L147.6 310.3L150.9 292.6L147.6 281.3L129.4 282.2L114.0 277.7L92.9 285.7L75.9 289.6L66.7 286.6L68.5 277.3L56.9 265.1L43.4 265.6L28.0 253.3L38.5 239.5L33.2 235.8L47.7 215.8L66.4 226.3L68.7 213.0L106.2 193.2L134.7 192.8L174.8 205.4L196.3 212.7L215.6 205.1L244.4 204.7L267.7 214.1L273.0 208.7L298.6 209.5L303.1 200.9L273.6 188.4L291.1 179.5L287.7 174.6L305.2 169.8L292.0 157.4L300.4 151.2L368.4 144.8L377.3 140.3L422.8 133.6L439.2 126.1L471.9 130.0L477.6 148.8L496.6 144.4L520.0 150.6L518.5 160.6L535.9 159.5L581.5 142.3L574.9 148.1L598.1 162.1L638.7 208.3L648.4 198.8L673.5 209.3L699.6 204.6L709.7 207.9L718.4 218.4L731.2 221.9L738.9 229.6L762.3 227.2L772.0 238.3L758.2 250.4L743.0 252.1L742.2 270.4L732.1 278.6L696.0 272.6L682.8 305.2L673.5 309.2L637.5 316.5L653.9 348.1L641.4 352.9L642.8 363.2L631.6 360.6L622.5 354.0L595.5 352.1L565.3 351.6L558.7 353.6L532.8 346.0L522.5 349.7L519.7 360.5L489.7 354.2L477.7 356.8L473.7 364.8Z';

const MAP_CONFIG = {
  width: 800,
  height: 520,
  minLon: 46.466446,
  maxLon: 87.35997,
  minLat: 40.662325,
  maxLat: 55.38525,
  scale: 18.19358977230722,
  xOffset: 28,
  yOffset: 126.0685711507769,
};

const CITY_ALIASES = {
  almaty: 'almaty', 'алматы': 'almaty',
  astana: 'astana', 'астана': 'astana', 'нурсултан': 'astana', 'nursultan': 'astana',
  shymkent: 'shymkent', 'шымкент': 'shymkent', 'шимкент': 'shymkent',
  karaganda: 'karaganda', 'караганда': 'karaganda', 'қарағанды': 'karaganda',
  atyrau: 'atyrau', 'атырау': 'atyrau',
  aktobe: 'aktobe', 'актобе': 'aktobe', 'ақтөбе': 'aktobe',
  aktau: 'aktau', 'актау': 'aktau',
  kostanay: 'kostanay', 'костанай': 'kostanay', 'қостанай': 'kostanay',
  pavlodar: 'pavlodar', 'павлодар': 'pavlodar',
  uralsk: 'uralsk', 'уральск': 'uralsk', 'орал': 'uralsk', 'oral': 'uralsk',
  kokshetau: 'kokshetau', 'кокшетау': 'kokshetau', 'көкшетау': 'kokshetau',
  semey: 'semey', 'семей': 'semey', 'semei': 'semey',
  oskemen: 'oskemen', 'устькаменогорск': 'oskemen', 'өскемен': 'oskemen',
  kyzylorda: 'kyzylorda', 'кызылорда': 'kyzylorda', 'қызылорда': 'kyzylorda',
  petropavl: 'petropavl', 'петропавл': 'petropavl', 'петропавловск': 'petropavl',
  taldykorgan: 'taldykorgan', 'талдыкорган': 'taldykorgan', 'талдықорған': 'taldykorgan',
  zhezkazgan: 'zhezkazgan', 'жезказган': 'zhezkazgan', 'жезқазған': 'zhezkazgan',
  konaev: 'konaev', 'қонаев': 'konaev', 'конаев': 'konaev', 'kapchagay': 'konaev', 'капчагай': 'konaev',
  taraz: 'taraz', 'тараз': 'taraz',
  turkistan: 'turkistan', 'туркестан': 'turkistan', 'түркістан': 'turkistan',
  ekibastuz: 'ekibastuz', 'экибастуз': 'ekibastuz',
  rudny: 'rudny', 'рудный': 'rudny',
  temirtau: 'temirtau', 'темиртау': 'temirtau',
  arkalyk: 'arkalyk', 'аркалык': 'arkalyk', 'арқалық': 'arkalyk',
  kaskelen: 'kaskelen', 'каскелен': 'kaskelen',
  kosshy: 'kosshy', 'косшы': 'kosshy',
  zhetysay: 'zhetysay', 'жетысай': 'zhetysay', 'жетісай': 'zhetysay',
};

const CITY_COORDINATES = {
  almaty: { lat: 43.2389, lon: 76.8897 },
  astana: { lat: 51.1694, lon: 71.4491 },
  shymkent: { lat: 42.3417, lon: 69.5901 },
  karaganda: { lat: 49.8068, lon: 73.0850 },
  atyrau: { lat: 47.0945, lon: 51.9238 },
  aktobe: { lat: 50.2839, lon: 57.1660 },
  aktau: { lat: 43.6532, lon: 51.1975 },
  kostanay: { lat: 53.2144, lon: 63.6246 },
  pavlodar: { lat: 52.2833, lon: 76.9667 },
  uralsk: { lat: 51.2333, lon: 51.3667 },
  kokshetau: { lat: 53.2833, lon: 69.3833 },
  semey: { lat: 50.4111, lon: 80.2275 },
  oskemen: { lat: 49.9483, lon: 82.6285 },
  kyzylorda: { lat: 44.8488, lon: 65.4823 },
  petropavl: { lat: 54.8753, lon: 69.1629 },
  taldykorgan: { lat: 45.0156, lon: 78.3739 },
  zhezkazgan: { lat: 47.8043, lon: 67.7119 },
  konaev: { lat: 43.8667, lon: 77.0833 },
  taraz: { lat: 42.9, lon: 71.3667 },
  turkistan: { lat: 43.2973, lon: 68.2518 },
  ekibastuz: { lat: 51.7293, lon: 75.3229 },
  rudny: { lat: 52.9726, lon: 63.1168 },
  temirtau: { lat: 50.0614, lon: 72.9646 },
  arkalyk: { lat: 50.2491, lon: 66.9203 },
  kaskelen: { lat: 43.2, lon: 76.6333 },
  kosshy: { lat: 51.0124, lon: 71.377 },
  zhetysay: { lat: 40.7773, lon: 68.3317 },
};

const normalizeCity = (value) => {
  const normalized = (value || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  return CITY_ALIASES[normalized] || normalized;
};

const projectGeoPoint = (latitude, longitude) => {
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  if (latitude < MAP_CONFIG.minLat || latitude > MAP_CONFIG.maxLat || longitude < MAP_CONFIG.minLon || longitude > MAP_CONFIG.maxLon) return null;
  const x = MAP_CONFIG.xOffset + ((longitude - MAP_CONFIG.minLon) * MAP_CONFIG.scale);
  const y = MAP_CONFIG.height - (MAP_CONFIG.yOffset + ((latitude - MAP_CONFIG.minLat) * MAP_CONFIG.scale));
  return { x, y };
};

const hashToPoint = (seed) => {
  const input = seed || 'city';
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = ((hash << 5) - hash) + input.charCodeAt(index);
    hash |= 0;
  }
  return {
    x: 180 + (Math.abs(hash) % 430),
    y: 170 + (Math.abs(hash * 7) % 190),
  };
};

const burstPoint = (center, index) => {
  const ring = Math.floor(index / 10);
  const angle = ((index % 10) / 10) * Math.PI * 2 + (ring * 0.28);
  const radius = 10 + (ring * 10);
  return {
    x: center.x + (Math.cos(angle) * radius),
    y: center.y + (Math.sin(angle) * radius),
  };
};

const latestTimestamp = (items) => items.map((item) => item.last_enriched_at || item.last_synced_at).filter(Boolean).sort().reverse()[0] || null;

const averagePoint = (points) => ({
  x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
  y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
});

const formatDate = (value, fallback) => (value ? new Date(value).toLocaleDateString() : fallback);

const KazakhstanInstitutionsMap = ({ mapData }) => {
  const { language, localizeEntityField } = useLanguage();
  const copy = COPY[language] || COPY.ru;

  const cities = useMemo(() => {
    const grouped = {};

    (mapData?.institutions || []).forEach((institution) => {
      const cityName = institution.city || 'Unknown';
      const cityKey = normalizeCity(cityName);
      const coordinate = projectGeoPoint(institution.latitude, institution.longitude)
        || (() => {
          const fallback = CITY_COORDINATES[cityKey];
          return fallback ? projectGeoPoint(fallback.lat, fallback.lon) : null;
        })()
        || hashToPoint(cityKey || cityName);

      if (!grouped[cityName]) {
        grouped[cityName] = {
          city: cityName,
          cityKey,
          institutionPoints: [],
          institutions: [],
          universitiesCount: 0,
          collegesCount: 0,
        };
      }

      grouped[cityName].institutionPoints.push(coordinate);
      grouped[cityName].institutions.push(institution);
      if (institution.institution_kind === 'college') {
        grouped[cityName].collegesCount += 1;
      } else {
        grouped[cityName].universitiesCount += 1;
      }
    });

    return Object.values(grouped)
      .map((city) => ({
        ...city,
        point: city.institutionPoints.length ? averagePoint(city.institutionPoints) : hashToPoint(city.cityKey || city.city),
      }))
      .sort((left, right) => right.institutions.length - left.institutions.length);
  }, [mapData]);

  const [selectedCityName, setSelectedCityName] = useState(null);
  const activeCity = cities.find((city) => city.city === selectedCityName) || cities[0] || null;
  const visibleLabels = cities.slice(0, 12);
  const networkHub = cities.find((city) => city.cityKey === 'astana') || cities[0] || null;
  const networkCities = networkHub ? cities.filter((city) => city.city !== networkHub.city).slice(0, 8) : [];

  return (
    // Негізгі контейнерді flex-col қылып, элементтерді үстінен астына қарай орналастырамыз
    <section className="flex flex-col gap-6">
      
      {/* 1. КАРТА БЛОГЫ (Енді ол 100% енді алады) */}
      <div className="w-full overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-800">
            <Sparkles className="h-3.5 w-3.5" />
            {copy.badge}
          </div>
          <h2 className="mt-4 text-3xl font-bold text-slate-900">{copy.title}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">{copy.subtitle}</p>
        </div>

        <div className="relative overflow-hidden bg-linear-to-br from-[#051728] via-[#0a3952] to-[#0e6b74] p-4 sm:p-6">
          <div className="absolute inset-0 opacity-60" style={{ background: 'radial-gradient(circle at 16% 20%, rgba(148, 226, 255, 0.16), transparent 30%), radial-gradient(circle at 82% 18%, rgba(104, 211, 255, 0.18), transparent 28%), radial-gradient(circle at 70% 78%, rgba(45, 212, 191, 0.22), transparent 30%)' }} />
          <div className="absolute inset-0 opacity-[0.14]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />

          <svg viewBox={`0 0 ${MAP_CONFIG.width} ${MAP_CONFIG.height}`} className="relative z-10 w-full">
            <defs>
              <linearGradient id="kazSurface" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#68d3ff" stopOpacity="0.28" />
                <stop offset="45%" stopColor="#2ea5c8" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#0f5c76" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="kazEdge" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f8fdff" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#bcecff" stopOpacity="0.72" />
              </linearGradient>
              <filter id="kazShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="18" stdDeviation="18" floodColor="#02131f" floodOpacity="0.45" />
              </filter>
              <clipPath id="kazClip">
                <path d={KAZAKHSTAN_PATH} />
              </clipPath>
            </defs>

            <g clipPath="url(#kazClip)" opacity="0.38">
              {[122, 198, 276, 352].map((y) => (
                <path key={y} d={`M40 ${y} C 180 ${y - 18}, 300 ${y + 18}, 440 ${y} S 700 ${y - 12}, 770 ${y + 10}`} fill="none" stroke="rgba(231, 249, 255, 0.22)" strokeWidth="1.4" strokeDasharray="6 10" />
              ))}
              {networkHub && networkCities.map((city) => (
                <path
                  key={city.city}
                  d={`M${networkHub.point.x.toFixed(1)} ${networkHub.point.y.toFixed(1)} Q ${(networkHub.point.x + city.point.x) / 2} ${Math.min(networkHub.point.y, city.point.y) - 34} ${city.point.x.toFixed(1)} ${city.point.y.toFixed(1)}`}
                  fill="none"
                  stroke="rgba(225, 248, 255, 0.18)"
                  strokeWidth="1.6"
                />
              ))}
            </g>

            <path d={KAZAKHSTAN_PATH} fill="url(#kazSurface)" stroke="url(#kazEdge)" strokeWidth="3.2" strokeLinejoin="round" filter="url(#kazShadow)" />
            <path d={KAZAKHSTAN_PATH} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="10" strokeLinejoin="round" />

            <g clipPath="url(#kazClip)">
              {cities.map((city) => {
                const isActive = activeCity?.city === city.city;
                return (
                  <g key={city.city} onMouseEnter={() => setSelectedCityName(city.city)} onClick={() => setSelectedCityName(city.city)} className="cursor-pointer">
                    {city.institutions.map((institution, index) => {
                      const point = burstPoint(city.point, index);
                      const isCollege = institution.institution_kind === 'college';
                      return (
                        <circle
                          key={institution.id}
                          cx={point.x}
                          cy={point.y}
                          r={isCollege ? 2.7 : 3.2}
                          fill={isCollege ? '#fde68a' : '#ecfeff'}
                          opacity={isActive ? 1 : 0.88}
                          stroke={isCollege ? '#a16207' : '#06263a'}
                          strokeWidth={isCollege ? 1.1 : 0.85}
                        />
                      );
                    })}
                  </g>
                );
              })}
            </g>

            {visibleLabels.map((city) => {
              const isActive = activeCity?.city === city.city;
              const dx = city.point.x > 580 ? -12 : 12;
              const dy = city.point.y > 310 ? 15 : -14;
              return (
                <g key={`${city.city}-label`} onMouseEnter={() => setSelectedCityName(city.city)} onClick={() => setSelectedCityName(city.city)} className="cursor-pointer">
                  <line x1={city.point.x} y1={city.point.y} x2={city.point.x + (dx * 0.6)} y2={city.point.y + (dy * 0.6)} stroke={isActive ? '#ffffff' : 'rgba(223,247,255,0.7)'} strokeWidth="1.2" />
                  <circle cx={city.point.x} cy={city.point.y} r={isActive ? 11 : 8.5} fill={isActive ? '#f8fafc' : 'rgba(244,252,255,0.88)'} stroke={isActive ? '#082136' : 'rgba(8,33,54,0.65)'} strokeWidth={isActive ? 3 : 2.2} />
                  <circle cx={city.point.x} cy={city.point.y} r={isActive ? 3.2 : 2.2} fill={isActive ? '#0f172a' : '#0a3a54'} />
                  <text x={city.point.x + dx} y={city.point.y + dy} textAnchor={dx > 0 ? 'start' : 'end'} className={cn('fill-white text-[11px] font-semibold tracking-[0.02em]', !isActive && 'opacity-90')}>
                    {city.city}
                  </text>
                  <text x={city.point.x + dx} y={city.point.y + dy + 12} textAnchor={dx > 0 ? 'start' : 'end'} className="fill-white/70 text-[10px] font-medium">
                    {city.institutions.length}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="relative z-10 mt-5 grid gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/12 bg-white/10 px-4 py-3 text-white backdrop-blur-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-white/60">{copy.cities}</div>
              <div className="mt-2 text-lg font-semibold">{cities.length}</div>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/10 px-4 py-3 text-white backdrop-blur-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-white/60">{copy.institutions}</div>
              <div className="mt-2 text-lg font-semibold">{mapData?.institutions?.length || 0}</div>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/10 px-4 py-3 text-white backdrop-blur-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-white/60">{copy.liveNetwork}</div>
              <div className="mt-2 text-lg font-semibold">{networkCities.length + (networkHub ? 1 : 0)}</div>
            </div>
            <div className="rounded-2xl border border-white/12 bg-white/10 px-4 py-3 text-white backdrop-blur-sm">
              <div className="text-xs uppercase tracking-[0.18em] text-white/60">{copy.latest}</div>
              <div className="mt-2 text-sm font-semibold">{formatDate(latestTimestamp(mapData?.institutions || []), copy.noSync)}</div>
            </div>
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap items-center gap-3 text-xs text-white/80">
            <span className="font-semibold uppercase tracking-[0.18em] text-white/55">{copy.legend}</span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/10 px-3 py-1"><School className="h-3.5 w-3.5" /> <span className="h-2.5 w-2.5 rounded-full bg-cyan-50" /> {copy.universityLabel}</span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/10 px-3 py-1"><Building2 className="h-3.5 w-3.5" /> <span className="h-2.5 w-2.5 rounded-full bg-amber-200" /> {copy.collegeLabel}</span>
          </div>
        </div>
      </div>

      {/* 2. АҚПАРАТТЫҚ БЛОКТАР (Картаның астында, үлкен экранда қатарласып тұрады) */}
      <div className="grid gap-6 lg:grid-cols-2 items-start">
        
        {/* Сол жақ блок: Таңдалған қала ақпараты */}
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
                    <div key={institution.id} className="rounded-3xl border border-slate-200 p-4 transition hover:border-cyan-200 hover:bg-slate-50/80">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="font-semibold text-slate-900">{localizeEntityField(institution)}</div>
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                            <span className="inline-flex items-center gap-1"><Building2 className="h-4 w-4" />{institution.institution_kind === 'college' ? copy.collegeLabel : copy.universityLabel}</span>
                            <span className="inline-flex items-center gap-1"><RadioTower className="h-4 w-4" />{formatRating(institution.rating)}</span>
                          </div>
                        </div>
                        <div className="text-right text-xs text-slate-400">
                          <div>{copy.latest}</div>
                          <div className="mt-1 font-semibold text-slate-600">{formatDate(institution.last_enriched_at || institution.last_synced_at, copy.noSync)}</div>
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

        {/* Оң жақ блок: Көшбасшы қалалар */}
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{copy.topCities}</div>
          <div className="mt-4 space-y-3">
            {cities.slice(0, 6).map((city, index) => (
              <button key={city.city} type="button" onClick={() => setSelectedCityName(city.city)} className="flex w-full items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 text-left transition hover:bg-slate-50">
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
