import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, ShieldCheck, MapPinned, BellRing } from 'lucide-react';
import { useAuth, ROLE_HOME } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Consumer', username: '115566778899', password: 'Password@123' },
  { label: 'Section Office', username: 'so_edappally', password: 'Password@123' },
  { label: 'Technician', username: 'tech_arun', password: 'Password@123' },
  { label: 'Admin', username: 'admin_kseb', password: 'Password@123' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(username.trim(), password);
      navigate(ROLE_HOME[user.role] || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (account) => {
    setUsername(account.username);
    setPassword(account.password);
    setError('');
  };

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.65rem', marginBottom: '2.2rem' }}>
            <span className="brand-mark">
              <Zap size={20} strokeWidth={2.5} />
            </span>
            <span style={{ fontWeight: 700, fontSize: '1.15rem' }}>KSEB FaultTrack</span>
          </div>
          <h1>Real-Time Electricity Complaint &amp; Technician Tracking</h1>
          <p>
            A unified portal for Kerala State Electricity Board consumers, section offices,
            field technicians, and administrators to register, dispatch, track, and resolve power faults.
          </p>
          <ul className="feature-list">
            <li>
              <MapPinned size={19} style={{ color: '#f5b301', flexShrink: 0, marginTop: 2 }} />
              <span>GPS-tagged fault reporting with photo evidence and unique KSEB ticket codes.</span>
            </li>
            <li>
              <BellRing size={19} style={{ color: '#f5b301', flexShrink: 0, marginTop: 2 }} />
              <span>Live status history timeline with in-app, FCM, and SMS notification hooks.</span>
            </li>
            <li>
              <ShieldCheck size={19} style={{ color: '#f5b301', flexShrink: 0, marginTop: 2 }} />
              <span>Strict role-based access for consumers, section office, technicians, and admin reports.</span>
            </li>
          </ul>
        </div>
        <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.62)', margin: '2rem 0 0' }}>
          Final-Year Engineering Project · Node.js + Express + React + MySQL 8
        </p>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <h2 style={{ margin: '0 0 0.25rem', color: 'var(--kseb-navy)' }}>Sign in</h2>
          <p className="muted" style={{ margin: '0 0 1.25rem', fontSize: '0.88rem' }}>
            Use your consumer number or KSEB staff login ID.
          </p>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: '0.9rem' }} role="alert">
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="login-username">Consumer Number / Staff Username</label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                placeholder="e.g. 115566778899 or so_edappally"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: '0.86rem', margin: '1rem 0 0' }}>
            New consumer? <Link to="/register">Register consumer account</Link>
          </p>

          <div className="demo-creds">
            <span className="detail-label">Seeded Demo Accounts (click to autofill)</span>
            <div className="demo-grid">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  className="demo-btn"
                  onClick={() => fillDemo(acc)}
                >
                  <strong style={{ display: 'block', color: 'var(--kseb-navy)' }}>{acc.label}</strong>
                  <span className="muted">{acc.username}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
