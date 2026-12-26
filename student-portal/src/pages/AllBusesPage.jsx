import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bus, ChevronRight, MapPin, User } from 'lucide-react';
import api from '../lib/api';

export default function AllBusesPage() {
  const [buses, setBuses] = useState(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const refresh = async () => {
      try {
        const res = await api.get('/buses');
        setBuses(res.data);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    };
    refresh();
    const interval = setInterval(refresh, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!buses && !failed) return <div className="center"><div className="spinner" /></div>;
  const matches = buses?.filter(bus => (!status || bus.status === status) &&
    [bus.bus_number, bus.vehicle_number, bus.route_name, bus.driver_name]
      .join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <main className="page directory">
      <h2 className="page-title">Find a bus</h2>
      {failed && <p role="alert">Could not refresh bus information. Retrying in 30 seconds.</p>}
      {buses && <>
        <p className="page-sub" role="status">{matches.length} of {buses.length} buses</p>
        <div className="fleet-tools">
          <input className="input" type="search" aria-label="Search fleet" placeholder="Search bus, plate, route or driver" value={query} onChange={e => setQuery(e.target.value)} />
          <select className="select" aria-label="Campus status" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All buses</option>
            <option value="INSIDE">On campus</option>
            <option value="OUTSIDE">Off campus</option>
          </select>
        </div>
        {!matches.length && <p className="empty">No buses match these filters.</p>}
        <div className="fleet-list">
          {matches.map(bus => (
            <Link key={bus.id} to={`/bus/${bus.id}`} className="card fleet-item">
              <strong><Bus size={20} /> {bus.bus_number} <ChevronRight size={18} /></strong>
              <span><MapPin size={15} />{bus.route_name || 'No route assigned'}</span>
              <span><User size={15} />{bus.driver_name || 'No driver assigned'}</span>
              <footer>
                {bus.vehicle_number}
                <span className={`status-pill ${bus.status === 'INSIDE' ? 'inside' : bus.status === 'OUTSIDE' ? 'outside' : 'inactive'}`}>
                  {bus.status === 'INSIDE' ? 'On campus' : bus.status === 'OUTSIDE' ? 'Off campus' : 'Unavailable'}
                </span>
              </footer>
            </Link>
          ))}
        </div>
      </>}
    </main>
  );
}
