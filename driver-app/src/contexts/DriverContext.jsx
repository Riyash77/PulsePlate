import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import api, { API_URL } from '../lib/api';

const DriverContext = createContext(null);

export function DriverProvider({ children }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(true);
  const busId = useRef(null);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const [drivers, passes, changes, routes] = await Promise.all([
        api.get('/drivers'), api.get('/gate-passes'), api.get('/route-changes'), api.get('/routes'),
      ]);
      const driver = drivers.data[0] || null;
      busId.current = driver?.assigned_bus_id || null;
      const bus = busId.current ? (await api.get(`/buses/${busId.current}`)).data : null;
      const requests = [
        ...passes.data.map(r => ({ ...r, kind: 'gate-pass' })),
        ...changes.data.map(r => ({ ...r, kind: 'route-change' })),
      ].sort((a, b) => new Date(b.requested_at) - new Date(a.requested_at));
      setData({ driver, bus, requests, routes: routes.data });
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const socket = io(API_URL, { auth: { token: localStorage.getItem('dp_token') } });
    const onReview = label => ({ status }) => {
      const approved = status === 'APPROVED';
      toast[approved ? 'success' : 'error'](`${label} ${approved ? 'approved' : 'rejected'}`, { duration: 6000 });
      refresh();
    };
    socket.on('gate_pass_reviewed', onReview('Gate pass'));
    socket.on('route_change_reviewed', onReview('Route change'));
    socket.on('attendance_update', ({ bus }) => { if (bus.id === busId.current) refresh(); });
    socket.on('route_changed', event => { if (event.busId === busId.current) refresh(); });

    // Events are missed while the phone is locked, so catch up when the app returns.
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      socket.disconnect();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  return <DriverContext.Provider value={{ data, failed, refreshing, refresh }}>{children}</DriverContext.Provider>;
}

export const useDriver = () => useContext(DriverContext);
