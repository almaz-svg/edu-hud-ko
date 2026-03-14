import axios from 'axios';

// РСЃРїРѕР»СЊР·СѓРµРј РїРµСЂРµРјРµРЅРЅСѓСЋ РѕРєСЂСѓР¶РµРЅРёСЏ РёР»Рё localhost РїРѕ СѓРјРѕР»С‡Р°РЅРёСЋ
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// РРЅС‚РµСЂС†РµРїС‚РѕСЂ РґР»СЏ РґРѕР±Р°РІР»РµРЅРёСЏ С‚РѕРєРµРЅР° Рє РєР°Р¶РґРѕРјСѓ Р·Р°РїСЂРѕСЃСѓ
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// --- API AUTH (РЎРѕРѕС‚РІРµС‚СЃС‚РІСѓРµС‚ v2) ---
export const authAPI = {
  // FastAPI РѕР¶РёРґР°РµС‚ x-www-form-urlencoded РґР»СЏ OAuth2 С„РѕСЂРјС‹
  login: (credentials) =>
    apiClient.post('/auth/login', new URLSearchParams(credentials), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }),
  register: (userData) => apiClient.post('/auth/register', userData),
  getMe: () => apiClient.get('/auth/me'),
};

// --- API UNIVERSITIES & CATALOG (РСЃРїСЂР°РІР»РµРЅРѕ РїРѕРґ v2) ---
export const universitiesAPI = {
  // РћР‘РќРћР’Р›Р•РќРћ: РўРµРїРµСЂСЊ РёСЃРїРѕР»СЊР·СѓРµРј СЂРѕСѓС‚РµСЂ /catalog РґР»СЏ РїРѕРёСЃРєР° Рё С„РёР»СЊС‚СЂР°С†РёРё
  getAll: (params = {}) => apiClient.get('/catalog/universities', { params }),
  getCities: () => apiClient.get('/catalog/cities'),

  // Р”РµС‚Р°Р»СЊРЅР°СЏ СЃС‚СЂР°РЅРёС†Р° СЃРєРѕСЂРµРµ РІСЃРµРіРѕ РѕСЃС‚Р°Р»Р°СЃСЊ РЅР° Р±Р°Р·РѕРІРѕРј СЂРѕСѓС‚РµСЂРµ РёР»Рё РїРµСЂРµРµС…Р°Р»Р° РІ catalog
  // РћР±С‹С‡РЅРѕ ID РґРѕСЃС‚СѓРїРµРЅ РЅР°РїСЂСЏРјСѓСЋ, РѕСЃС‚Р°РІРёРј СЃРѕРІРјРµСЃС‚РёРјРѕСЃС‚СЊ, РµСЃР»Рё Р±СЌРєРµРЅРґ РїРѕРґРґРµСЂР¶РёРІР°РµС‚
  getById: (id) => apiClient.get(`/universities/${id}`),

  getStats: () => apiClient.get('/universities/stats'),

  // РЎСЂР°РІРЅРµРЅРёРµ РѕР±С‹С‡РЅРѕРµ (РїРѕ С…Р°СЂР°РєС‚РµСЂРёСЃС‚РёРєР°Рј)
  compare: (ids) => apiClient.post('/favorites/compare', { 
  university_ids: ids,  // Р‘СЌРєРµРЅРґ Р¶РґРµС‚ РїРѕР»Рµ "university_ids", Р° РЅРµ "ids"
  include_ai_analysis: false 
}),
};

// --- API FAVORITES (РСЃРїСЂР°РІР»РµРЅРѕ РїРѕРґ v2 - РЅРѕРІС‹Р№ СЂРѕСѓС‚РµСЂ) ---
export const favoritesAPI = {
  // Р’ v2 РёР·Р±СЂР°РЅРЅРѕРµ РІС‹РЅРµСЃРµРЅРѕ РІ РѕС‚РґРµР»СЊРЅС‹Р№ СЂРѕСѓС‚РµСЂ /favorites
  addToFavorites: (id) => apiClient.post(`/favorites/add/${id}`),
  removeFromFavorites: (id) => apiClient.delete(`/favorites/remove/${id}`), // РџСЂРµРґРїРѕР»Р°РіР°РµРјС‹Р№ РїСѓС‚СЊ РґР»СЏ v2
  getFavorites: () => apiClient.get('/favorites/my'),
  checkIsFavorite: (id) => apiClient.get(`/favorites/check/${id}`),
};

// --- API AI (РЎРѕРѕС‚РІРµС‚СЃС‚РІСѓРµС‚ v2) ---
export const aiAPI = {
  // Р§Р°С‚ СЃ RAG
  chat: (question) => apiClient.post('/ai/chat', { question }),

  // РџРµСЂСЃРѕРЅР°Р»СЊРЅС‹Рµ СЂРµРєРѕРјРµРЅРґР°С†РёРё
  recommend: (data) => apiClient.post('/ai/recommend', data),

  // AI РЎСЂР°РІРЅРµРЅРёРµ
  compare: (ids) => apiClient.post('/ai/compare', { university_ids: ids }),

  // РЎРёРЅС…СЂРѕРЅРёР·Р°С†РёСЏ (РґР»СЏ Р°РґРјРёРЅРєРё)
  sync: () => apiClient.post('/ai/sync'),
};

// --- API CAREER (РџСЂРѕС„ Р“РёРґ) ---
export const careerAPI = {
  // РЎС‚Р°СЂС‚ СЃРµСЃСЃРёРё
  start: (data) => apiClient.post('/career/start', data),
  
  // РћС‚РїСЂР°РІРєР° РѕС‚РІРµС‚Р° Рё РїРѕР»СѓС‡РµРЅРёРµ СЃР»РµРґСѓСЋС‰РµРіРѕ РІРѕРїСЂРѕСЃР° РёР»Рё СЂРµР·СѓР»СЊС‚Р°С‚Р°
  answer: (data) => apiClient.post('/career/answer', data),
};

// --- API CAREER VALIDATOR (Resume Verification) ---
export const careerValidatorAPI = {
  // РќР°С‡Р°С‚СЊ РёРЅС‚РµСЂРІСЊСЋ (Р·Р°РіСЂСѓР·РёС‚СЊ СЂРµР·СЋРјРµ)
  start: (data) => apiClient.post('/resume-validator/start', data),
  
  // РћС‚РїСЂР°РІРёС‚СЊ РѕС‚РІРµС‚ РЅР° РІРѕРїСЂРѕСЃ
  answer: (data) => apiClient.post('/resume-validator/answer', data),
  
  // РџРѕР»СѓС‡РёС‚СЊ С„РёРЅР°Р»СЊРЅС‹Р№ РІРµСЂРґРёРєС‚
  getVerdict: (sessionId) => apiClient.get(`/resume-validator/verdict/${sessionId}`),
  
  // РСЃС‚РѕСЂРёСЏ РїСЂРѕС…РѕР¶РґРµРЅРёР№
  getHistory: () => apiClient.get('/resume-validator/history'),
  
  // Р­РєСЃРїРѕСЂС‚ СЂРµР·СѓР»СЊС‚Р°С‚РѕРІ РІ PDF
  exportPDF: (sessionId) => apiClient.get(`/resume-validator/export/${sessionId}`, {
    responseType: 'blob'
  }),
};

export const adminAPI = {
  syncOfficialData: (params = {}) => apiClient.post('/admin/sync-official-data', null, { params }),
  enrichOfficialData: (params = {}) => apiClient.post('/admin/enrich-official-data', null, { params }),
  syncAIKnowledge: () => apiClient.post('/ai/sync'),
};

export default apiClient;
