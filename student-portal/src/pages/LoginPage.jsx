import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import { Bus, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const pasteAccount = (event) => {
    const text = event.clipboardData.getData('text/plain').replace(/[\r\n]+$/, '');
    if (!/[\t\r\n]/.test(text)) return;
    event.preventDefault();
    const cells = text.split('\t');
    if (cells.length !== 2 || /[\r\n]/.test(text) || !cells[0].trim() || !cells[1]) {
      toast.error('Copy only Gmail account and Password from one student row.');
      return;
    }
    setShowPass(false);
    setEmail(cells[0].trim());
    setPassword(cells[1]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      navigate('/', { replace: true });
      toast.success(`Welcome, ${user.name}!`);
    } catch (err) {
      const msg = err.response?.status === 401
        ? 'Check the student email and password from the same row. Passwords are case-sensitive.'
        : err.response?.data?.error || 'Cannot reach the sign-in service. Please try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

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
        <p>Enter your college account, or copy Gmail account and Password together from one Excel row and paste into the first field.</p>
        <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="label" htmlFor="email">College email or roll number</label>
          <input className="input" id="email" autoComplete="username" type="text" value={email} onChange={e => setEmail(e.target.value)} onPaste={pasteAccount} placeholder="Email or roll number" required />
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
      </section>
    </main>
  );
}
