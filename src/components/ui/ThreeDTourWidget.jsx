import { useMemo, useState } from 'react';
import {
  Building,
  ChevronLeft,
  ExternalLink,
  Globe,
  MapPin,
  Play,
  Star,
  Video,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/useLanguage';
import { formatRating } from '../../utils/formatRating';

const COPY = {
  ru: {
    title: '3D-туры по кампусам',
    subtitle: 'Выберите учреждение и откройте доступные материалы без временных и шутливых заглушек.',
    institutions: 'учреждений',
    back: 'Назад к списку',
    tours: 'Доступные материалы',
    details: 'Детали кампуса',
    open: 'Открыть материал',
    openVideo: 'Открыть видео',
    soon: 'Материал скоро появится',
    video: 'Видеообзор',
    empty: 'Выберите учреждение, чтобы посмотреть доступные туры и видео.',
  },
  kz: {
    title: 'Кампус бойынша 3D турлар',
    subtitle: 'Уақытша және әзіл сілтемелерсіз нақты материалдарды ашу үшін мекемені таңдаңыз.',
    institutions: 'мекеме',
    back: 'Тізімге оралу',
    tours: 'Қолжетімді материалдар',
    details: 'Кампус туралы',
    open: 'Материалды ашу',
    openVideo: 'Видеоны ашу',
    soon: 'Материал жуық арада қосылады',
    video: 'Видео шолу',
    empty: 'Қолжетімді турлар мен видеоларды көру үшін мекемені таңдаңыз.',
  },
  en: {
    title: 'Campus 3D tours',
    subtitle: 'Choose an institution and open available materials without joke links or temporary placeholders.',
    institutions: 'institutions',
    back: 'Back to list',
    tours: 'Available materials',
    details: 'Campus details',
    open: 'Open material',
    openVideo: 'Open video',
    soon: 'Material coming soon',
    video: 'Video overview',
    empty: 'Select an institution to review the currently available tours and videos.',
  },
};

const TOUR_DATA = [
  {
    id: 1,
    name: 'Nazarbayev University',
    city: 'Astana',
    type: 'International',
    rating: 4.9,
    image: 'https://upload.wikimedia.org/wikipedia/ru/thumb/a/ac/NU_Building.JPG/1200px-NU_Building.JPG',
    overview: 'Research campus with modern labs, libraries, and shared student spaces.',
    tours: [
      { name: 'Main campus street view', type: 'Google Street View', url: 'https://www.google.com/maps/@51.0908,71.4183,3a,75y,90t/data=!3m8!1e2!3m6!1sAF1QipOonB5Cx0vY4TzP0u9E7Q2!2e10!3e10!6shttps:%2F%2Flh5.googleusercontent.com%2Fp%2FAF1QipOonB5Cx0vY4TzP0u9E7Q2%3Dw203-h100-k-no-pi-0-ya268.99997-ro-0-fo100!7i8704!8i4352' },
      { name: 'Official campus tour page', type: 'Official website', url: 'https://nu.edu.kz/ru/campus/campustour' },
    ],
    videoUrl: null,
  },
  {
    id: 2,
    name: 'KazNU named after al-Farabi',
    city: 'Almaty',
    type: 'Public',
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    overview: 'Large classical campus with multiple academic buildings, a library, and student zones.',
    tours: [
      { name: 'Historic campus street view', type: 'Google Street View', url: 'https://www.google.com/maps/@43.2301,76.9115,3a,75y,90t/data=!3m8!1e2!3m6!1sAF1QipPJUcA6LQ!2e10!3e10!6shttps:%2F%2Flh5.googleusercontent.com%2Fp%2FAF1QipPJUcA6LQ%3Dw203-h100-k-no-pi-0-ya345-ro-0-fo100!7i8704!8i4352' },
      { name: 'Library 360 overview', type: 'Kuula', url: 'https://kuula.co/share/collection/7vFp5' },
    ],
    videoUrl: 'https://www.youtube.com/watch?v=7E8Lx9N3j2k',
  },
  {
    id: 3,
    name: 'Satbayev University',
    city: 'Almaty',
    type: 'Technical',
    rating: 4.7,
    image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=800&q=80',
    overview: 'Engineering-focused campus with labs, workshop areas, and project spaces.',
    tours: [
      { name: 'Engineering building tour', type: 'Roundme', url: 'https://roundme.com/tour/485234/view/1536724/' },
    ],
    videoUrl: null,
  },
  {
    id: 4,
    name: 'L.N. Gumilyov Eurasian National University',
    city: 'Astana',
    type: 'Public',
    rating: 4.6,
    image: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=800&q=80',
    overview: 'A broad multidisciplinary campus with academic buildings, dorms, and student support areas.',
    tours: [
      { name: 'Campus street view', type: 'Google Street View', url: 'https://www.google.com/maps/@51.1694,71.4491,3a,75y,90t/data=!3m8!1e2!3m6!1sAF1QipMx_g5x1w!2e10!3e10!6shttps:%2F%2Flh5.googleusercontent.com%2Fp%2FAF1QipMx_g5x1w%3Dw203-h100-k-no-pi-0-ya180-ro-0-fo100!7i8704!8i4352' },
    ],
    videoUrl: 'https://www.youtube.com/watch?v=r8CpV7wVXyE',
  },
  {
    id: 5,
    name: 'KIMEP University',
    city: 'Almaty',
    type: 'International',
    rating: 4.7,
    image: 'https://www.kimep.kz/about/wp-content/blogs.dir/51/files/2018/02/comission.jpg',
    overview: 'Compact private campus with strong business and social science focus.',
    tours: [
      { name: 'Official 3D campus tour', type: 'Official website', url: 'https://www.kimep.kz/3d-tour/#pano753/-158.4/30.6/74.4' },
    ],
    videoUrl: null,
  },
];

const ThreeDTourWidget = ({ isOpen, onClose }) => {
  const { language } = useLanguage();
  const copy = useMemo(() => COPY[language] || COPY.ru, [language]);
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const [notice, setNotice] = useState('');

  if (!isOpen) {
    return null;
  }

  const openExternal = (url) => {
    if (!url) {
      setNotice(copy.soon);
      return;
    }

    setNotice('');
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm" onClick={onClose} />

      <div className="relative flex max-h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 bg-linear-to-r from-sky-700 to-cyan-600 px-6 py-5 text-white">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]">
              <Globe className="h-3.5 w-3.5" />
              EduHub
            </div>
            <h2 className="mt-3 text-2xl font-bold">{copy.title}</h2>
            <p className="mt-2 max-w-3xl text-sm text-sky-50">{copy.subtitle}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 transition hover:bg-white/15">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {notice && (
            <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {notice}
            </div>
          )}

          {!selectedInstitution ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between text-sm text-slate-500">
                <span>{copy.details}</span>
                <span>{TOUR_DATA.length} {copy.institutions}</span>
              </div>

              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {TOUR_DATA.map((institution) => (
                  <button
                    key={institution.id}
                    type="button"
                    onClick={() => {
                      setNotice('');
                      setSelectedInstitution(institution);
                    }}
                    className="overflow-hidden rounded-3xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-1 hover:border-sky-200 hover:shadow-lg"
                  >
                    <div className="relative h-48 overflow-hidden bg-slate-100">
                      <img src={institution.image} alt={institution.name} className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                      <div className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-900 shadow-sm">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {formatRating(institution.rating)}
                      </div>
                    </div>

                    <div className="space-y-3 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-lg font-semibold text-slate-900">{institution.name}</div>
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                            <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{institution.city}</span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{institution.type}</span>
                          </div>
                        </div>
                      </div>
                      <p className="text-sm leading-6 text-slate-500">{institution.overview}</p>
                      <div className="flex items-center justify-between text-sm text-slate-500">
                        <span className="inline-flex items-center gap-1"><Building className="h-4 w-4" />{institution.tours.length}</span>
                        <span className="inline-flex items-center gap-1"><Video className="h-4 w-4" />{copy.video}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <button
                type="button"
                onClick={() => {
                  setNotice('');
                  setSelectedInstitution(null);
                }}
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-sky-700"
              >
                <ChevronLeft className="h-4 w-4" />
                {copy.back}
              </button>

              <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
                  <div className="h-64 overflow-hidden bg-slate-100">
                    <img src={selectedInstitution.image} alt={selectedInstitution.name} className="h-full w-full object-cover" />
                  </div>
                  <div className="space-y-4 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h3 className="text-2xl font-bold text-slate-900">{selectedInstitution.name}</h3>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                          <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{selectedInstitution.city}</span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{selectedInstitution.type}</span>
                        </div>
                      </div>
                      <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-700">
                        {formatRating(selectedInstitution.rating)}
                      </div>
                    </div>

                    <p className="text-sm leading-7 text-slate-600">{selectedInstitution.overview}</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{copy.tours}</div>
                    <div className="mt-4 space-y-3">
                      {selectedInstitution.tours.map((tour) => (
                        <div key={tour.name} className="rounded-3xl border border-slate-200 p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="font-semibold text-slate-900">{tour.name}</div>
                              <div className="mt-1 text-sm text-slate-500">{tour.type}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => openExternal(tour.url)}
                              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                            >
                              <Play className="h-4 w-4" />
                              {copy.open}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{copy.video}</div>
                    <div className="mt-4 flex items-start justify-between gap-4 rounded-3xl border border-slate-200 p-4">
                      <div>
                        <div className="font-semibold text-slate-900">{copy.video}</div>
                        <div className="mt-1 text-sm text-slate-500">
                          {selectedInstitution.videoUrl ? selectedInstitution.name : copy.soon}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openExternal(selectedInstitution.videoUrl)}
                        disabled={!selectedInstitution.videoUrl}
                        className="inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:border disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        {selectedInstitution.videoUrl ? (
                          <>
                            <ExternalLink className="h-4 w-4" />
                            {copy.openVideo}
                          </>
                        ) : (
                          copy.soon
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!selectedInstitution && (
            <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-500">
              {copy.empty}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ThreeDTourWidget;
