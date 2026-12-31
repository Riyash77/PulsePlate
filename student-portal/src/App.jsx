import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import AllBusesPage from './pages/AllBusesPage';
import BusDetailPage from './pages/BusDetailPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import { Home, Bus, Bell, User, LogOut } from 'lucide-react';

function TripNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;

  const items = [
    { icon: <Home size={20} />, label: 'Home', path: '/' },
    { icon: <Bus size={20} />, label: 'Buses', path: '/buses' },
    { icon: <Bell size={20} />, label: 'Alerts', path: '/notifications' },
    { icon: <User size={20} />, label: 'Profile', path: '/profile' },
  ];

  return (
    <nav className="trip-nav" aria-label="Student portal">
      {items.map(item => (
        <button
          key={item.path}
          className="nav-btn"
          aria-current={path === item.path || (item.path === '/buses' && path.startsWith('/bus/')) ? 'page' : undefined}
          onClick={() => navigate(item.path)}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function TopNav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="top-nav">
      <button className="wordmark" onClick={() => navigate('/')}><Bus /> Pulse Plate</button>
      <TripNav />
      <div className="account">
        <span>
          {user?.name || 'Student'}
        </span>
        <button
          onClick={handleLogout}
          title="Sign out / Switch account"
          aria-label="Sign out"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}

function ProtectedLayout() {
  const { user, loading, offline, retry } = useAuth();

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}><div className="spinner" /></div>;
  if (offline) return (
    <div className="center" style={{ minHeight: '100vh' }} role="alert">
      <p>Cannot reach Pulse Plate. Check your internet connection.</p>
      <button className="btn btn-ghost" onClick={retry}>Try again</button>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'STUDENT') return <Navigate to="/login" replace />;

  return (
    <div className="app">
      <TopNav />
      <Outlet />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-center"
          containerStyle={{ top: 'calc(16px + var(--safe-top))' }}
          toastOptions={{
            style: {
              background: '#141428',
              color: '#f1f5f9',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '12px',
              fontSize: '0.875rem',
              maxWidth: '360px',
            },
          }}
        />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/buses" element={<AllBusesPage />} />
            <Route path="/bus/:id" element={<BusDetailPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
