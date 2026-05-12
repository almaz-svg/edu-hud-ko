import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';
export const AUTH_UNAUTHORIZED_EVENT = 'auth:unauthorized';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // Таймаут 15 секунд (останавливает бесконечное ожидание)
  headers: {
    'Content-Type': 'application/json',
  },
});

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

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Обработка таймаута или полного отсутствия сети
    if (error.code === 'ECONNABORTED' || error.message === 'Network Error') {
      console.error('Сервер не отвечает или спит (Cold Start). Попробуйте позже.');
      // Подменяем ошибку на понятную для пользователя, которую мы выведем в UI
      return Promise.reject(new Error('Сервер временно недоступен или просыпается. Пожалуйста, подождите примерно минуту и попробуйте снова.'));
    }

    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthRequest = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthRequest) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT, { detail: { url: requestUrl } }));
      }
    }

    // Если это стандартная ошибка бэкенда (например 400 или 404), прокидываем её дальше
    return Promise.reject(error);
  }
);

// --- API ЭНДПОИНТЫ ОСТАЮТСЯ БЕЗ ИЗМЕНЕНИЙ ---

export const authAPI = {
  login: (credentials) =>
    apiClient.post('/auth/login', new URLSearchParams(credentials), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }),
  register: (userData) => apiClient.post('/auth/register', userData),
  getMe: () => apiClient.get('/auth/me'),
  updateProfile: (data) => apiClient.put('/auth/me', data),
};

export const universitiesAPI = {
  getAll: (params = {}) => apiClient.get('/catalog/universities', { params }),
  getCities: () => apiClient.get('/catalog/cities'),
  getMapData: () => apiClient.get('/catalog/map'),
  getById: (id) => apiClient.get(`/universities/${id}`),
  getStats: () => apiClient.get('/universities/stats'),
  compare: (ids) => apiClient.post('/favorites/compare', { university_ids: ids, include_ai_analysis: false }),
  update: (id, data) => apiClient.patch(`/universities/${id}`, data),
};

export const favoritesAPI = {
  addToFavorites: (id) => apiClient.post(`/favorites/add/${id}`),
  removeFromFavorites: (id) => apiClient.delete(`/favorites/remove/${id}`),
  getFavorites: () => apiClient.get('/favorites/my'),
  checkIsFavorite: (id) => apiClient.get(`/favorites/check/${id}`),
};

export const aiAPI = {
  chat: ({ question, language }) => apiClient.post('/ai/chat', { question, language }),
  recommend: (data) => apiClient.post('/ai/recommend', data),
  compare: (university_ids, language) => apiClient.post('/ai/compare', { university_ids, language }),
  sync: () => apiClient.post('/ai/sync', {}, { timeout: 180000 }), 
};

export const careerAPI = {
  start: (data) => apiClient.post('/career/start', data),
  answer: (data) => apiClient.post('/career/answer', data),
};

export const analyticsAPI = {
  getFilters: () => apiClient.get('/analytics/filters'),
  getForecast: (params) => apiClient.get('/analytics/forecast', { params }),
};

export const graduateAnalyticsAPI = {
  getFilters: () => apiClient.get('/graduate-analytics/filters'),
  getSpecialties: (params = {}) => apiClient.get('/graduate-analytics/specialties', { params }),
  getSpecialtyDetail: (slug) => apiClient.get(`/graduate-analytics/specialties/${slug}`),
};

export const careerValidatorAPI = {
  parseFile: (formData) => apiClient.post('/resume-validator/parse-file', formData, { timeout: 30000 }),
  getTaskStatus: (taskId) => apiClient.get(`/resume-validator/tasks/${taskId}`),
  start: (data) => apiClient.post('/resume-validator/start', data),
  answer: (data) => apiClient.post('/resume-validator/answer', data),
  getVerdict: (sessionId) => apiClient.get(`/resume-validator/verdict/${sessionId}`),
  getHistory: () => apiClient.get('/resume-validator/history'),
  exportPDF: (sessionId) => apiClient.get(`/resume-validator/export/${sessionId}`, { responseType: 'blob' }),
};

export const skillsAPI = {
  getTalentTree: (params = {}) => apiClient.get('/skills/talent-tree', { params }),
  getTalentTreeProgress: () => apiClient.get('/skills/talent-tree/progress'),
  saveTalentTreeProgress: (data) => apiClient.post('/skills/talent-tree/progress', data),
};

export const filesAPI = {
  getPresignedUploadUrl: (params) => apiClient.get('/files/presigned-upload-url', { params }),
  deleteFile: (data) => apiClient.delete('/files/delete', { data }),
};

export const adminAPI = {
  syncOfficialData: (params = {}) => apiClient.post('/admin/sync-official-data', null, { params, timeout: 0 }),
  enrichOfficialData: (params = {}) => apiClient.post('/admin/enrich-official-data', null, { params, timeout: 0 }),
  syncMarketAnalytics: (params = {}) => apiClient.post('/admin/sync-market-analytics', null, { params, timeout: 0 }),
  syncGraduateAnalytics: (params = {}) => apiClient.post('/admin/sync-graduate-analytics', null, { params, timeout: 0 }),
  getSourceHealth: (params = {}) => apiClient.get('/admin/source-health', { params }),
  syncAIKnowledge: () => apiClient.post('/ai/sync', null, { timeout: 180000 }),
  getTalentTreeReviewQueue: (params = {}) => apiClient.get('/skills/talent-tree/review-queue', { params }),
  reviewTalentTreeProgress: (progressId, data) => apiClient.post(`/skills/talent-tree/progress/${progressId}/review`, data),
  getUsers: () => apiClient.get('/admin/users'),
  createUser: (data) => apiClient.post('/admin/users', data),
  updateUser: (userId, data) => apiClient.patch(`/admin/users/${userId}`, data),
  calculateAiRatings: () => apiClient.post('/admin/calculate-ai-ratings', null, {
    timeout: 0 
  }),
};

export default apiClient;
