import { useCallback, useEffect, useRef, useState } from 'react';
import { LocateFixed, Phone, PlusCircle, RefreshCw, UserCheck, Clock, Bell } from 'lucide-react';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import ComplaintTimeline from '../components/ComplaintTimeline';
import { api, resolveAssetUrl } from '../api/client';
import { FAULT_TYPE_LABELS, formatDateTime } from '../utils/format';

export default function ConsumerDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [notifKey, setNotifKey] = useState(0);

  // Form state
  const [faultType, setFaultType] = useState('no_power');
  const [area, setArea] = useState('');
  const [description, setDescription] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [photo, setPhoto] = useState(null);
  const [locating, setLocating] = useState(false);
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
    loadComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setFormMsg({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }
    setLocating(true);
    setFormMsg({ type: '', text: '' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setLocating(false);
        setFormMsg({ type: 'success', text: 'GPS coordinates captured from your device.' });
      },
      (err) => {
        setLocating(false);
        setFormMsg({
          type: 'error',
          text: `Could not get location (${err.message}). You can enter lat/lng manually.`,
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormMsg({ type: '', text: '' });
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('fault_type', faultType);
      formData.append('area', area.trim());
      formData.append('description', description.trim());
      if (lat !== '') formData.append('lat', lat);
      if (lng !== '') formData.append('lng', lng);
      if (photo) formData.append('photo', photo);

      const res = await api.createComplaint(formData);
      setFormMsg({
        type: 'success',
        text: `Complaint registered! Tracking code: ${res.complaint.code}`,
      });
      setArea('');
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

  return (
    <Layout notifRefreshKey={notifKey}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Consumer Complaint Portal</h1>
          <p className="page-subtitle">Register electricity faults and track live repair progress.</p>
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

      <div className="consumer-grid">
        {/* Left: Registration Form */}
        <section className="card">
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
                <label htmlFor="fault-area">Area / Locality</label>
                <input
                  id="fault-area"
                  type="text"
                  placeholder="e.g. Edappally, Kakkanad, Palarivattom"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  required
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <label style={{ margin: 0 }}>Fault Location (GPS)</label>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleUseLocation}
                    disabled={locating}
                  >
                    <LocateFixed size={14} />
                    {locating ? 'Locating…' : 'Use my location'}
                  </button>
                </div>
                <div className="form-row-2">
                  <input
                    type="number"
                    step="any"
                    placeholder="Latitude (e.g. 10.0261)"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    aria-label="Latitude"
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Longitude (e.g. 76.3125)"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    aria-label="Longitude"
                  />
                </div>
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
          <section className="card">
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
                      {item.technician_name && <span>Tech: {item.technician_name}</span>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="card">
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
    </Layout>
  );
}
