import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const AuthRedirect = ({ authenticatedTo = '/home', guestTo = '/login' }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500">Loading...</div>;
  }

  return <Navigate to={isAuthenticated ? authenticatedTo : guestTo} replace />;
};

export default AuthRedirect;
