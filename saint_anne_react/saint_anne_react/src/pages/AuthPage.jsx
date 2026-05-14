import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../api';

export default function AuthPage() {
  const { login } = useAuth();
  const [tab, setTab]     = useState('login');
  const [error, setError] = useState('');
  const [info, setInfo]   = useState('');
  const [loading, setLoading] = useState(false);

  // Login fields
  const [lUser, setLUser] = useState('');
  const [lPass, setLPass] = useState('');

  // Register fields
  const [rName, setRName] = useState('');
  const [rUser, setRUser] = useState('');
  const [rPass, setRPass] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!lUser || !lPass) return setError('Please fill in all fields.');
    setError(''); setLoading(true);
    try {
      const data = await authApi.login({ username: lUser, password: lPass });
      if (!data.success) return setError(data.message);
      login(data.token, data.user);
    } catch {
      setError('Cannot connect to server. Make sure Node.js is running on port 3000.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!rName || !rUser || !rPass) return setError('Please fill in all fields.');
    setError(''); setLoading(true);
    try {
      const data = await authApi.register({ full_name: rName, username: rUser, password: rPass });
      if (!data.success) return setError(data.message);
      setInfo('Account created! You can now sign in.');
      setTab('login');
      setLUser(rUser);
    } catch {
      setError('Cannot connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          </div>
          <h1>Saint Anne</h1>
          <p>Ecole Primaire · Stock Management</p>
        </div>

        <div className="auth-tabs">
          <button className={`auth-tab${tab === 'login' ? ' active' : ''}`} onClick={() => { setTab('login'); setError(''); setInfo(''); }}>Sign In</button>
          <button className={`auth-tab${tab === 'register' ? ' active' : ''}`} onClick={() => { setTab('register'); setError(''); setInfo(''); }}>Register</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {info  && <div className="alert alert-success">{info}</div>}

        {tab === 'login' ? (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Username</label>
              <input className="form-control" placeholder="Enter username" value={lUser} onChange={e => setLUser(e.target.value)} autoComplete="username" />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input className="form-control" type="password" placeholder="Enter password" value={lPass} onChange={e => setLPass(e.target.value)} autoComplete="current-password" />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? <span className="spinner" /> : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <div className="form-group">
              <label>Full Name</label>
              <input className="form-control" placeholder="Your full name" value={rName} onChange={e => setRName(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Username</label>
              <input className="form-control" placeholder="Choose a username" value={rUser} onChange={e => setRUser(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input className="form-control" type="password" placeholder="Choose a password" value={rPass} onChange={e => setRPass(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? <span className="spinner" /> : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
