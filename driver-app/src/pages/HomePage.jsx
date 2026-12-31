import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { FileText, RefreshCw } from 'lucide-react';
import { useDriver } from '../contexts/DriverContext';
import RequestCard from '../components/RequestCard';

const STATUS = { INSIDE: 'On campus', OUTSIDE: 'Off campus', INACTIVE: 'Unavailable' };
const time = value => (value ? format(new Date(value), 'dd MMM, hh:mm a') : '—');

export default function HomePage() {
  const { data: { driver, bus, requests } } = useDriver();
  const stops = bus?.route_stops || [];

  return (
    <>
      <h1>Hi, {driver?.name || 'Driver'}</h1>
      {bus ? (
        <>
          <section className="card bus">
            <div className="row">
              <div>
                <h2>{bus.bus_number}</h2>
                <p>{bus.vehicle_number}</p>
              </div>
              <span className={`pill ${bus.status}`}>{STATUS[bus.status]}</span>
            </div>
            <p>{bus.route_name || 'No route assigned'}</p>
            <dl>
              <div><dt>Last entry</dt><dd>{time(bus.last_entry_time)}</dd></div>
              <div><dt>Last exit</dt><dd>{time(bus.last_exit_time)}</dd></div>
            </dl>
          </section>
          <div className="actions">
            <Link to="/new"><FileText size={22} />Gate pass</Link>
            <Link to="/new?type=route-change"><RefreshCw size={22} />Route change</Link>
          </div>
        </>
      ) : (
        <section className="card">No bus is assigned to you. Contact the transport office.</section>
      )}

      {requests.length > 0 && (
        <>
          <h3>Latest request</h3>
          <RequestCard request={requests[0]} />
        </>
      )}

      {stops.length > 0 && (
        <>
          <h3>Route stops</h3>
          <ol className="card stops">
            {stops.map(stop => (
              <li key={stop.order}><span>{stop.name}</span><small>{stop.estimated_minutes ? `+${stop.estimated_minutes} min` : 'Start'}</small></li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
