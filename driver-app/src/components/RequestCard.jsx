import { format } from 'date-fns';

const TYPES = { SERVICE: 'Service', FUEL: 'Fuel', OTHER: 'Other' };

export default function RequestCard({ request }) {
  const isPass = request.kind === 'gate-pass';
  return (
    <article className="card request">
      <div className="row">
        <strong>{isPass ? `Gate pass · ${TYPES[request.request_type]}` : 'Route change'}</strong>
        <span className={`pill ${request.status}`}>{request.status.toLowerCase()}</span>
      </div>
      {!isPass && <p>{request.current_route_name || 'No route'} → {request.requested_route_name}</p>}
      <p>{request.reason}</p>
      {request.review_notes && <p className="review">Office: {request.review_notes}</p>}
      <small>{request.bus_number} · {format(new Date(request.requested_at), 'dd MMM yyyy, hh:mm a')}</small>
    </article>
  );
}
