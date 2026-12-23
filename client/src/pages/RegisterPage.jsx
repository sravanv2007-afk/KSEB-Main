import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: '',
    name: '',
    phone: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register({
        username: form.username.trim(),
        name: form.name.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      navigate('/consumer', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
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
          <h1>Consumer Registration</h1>
          <p>
            Register your KSEB consumer number once to lodge faults in seconds, attach site
            photos and GPS pins, and track assigned technicians in real time.
          </p>
        </div>
        <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.62)', margin: '2rem 0 0' }}>
          Staff accounts (Section Office, Technician, Admin) are provisioned by the administrator.
        </p>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <h2 style={{ margin: '0 0 0.25rem', color: 'var(--kseb-navy)' }}>Create account</h2>
          <p className="muted" style={{ margin: '0 0 1.25rem', fontSize: '0.88rem' }}>
            Enter your KSEB consumer details below.
          </p>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: '0.9rem' }} role="alert">
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="reg-username">Consumer Number</label>
              <input
                id="reg-username"
                type="text"
                placeholder="e.g. 115599001122"
                value={form.username}
                onChange={handleChange('username')}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                type="text"
                placeholder="e.g. Ananya Nair"
                value={form.name}
                onChange={handleChange('name')}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-phone">Mobile Number</label>
              <input
                id="reg-phone"
                type="tel"
                placeholder="+91 98470 00000"
                value={form.phone}
                onChange={handleChange('phone')}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="reg-password">Password</label>
              <input
                id="reg-password"
                type="password"
                minLength={6}
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleChange('password')}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Register'}
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: '0.86rem', margin: '1rem 0 0' }}>
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
