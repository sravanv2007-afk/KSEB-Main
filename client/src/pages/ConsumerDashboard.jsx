import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Building2, ChevronDown, Phone, PhoneCall, PlusCircle, RefreshCw, UserCheck, Clock, Bell } from 'lucide-react';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import ComplaintTimeline from '../components/ComplaintTimeline';
import LocationPickerMap from '../components/LocationPickerMap';
import SectionOfficePickerModal from '../components/SectionOfficePickerModal';
import { useAuth } from '../context/AuthContext';
import { api, resolveAssetUrl } from '../api/client';
import { FAULT_TYPE_LABELS, formatDateTime } from '../utils/format';

export default function ConsumerDashboard() {
  const { user } = useAuth();
  const [offices, setOffices] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [notifKey, setNotifKey] = useState(0);

  // Form state
  const [sectionOfficeId, setSectionOfficeId] = useState(
    user?.section_office_id ? String(user.section_office_id) : ''
  );
  const [officePickerOpen, setOfficePickerOpen] = useState(false);
  const [faultType, setFaultType] = useState('no_power');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [photo, setPhoto] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState({ type: '', text: '' });
  const fileInputRef = useRef(null);

  const loadComplaints = useCallback(async (selectIdAfter) => {
    setLoadingList(true);
    try {
      const data = await api.listComplaints();
      const rows = data.complaints || [];
      setComplaints(rows);
      if (selectIdAfter) {
        setSelectedId(selectIdAfter);
      } else if (rows.length > 0 && !selectedId) {
        setSelectedId(rows[0].id);
      }
    } catch (err) {
      setFormMsg({ type: 'error', text: err.message });
    } finally {
      setLoadingList(false);
    }
  }, [selectedId]);

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null);
      return;
    }
    setLoadingDetail(true);
    try {
      const data = await api.getComplaint(id);
      setDetail(data);
    } catch (err) {
      setFormMsg({ type: 'error', text: err.message });
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    api
      .listSectionOffices()
      .then((res) => {
        const list = res.section_offices || [];
        setOffices(list);
        if (!sectionOfficeId && user?.section_office_id) {
          setSectionOfficeId(String(user.section_office_id));
        } else if (!sectionOfficeId && list.length > 0) {
          setSectionOfficeId(String(list[0].id));
        }
      })
      .catch(() => {});
    loadComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const handleCoordsChange = (nextLat, nextLng) => {
    setLat(nextLat);
    setLng(nextLng);
  };

  const handleLocationResolved = ({ area: resolvedArea, address: resolvedAddress }) => {
    if (resolvedArea) setArea(resolvedArea);
    if (resolvedAddress) setAddress(resolvedAddress);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormMsg({ type: '', text: '' });
    setSubmitting(true);

    try {
      const formData = new FormData();
      const fullDescription = address.trim()
        ? `${description.trim()}\nAddress: ${address.trim()}`
        : description.trim();
      formData.append('fault_type', faultType);
      formData.append('area', area.trim());
      formData.append('description', fullDescription);
      if (sectionOfficeId) formData.append('section_office_id', sectionOfficeId);
      if (lat !== '') formData.append('lat', lat);
      if (lng !== '') formData.append('lng', lng);
      if (photo) formData.append('photo', photo);

      const res = await api.createComplaint(formData);
      setFormMsg({
        type: 'success',
        text: `Complaint registered! Tracking code: ${res.complaint.code}`,
      });
      setArea('');
      setAddress('');
      setDescription('');
      setLat('');
      setLng('');
      setPhoto(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      setNotifKey((k) => k + 1);
      await loadComplaints(res.complaint.id);
      await loadDetail(res.complaint.id);
    } catch (err) {
      setFormMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const [activeAnchor, setActiveAnchor] = useState('register');

  const scrollToSection = (id) => {
    setActiveAnchor(id);
    const el = document.getElementById(`consumer-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const consumerNavItems = [
    { id: 'register', label: 'Register Fault', shortLabel: 'Register', icon: PlusCircle, active: activeAnchor === 'register', onClick: () => scrollToSection('register') },
    { id: 'list', label: 'My Complaints', shortLabel: 'Complaints', icon: Clock, active: activeAnchor === 'list', onClick: () => scrollToSection('list') },
    { id: 'tracker', label: 'Live Tracker', shortLabel: 'Tracker', icon: UserCheck, active: activeAnchor === 'tracker', onClick: () => scrollToSection('tracker') },
  ];

  const selectedOffice = offices.find((o) => String(o.id) === String(sectionOfficeId)) || null;

  return (
    <Layout notifRefreshKey={notifKey} navItems={consumerNavItems}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Consumer Complaint Portal</h1>
          <p className="page-subtitle">
            {user?.section_office_name
              ? `Active office: ${user.section_office_name} · ${user.section_office_areas || ''}`
              : 'Register electricity faults and track live repair progress.'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            loadComplaints(selectedId);
            if (selectedId) loadDetail(selectedId);
            setNotifKey((k) => k + 1);
          }}
        >
          <RefreshCw size={15} />
          Refresh Status
        </button>
      </div>

      <div className="safety-banner" role="note">
        <div className="safety-banner-left">
          <AlertTriangle size={17} style={{ flexShrink: 0 }} />
          <span>
            <strong>Electrical Emergency?</strong> Never touch fallen power lines or sparking transformers — report immediately to KSEB 24×7 Toll-Free.
          </span>
        </div>
        <a href="tel:1912" className="safety-call-btn">
          <PhoneCall size={13} /> Call 1912
        </a>
      </div>

      <div className="consumer-grid">
        {/* Left: Registration Form */}
        <section id="consumer-register" className="card" style={{ scrollMarginTop: '110px' }}>
          <div className="card-header">
            <h2 className="card-title">
              <PlusCircle size={18} />
              Register a Fault
            </h2>
          </div>
          <div className="card-body">
            {formMsg.text && (
              <div
                className={`alert ${formMsg.type === 'success' ? 'alert-success' : 'alert-error'}`}
                style={{ marginBottom: '0.9rem' }}
                role="alert"
              >
                {formMsg.text}
              </div>
            )}

            <form className="form-stack" onSubmit={handleSubmit}>
              <div className="field">
                <label>District &amp; Section Office (Complaint Recipient)</label>
                <button
                  type="button"
                  className="office-trigger-btn"
                  onClick={() => setOfficePickerOpen(true)}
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
              </div>

              <div className="field">
                <label htmlFor="fault-type">Fault Type</label>
                <select
                  id="fault-type"
                  value={faultType}
                  onChange={(e) => setFaultType(e.target.value)}
                >
                  {Object.entries(FAULT_TYPE_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label>Exact Fault Location (Click Map to Auto-Fill Area &amp; Address)</label>
                <LocationPickerMap
                  lat={lat}
                  lng={lng}
                  address={address}
                  onChange={handleCoordsChange}
                  onLocationResolved={handleLocationResolved}
                />
              </div>

              <div className="field">
                <label htmlFor="fault-area">Area / Locality</label>
                <input
                  id="fault-area"
                  type="text"
                  placeholder="Auto-filled from map click or type e.g. Edappally"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="fault-address">Full Address / Landmark</label>
                <textarea
                  id="fault-address"
                  style={{ minHeight: '58px' }}
                  placeholder="Auto-filled when you click/drag the map pin (or add house no., pole no., landmark)"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="fault-desc">Description</label>
                <textarea
                  id="fault-desc"
                  placeholder="Describe the outage, sparking, pole number, or nearby landmark…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="fault-photo">Fault Photo (Optional)</label>
                <input
                  ref={fileInputRef}
                  id="fault-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setPhoto(e.target.files?.[0] || null)}
                />
                <span className="field-hint">JPG, PNG, or WebP up to 5 MB.</span>
              </div>

              <button type="submit" className="btn btn-amber btn-block" disabled={submitting}>
                {submitting ? 'Submitting Complaint…' : 'Submit Complaint'}
              </button>
            </form>
          </div>
        </section>

        {/* Right: My Complaints + Live Tracker */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section id="consumer-list" className="card" style={{ scrollMarginTop: '110px' }}>
            <div className="card-header">
              <h2 className="card-title">My Complaints ({complaints.length})</h2>
            </div>
            {loadingList ? (
              <div className="empty-state">Loading your complaints…</div>
            ) : complaints.length === 0 ? (
              <div className="empty-state">
                You have not registered any complaints yet. Use the form on the left to lodge a fault.
              </div>
            ) : (
              <div className="complaint-list" style={{ maxHeight: 290, overflowY: 'auto' }}>
                {complaints.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`complaint-item ${item.id === selectedId ? 'selected' : ''}`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <div className="complaint-item-top">
                      <span className="code-pill">{item.code}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <strong style={{ fontSize: '0.92rem' }}>
                      {FAULT_TYPE_LABELS[item.fault_type] || item.fault_type} · {item.area}
                    </strong>
                    <div className="complaint-item-meta">
                      <span>Filed: {formatDateTime(item.created_at)}</span>
                      {item.section_office_name && <span>Office: {item.section_office_name}</span>}
                      {item.technician_name && <span>Tech: {item.technician_name}</span>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section id="consumer-tracker" className="card" style={{ scrollMarginTop: '110px' }}>
            <div className="card-header">
              <h2 className="card-title">Live Status Tracker</h2>
              {detail?.complaint && <StatusBadge status={detail.complaint.status} />}
            </div>
            <div className="card-body">
              {loadingDetail ? (
                <div className="empty-state">Loading complaint tracker…</div>
              ) : !detail?.complaint ? (
                <div className="empty-state">Select a complaint above to view its live timeline and technician details.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                  <div className="detail-grid">
                    <div>
                      <span className="detail-label">Ticket Code</span>
                      <strong className="code-pill">{detail.complaint.code}</strong>
                    </div>
                    <div>
                      <span className="detail-label">Fault &amp; Area</span>
                      <strong>
                        {FAULT_TYPE_LABELS[detail.complaint.fault_type]} · {detail.complaint.area}
                      </strong>
                    </div>
                    <div>
                      <span className="detail-label">
                        <UserCheck size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                        Assigned Technician
                      </span>
                      {detail.complaint.technician_name ? (
                        <div>
                          <strong>{detail.complaint.technician_name}</strong>
                          <div className="muted" style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Phone size={12} /> {detail.complaint.technician_phone}
                          </div>
                        </div>
                      ) : (
                        <span className="muted">Pending assignment by Section Office</span>
                      )}
                    </div>
                    <div>
                      <span className="detail-label">
                        <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                        Estimated Resolution (ETA)
                      </span>
                      <strong>{formatDateTime(detail.complaint.eta)}</strong>
                    </div>
                  </div>

                  <div>
                    <span className="detail-label" style={{ marginBottom: '0.2rem' }}>Description</span>
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>{detail.complaint.description}</p>
                    {detail.complaint.photo_path && (
                      <img
                        src={resolveAssetUrl(detail.complaint.photo_path)}
                        alt={`Fault photo for ${detail.complaint.code}`}
                        className="fault-photo"
                      />
                    )}
                  </div>

                  <div>
                    <h3 style={{ margin: '0 0 0.65rem', fontSize: '0.92rem', color: 'var(--kseb-navy)' }}>
                      Status Timeline
                    </h3>
                    <ComplaintTimeline history={detail.status_history} />
                  </div>

                  {detail.notifications?.length > 0 && (
                    <div>
                      <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.92rem', color: 'var(--kseb-navy)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Bell size={15} />
                        Complaint Notifications
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {detail.notifications.slice(0, 6).map((n) => (
                          <div key={n.id} className="notif-item" style={{ padding: '0.55rem 0.75rem' }}>
                            <div className="notif-meta">
                              <span className="channel-tag">{n.channel}</span>
                              <span>{formatDateTime(n.at)}</span>
                            </div>
                            <div style={{ fontSize: '0.83rem' }}>{n.message}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      <SectionOfficePickerModal
        open={officePickerOpen}
        offices={offices}
        selectedId={sectionOfficeId}
        onSelect={(office) => setSectionOfficeId(String(office.id))}
        onClose={() => setOfficePickerOpen(false)}
      />
    </Layout>
  );
}
