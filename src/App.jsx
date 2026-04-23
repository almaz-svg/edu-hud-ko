import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/layout/Layout';
import AuthRedirect from './components/common/AuthRedirect';
import ProtectedRoute from './components/common/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import LandingPage from './pages/LandingPage';

const Catalog = lazy(() => import('./pages/Catalog'));
const UniversityDetail = lazy(() => import('./pages/UniversityDetail'));
const Compare = lazy(() => import('./pages/Compare'));
const Favorites = lazy(() => import('./pages/Favorites'));
const AiChatPage = lazy(() => import('./pages/AiChatPage'));
const CareerGuide = lazy(() => import('./pages/CareerGuide'));
const CareerAnalytics = lazy(() => import('./pages/CareerAnalytics'));
const GraduateAnalyticsPage = lazy(() => import('./pages/GraduateAnalyticsPage'));
const GraduateSpecialtyPage = lazy(() => import('./pages/GraduateSpecialtyPage'));
const CareerValidator = lazy(() => import('./pages/CareerValidator'));
const TalentTree = lazy(() => import('./pages/TalentTree'));
const TalentRecommendations = lazy(() => import('./pages/TalentRecommendations'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AiSyncPage = lazy(() => import('./pages/admin/AiSyncPage'));
const TalentTreeReviewPage = lazy(() => import('./pages/admin/TalentTreeReviewPage'));
const UserManagementPage = lazy(() => import('./pages/admin/UserManagementPage'));
const Profile = lazy(() => import('./pages/Profile'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const PageLoader = () => <div className="flex min-h-[40vh] items-center justify-center text-sm app-text-muted">Loading...</div>;

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/landing" element={<LandingPage />} />
              
              <Route path="/" element={<LandingPage />} />

              <Route
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route path="/home" element={<Home />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/catalog" element={<Catalog />} />
                <Route path="/university/:id" element={<UniversityDetail />} />
                <Route path="/compare" element={<Compare />} />
                <Route path="/favorites" element={<Favorites />} />
                <Route path="/ai-chat" element={<AiChatPage />} />
                <Route path="/career-guide" element={<CareerGuide />} />
                <Route path="/career-analytics" element={<CareerAnalytics />} />
                <Route path="/graduate-analytics" element={<GraduateAnalyticsPage />} />
                <Route path="/graduate-analytics/:slug" element={<GraduateSpecialtyPage />} />
                <Route path="/career-validator" element={<CareerValidator />} />
                <Route path="/talent-tree" element={<TalentTree />} />
                <Route path="/talent-recommendations" element={<TalentRecommendations />} />
                <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/ai-sync" element={<ProtectedRoute requireAdmin><AiSyncPage /></ProtectedRoute>} />
                <Route path="/admin/talent-tree-review" element={<ProtectedRoute requireAdmin><TalentTreeReviewPage /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute requireSuperAdmin><UserManagementPage /></ProtectedRoute>} />
              </Route>

              <Route path="*" element={<AuthRedirect />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
