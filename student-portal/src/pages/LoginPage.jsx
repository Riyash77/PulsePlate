import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import { Bus, Eye, EyeOff, User } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      navigate('/');
      toast.success(`Welcome, ${user.name}!`);
    } catch (err) {
      const msg = err.response?.data?.error 
        || (err.code === 'ERR_NETWORK' || !err.response 
            ? 'Backend API server not reachable on port 5000. Please start backend!' 
            : err.message || 'Login failed');
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPw) => {
    setEmail(demoEmail);
    setPassword(demoPw);
  };

  const DEMO_STUDENTS = [
    { label: 'Arun (Bus 2)', email: 'student2@kpriet.ac.in', pw: 'Student1' },
    { label: 'Priya (Bus 1)', email: 'student1@kpriet.ac.in', pw: 'Student1' },
    { label: 'Deepa (Bus 3)', email: 'student3@kpriet.ac.in', pw: 'Student1' },
    { label: 'Vijay (Bus 1)', email: 'student4@kpriet.ac.in', pw: 'Student1' },
    { label: 'Kavitha (Bus 2)', email: 'student5@kpriet.ac.in', pw: 'Student1' },
  ];

  return (
    <main className="sign-in">
      <section className="campus">
        <div className="wordmark"><Bus size={24} /> Pulse Plate</div>
        <div>
          <small>KPRIET &nbsp; / &nbsp; Coimbatore</small>
          <h1>Your campus commute<br /><span>at a glance</span></h1>
          <p>Find your bus, check arrival times and get route updates.</p>
        </div>
        <svg aria-hidden="true" viewBox="0 0 440 150" fill="none">
          <path fill="#214764" d="M0 105l65-50 37 22 64-64 98 83 78-55 98 64v27H0Z"/>
          <path fill="#186063" d="M0 117l93-39 69 24 60-36 98 25 65-26 55 35v32H0Z"/>
          <path d="M0 132H440M46 132V82h43v50m-26-50V66h10v16M350 132V72l34-19 34 19v60m-54 0V85m20 47V85m20 47V85" stroke="#71bfb9" strokeWidth="3"/>
          <path d="M133 126V62q0-10 10-10h131q12 0 16 12l10 32v30Z" fill="#e1faf6"/>
          <path d="M133 109h167v17H133z" fill="#23bfa9"/>
          <path d="M144 62h110v32H144zM264 62h15l11 32h-26Z" fill="#123451"/>
          <path d="M171 62v32m28 0V62m28 0v32" stroke="#e1faf6" strokeWidth="4"/>
          <g fill="#10273f" stroke="#9ce6db" strokeWidth="4"><circle cx="166" cy="125" r="12"/><circle cx="268" cy="125" r="12"/></g>
        </svg>
      </section>
      <section className="access">
        <small>Student portal</small>
        <h2>Welcome back</h2>
        <p>Sign in with your college account.</p>
        <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" autoComplete="username" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@kpriet.ac.in" required />
        </div>
        <div className="form-group" style={{ position: 'relative' }}>
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" autoComplete="current-password" type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required style={{ paddingRight: '44px' }} />
          <button aria-label={showPass ? 'Hide password' : 'Show password'} type="button" onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', right: '14px', bottom: '12px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)' }}>
            {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: '8px', width: '100%', justifyContent: 'center' }}>
          {loading ? <div className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }} /> : null}
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
        </form>
        {import.meta.env.VITE_MOCK_MODE === 'true' && <details>
          <summary>Demo accounts</summary>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
            {DEMO_STUDENTS.map(s => (
              <button
                key={s.email}
                type="button"
                className="btn btn-ghost"
                style={{
                  fontSize: '0.74rem',
                  padding: '6px 8px',
                  justifyContent: 'center',
                  background: email === s.email ? 'var(--surface)' : 'rgba(255,255,255,0.03)',
                  borderColor: email === s.email ? '#087b76' : 'var(--border)',
                }}
                onClick={() => fillDemo(s.email, s.pw)}
              >
                <User size={12} style={{ marginRight: '4px' }} />
                {s.label}
              </button>
            ))}
          </div>
        </details>}
      </section>
    </main>
  );
}
