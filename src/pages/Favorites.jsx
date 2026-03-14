import { useQuery } from '@tanstack/react-query';
import { favoritesAPI } from '../api/axios'; // РР·РјРµРЅРµРЅ РёРјРїРѕСЂС‚ РЅР° favoritesAPI
import { useNavigate } from 'react-router-dom';
import { Star, MapPin, ArrowRight, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';

const Favorites = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const { data: favorites, isLoading, isError } = useQuery({
    queryKey: ['favorites'],
    // РСЃРїРѕР»СЊР·СѓРµРј РЅРѕРІС‹Р№ РјРµС‚РѕРґ API
    queryFn: () => favoritesAPI.getFavorites().then(res => res.data),
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center">
        <div className="bg-slate-100 p-4 rounded-full mb-4">
            <Heart className="h-8 w-8 text-slate-400" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Р’РѕР№РґРёС‚Рµ РІ СЃРёСЃС‚РµРјСѓ</h2>
        <p className="text-slate-500 mb-6 max-w-md">Р§С‚РѕР±С‹ СЃРѕС…СЂР°РЅСЏС‚СЊ СѓРЅРёРІРµСЂСЃРёС‚РµС‚С‹ РІ РёР·Р±СЂР°РЅРЅРѕРµ Рё РІРѕР·РІСЂР°С‰Р°С‚СЊСЃСЏ Рє РЅРёРј РїРѕР·Р¶Рµ.</p>
        <button 
          onClick={() => navigate('/login')}
          className="bg-primary-600 text-white px-8 py-2.5 rounded-xl font-semibold hover:bg-primary-700 transition shadow-lg shadow-primary-500/20"
        >
          Р’РѕР№С‚Рё РІ Р°РєРєР°СѓРЅС‚
        </button>
      </div>
    );
  }

  if (isLoading) return <div className="p-8 text-center text-slate-500">Р—Р°РіСЂСѓР·РєР° РёР·Р±СЂР°РЅРЅРѕРіРѕ...</div>;
  if (isError) return <div className="p-8 text-center text-red-500">РћС€РёР±РєР° Р·Р°РіСЂСѓР·РєРё РґР°РЅРЅС‹С…</div>;

  return (
    <div className="min-h-screen">
      <h1 className="text-3xl font-bold text-slate-900 mb-8 flex items-center gap-3">
        РњРѕС‘ РёР·Р±СЂР°РЅРЅРѕРµ <span className="text-slate-400 font-normal text-lg">({favorites?.length || 0})</span>
      </h1>

      {favorites?.length === 0 ? (
        <Card className="py-16 text-center border-dashed border-2">
          <p className="text-slate-500 text-lg mb-6">Р’С‹ РїРѕРєР° РЅРёС‡РµРіРѕ РЅРµ РґРѕР±Р°РІРёР»Рё РІ РёР·Р±СЂР°РЅРЅРѕРµ</p>
          <button 
            onClick={() => navigate('/catalog')}
            className="text-primary-600 font-medium hover:underline"
          >
            РџРµСЂРµР№С‚Рё РІ РєР°С‚Р°Р»РѕРі СѓРЅРёРІРµСЂСЃРёС‚РµС‚РѕРІ в†’
          </button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {favorites.map((uni) => (
            <Card
              key={uni.id}
              hover
              padding="p-0"
              onClick={() => navigate(`/university/${uni.id}`)}
              className="group cursor-pointer flex flex-col h-full"
            >
              <div className="h-32 bg-slate-100 relative overflow-hidden">
                <div className="absolute inset-0 bg-primary-900/10"></div>
                {uni.logo_url && (
                  <img src={uni.logo_url} className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition duration-500" alt={uni.name || uni.name_ru} />
                )}
                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-xs font-bold shadow-sm flex items-center gap-1">
                  <Star className="w-3 h-3 text-orange-400 fill-current"/> {uni.rating}
                </div>
              </div>

              <div className="p-5 flex flex-col flex-1">
                <h3 className="font-bold text-lg text-slate-900 mb-1 line-clamp-2 group-hover:text-primary-600 transition">
                  {uni.name || uni.name_ru}
                </h3>
                
                <div className="flex items-center gap-2 text-slate-500 text-sm mb-4">
                  <MapPin className="h-3.5 w-3.5" />
                  {uni.city}
                </div>

                <div className="mt-auto flex items-center justify-between pt-4 border-t border-slate-100">
                  <span className="text-sm font-medium text-slate-400 group-hover:text-primary-600 transition">РџРѕРґСЂРѕР±РЅРµРµ</span>
                  <ArrowRight className="h-4 w-4 text-primary-600 group-hover:translate-x-1 transition" />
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
