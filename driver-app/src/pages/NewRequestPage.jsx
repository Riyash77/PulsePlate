import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { useDriver } from '../contexts/DriverContext';

export default function NewRequestPage() {
  const { data: { bus, routes }, refresh } = useDriver();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [passType, setPassType] = useState('SERVICE');
  const [routeId, setRouteId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const isRoute = params.get('type') === 'route-change';

  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    try {
      if (isRoute) await api.post('/route-changes', { bus_id: bus.id, requested_route_id: routeId, reason: reason.trim() });
      else await api.post('/gate-passes', { bus_id: bus.id, request_type: passType, reason: reason.trim() });
      toast.success('Request sent to the transport office');
      refresh();
      navigate('/requests', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not send the request. Please try again.');
      setBusy(false);
    }
  };

  return (
    <>
      <h1>New request</h1>
      <div className="segments" role="group" aria-label="Request type">
        <button aria-pressed={!isRoute} onClick={() => setParams({}, { replace: true })}>Gate pass</button>
        <button aria-pressed={isRoute} onClick={() => setParams({ type: 'route-change' }, { replace: true })}>Route change</button>
      </div>
      {bus ? (
        <form className="card" onSubmit={submit}>
          <p>For <strong>{bus.bus_number}</strong>{isRoute && bus.route_name ? `, now on ${bus.route_name}` : ''}</p>
          {isRoute ? (
            <>
              <label htmlFor="route">New route</label>
              <select id="route" value={routeId} onChange={e => setRouteId(e.target.value)} required>
                <option value="">Choose a route</option>
                {routes.filter(r => r.id !== bus.route_id).map(r => <option key={r.id} value={r.id}>{r.route_name}</option>)}
              </select>
            </>
          ) : (
            <>
              <label htmlFor="type">Purpose</label>
              <select id="type" value={passType} onChange={e => setPassType(e.target.value)}>
                <option value="SERVICE">Service</option>
                <option value="FUEL">Fuel filling</option>
                <option value="OTHER">Other</option>
              </select>
            </>
          )}
          <label htmlFor="reason">Reason</label>
          <textarea id="reason" rows="4" value={reason} onChange={e => setReason(e.target.value)} required />
          <button className="primary" disabled={busy || !reason.trim()}>{busy ? 'Sending…' : 'Send request'}</button>
        </form>
      ) : (
        <section className="card">You need an assigned bus before you can send requests. Contact the transport office.</section>
      )}
    </>
  );
}
