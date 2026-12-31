import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import api, { MOCK_MODE } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Bus, MapPin, User, Clock, Navigation } from 'lucide-react';
import { format } from 'date-fns';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function HomePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [eta, setEta] = useState(null);
  const [loading, setLoading] = useState(true);
  const busId = useRef(null);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/students/profile');
      setProfile(res.data);
      busId.current = res.data.selected_bus_id;
      setEta(null);
      if (res.data.selected_bus_id && res.data.bus_status === 'OUTSIDE' && res.data.route_id) {
        fetchETA(res.data.route_id, res.data.selected_bus_id);
      }
    } catch {
      toast.error('Could not refresh your bus details.');
    }
    setLoading(false);
  };

  const fetchETA = async (routeId, busId) => {
    try {
      const res = await api.get(`/routes/${routeId}/eta?bus_id=${busId}`);
      setEta(res.data);
    } catch {
      toast.error('Arrival estimates are unavailable.');
    }
  };

  useEffect(() => {
    fetchProfile();
    if (MOCK_MODE) return;
    const socket = io(SOCKET_URL, { auth: { token: localStorage.getItem('sp_token') } });

    socket.on('attendance_update', ({ bus }) => {
      if (bus.id === busId.current) {
        fetchProfile();
        const msg = bus.status === 'OUTSIDE'
          ? `🚌 Your bus has left campus! Check ETA for your stop.`
          : `🎉 Your bus has arrived at campus!`;
        toast(msg, { duration: 6000 });
      }
    });

    socket.on('route_changed', () => fetchProfile());

    return () => socket.disconnect();
  }, []);

  if (loading) return <div className="center"><div className="spinner" /></div>;
  if (!profile) return <div className="center">Profile not set up</div>;

  const rawStops = profile.route_stops || profile.stops;
  const stops = rawStops ? (typeof rawStops === 'string' ? JSON.parse(rawStops) : (Array.isArray(rawStops) ? rawStops : [])) : [];
  const isInside = profile.bus_status === 'INSIDE';
  const isOutside = profile.bus_status === 'OUTSIDE';
  const arrival = eta?.stops?.find(stop => stop.name === profile.boarding_stop);

  return (
    <div className="page journey">
      {/* Greeting */}
      <div className="journey-heading">
        <h2>Hi, {user?.name?.split(' ')[0]}</h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-2)', marginTop: '2px' }}>
          {format(new Date(), 'EEEE, dd MMM')} · KPRIET campus
        </p>
      </div>

      {/* My Bus Status */}
      <section>
      <div className="bus-status-card trip-summary">
        <div className="section-label">My bus</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="bus-mark">
              <Bus size={22} color="white" />
            </div>
            <div>
              <div style={{ fontWeight: '800', fontSize: '1.2rem', fontFamily: 'Space Grotesk' }}>{profile.bus_number || 'Bus Pending'}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-2)' }}>{profile.vehicle_number || 'Select your bus in Profile'}</div>
            </div>
          </div>
          <div className={`status-pill ${isInside ? 'inside' : isOutside ? 'outside' : 'inactive'}`}>
            {isInside ? 'On campus' : isOutside ? 'Off campus' : 'Unavailable'}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.875rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={14} color="var(--text-3)" />
            <span style={{ color: 'var(--text-2)' }}>{profile.route_name || 'Route not assigned'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={14} color="var(--text-3)" />
            <span style={{ color: 'var(--text-2)' }}>
              {profile.driver_name || 'No driver'}
              {profile.driver_name && profile.driver_present === false && ' (Absent)'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Navigation size={14} color="var(--text-3)" />
            <span style={{ color: 'var(--text-2)' }}>
              {profile.boarding_stop ? 'Your stop' : 'Home location'}: <strong style={{ color: 'var(--text)' }}>{profile.boarding_stop || profile.address_location || 'Not configured'}</strong>
            </span>
          </div>
        </div>

        {/* Exit time */}
        {profile.last_exit_time && isOutside && (
          <div className="exit-time">
            <Clock size={12} style={{ display: 'inline', marginRight: '4px' }} />
            Left at {format(new Date(profile.last_exit_time), 'hh:mm a')}
          </div>
        )}
      </div>

      {/* ETA Card */}
      {isOutside && arrival && (
        <div className="card">
          <div className="section-label" style={{ marginBottom: '14px' }}>Estimated Arrival at Your Stop</div>
              <div style={{ textAlign: 'center', padding: '8px' }}>
                <div style={{ fontSize: '2rem', fontWeight: '900', fontFamily: 'Space Grotesk', color: '#087586' }}>
                  {arrival.eta_formatted}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-2)', marginTop: '4px' }}>
                  {arrival.minutes_from_now > 0
                    ? `~${arrival.minutes_from_now} minutes away`
                    : arrival.minutes_from_now === 0
                    ? 'Arriving now!'
                    : 'Already passed'}
                </div>
              </div>
        </div>
      )}
      <div className="trip-actions">
        <Link className="btn btn-primary" to="/buses"><Bus size={17} /> Find a bus</Link>
        <Link className="btn btn-ghost" to="/profile"><MapPin size={17} /> Edit my stop</Link>
      </div>
      {!profile.boarding_stop && <p className="student-meta">Select a stop on your assigned route to see arrival estimates.</p>}
      </section>

      {/* Route Stops with ETA */}
      {stops.length === 0 ? (
        <div className="card empty">No route stops available. Check your bus selection in Profile.</div>
      ) : (
        <div className="card">
          <div className="section-label" style={{ marginBottom: '14px' }}>Route Stops</div>
          <div className="stop-timeline">
            {[...stops].reverse().map((stop, i, arr) => {
              const etaStop = eta?.stops?.find(s => s.name === stop.name);
              const isMyStop = stop.name === profile.boarding_stop;
              return (
                <div key={i} className="stop-item">
                  {i < arr.length - 1 && <div className="stop-line" />}
                  <div className={`stop-dot`} style={{ background: isMyStop ? '#086b67' : i === 0 ? '#087b76' : i === arr.length - 1 ? '#087857' : 'var(--text-3)' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: isMyStop ? '#086b67' : 'var(--text-2)', fontWeight: isMyStop ? '700' : '400', fontSize: '0.875rem' }}>
                      {stop.name} {isMyStop ? '← You' : ''}
                    </span>
                    {etaStop && !isInside ? (
                      <span className="eta-chip">{etaStop.eta_formatted}</span>
                    ) : (
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-3)' }}>
                        {stop.estimated_minutes > 0 ? `+${stop.estimated_minutes}m` : 'Start'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
