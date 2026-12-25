import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PhoneCall, AlertTriangle, Building2, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import KsebLogo from '../components/KsebLogo';
import SectionOfficePickerModal from '../components/SectionOfficePickerModal';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [offices, setOffices] = useState([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [form, setForm] = useState({
    username: '',
    name: '',
    phone: '',
    password: '',
    section_office_id: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .listSectionOffices()
      .then((res) => {
        const list = res.section_offices || [];
        setOffices(list);
        if (list.length > 0) {
          setForm((prev) => (prev.section_office_id ? prev : { ...prev, section_office_id: String(list[0].id) }));
        }
      })
      .catch(() => {});
  }, []);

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
        section_office_id: Number(form.section_office_id),
      });
      navigate('/consumer', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedOffice = offices.find((o) => String(o.id) === String(form.section_office_id)) || null;

  return (
    <div className="auth-shell">
      <div className="utility-strip">
        <div className="utility-strip-left">
          <span className="kerala-dot" aria-hidden="true" />
          <span>Kerala State Electricity Board Ltd. · A Government of Kerala Undertaking</span>
        </div>
        <div className="utility-helpline">
          <a href="tel:1912" className="helpline-link">
            <PhoneCall size={12} /> 24×7 Toll-Free: 1912
          </a>
          <span className="user-name-label" style={{ opacity: 0.78 }}>
            WhatsApp: 94960 01912
          </span>
        </div>
      </div>

      <div className="auth-page">
        <section className="auth-hero">
          <svg
            className="auth-hero-pattern"
            viewBox="0 0 600 600"
            preserveAspectRatio="xMaxYMax slice"
            aria-hidden="true"
          >
            <g stroke="#ffffff" strokeWidth="1.5" fill="none">
              <path d="M440 590 L478 210 L512 210 L550 590" />
              <path d="M430 270 L560 270 M438 340 L552 340 M446 420 L544 420" />
              <path d="M454 510 L536 420 M536 510 L454 420" />
              <path d="M0 360 Q 220 400 438 340" />
            </g>
          </svg>

          <div className="auth-hero-content">
            <div className="kseb-brand-lockup">
              <KsebLogo height={44} surface="badge" />
              <div>
                <div className="kseb-org-title">Kerala State Electricity Board Ltd.</div>
                <span className="kseb-org-sub">കേരളത്തിന്റെ ഊർജ്ജം · Consumer Self-Service</span>
              </div>
            </div>

            <div className="auth-ml-kicker">പുതിയ ഉപഭോക്തൃ രജിസ്ട്രേഷൻ</div>
            <h1>Consumer Registration</h1>
            <p>
              Link your KSEB consumer number once to register power faults in seconds, attach site
              photos and GPS pins, and track your assigned section office technician live.
            </p>
          </div>

          <div
            className="auth-hero-content"
            style={{
              marginTop: '2rem',
              paddingTop: '1rem',
              borderTop: '1px solid rgba(255,255,255,0.16)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.8rem',
              color: 'rgba(255,255,255,0.82)',
            }}
          >
            <AlertTriangle size={15} style={{ color: '#ffd35c', flexShrink: 0 }} />
            <span>Staff accounts (Section Office, Technician, Admin) are managed by the KSEB Administrator.</span>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-card">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.55rem', marginBottom: '1rem' }}>
              <KsebLogo height={46} surface="plain" />
              <div>
                <h2 style={{ margin: 0, color: 'var(--kseb-navy-dark)', fontSize: '1.22rem' }}>
                  Create Consumer Account
                </h2>
                <span className="muted" style={{ fontSize: '0.8rem' }}>
                  Enter your KSEB electricity bill consumer details
                </span>
              </div>
            </div>

            {error && (
              <div className="alert alert-error" style={{ marginBottom: '0.9rem' }} role="alert">
                {error}
              </div>
            )}

            <form className="form-stack" onSubmit={handleSubmit}>
              <div className="field">
                <label>District &amp; KSEB Section Office</label>
                <button
                  type="button"
                  className="office-trigger-btn"
                  onClick={() => setPickerOpen(true)}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                    <Building2 size={16} style={{ color: 'var(--kseb-navy)', flexShrink: 0 }} />
                    {selectedOffice ? (
                      <span style={{ textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        <strong style={{ display: 'block', lineHeight: 1.2 }}>{selectedOffice.name}</strong>
                        <span className="muted" style={{ fontSize: '0.75rem' }}>
                          {selectedOffice.district} · {selectedOffice.areas}
                        </span>
                      </span>
                    ) : (
                      <span className="muted">Choose District &amp; Section Office…</span>
                    )}
                  </span>
                  <ChevronDown size={16} style={{ flexShrink: 0, opacity: 0.7 }} />
                </button>
              </div>

              <div className="field">
                <label htmlFor="reg-username">13-Digit Consumer Number</label>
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
                {submitting ? 'Creating account…' : 'Register Consumer Account'}
              </button>
            </form>

            <p style={{ textAlign: 'center', fontSize: '0.86rem', margin: '1rem 0 0' }}>
              Already registered? <Link to="/login">Sign in</Link>
            </p>
          </div>
        </section>
      </div>

      <SectionOfficePickerModal
        open={pickerOpen}
        offices={offices}
        selectedId={form.section_office_id}
        onSelect={(office) =>
          setForm((prev) => ({ ...prev, section_office_id: String(office.id) }))
        }
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}
