import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import { Bus, Eye, EyeOff, Shield, User, LogIn } from 'lucide-react';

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
      if (user.role === 'DRIVER') {
        navigate('/driver');
      } else {
        navigate('/dashboard');
      }
      toast.success(`Welcome, ${user.name}!`);
    } catch (err) {
      const msg = err.response?.data?.error 
        || (err.code === 'ERR_NETWORK' || !err.response 
            ? 'Backend API server not reachable on port 5000. Please start backend!' 
            : 'Invalid email or password');
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    const demos = {
      AO: { email: 'riyashmoorthy@gmail.com', password: 'AO@KPRIET' },
      ADMIN: { email: '23ec094@kpriet.ac.in', password: '23EC094' },
      DRIVER: { email: 'driver1@kpriet.ac.in', password: 'Driver1' },
    };
    setEmail(demos[role].email);
    setPassword(demos[role].password);
  };

  return (
    <main className="sign-in">
      <section className="campus">
        <div className="wordmark"><Bus size={24} /> Pulse Plate</div>
        <div>
          <small>KPRIET &nbsp; / &nbsp; Coimbatore</small>
          <h1>Campus transport<br /><span>operations</span></h1>
          <p>Manage fleet activity, driver attendance and transport requests.</p>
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
        <small>Staff & driver portal</small>
        <h2>Welcome back</h2>
        <p>Sign in with your transport account.</p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email / Username</label>
            <div style={{ position: 'relative' }}>
              <User size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="form-input"
                id="email" autoComplete="username" type="text"
                placeholder="Enter your email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={{ paddingLeft: '40px' }}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <Shield size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="form-input"
                id="password" autoComplete="current-password" type={showPass ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                style={{ paddingLeft: '40px', paddingRight: '44px' }}
                required
              />
              <button aria-label={showPass ? 'Hide password' : 'Show password'} type="button" onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}>
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button className="btn btn-primary btn-lg" type="submit" disabled={loading} style={{ marginTop: '8px', justifyContent: 'center' }}>
            {loading ? <div className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }} /> : <LogIn size={18} />}
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <details>
          <summary>Demo accounts</summary>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' }}>
              {['AO', 'ADMIN', 'DRIVER'].map(role => (
                <button
                  key={role}
                  className="btn btn-ghost btn-sm"
                  onClick={() => fillDemo(role)}
                  style={{ justifyContent: 'center', fontSize: '0.75rem' }}
                >
                  {role}
                </button>
              ))}
            </div>
        </details>
      </section>
    </main>
  );
}
