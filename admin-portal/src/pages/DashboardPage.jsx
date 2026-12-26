import { useEffect, useState } from 'react';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import {
  Bus, Users, AlertTriangle, CheckSquare,
  TrendingUp, Clock, ArrowUpRight
} from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

function StatCard({ icon, label, value, color, gradient, delta }) {
  return (
    <div className="stat-card">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div className="stat-icon" style={{ background: gradient }}>
          {icon}
        </div>
        {delta !== undefined && (
          <span style={{ fontSize: '0.75rem', color: '#087857', display: 'flex', alignItems: 'center', gap: '2px' }}>
            <ArrowUpRight size={12} /> {delta}
          </span>
        )}
      </div>
      <div className="stat-value" style={{ color }}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [todayLogs, setTodayLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [sumRes, logsRes] = await Promise.all([
          api.get('/buses/summary'),
          api.get('/attendance/today'),
        ]);
        setSummary(sumRes.data);
        setTodayLogs(logsRes.data.slice(0, 8));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetch();
    const interval = setInterval(fetch, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  if (loading) return (
    <div className="loading-center">
      <div className="spinner" />
      <span>Loading dashboard...</span>
    </div>
  );

  const now = new Date();
  const timeStr = format(now, 'EEEE, dd MMMM yyyy');

  return (
    <div className="overview">
      {/* Page Header */}
      <div className="page-header fleet-heading">
        <div>
          <h2>Fleet overview</h2>
          <p>{timeStr} · {user?.name}</p>
        </div>
        <Link className="btn btn-primary" to="/buses"><Bus size={17} /> View fleet</Link>
      </div>

      {/* Stats Grid */}
      <div className="grid-4" style={{ marginBottom: '24px' }}>
        <StatCard
          icon={<Bus size={22} color="white" />}
          label="Total Buses"
          value={summary?.totalBuses ?? '—'}
          color="var(--text-primary)"
          gradient="linear-gradient(135deg,#087b76,#115467)"
        />
        <StatCard
          icon={<Bus size={22} color="white" />}
          label="Inside Campus"
          value={summary?.busesInside ?? '—'}
          color="#087857"
          gradient="linear-gradient(135deg,#087857,#059669)"
        />
        <StatCard
          icon={<Bus size={22} color="white" />}
          label="Outside Campus"
          value={summary?.busesOutside ?? '—'}
          color="#bf3548"
          gradient="linear-gradient(135deg,#bf3548,#dc2626)"
        />
        <StatCard
          icon={<Users size={22} color="white" />}
          label="Drivers Present"
          value={`${summary?.driversPresent ?? '—'} / ${(summary?.driversPresent ?? 0) + (summary?.driversAbsent ?? 0)}`}
          color="#995509"
          gradient="linear-gradient(135deg,#995509,#d97706)"
        />
      </div>

      <div className="grid-4" style={{ marginBottom: '28px' }}>
        <StatCard
          icon={<AlertTriangle size={22} color="white" />}
          label="Safety Alerts Today"
          value={summary?.alertsToday ?? '0'}
          color={summary?.alertsToday > 0 ? '#bf3548' : '#087857'}
          gradient={summary?.alertsToday > 0 ? 'linear-gradient(135deg,#bf3548,#dc2626)' : 'linear-gradient(135deg,#087857,#059669)'}
        />
        <StatCard
          icon={<CheckSquare size={22} color="white" />}
          label="Pending Approvals"
          value={summary?.pendingApprovals ?? '0'}
          color={summary?.pendingApprovals > 0 ? '#995509' : '#087857'}
          gradient="linear-gradient(135deg,#995509,#d97706)"
        />
        <StatCard
          icon={<TrendingUp size={22} color="white" />}
          label="Drivers Absent"
          value={summary?.driversAbsent ?? '0'}
          color="var(--text-secondary)"
          gradient="linear-gradient(135deg,#475569,#334155)"
        />
        <StatCard
          icon={<Clock size={22} color="white" />}
          label="Morning Window"
          value="08:00–08:45"
          color="var(--text-accent)"
          gradient="linear-gradient(135deg,#087586,#087b76)"
        />
      </div>

      {/* Today's Activity */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h3>Today's Activity</h3>
          <Link className="activity-link" to="/attendance">View log <ArrowUpRight size={15} /></Link>
        </div>

        {todayLogs.length === 0 ? (
          <div className="empty-state">
            <Bus size={40} />
            <p>No bus activity recorded today yet</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bus</th>
                  <th>Event</th>
                  <th>Plate Detected</th>
                  <th>Confidence</th>
                  <th>Time</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {todayLogs.map(log => (
                  <tr key={log.id}>
                    <td className="bold">{log.bus_number}</td>
                    <td>
                      <span className={`badge ${log.event_type === 'ENTRY' ? 'badge-success' : 'badge-danger'}`}>
                        {log.event_type === 'ENTRY' ? '↓ ENTRY' : '↑ EXIT'}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--text-accent)' }}>
                      {log.plate_detected || '—'}
                    </td>
                    <td>
                      {log.confidence_score ? (
                        <span style={{ color: log.confidence_score > 0.9 ? '#087857' : '#995509' }}>
                          {(log.confidence_score * 100).toFixed(0)}%
                        </span>
                      ) : '—'}
                    </td>
                    <td>{format(new Date(log.timestamp), 'hh:mm a')}</td>
                    <td>
                      <span className={`badge ${log.is_manual ? 'badge-warning' : 'badge-info'}`}>
                        {log.is_manual ? 'Manual' : 'AI/ANPR'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
