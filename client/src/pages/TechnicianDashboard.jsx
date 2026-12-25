import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Navigation, Phone, RefreshCw, Wrench } from 'lucide-react';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import ComplaintTimeline from '../components/ComplaintTimeline';
import ComplaintMap from '../components/ComplaintMap';
import { googleMapsDirectionsUrl } from '../components/mapTiles';
import { api, resolveAssetUrl } from '../api/client';
import { FAULT_TYPE_LABELS, formatDateTime } from '../utils/format';

export default function TechnicianDashboard() {
  const [jobs, setJobs] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [nextStatus, setNextStatus] = useState('on_the_way');
  const [remark, setRemark] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [notifKey, setNotifKey] = useState(0);

  const loadJobs = useCallback(async (preferredId) => {
    setLoading(true);
    try {
      const data = await api.listComplaints();
      const rows = data.complaints || [];
      setJobs(rows);
      const targetId = preferredId || selectedId || rows[0]?.id || null;
      if (targetId && rows.some((r) => r.id === targetId)) {
        setSelectedId(targetId);
      } else {
        setSelectedId(rows[0]?.id || null);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      const data = await api.getComplaint(id);
      setDetail(data);
      const current = data.complaint.status;
      if (current === 'assigned') setNextStatus('on_the_way');
      else if (current === 'on_the_way') setNextStatus('work_in_progress');
      else if (current === 'work_in_progress') setNextStatus('resolved');
      setRemark('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }, []);

  useEffect(() => {
    loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const handleAccept = async () => {
    if (!selectedId) return;
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      await api.acceptJob(selectedId, remark.trim() || undefined);
      setFeedback({ type: 'success', text: 'Job accepted! Consumer and Section Office have been notified.' });
      setRemark('');
      setNotifKey((k) => k + 1);
      await loadJobs(selectedId);
      await loadDetail(selectedId);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedId) return;
    if (nextStatus === 'resolved' && !remark.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a resolution remark before marking resolved.' });
      return;
    }
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.updateComplaintStatus(selectedId, {
        status: nextStatus,
        remark: remark.trim() || undefined,
      });
      setFeedback({ type: 'success', text: res.message || 'Status updated successfully.' });
      setRemark('');
      setNotifKey((k) => k + 1);
      await loadJobs(selectedId);
      await loadDetail(selectedId);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const activeCount = jobs.filter((j) => j.status !== 'resolved').length;
  const resolvedCount = jobs.filter((j) => j.status === 'resolved').length;

  const [jobFilter, setJobFilter] = useState('all'); // 'all' | 'active' | 'resolved'

  const filteredJobs = jobs.filter((j) => {
    if (jobFilter === 'active') return j.status !== 'resolved';
    if (jobFilter === 'resolved') return j.status === 'resolved';
    return true;
  });

  const techNavItems = [
    { id: 'all', label: `All Jobs (${jobs.length})`, shortLabel: 'All', icon: Wrench, active: jobFilter === 'all', onClick: () => setJobFilter('all') },
    { id: 'active', label: `Active (${activeCount})`, shortLabel: 'Active', icon: MapPin, active: jobFilter === 'active', onClick: () => setJobFilter('active') },
    { id: 'resolved', label: `Resolved (${resolvedCount})`, shortLabel: 'Done', icon: CheckCircle2, active: jobFilter === 'resolved', onClick: () => setJobFilter('resolved') },
  ];

  return (
    <Layout notifRefreshKey={notifKey} navItems={techNavItems}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Field Technician Jobs</h1>
          <p className="page-subtitle">
            {activeCount} active job{activeCount === 1 ? '' : 's'} · {resolvedCount} resolved
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            loadJobs(selectedId);
            if (selectedId) loadDetail(selectedId);
            setNotifKey((k) => k + 1);
          }}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {feedback.text && (
        <div
          className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}
          style={{ marginBottom: '1rem' }}
          role="alert"
        >
          {feedback.text}
        </div>
      )}

      <div className="consumer-grid">
        {/* Left: Assigned Jobs List */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Wrench size={17} />
              {jobFilter === 'all' ? 'Assigned Jobs' : jobFilter === 'active' ? 'Active Jobs' : 'Resolved Jobs'} ({filteredJobs.length})
            </h2>
          </div>
          {loading ? (
            <div className="empty-state">Loading your assigned jobs…</div>
          ) : filteredJobs.length === 0 ? (
            <div className="empty-state">No {jobFilter === 'all' ? 'assigned' : jobFilter} jobs right now.</div>
          ) : (
            <div className="complaint-list" style={{ maxHeight: 560, overflowY: 'auto' }}>
              {filteredJobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  className={`complaint-item ${job.id === selectedId ? 'selected' : ''}`}
                  onClick={() => setSelectedId(job.id)}
                >
                  <div className="complaint-item-top">
                    <span className="code-pill">{job.code}</span>
                    <StatusBadge status={job.status} />
                  </div>
                  <strong style={{ fontSize: '0.92rem' }}>
                    {job.area} — {FAULT_TYPE_LABELS[job.fault_type]}
                  </strong>
                  <div className="complaint-item-meta">
                    <span>Consumer: {job.consumer_name}</span>
                    <span>ETA: {formatDateTime(job.eta)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right: Job Detail & Actions */}
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              Job Workspace {detail?.complaint && <span className="code-pill">{detail.complaint.code}</span>}
            </h2>
            {detail?.complaint && <StatusBadge status={detail.complaint.status} />}
          </div>
          <div className="card-body">
            {!detail?.complaint ? (
              <div className="empty-state">Select a job on the left to accept or update status.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                <div className="detail-grid">
                  <div>
                    <span className="detail-label">Consumer</span>
                    <strong>{detail.complaint.consumer_name}</strong>
                    <div className="muted" style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Phone size={12} />
                      <a href={`tel:${detail.complaint.consumer_phone}`}>{detail.complaint.consumer_phone}</a>
                    </div>
                  </div>
                  <div>
                    <span className="detail-label">Location</span>
                    <strong>{detail.complaint.area}</strong>
                    {detail.complaint.lat && detail.complaint.lng && (
                      <div className="muted" style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={12} />
                        <a
                          href={googleMapsDirectionsUrl(detail.complaint.lat, detail.complaint.lng)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {Number(detail.complaint.lat).toFixed(5)}, {Number(detail.complaint.lng).toFixed(5)} · Navigate ↗
                        </a>
                      </div>
                    )}
                  </div>
                  <div>
                    <span className="detail-label">Fault Type</span>
                    <strong>{FAULT_TYPE_LABELS[detail.complaint.fault_type]}</strong>
                  </div>
                  <div>
                    <span className="detail-label">Target ETA</span>
                    <strong>{formatDateTime(detail.complaint.eta)}</strong>
                  </div>
                </div>

                {detail.complaint.lat && detail.complaint.lng && (
                  <div className="card" style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                    <ComplaintMap
                      complaints={[detail.complaint]}
                      selectedId={detail.complaint.id}
                      height={220}
                      showLegend={false}
                      compact
                    />
                    <div style={{ padding: '0.55rem 0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.5)' }}>
                      <span className="muted" style={{ fontSize: '0.78rem' }}>
                        Exact fault site pin ({Number(detail.complaint.lat).toFixed(5)}, {Number(detail.complaint.lng).toFixed(5)})
                      </span>
                      <a
                        href={googleMapsDirectionsUrl(detail.complaint.lat, detail.complaint.lng)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-primary btn-sm"
                      >
                        <Navigation size={13} /> Open Directions
                      </a>
                    </div>
                  </div>
                )}

                <div>
                  <span className="detail-label" style={{ marginBottom: 4 }}>Reported Issue</span>
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>{detail.complaint.description}</p>
                  {detail.complaint.photo_path && (
                    <img
                      src={resolveAssetUrl(detail.complaint.photo_path)}
                      alt={`Fault photo for ${detail.complaint.code}`}
                      className="fault-photo"
                    />
                  )}
                </div>

                {detail.complaint.status === 'resolved' ? (
                  <div className="alert alert-success">
                    <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                    <span>
                      Resolved on {formatDateTime(detail.complaint.resolved_at)}.
                    </span>
                  </div>
                ) : (
                  <div style={{ background: 'var(--surface-alt)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', marginBottom: '0.85rem' }}>
                      <strong style={{ fontSize: '0.92rem', color: 'var(--kseb-navy)' }}>
                        Update Job Progress
                      </strong>
                      {detail.complaint.status === 'assigned' && (
                        <button
                          type="button"
                          className="btn btn-amber btn-sm"
                          onClick={handleAccept}
                          disabled={submitting}
                        >
                          <CheckCircle2 size={15} /> Accept Job
                        </button>
                      )}
                    </div>

                    <form className="form-stack" onSubmit={handleUpdateStatus}>
                      <div className="field">
                        <label htmlFor="tech-status">New Status</label>
                        <select
                          id="tech-status"
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value)}
                        >
                          <option value="on_the_way">On the Way</option>
                          <option value="work_in_progress">Work in Progress</option>
                          <option value="resolved">Resolved (closes complaint)</option>
                        </select>
                      </div>

                      <div className="field">
                        <label htmlFor="tech-remark">
                          Remark {nextStatus === 'resolved' ? '(Required for resolution)' : '(Optional)'}
                        </label>
                        <textarea
                          id="tech-remark"
                          placeholder={
                            nextStatus === 'resolved'
                              ? 'Describe the repair completed, parts replaced, and supply restoration confirmation…'
                              : 'Add ETA note or site observation…'
                          }
                          value={remark}
                          onChange={(e) => setRemark(e.target.value)}
                          required={nextStatus === 'resolved'}
                        />
                      </div>

                      <button
                        type="submit"
                        className={`btn ${nextStatus === 'resolved' ? 'btn-success' : 'btn-primary'}`}
                        disabled={submitting}
                      >
                        {submitting
                          ? 'Updating…'
                          : nextStatus === 'resolved'
                            ? 'Mark as Resolved'
                            : 'Update Status & Notify Consumer'}
                      </button>
                    </form>
                  </div>
                )}

                <div>
                  <h3 style={{ margin: '0 0 0.65rem', fontSize: '0.92rem', color: 'var(--kseb-navy)' }}>
                    Job Timeline
                  </h3>
                  <ComplaintTimeline history={detail.status_history} />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
