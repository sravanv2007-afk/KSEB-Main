import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, MapPinned, BellRing, PhoneCall, AlertTriangle, Building2, ChevronDown } from 'lucide-react';
import { useAuth, ROLE_HOME } from '../context/AuthContext';
import { api } from '../api/client';
import KsebLogo from '../components/KsebLogo';
import SectionOfficePickerModal from '../components/SectionOfficePickerModal';

const DEMO_ACCOUNTS = [
  { label: 'Consumer (Edappally)', username: '115566778899', password: 'Password@123', officeCode: 'KSEB-SEC-EDP' },
  { label: 'Edappally Office', username: 'so_edappally', password: 'Password@123', officeCode: 'KSEB-SEC-EDP' },
  { label: 'Kakkanad Office', username: 'so_kakkanad', password: 'Password@123', officeCode: 'KSEB-SEC-KKD' },
  { label: 'Palarivattom Office', username: 'so_palarivattom', password: 'Password@123', officeCode: 'KSEB-SEC-PLV' },
  { label: 'Vyttila Office', username: 'so_vyttila', password: 'Password@123', officeCode: 'KSEB-SEC-VYT' },
  { label: 'Changanassery Office', username: 'so_changanassery', password: 'Password@123', officeCode: 'KSEB-SEC-CHY' },
  { label: 'Technician (Arun)', username: 'tech_arun', password: 'Password@123', officeCode: '' },
  { label: 'Admin', username: 'admin_kseb', password: 'Password@123', officeCode: '' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [offices, setOffices] = useState([]);
  const [sectionOfficeId, setSectionOfficeId] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .listSectionOffices()
      .then((res) => setOffices(res.section_offices || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(username.trim(), password, sectionOfficeId);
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
    if (account.officeCode) {
      const match = offices.find((o) => o.code === account.officeCode);
      setSectionOfficeId(match ? String(match.id) : '');
    } else {
      setSectionOfficeId('');
    }
    setError('');
  };

  const selectedOffice = offices.find((o) => String(o.id) === String(sectionOfficeId)) || null;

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
          {/* Subtle SVG power-line & transmission tower grid backdrop */}
          <svg
            className="auth-hero-pattern"
            viewBox="0 0 600 600"
            preserveAspectRatio="xMaxYMax slice"
            aria-hidden="true"
          >
            <g stroke="#ffffff" strokeWidth="1.5" fill="none">
              <path d="M440 590 L478 210 L512 210 L550 590" />
              <path d="M430 270 L560 270 M438 340 L552 340 M446 420 L544 420" />
              <path d="M454 510 L536 420 M536 510 L454 420 M462 420 L528 340 M528 420 L462 340" />
              <path d="M0 300 Q 220 350 430 270" strokeDasharray="6 6" />
              <path d="M0 380 Q 220 420 438 340" />
              <path d="M0 460 Q 220 490 446 420" strokeOpacity="0.6" />
              <circle cx="495" cy="180" r="24" stroke="#f2a900" strokeWidth="2" />
            </g>
          </svg>

          <div className="auth-hero-content">
            <div className="kseb-brand-lockup">
              <KsebLogo height={44} surface="badge" />
              <div>
                <div className="kseb-org-title">Kerala State Electricity Board Ltd.</div>
                <span className="kseb-org-sub">കേരളത്തിന്റെ ഊർജ്ജം · Powering Kerala</span>
              </div>
            </div>

            <div className="auth-ml-kicker">കെ.എസ്.ഇ.ബി. പരാതി പരിഹാര പോർട്ടൽ</div>
            <h1>Electricity Complaint &amp; Technician Tracking Portal</h1>
            <p>
              Register power outages, voltage fluctuations, transformer faults, or line breakdowns
              instantly — and track your assigned KSEB section office technician from dispatch to restoration.
            </p>

            <div className="kseb-highlights">
              <div className="highlight-tile">
                <strong>24×7</strong>
                <span>Helpline 1912 Support</span>
              </div>
              <div className="highlight-tile">
                <strong>GPS</strong>
                <span>Pinned Fault Dispatch</span>
              </div>
              <div className="highlight-tile">
                <strong>Live</strong>
                <span>ETA &amp; Status Timeline</span>
              </div>
            </div>

            <ul className="feature-list">
              <li>
                <MapPinned size={18} style={{ color: '#ffd35c', flexShrink: 0, marginTop: 2 }} />
                <span>Report faults with photo proof, GPS location, and instant <strong>KSEB-YYYY-NNNN</strong> ticket code.</span>
              </li>
              <li>
                <BellRing size={18} style={{ color: '#ffd35c', flexShrink: 0, marginTop: 2 }} />
                <span>Real-time updates via in-app notifications, FCM push, and SMS gateway hooks.</span>
              </li>
              <li>
                <ShieldCheck size={18} style={{ color: '#ffd35c', flexShrink: 0, marginTop: 2 }} />
                <span>Role-scoped workspaces for Consumers, Section Offices, Technicians, and Administrators.</span>
              </li>
            </ul>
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
            <span>Safety First: Stay away from snapped conductors or sparking poles and call 1912.</span>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-card">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.55rem', marginBottom: '1rem' }}>
              <KsebLogo height={48} surface="plain" />
              <div>
                <h2 style={{ margin: 0, color: 'var(--kseb-navy-dark)', fontSize: '1.22rem' }}>
                  Portal Sign In
                </h2>
                <span className="muted" style={{ fontSize: '0.8rem' }}>
                  Consumer Number or KSEB Staff ID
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
                <label>
                  District &amp; Section Office <span className="muted" style={{ fontWeight: 500 }}>(for Consumer / Section Office)</span>
                </label>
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
                      <span className="muted">Browse Districts &amp; Section Offices…</span>
                    )}
                  </span>
                  <ChevronDown size={16} style={{ flexShrink: 0, opacity: 0.7 }} />
                </button>
                <span className="field-hint">
                  Consumers are routed to the selected section office. Admin/Technicians can leave blank.
                </span>
              </div>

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
                {submitting ? 'Signing in…' : 'Sign in to KSEB Portal'}
              </button>
            </form>

            <p style={{ textAlign: 'center', fontSize: '0.86rem', margin: '1rem 0 0' }}>
              New consumer? <Link to="/register">Register consumer account</Link>
            </p>

            <div className="demo-creds">
              <span className="detail-label">Demo Role Accounts (click to autofill)</span>
              <div className="demo-grid">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    className="demo-btn"
                    onClick={() => fillDemo(acc)}
                  >
                    <strong style={{ display: 'block', color: 'var(--kseb-navy-dark)' }}>{acc.label}</strong>
                    <span className="muted">{acc.username}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      <SectionOfficePickerModal
        open={pickerOpen}
        offices={offices}
        selectedId={sectionOfficeId}
        onSelect={(office) => setSectionOfficeId(String(office.id))}
        onClose={() => setPickerOpen(false)}
      />
    </div>
  );
}
