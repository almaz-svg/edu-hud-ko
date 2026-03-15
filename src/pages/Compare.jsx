import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, BarChart3, Building2, DollarSign, GitCompare, GraduationCap, Home, MapPin, Percent, Star, Trash2, Users } from 'lucide-react';
import { universitiesAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { useLanguage } from '../context/useLanguage';
import { formatRating } from '../utils/formatRating';

const COPY = {
  ru: { title: 'Сравнение учреждений', subtitle: 'Сравнивайте реальные данные из backend без моков.', emptyTitle: 'Список сравнения пуст', emptyText: 'Добавьте минимум 2 учреждения из каталога.', openCatalog: 'Открыть каталог', addMore: 'Добавить еще', clear: 'Очистить', loading: 'Загрузка сравнения...', error: 'Не удалось загрузить сравнение.', summary: 'Ключевые метрики', compareTable: 'Таблица сравнения', winner: 'Лидер', details: 'Подробнее', city: 'Город', type: 'Тип', rating: 'Рейтинг', total_students: 'Студенты', programs_count: 'Программы', min_price: 'Мин. цена', avg_price: 'Средняя цена', grants_count: 'Гранты', has_dormitory: 'Общежитие', has_military_department: 'Военная кафедра', employment_rate: 'Трудоустройство', website: 'Сайт', yes: 'Да', no: 'Нет', na: 'н/д', highestRating: 'Лучший рейтинг', lowestPrice: 'Лучшая цена', mostPrograms: 'Больше программ', bestEmployment: 'Лучшее трудоустройство' },
  kz: { title: 'Мекемелерді салыстыру', subtitle: 'Backend-тегі нақты деректерді моксыз салыстырыңыз.', emptyTitle: 'Салыстыру тізімі бос', emptyText: 'Каталогтан кемінде 2 мекеме қосыңыз.', openCatalog: 'Каталогты ашу', addMore: 'Тағы қосу', clear: 'Тазалау', loading: 'Салыстыру жүктелуде...', error: 'Салыстыруды жүктеу мүмкін болмады.', summary: 'Негізгі метрикалар', compareTable: 'Салыстыру кестесі', winner: 'Көшбасшы', details: 'Толығырақ', city: 'Қала', type: 'Түрі', rating: 'Рейтинг', total_students: 'Студенттер', programs_count: 'Бағдарламалар', min_price: 'Мин. баға', avg_price: 'Орташа баға', grants_count: 'Гранттар', has_dormitory: 'Жатақхана', has_military_department: 'Әскери кафедра', employment_rate: 'Жұмысқа орналасу', website: 'Сайт', yes: 'Иә', no: 'Жоқ', na: 'жоқ', highestRating: 'Ең жоғары рейтинг', lowestPrice: 'Ең жақсы баға', mostPrograms: 'Бағдарлама көп', bestEmployment: 'Ең жақсы жұмысқа орналасу' },
  en: { title: 'Institution comparison', subtitle: 'Compare real backend data without mocks.', emptyTitle: 'Comparison list is empty', emptyText: 'Add at least 2 institutions from the catalog.', openCatalog: 'Open catalog', addMore: 'Add more', clear: 'Clear', loading: 'Loading comparison...', error: 'Failed to load comparison.', summary: 'Key metrics', compareTable: 'Comparison table', winner: 'Leader', details: 'Details', city: 'City', type: 'Type', rating: 'Rating', total_students: 'Students', programs_count: 'Programs', min_price: 'Min price', avg_price: 'Average price', grants_count: 'Grants', has_dormitory: 'Dormitory', has_military_department: 'Military department', employment_rate: 'Employment', website: 'Website', yes: 'Yes', no: 'No', na: 'n/a', highestRating: 'Highest rating', lowestPrice: 'Best price', mostPrograms: 'Most programs', bestEmployment: 'Best employment' },
};

const ROWS = [
  { key: 'city', icon: MapPin },
  { key: 'type', icon: Building2 },
  { key: 'rating', icon: Star },
  { key: 'total_students', icon: Users },
  { key: 'programs_count', icon: GraduationCap },
  { key: 'min_price', icon: DollarSign },
  { key: 'avg_price', icon: BarChart3 },
  { key: 'grants_count', icon: GraduationCap },
  { key: 'has_dormitory', icon: Home },
  { key: 'has_military_department', icon: Home },
  { key: 'employment_rate', icon: Percent },
  { key: 'website', icon: Building2 },
];

const Compare = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguage();
  const copy = COPY[language] || COPY.ru;
  const locale = language === 'kz' ? 'kk-KZ' : language === 'ru' ? 'ru-RU' : 'en-US';
  const [compareIds, setCompareIds] = useState(() => {
    const params = new URLSearchParams(location.search);
    const idsFromUrl = params.get('ids');
    if (idsFromUrl) return idsFromUrl.split(',').map((id) => Number(id)).filter(Boolean);
    const saved = localStorage.getItem('universityCompareIds');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('universityCompareIds', JSON.stringify(compareIds));
  }, [compareIds]);

  const { data, isLoading, isError } = useQuery({ queryKey: ['compare', compareIds], queryFn: () => universitiesAPI.compare(compareIds).then((res) => res.data), enabled: compareIds.length >= 2 });
  const universities = useMemo(() => data?.universities || [], [data]);

  const formatValue = (key, value) => {
    if (value == null || value === '') return copy.na;
    if (key === 'rating') return formatRating(value, { empty: copy.na });
    if (key === 'min_price' || key === 'avg_price') return `${Number(value).toLocaleString(locale)} KZT`;
    if (key === 'employment_rate') return `${value}%`;
    if (key === 'has_dormitory' || key === 'has_military_department') return value ? copy.yes : copy.no;
    return value;
  };

  const removeId = (id) => setCompareIds((prev) => prev.filter((item) => item !== id));
  const clearAll = () => { setCompareIds([]); localStorage.removeItem('universityCompareIds'); };

  const summaryCards = useMemo(() => {
    const best = (field, mode = 'max') => universities.reduce((acc, uni) => {
      if (!acc) return uni;
      const left = uni[field] ?? (mode === 'min' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY);
      const right = acc[field] ?? (mode === 'min' ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY);
      return mode === 'min' ? (left < right ? uni : acc) : (left > right ? uni : acc);
    }, null);
    const ratingUni = best('rating');
    const priceUni = best('min_price', 'min');
    const programsUni = best('programs_count');
    const employmentUni = best('employment_rate');
    return [
      { label: copy.highestRating, uni: ratingUni, value: ratingUni ? formatRating(ratingUni.rating, { empty: copy.na }) : copy.na },
      { label: copy.lowestPrice, uni: priceUni, value: priceUni?.min_price ? `${Number(priceUni.min_price).toLocaleString(locale)} KZT` : copy.na },
      { label: copy.mostPrograms, uni: programsUni, value: programsUni?.programs_count ?? copy.na },
      { label: copy.bestEmployment, uni: employmentUni, value: employmentUni?.employment_rate != null ? `${employmentUni.employment_rate}%` : copy.na },
    ];
  }, [universities, copy, locale]);

  if (compareIds.length < 2) return <div className="space-y-6"><Card className="border-slate-200 p-10 text-center shadow-sm"><GitCompare className="mx-auto mb-4 h-10 w-10 text-slate-400" /><h1 className="text-2xl font-bold text-slate-900">{copy.emptyTitle}</h1><p className="mt-2 text-sm text-slate-500">{copy.emptyText}</p><button type="button" onClick={() => navigate('/catalog')} className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">{copy.openCatalog}<ArrowRight className="h-4 w-4" /></button></Card></div>;

  return <div className="space-y-6"><section className="rounded-3xl bg-linear-to-br from-slate-950 via-slate-900 to-cyan-900 px-6 py-8 text-white shadow-xl shadow-slate-900/20"><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-3xl font-bold tracking-tight">{copy.title}</h1><p className="mt-2 max-w-2xl text-sm text-slate-200">{copy.subtitle}</p></div><div className="flex flex-wrap gap-3"><button type="button" onClick={() => navigate('/catalog')} className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15">{copy.addMore}</button><button type="button" onClick={clearAll} className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"><Trash2 className="h-4 w-4" />{copy.clear}</button></div></div></section>{isLoading ? <Card className="border-slate-200 p-10 text-center text-sm text-slate-500">{copy.loading}</Card> : isError ? <Card className="border-slate-200 p-10 text-center text-sm text-rose-600"><AlertCircle className="mx-auto mb-3 h-8 w-8" />{copy.error}</Card> : <><section><h2 className="mb-4 text-xl font-bold text-slate-900">{copy.summary}</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{summaryCards.map((card) => <Card key={card.label} className="border-slate-200 p-5 shadow-sm"><div className="text-sm text-slate-500">{card.label}</div><div className="mt-2 text-xl font-bold text-slate-900">{card.value}</div><div className="mt-2 text-sm text-slate-600">{copy.winner}: {card.uni?.name || copy.na}</div></Card>)}</div></section><section><h2 className="mb-4 text-xl font-bold text-slate-900">{copy.compareTable}</h2><Card className="overflow-hidden border-slate-200 p-0 shadow-sm"><div className="overflow-x-auto"><table className="min-w-[920px] w-full border-collapse"><thead><tr><th className="w-60 bg-slate-50 p-4 text-left text-sm font-semibold text-slate-600">{copy.details}</th>{universities.map((uni) => <th key={uni.id} className="border-l border-slate-100 p-4 text-left align-top"><div className="flex items-start justify-between gap-3"><div><div className="text-base font-semibold text-slate-900">{uni.name}</div><div className="mt-1 text-sm text-slate-500">{uni.city}</div></div><div className="flex gap-2"><Link to={`/university/${uni.id}`} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200">{copy.details}</Link><button type="button" onClick={() => removeId(uni.id)} className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"><Trash2 className="h-4 w-4" /></button></div></div></th>)}</tr></thead><tbody>{ROWS.map(({ key, icon }) => { const IconComponent = icon; return <tr key={key} className="border-t border-slate-100"><td className="bg-slate-50/60 p-4 text-sm font-medium text-slate-700"><div className="flex items-center gap-2"><IconComponent className="h-4 w-4 text-slate-400" />{copy[key] || key}</div></td>{universities.map((uni) => <td key={`${uni.id}-${key}`} className="border-l border-slate-100 p-4 text-sm text-slate-700">{key === 'website' && uni.website ? <a href={uni.website} target="_blank" rel="noreferrer" className="text-sky-700 hover:underline">{uni.website}</a> : formatValue(key, uni[key])}</td>)}</tr>; })}</tbody></table></div></Card></section></>}</div>;
};

export default Compare;
