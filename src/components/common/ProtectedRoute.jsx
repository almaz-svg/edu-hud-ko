import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/useLanguage';

const messages = {
  ru: { loading: 'Загрузка...' },
  kz: { loading: 'Жүктелуде...' },
  en: { loading: 'Loading...' },
};

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const { language } = useLanguage();
  const copy = messages[language];

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-500">
        {copy.loading}
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;

