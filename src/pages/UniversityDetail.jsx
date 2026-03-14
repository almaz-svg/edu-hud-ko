// src/pages/UniversityDetail.jsx
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Star, Share2, Globe, Phone, Layers, CheckCircle, Clock, BookOpen, Heart } from 'lucide-react';
import { universitiesAPI, favoritesAPI } from '../api/axios';
import { Card } from '../components/ui/Card';
import { cn } from '../utils/cn';
import { useAuth } from '../context/AuthContext';

const UniversityDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  // 1. Р СџР С•Р В»РЎС“РЎвЂЎР ВµР Р…Р С‘Р Вµ Р Т‘Р В°Р Р…Р Р…РЎвЂ№РЎвЂ¦ РЎС“Р Р…Р С‘Р Р†Р ВµРЎР‚РЎРѓР С‘РЎвЂљР ВµРЎвЂљР В°
  const { data: uni, isLoading } = useQuery({
    queryKey: ['university', id],
    queryFn: () => universitiesAPI.getById(id).then(res => res.data),
  });

  // 2. Р СџРЎР‚Р С•Р Р†Р ВµРЎР‚Р С”Р В°, Р Р…Р В°РЎвЂ¦Р С•Р Т‘Р С‘РЎвЂљРЎРѓРЎРЏ Р В»Р С‘ Р Р† Р С‘Р В·Р В±РЎР‚Р В°Р Р…Р Р…Р С•Р С
  const { data: isFavorite } = useQuery({
    queryKey: ['isFavorite', id],
    queryFn: () => favoritesAPI.checkIsFavorite(id).then(res => res.data.is_favorite),
    enabled: isAuthenticated && !!id,
    retry: false,
  });

  // 3. Р СљРЎС“РЎвЂљР В°РЎвЂ Р С‘РЎРЏ Р Т‘Р В»РЎРЏ Р Т‘Р С•Р В±Р В°Р Р†Р В»Р ВµР Р…Р С‘РЎРЏ/РЎС“Р Т‘Р В°Р В»Р ВµР Р…Р С‘РЎРЏ Р С‘Р В· Р С‘Р В·Р В±РЎР‚Р В°Р Р…Р Р…Р С•Р С–Р С•
  const { mutate: toggleFavorite, isPending: isFavLoading } = useMutation({
    mutationFn: async () => {
      if (!isAuthenticated) throw new Error('Unauthorized');

      return isFavorite
        ? favoritesAPI.removeFromFavorites(id)
        : favoritesAPI.addToFavorites(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['isFavorite', id] });
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
    onError: (error) => {
      if (error.message === 'Unauthorized') {
        navigate('/login');
      }
    }
  });

  if (isLoading) return <div className="text-center mt-20 text-slate-400 animate-pulse">Р вЂ”Р В°Р С–РЎР‚РЎС“Р В·Р С”Р В° Р Т‘Р В°Р Р…Р Р…РЎвЂ№РЎвЂ¦...</div>;
  if (!uni) return <div className="text-center mt-20 text-slate-800">Р Р€Р Р…Р С‘Р Р†Р ВµРЎР‚РЎРѓР С‘РЎвЂљР ВµРЎвЂљ Р Р…Р Вµ Р Р…Р В°Р в„–Р Т‘Р ВµР Р…</div>;

  return (
    <div className="space-y-8 pb-12 animate-fade-in">

      {/* HEADER CARD */}
      <Card className="relative overflow-hidden border-none shadow-lg bg-white">
        <div className="h-32 bg-primary-800 relative">
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
        </div>
        <div className="px-8 pb-8">
            <div className="flex flex-col md:flex-row gap-6 items-start -mt-12 relative z-10">
                <div className="w-32 h-32 bg-white rounded-2xl p-2 shadow-lg border border-slate-100 shrink-0">
                    {uni.logo_url ? (
                        <img src={uni.logo_url} alt="Logo" className="w-full h-full object-contain rounded-xl" />
                    ) : (
                        <div className="w-full h-full bg-slate-50 rounded-xl flex items-center justify-center">
                            <BookOpen className="text-slate-300 w-10 h-10"/>
                        </div>
                    )}
                </div>

                <div className="flex-1 pt-2 md:pt-14">
                    <div className="flex flex-wrap items-center gap-3 mb-2">
                        <h1 className="text-3xl font-bold text-slate-900">{uni.name_ru}</h1>
                        <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                            <Star className="w-3 h-3 fill-current" /> {uni.rating}
                        </span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-slate-500 text-sm">
                        <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4"/> {uni.city}</span>
                        <span className="hidden sm:inline">РІР‚Сћ</span>
                        <span className="flex items-center gap-1.5"><Globe className="w-4 h-4"/> {uni.type === 'private' ? 'Р В§Р В°РЎРѓРЎвЂљР Р…РЎвЂ№Р в„–' : 'Р вЂњР С•РЎРѓРЎС“Р Т‘Р В°РЎР‚РЎРѓРЎвЂљР Р†Р ВµР Р…Р Р…РЎвЂ№Р в„–'}</span>
                    </div>
                </div>

                <div className="pt-2 md:pt-14 flex gap-3 w-full md:w-auto">
                    {/* Р С™Р Р…Р С•Р С—Р С”Р В° Р С‘Р В·Р В±РЎР‚Р В°Р Р…Р Р…Р С•Р С–Р С• */}
                    <button
                        onClick={() => toggleFavorite()}
                        disabled={isFavLoading}
                        className={cn(
                            "flex-1 md:flex-none py-2.5 px-4 border rounded-lg transition flex justify-center items-center gap-2",
                            isFavorite
                                ? "bg-red-50 border-red-200 text-red-500 hover:bg-red-100"
                                : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        )}
                        title={isFavorite ? "Р Р€Р В±РЎР‚Р В°РЎвЂљРЎРЉ Р С‘Р В· Р С‘Р В·Р В±РЎР‚Р В°Р Р…Р Р…Р С•Р С–Р С•" : "Р вЂќР С•Р В±Р В°Р Р†Р С‘РЎвЂљРЎРЉ Р Р† Р С‘Р В·Р В±РЎР‚Р В°Р Р…Р Р…Р С•Р Вµ"}
                    >
                        <Heart className={cn("w-4 h-4", isFavorite && "fill-current")} />
                    </button>

                    <button className="flex-1 md:flex-none py-2.5 px-4 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition flex justify-center items-center gap-2">
                        <Share2 className="w-4 h-4" />
                    </button>
                    <a
                        href={uni.website}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 md:flex-none py-2.5 px-6 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-lg shadow-md transition flex justify-center items-center gap-2"
                    >
                        Р СџР С•РЎРѓР ВµРЎвЂљР С‘РЎвЂљРЎРЉ РЎРѓР В°Р в„–РЎвЂљ
                    </a>
                </div>
            </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 space-y-8">

          {/* About */}
          <section>
            <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Layers className="text-primary-600 h-5 w-5" />
              Р С› Р вЂ™Р Р€Р вЂ”Р Вµ
            </h3>
            <Card>
                <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                {uni.description || uni.mission}
                </p>
            </Card>
          </section>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <StatBox label="Р РЋРЎвЂљРЎС“Р Т‘Р ВµР Р…РЎвЂљР С•Р Р†" value={uni.total_students ? (uni.total_students/1000).toFixed(1) + 'k' : 'РІР‚вЂќ'} />
            <StatBox label="Р С›РЎРѓР Р…Р С•Р Р†Р В°Р Р…" value={uni.founded_year} />
            <StatBox label="Р СћРЎР‚РЎС“Р Т‘Р С•РЎС“РЎРѓРЎвЂљРЎР‚Р С•Р в„–РЎРѓРЎвЂљР Р†Р С•" value={uni.employment_rate ? uni.employment_rate + '%' : 'РІР‚вЂќ'} highlight />
          </div>

          {/* Programs */}
          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-4">Р С›Р В±РЎР‚Р В°Р В·Р С•Р Р†Р В°РЎвЂљР ВµР В»РЎРЉР Р…РЎвЂ№Р Вµ Р С—РЎР‚Р С•Р С–РЎР‚Р В°Р СР СРЎвЂ№</h2>
            <div className="space-y-3">
              {uni.programs?.map((prog) => (
                <Card key={prog.id} padding="p-4" hover className="flex items-center justify-between group cursor-pointer border-l-4 border-l-transparent hover:border-l-primary-500">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-500 font-mono text-xs flex items-center justify-center">
                        {prog.code?.substring(0,3) || 'IT'}
                    </div>
                    <div>
                        <h4 className="font-semibold text-slate-800 group-hover:text-primary-600 transition">{prog.name_ru}</h4>
                        <p className="text-xs text-slate-500">{prog.degree === 'bachelor' ? 'Р вЂР В°Р С”Р В°Р В»Р В°Р Р†РЎР‚Р С‘Р В°РЎвЂљ' : 'Р СљР В°Р С–Р С‘РЎРѓРЎвЂљРЎР‚Р В°РЎвЂљРЎС“РЎР‚Р В°'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900">{prog.price?.toLocaleString()} РІвЂљС‘</div>
                    <div className="text-xs text-slate-400">Р Р† Р С–Р С•Р Т‘</div>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-6">
          <Card>
            <h3 className="font-bold text-slate-900 mb-4 border-b border-slate-100 pb-2">Р С™Р С•Р Р…РЎвЂљР В°Р С”РЎвЂљРЎвЂ№</h3>
            <div className="space-y-4 text-sm">
              <ContactItem icon={Phone} text={uni.phone || '+7 (700) 000-00-00'} />
              <ContactItem icon={MapPin} text={uni.address || uni.city} />
              <ContactItem icon={Globe} text={uni.email || 'info@university.kz'} />
            </div>
          </Card>

          <Card className="bg-linear-to-br from-primary-600 to-primary-800 text-white border-none shadow-lg shadow-primary-600/20">
            <h3 className="font-bold text-lg mb-2">Р СџРЎР‚Р С‘Р ВµР СР Р…Р В°РЎРЏ Р С”Р С•Р СР С‘РЎРѓРЎРѓР С‘РЎРЏ</h3>
            <div className="space-y-3 text-sm text-primary-100 mb-6">
              <div className="flex items-center gap-2"><Clock className="w-4 h-4"/> Р РЋРЎвЂљР В°РЎР‚РЎвЂљ: 20 Р ВРЎР‹Р Р…РЎРЏ</div>
              <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4"/> Р вЂњРЎР‚Р В°Р Р…РЎвЂљРЎвЂ№: Р вЂўРЎРѓРЎвЂљРЎРЉ</div>
            </div>
            <button className="w-full py-2.5 bg-white text-primary-700 font-bold rounded-lg hover:bg-primary-50 transition shadow-sm">
              Р СџР С•Р Т‘Р В°РЎвЂљРЎРЉ Р Т‘Р С•Р С”РЎС“Р СР ВµР Р…РЎвЂљРЎвЂ№
            </button>
          </Card>
        </div>
      </div>
    </div>
  );
};

// --- Р вЂ™Р РЋР СџР С›Р СљР С›Р вЂњР С’Р СћР вЂўР вЂєР В¬Р СњР В«Р вЂў Р С™Р С›Р СљР СџР С›Р СњР вЂўР СњР СћР В« ---

// 1. Р С™Р С•Р СР С—Р С•Р Р…Р ВµР Р…РЎвЂљ Р Т‘Р В»РЎРЏ Р С”Р С•Р Р…РЎвЂљР В°Р С”РЎвЂљР С•Р Р† (Р вЂ”Р Т‘Р ВµРЎРѓРЎРЉ Р С‘РЎРѓР С—Р С•Р В»РЎРЉР В·РЎС“Р ВµРЎвЂљРЎРѓРЎРЏ Icon)
const ContactItem = ({ icon, text }) => {
    const IconComponent = icon;

    return (
      <div className="flex items-start gap-3 text-slate-600">
          <div className="p-1.5 bg-slate-100 rounded text-slate-500 mt-0.5">
            {IconComponent ? <IconComponent className="w-3.5 h-3.5" /> : null}
          </div>
          <span className="flex-1 break-words">{text}</span>
      </div>
    );
};

// 2. Р С™Р С•Р СР С—Р С•Р Р…Р ВµР Р…РЎвЂљ Р Т‘Р В»РЎРЏ РЎРѓРЎвЂљР В°РЎвЂљР С‘РЎРѓРЎвЂљР С‘Р С”Р С‘
const StatBox = ({ label, value, highlight }) => (
    <Card className="text-center py-4">
        <div className={cn("text-2xl font-bold mb-1", highlight ? "text-primary-600" : "text-slate-800")}>
            {value}
        </div>
        <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">{label}</div>
    </Card>
);

export default UniversityDetail;

