import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Bus, ClipboardList, Home, LogOut, Plus, RefreshCw } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DriverProvider, useDriver } from './contexts/DriverContext';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import RequestsPage from './pages/RequestsPage';
import NewRequestPage from './pages/NewRequestPage';

function Shell() {
  const { logout } = useAuth();
  const { data, failed, refreshing, refresh } = useDriver();

  return (
    <>
      <header className="top-bar">
        <span className="wordmark"><Bus size={22} /> Pulse Plate <small>Driver</small></span>
        <button onClick={refresh} disabled={refreshing} aria-label="Refresh">
          <RefreshCw size={20} className={refreshing ? 'spin' : ''} />
        </button>
        <button onClick={logout} aria-label="Sign out"><LogOut size={20} /></button>
      </header>
      <main>
        {failed && (
          <div className="notice" role="alert">
            <span>Cannot reach the server. {data ? 'Showing the last details loaded.' : 'Check your internet connection.'}</span>
            <button onClick={refresh} disabled={refreshing}>Retry</button>
          </div>
        )}
        {data ? <Outlet /> : !failed && (
          <div className="loading" role="status"><RefreshCw className="spin" /> Loading your details…</div>
        )}
      </main>
      <nav className="tabs" aria-label="Main">
        <NavLink to="/" end><Home size={22} />Home</NavLink>
        <NavLink to="/new"><Plus size={22} />New request</NavLink>
        <NavLink to="/requests"><ClipboardList size={22} />Requests</NavLink>
      </nav>
    </>
  );
}

function SignedIn() {
  const { signedIn } = useAuth();
  if (!signedIn) return <Navigate to="/login" replace />;
  return <DriverProvider><Shell /></DriverProvider>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster containerStyle={{ top: 'calc(16px + var(--safe-top))' }} />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<SignedIn />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/new" element={<NewRequestPage />} />
            <Route path="/requests" element={<RequestsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
