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
    if (isSuperAdmin) return <span className="px-2 py-1 bg-red-500 text-white rounded text-xs font-bold">Super Admin</span>;
    if (isAdmin) return <span className="px-2 py-1 bg-blue-500 text-white rounded text-xs font-bold">Admin</span>;
    return <span className="px-2 py-1 bg-gray-500 text-white rounded text-xs font-bold">Пользователь</span>;
  };

  if (!user) return null;

  const labelClass = "block text-sm font-medium !text-gray-900 dark:!text-gray-200 mb-1";
  const inputClass = "w-full p-2 border border-gray-300 dark:border-gray-600 rounded !bg-white dark:!bg-gray-700 !text-gray-900 dark:!text-white focus:ring-2 focus:ring-blue-500 outline-none placeholder-gray-400";
  
  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <h1 className="text-2xl font-bold mb-6 !text-gray-900 dark:!text-white">Мой профиль</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Левая колонка */}
        <div className="md:col-span-1">
          <Card className="p-6 text-center flex flex-col items-center !bg-white dark:!bg-gray-800 border dark:border-gray-700 shadow-sm">
            <div className="w-32 h-32 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center mb-4 overflow-hidden border-4 border-white dark:border-gray-600 shadow-lg">
              {user.avatar_url ? (
                <img src={user.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl text-gray-400 dark:text-gray-300">
                  {user.full_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            {/* Жестко задаем цвет имени и email */}
            <h2 className="text-xl font-semibold mb-1 !text-gray-900 dark:!text-white">{user.full_name || 'Аноним'}</h2>
            <p className="!text-gray-500 dark:!text-gray-400 text-sm mb-3">{user.email}</p>
            {getRoleBadge()}
            
            <button className="mt-6 text-sm !text-blue-600 dark:!text-blue-400 hover:underline">
              Изменить фото (в разработке)
            </button>
          </Card>
        </div>

        {/* Правая колонка */}
        <div className="md:col-span-2">
          <Card className="p-6 !bg-white dark:!bg-gray-800 border dark:border-gray-700 shadow-sm">
            <h3 className="text-lg font-semibold border-b dark:border-gray-700 pb-3 mb-4 !text-gray-900 dark:!text-white">Основные данные</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <div className={`p-3 rounded text-sm ${message.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'}`}>
                  {message.text}
                </div>
              )}

              <div className="pt-4 flex justify-end">
                <button 
                  type="submit" disabled={isSaving}
                  className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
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