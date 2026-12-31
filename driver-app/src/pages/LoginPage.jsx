import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Bus, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function LoginPage() {
  const { signedIn, login } = useAuth();
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (signedIn) return <Navigate to="/" replace />;

  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(account.trim(), password);
    } catch (err) {
      setError(err.response?.status === 401 ? 'Wrong driver account or password. Passwords are case-sensitive.'
        : err.response?.data?.error || (err.isAxiosError ? 'Cannot reach the server. Please try again.' : err.message));
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <div className="login-head">
        <Bus size={40} />
        <h1>Pulse Plate Driver</h1>
        <p>KPRIET campus transport</p>
      </div>
      <form className="card" onSubmit={submit}>
        <label htmlFor="account">Driver ID or account</label>
        <input id="account" value={account} onChange={e => setAccount(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck="false" required />
        <label htmlFor="password">Password</label>
        <div className="password">
          <input id="password" type={visible ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required />
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>
            {visible ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {busy && <p className="hint">The first sign-in of the day can take up to a minute.</p>}
      </form>
    </div>
  );
}
