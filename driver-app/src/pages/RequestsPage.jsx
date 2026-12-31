import { useState } from 'react';
import { useDriver } from '../contexts/DriverContext';
import RequestCard from '../components/RequestCard';

const FILTERS = [['', 'All'], ['PENDING', 'Pending'], ['APPROVED', 'Approved'], ['REJECTED', 'Rejected']];

export default function RequestsPage() {
  const { data: { requests } } = useDriver();
  const [status, setStatus] = useState('');
  const shown = requests.filter(r => !status || r.status === status);

  return (
    <>
      <h1>My requests</h1>
      <div className="segments" role="group" aria-label="Filter by status">
        {FILTERS.map(([value, label]) => (
          <button key={value} aria-pressed={status === value} onClick={() => setStatus(value)}>{label}</button>
        ))}
      </div>
      {shown.length ? shown.map(r => <RequestCard key={r.id} request={r} />) : <p className="empty">No requests to show.</p>}
    </>
  );
}
