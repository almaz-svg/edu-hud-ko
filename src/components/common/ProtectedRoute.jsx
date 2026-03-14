import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/useLanguage';

const messages = {
  ru: { loading: 'Загрузка...' },
  kz: { loading: 'Жүктелуде...' },
  en: { loading: 'Loading...' },
};

const ProtectedRoute = ({ children, requireAdmin = false, requireSuperAdmin = false }) => {
  const { isAuthenticated, loading, isAdmin, isSuperAdmin } = useAuth();
  const { language } = useLanguage();
  const copy = messages[language] || messages.ru;

  if (loading) {
    return <div className="flex h-screen items-center justify-center text-slate-500">{copy.loading}</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireSuperAdmin && !isSuperAdmin) {
    return <Navigate to="/home" replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/home" replace />;
  }

  return children;
};

export default ProtectedRoute;
