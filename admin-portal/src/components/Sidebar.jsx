import { useState } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Bus, LayoutDashboard, Clock, Trophy, Users, FileText,
  CheckSquare, MapPin, LogOut, Menu, X, AlertTriangle,
  RefreshCw
} from 'lucide-react';

export default function Sidebar({ pendingCount = 0, tab, onTabChange }) {
  const [open, setOpen] = useState(false);
  const { user, logout, isAO, isAdmin, isDriver } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLabel = isAO ? 'AO' : isAdmin ? 'Admin' : 'Driver';

  const navItems = isDriver ? [
    { tab: 'home', icon: <LayoutDashboard size={18} />, label: 'My Dashboard' },
    { tab: 'gatepass', icon: <CheckSquare size={18} />, label: 'Gate Pass Request' },
    { tab: 'routechange', icon: <RefreshCw size={18} />, label: 'Route Change' },
  ] : [
    { section: 'Overview' },
    { to: '/dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
    { to: '/bus-timings', icon: <Clock size={18} />, label: 'Bus Timings' },
    { to: '/rankings', icon: <Trophy size={18} />, label: 'Bus Rankings' },
    { section: 'Fleet' },
    { to: '/buses', icon: <Bus size={18} />, label: 'Bus Details' },
    { to: '/drivers', icon: <Users size={18} />, label: 'Driver Details' },
    { to: '/routes', icon: <MapPin size={18} />, label: 'Routes' },
    { section: 'Logs' },
    { to: '/attendance', icon: <FileText size={18} />, label: 'Attendance Logs' },
    { to: '/ai-logs', icon: <AlertTriangle size={18} />, label: 'AI Safety Logs' },
    ...(isAO ? [
      { section: 'Approvals (AO)' },
      { to: '/gate-passes', icon: <CheckSquare size={18} />, label: 'Gate Passes', badge: pendingCount },
      { to: '/route-changes', icon: <RefreshCw size={18} />, label: 'Route Changes' },
    ] : [
      { section: 'Requests' },
      { to: '/gate-passes', icon: <CheckSquare size={18} />, label: 'Gate Pass Requests' },
    ]),
  ];

  return (
    <>
    <button className="menu-toggle" aria-expanded={open} aria-controls="sidebar" aria-label="Toggle navigation" onClick={() => setOpen(!open)}>
      {open ? <X /> : <Menu />}
    </button>
    {open && <button className="menu-shade" aria-label="Close navigation" onClick={() => setOpen(false)} />}
    <aside id="sidebar" className={`sidebar ${open ? 'open' : ''}`} onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="brand-mark">
            <Bus size={20} color="white" />
          </div>
          <div>
            <div className="logo-text">Pulse Plate</div>
            <div className="logo-sub">{isDriver ? 'Driver' : 'Admin'} Portal</div>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="driver-avatar" style={{ width: '36px', height: '36px', fontSize: '0.875rem' }}>
            {user?.name?.charAt(0)}
          </div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
              <span style={{ fontSize: '0.75rem', color: '#69e3ce' }}>
                {roleLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav" aria-label="Transport">
        {navItems.map((item, i) => {
          if (item.section) {
            return <div key={i} className="nav-section-title">{item.section}</div>;
          }
          if (item.tab) return (
            <button key={item.tab} className={`nav-item ${tab === item.tab ? 'active' : ''}`}
              onClick={() => { onTabChange(item.tab); setOpen(false); }}>
              {item.icon} {item.label}
            </button>
          );
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              end={item.to === '/dashboard' || item.to === '/driver'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <button className="nav-item" onClick={handleLogout}>
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
        <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '12px' }}>
          KPRIET, Coimbatore
        </p>
      </div>
    </aside>
    </>
  );
}
