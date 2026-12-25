import { useCallback, useEffect, useState } from 'react';
import { Columns2, ExternalLink, List, Map, Pencil, Phone, RefreshCw, UserPlus, Users } from 'lucide-react';
import { googleMapsDirectionsUrl } from '../components/mapTiles';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';
import ComplaintMap from '../components/ComplaintMap';
import ComplaintTimeline from '../components/ComplaintTimeline';
import UserEditModal from '../components/UserEditModal';
import { useAuth } from '../context/AuthContext';
import { api, resolveAssetUrl } from '../api/client';
import {
  FAULT_TYPE_LABELS,
  STATUS_LABELS,
  formatDateTime,
  toDateTimeLocalInput,
} from '../utils/format';

export default function SectionOfficeDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [consumers, setConsumers] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'list' | 'map' | 'members'
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [notifKey, setNotifKey] = useState(0);

  // Assignment form
  const [techId, setTechId] = useState('');
  const [eta, setEta] = useState('');
  const [remark, setRemark] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Edit/Add consumer & technician modal (scoped to this office)
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [newMemberRole, setNewMemberRole] = useState('technician');

  const openEditMember = (member, role) => {
    setFeedback({ type: '', text: '' });
    setEditingMember({ ...member, role });
    setNewMemberRole(role);
    setMemberModalOpen(true);
  };

  const openCreateMember = (role) => {
    setFeedback({ type: '', text: '' });
    setEditingMember(null);
    setNewMemberRole(role);
    setMemberModalOpen(true);
  };

  const handleSaveMember = async (payload) => {
    if (editingMember) {
      const res = await api.updateUser(editingMember.id, payload);
      setFeedback({ type: 'success', text: `Updated ${res.user.name} (${editingMember.role}).` });
    } else {
      const res = await api.createUser(payload);
      setFeedback({ type: 'success', text: `Added ${res.user.name} (${res.user.role}) to your section office.` });
    }
    await loadData(selectedId);
    if (selectedId) await loadDetail(selectedId);
  };

  const loadData = useCallback(async (preferredId) => {
    setLoading(true);
    try {
      const [compRes, membersRes] = await Promise.all([
        api.listComplaints({ status: statusFilter, search: search.trim() }),
        api.listOfficeMembers(),
      ]);
      const rows = compRes.complaints || [];
      setComplaints(rows);
      setTechnicians(membersRes.technicians || []);
      setConsumers(membersRes.consumers || []);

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
  }, [statusFilter, search, selectedId]);

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      const data = await api.getComplaint(id);
      setDetail(data);
      setTechId(data.complaint.technician_id ? String(data.complaint.technician_id) : '');
      setEta(toDateTimeLocalInput(data.complaint.eta));
      setRemark('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }, []);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  useEffect(() => {
    loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const getMinEtaValue = () => {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T00:00`;
  };

  const minEta = getMinEtaValue();

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedId || !techId) {
      setFeedback({ type: 'error', text: 'Please select a technician.' });
      return;
    }
    if (eta) {
      const selectedDate = new Date(eta);
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      if (Number.isNaN(selectedDate.getTime()) || selectedDate < todayStart) {
        setFeedback({ type: 'error', text: 'ETA must be today or a future date.' });
        return;
      }
    }
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const payload = {
        technician_id: Number(techId),
        eta: eta ? new Date(eta).toISOString() : null,
        remark: remark.trim() || undefined,
      };
      const res = await api.assignComplaint(selectedId, payload);
      setFeedback({
        type: 'success',
        text: `Updated ${res.complaint.code}: assigned to ${res.complaint.technician_name}. Notifications queued.`,
      });
      setNotifKey((k) => k + 1);
      await loadData(selectedId);
      await loadDetail(selectedId);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const sectionNavItems = [
    { id: 'split', label: 'Split View', shortLabel: 'Split', icon: Columns2, active: viewMode === 'split', onClick: () => setViewMode('split') },
    { id: 'list', label: 'Complaints', shortLabel: 'List', icon: List, active: viewMode === 'list', onClick: () => setViewMode('list') },
    { id: 'map', label: 'Fault Map', shortLabel: 'Map', icon: Map, active: viewMode === 'map', onClick: () => setViewMode('map') },
    { id: 'members', label: 'Consumers & Staff', shortLabel: 'Members', icon: Users, active: viewMode === 'members', onClick: () => setViewMode('members') },
  ];

  return (
    <Layout notifRefreshKey={notifKey} navItems={sectionNavItems}>
      <div className="page-header">
        <div>
          <h1 className="page-title">{user?.section_office_name || 'Section Office Dispatch'}</h1>
          <p className="page-subtitle">
            {user?.section_office_areas
              ? `Jurisdiction limit: ${user.section_office_areas} · Only showing consumers, workers & complaints in your office.`
              : 'Monitor complaints on map & list, assign available technicians, and manage ETAs.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              loadData(selectedId);
              if (selectedId) loadDetail(selectedId);
              setNotifKey((k) => k + 1);
            }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <form
        className="filter-bar"
        onSubmit={(e) => {
          e.preventDefault();
          loadData();
        }}
      >
        <input
          type="search"
          placeholder="Search ticket code, area, consumer, or description…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          {Object.entries(STATUS_LABELS).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary btn-sm">
          Apply Filter
        </button>
      </form>

      {feedback.text && (
        <div
          className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}
          style={{ marginBottom: '1rem' }}
          role="alert"
        >
          {feedback.text}
        </div>
      )}

      {viewMode === 'members' ? (
        <div className="grid-2">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Users size={17} />
                Consumers in My Limit ({consumers.length})
              </h2>
              <button
                type="button"
                className="btn btn-amber btn-sm"
                onClick={() => openCreateMember('consumer')}
              >
                <UserPlus size={14} /> Add Consumer
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Consumer No.</th>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Complaints</th>
                    <th>Open</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {consumers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="empty-state">
                        No consumers registered under this section office yet.
                      </td>
                    </tr>
                  ) : (
                    consumers.map((c) => (
                      <tr key={c.id}>
                        <td><span className="code-pill">{c.username}</span></td>
                        <td><strong>{c.name}</strong></td>
                        <td>{c.phone}</td>
                        <td>{c.total_complaints}</td>
                        <td>{c.open_complaints}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openEditMember(c, 'consumer')}
                          >
                            <Pencil size={13} /> Edit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <UserPlus size={17} />
                Workers / Technicians in My Limit ({technicians.length})
              </h2>
              <button
                type="button"
                className="btn btn-amber btn-sm"
                onClick={() => openCreateMember('technician')}
              >
                <UserPlus size={14} /> Add Technician
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Staff ID</th>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Active</th>
                    <th>Resolved</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {technicians.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="empty-state">
                        No technicians assigned to this section office yet.
                      </td>
                    </tr>
                  ) : (
                    technicians.map((t) => (
                      <tr key={t.id}>
                        <td><span className="code-pill">{t.username}</span></td>
                        <td><strong>{t.name}</strong></td>
                        <td>{t.phone}</td>
                        <td>{t.active_jobs}</td>
                        <td><span className="badge badge-resolved">{t.resolved_jobs}</span></td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openEditMember(t, 'technician')}
                          >
                            <Pencil size={13} /> Edit
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <>
          <div className={viewMode === 'split' ? 'section-split' : ''} style={{ display: viewMode === 'split' ? undefined : 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Map Panel */}
        {(viewMode === 'split' || viewMode === 'map') && (
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Map size={17} />
                Complaint Map ({complaints.length})
              </h2>
            </div>
            <ComplaintMap
              complaints={complaints}
              selectedId={selectedId}
              onSelect={(id) => setSelectedId(id)}
            />
          </section>
        )}

        {/* List Panel */}
        {(viewMode === 'split' || viewMode === 'list') && (
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <List size={17} />
                All Complaints ({complaints.length})
              </h2>
            </div>
            {loading ? (
              <div className="empty-state">Loading complaints…</div>
            ) : complaints.length === 0 ? (
              <div className="empty-state">No complaints match your filter.</div>
            ) : (
              <div className="complaint-list" style={{ maxHeight: 430, overflowY: 'auto' }}>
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
                      {item.area} — {FAULT_TYPE_LABELS[item.fault_type] || item.fault_type}
                    </strong>
                    <div className="complaint-item-meta">
                      <span>Consumer: {item.consumer_name}</span>
                      <span>Tech: {item.technician_name || 'Unassigned'}</span>
                      <span>ETA: {formatDateTime(item.eta)}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Selected Complaint Detail & Assignment */}
      {detail?.complaint && (
        <section className="card" style={{ marginTop: '1.25rem' }}>
          <div className="card-header">
            <h2 className="card-title">
              Dispatch &amp; Details — <span className="code-pill">{detail.complaint.code}</span>
            </h2>
            <StatusBadge status={detail.complaint.status} />
          </div>
          <div className="card-body grid-2">
            {/* Left: Metadata & Timeline */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="detail-grid">
                <div>
                  <span className="detail-label">Consumer</span>
                  <strong>{detail.complaint.consumer_name}</strong>
                  <div className="muted" style={{ fontSize: '0.78rem' }}>
                    #{detail.complaint.consumer_number}
                  </div>
                  <div className="muted" style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Phone size={12} /> {detail.complaint.consumer_phone}
                  </div>
                </div>
                <div>
                  <span className="detail-label">Location</span>
                  <strong>{detail.complaint.area}</strong>
                  <div className="muted" style={{ fontSize: '0.78rem' }}>
                    {detail.complaint.lat && detail.complaint.lng ? (
                      <a
                        href={googleMapsDirectionsUrl(detail.complaint.lat, detail.complaint.lng)}
                        target="_blank"
                        rel="noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        {Number(detail.complaint.lat).toFixed(5)}, {Number(detail.complaint.lng).toFixed(5)}
                        <ExternalLink size={11} />
                      </a>
                    ) : (
                      'No GPS coordinates'
                    )}
                  </div>
                </div>
                <div>
                  <span className="detail-label">Fault Type</span>
                  <strong>{FAULT_TYPE_LABELS[detail.complaint.fault_type]}</strong>
                </div>
                <div>
                  <span className="detail-label">Registered At</span>
                  <strong>{formatDateTime(detail.complaint.created_at)}</strong>
                </div>
              </div>

              <div>
                <span className="detail-label" style={{ marginBottom: 4 }}>Issue Description</span>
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
                <h3 style={{ margin: '0 0 0.6rem', fontSize: '0.92rem', color: 'var(--kseb-navy)' }}>
                  Status History
                </h3>
                <ComplaintTimeline history={detail.status_history} />
              </div>
            </div>

            {/* Right: Assign Technician & ETA */}
            <div>
              <h3 style={{ margin: '0 0 0.75rem', fontSize: '0.98rem', color: 'var(--kseb-navy)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <UserPlus size={17} />
                Assign Technician &amp; Update ETA
              </h3>

              {detail.complaint.status === 'resolved' ? (
                <div className="alert alert-info">
                  This complaint has been resolved at {formatDateTime(detail.complaint.resolved_at)} and cannot be reassigned.
                </div>
              ) : (
                <form className="form-stack" onSubmit={handleAssign}>
                  <div className="field">
                    <label htmlFor="assign-tech">Technician</label>
                    <select
                      id="assign-tech"
                      value={techId}
                      onChange={(e) => setTechId(e.target.value)}
                      required
                    >
                      <option value="">Select available technician…</option>
                      {technicians.map((tech) => (
                        <option key={tech.id} value={tech.id}>
                          {tech.name} ({tech.phone}) — {tech.active_jobs} active job{tech.active_jobs === 1 ? '' : 's'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="assign-eta">Estimated Time of Arrival / Resolution (ETA)</label>
                    <input
                      id="assign-eta"
                      type="datetime-local"
                      min={minEta}
                      value={eta}
                      onChange={(e) => setEta(e.target.value)}
                    />
                    <span className="field-hint">Only today and future dates are allowed.</span>
                  </div>

                  <div className="field">
                    <label htmlFor="assign-remark">Dispatch Remark (Optional)</label>
                    <textarea
                      id="assign-remark"
                      placeholder="e.g. Feeder 11kV line crew dispatched with insulated ladder."
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                    />
                  </div>

                  <button type="submit" className="btn btn-amber" disabled={saving}>
                    {saving ? 'Saving Assignment…' : 'Save Assignment & Notify'}
                  </button>
                </form>
              )}

              <div style={{ marginTop: '1.25rem' }}>
                <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.84rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Technician Availability
                </h4>
                <div className="table-wrap" style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Active</th>
                        <th>Resolved</th>
                      </tr>
                    </thead>
                    <tbody>
                      {technicians.map((t) => (
                        <tr key={t.id}>
                          <td><strong>{t.name}</strong></td>
                          <td>{t.phone}</td>
                          <td>{t.active_jobs}</td>
                          <td>{t.resolved_jobs}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
        </>
      )}

      <UserEditModal
        open={memberModalOpen}
        user={editingMember}
        defaultRole={newMemberRole}
        scopedOffice={
          user?.section_office_id
            ? { id: user.section_office_id, name: user.section_office_name || 'Your Section Office' }
            : null
        }
        onClose={() => setMemberModalOpen(false)}
        onSave={handleSaveMember}
      />
    </Layout>
  );
}
