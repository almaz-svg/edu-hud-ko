import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../api/axios';
import { Card } from '../components/ui/Card';

const Profile = () => {
  const { user, refreshUser, isAdmin, isSuperAdmin } = useAuth();
  
  const [formData, setFormData] = useState({
    full_name: '',
    phone_number: '',
    bio: '',
    city: '',
    birth_date: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || '',
        phone_number: user.phone_number || '',
        bio: user.bio || '',
        city: user.city || '',
        // Для input type="date" формат должен быть YYYY-MM-DD
        birth_date: user.birth_date ? user.birth_date.split('T')[0] : '', 
      });
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage({ type: '', text: '' });

    // Очищаем пустые строки, чтобы не отправлять их на сервер (опционально)
    const dataToSubmit = Object.fromEntries(
      Object.entries(formData).filter(([_, v]) => v !== '')
    );

    try {
      await authAPI.updateProfile(dataToSubmit);
      await refreshUser(); 
      setMessage({ type: 'success', text: 'Профиль успешно обновлен!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Ошибка при сохранении профиля.' });
    } finally {
      setIsSaving(false);
    }
  };

  const getRoleBadge = () => {
    if (isSuperAdmin) return <span className="px-2 py-1 bg-red-500 text-white rounded text-xs font-bold shadow-sm">Super Admin</span>;
    if (isAdmin) return <span className="px-2 py-1 bg-blue-500 text-white rounded text-xs font-bold shadow-sm">Admin</span>;
    return <span className="px-2 py-1 bg-gray-500 text-white rounded text-xs font-bold shadow-sm">Пользователь</span>;
  };

  if (!user) return null;

  // ИСПОЛЬЗУЕМ CSS-ПЕРЕМЕННЫЕ ПРОЕКТА ДЛЯ ИДЕАЛЬНОЙ СМЕНЫ ТЕМЫ
  const labelClass = "block text-sm font-medium text-[color:var(--text-soft)] mb-1.5";
  const inputClass = "w-full p-2.5 border border-[color:var(--border)] rounded-xl bg-[color:var(--surface-muted)] text-[color:var(--text)] focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition-colors placeholder:text-[color:var(--text-soft)] placeholder:opacity-50";
  
  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <h1 className="text-2xl font-bold mb-6 text-[color:var(--text)]">Мой профиль</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Левая колонка */}
        <div className="md:col-span-1">
          <Card className="p-6 text-center flex flex-col items-center bg-[color:var(--surface-solid)] border border-[color:var(--border)] shadow-sm rounded-2xl">
            <div className="w-32 h-32 rounded-full bg-[color:var(--surface-muted)] flex items-center justify-center mb-4 overflow-hidden border-4 border-[color:var(--surface-solid)] shadow-lg">
              {user.avatar_url ? (
                <img src={user.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl text-[color:var(--text-soft)]">
                  {user.full_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            
            <h2 className="text-xl font-semibold mb-1 text-[color:var(--text)]">{user.full_name || 'Аноним'}</h2>
            <p className="text-[color:var(--text-soft)] text-sm mb-3">{user.email}</p>
            {getRoleBadge()}
            
            <button className="mt-6 text-sm text-sky-500 hover:text-sky-600 transition-colors">
              Изменить фото (в разработке)
            </button>
          </Card>
        </div>

        {/* Правая колонка */}
        <div className="md:col-span-2">
          <Card className="p-6 bg-[color:var(--surface-solid)] border border-[color:var(--border)] shadow-sm rounded-2xl">
            <h3 className="text-lg font-semibold border-b border-[color:var(--border)] pb-3 mb-5 text-[color:var(--text)]">
              Основные данные
            </h3>
            <form onSubmit={handleSubmit} className="space-y-5">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>ФИО</label>
                  <input 
                    type="text" name="full_name" value={formData.full_name} onChange={handleChange}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Телефон</label>
                  <input 
                    type="tel" name="phone_number" value={formData.phone_number} onChange={handleChange} placeholder="+7 (777) 000-00-00"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Город</label>
                  <input 
                    type="text" name="city" value={formData.city} onChange={handleChange} placeholder="Алматы"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Дата рождения</label>
                  <input 
                    type="date" name="birth_date" value={formData.birth_date} onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>О себе</label>
                <textarea 
                  name="bio" value={formData.bio} onChange={handleChange} rows="3" placeholder="Расскажите о своих интересах и планах..."
                  className={inputClass}
                ></textarea>
              </div>

              {message.text && (
                <div className={`p-4 rounded-xl text-sm border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400'}`}>
                  {message.text}
                </div>
              )}

              <div className="pt-4 flex justify-end">
                <button 
                  type="submit" disabled={isSaving}
                  className="bg-[color:var(--accent-strong)] text-white px-6 py-2.5 rounded-xl hover:opacity-90 disabled:opacity-50 transition-opacity font-medium shadow-sm"
                >
                  {isSaving ? 'Сохранение...' : 'Сохранить изменения'}
                </button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Profile;