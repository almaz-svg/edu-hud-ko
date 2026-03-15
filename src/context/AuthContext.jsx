import { createContext, useContext, useEffect, useState } from 'react';
import { AUTH_UNAUTHORIZED_EVENT, authAPI } from '../api/axios';

const AuthContext = createContext(null);

const readStoredUser = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  const rawUser = localStorage.getItem('user');
  if (!rawUser) {
    return null;
  }

  try {
    return JSON.parse(rawUser);
  } catch {
    localStorage.removeItem('user');
    return null;
  }
};

const clearStoredSession = () => {
  if (typeof window === 'undefined') {
    return;
  }
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(() => {
    if (typeof window === 'undefined') {
      return true;
    }
    const token = localStorage.getItem('token');
    const storedUser = readStoredUser();
    return Boolean(token && !storedUser);
  });

  const fetchUser = async () => {
    try {
      const response = await authAPI.getMe();
      setUser(response.data);
      localStorage.setItem('user', JSON.stringify(response.data));
    } catch (error) {
      if (error.response?.status !== 401) {
        console.error('Failed to fetch user:', error);
      }
      clearStoredSession();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = readStoredUser();

    if (!token) {
      if (storedUser) {
        localStorage.removeItem('user');
        setUser(null);
      }
      setLoading(false);
      return;
    }

    if (storedUser) {
      setUser(storedUser);
      setLoading(false);
      return;
    }

    fetchUser();
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearStoredSession();
      setUser(null);
      setLoading(false);
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    try {
      const response = await authAPI.login({ username: email, password });
      const { access_token, user: loggedInUser } = response.data;
      localStorage.setItem('token', access_token);
      if (loggedInUser) {
        setUser(loggedInUser);
        localStorage.setItem('user', JSON.stringify(loggedInUser));
        setLoading(false);
      } else {
        await fetchUser();
      }
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || 'Ошибка входа',
      };
    }
  };

  const register = async (userData) => {
    try {
      await authAPI.register(userData);
      return await login(userData.email, userData.password);
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || 'Ошибка регистрации',
      };
    }
  };

  const logout = () => {
    clearStoredSession();
    setUser(null);
  };

  const isSuperAdmin = user?.role === 'super_admin';
  const isAdmin = user?.role === 'admin' || isSuperAdmin;

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    refreshUser: fetchUser,
    isAuthenticated: !!user,
    isAdmin,
    isSuperAdmin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
