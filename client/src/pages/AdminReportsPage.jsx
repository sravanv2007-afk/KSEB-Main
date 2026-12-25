import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  FolderOpen,
  Pencil,
  RefreshCw,
  UserCog,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import Layout from '../components/Layout';
import UserEditModal from '../components/UserEditModal';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { FAULT_TYPE_LABELS, ROLE_LABELS, formatDateTime, formatHours } from '../utils/format';

export default function AdminReportsPage() {
  const { user: currentUser, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('reports'); // 'reports' | 'users'

  // Reports state
  const [report, setReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(true);

  // User management state
  const [users, setUsers] = useState([]);
  const [sectionOffices, setSectionOffices] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadReport = useCallback(async () => {
    setLoadingReport(true);
    setError('');
    try {
      const data = await api.getSummaryReport();
      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingReport(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    setError('');
    try {
      const data = await api.listUsers(roleFilter);
      setUsers(data.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingUsers(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    loadReport();
    api
      .listSectionOffices()
      .then((res) => setSectionOffices(res.section_offices || []))
      .catch(() => {});
  }, [loadReport]);

  useEffect(() => {
    if (activeTab === 'users') {
      loadUsers();
    }
  }, [activeTab, loadUsers]);

  const openEdit = (u) => {
    setSuccess('');
    setEditingUser(u);
    setModalOpen(true);
  };

  const openCreate = () => {
    setSuccess('');
    setEditingUser(null);
    setModalOpen(true);
  };

  const handleSaveUser = async (payload) => {
    if (editingUser) {
      const res = await api.updateUser(editingUser.id, payload);
      setSuccess(`Updated ${res.user.name} (${ROLE_LABELS[res.user.role]}).`);
      if (currentUser && editingUser.id === currentUser.id) {
        await refreshUser();
      }
    } else {
      const res = await api.createUser(payload);
      setSuccess(`Created ${res.user.name} (${ROLE_LABELS[res.user.role]}).`);
    }
    await Promise.all([loadUsers(), loadReport()]);
  };

  const maxAreaCount = Math.max(
    1,
    ...(report?.area_wise_faults || []).map((a) => a.total)
  );

  const adminNavItems = [
    {
      id: 'reports',
      label: 'Reports & Analytics',
      shortLabel: 'Reports',
      icon: BarChart3,
      active: activeTab === 'reports',
      onClick: () => {
        setActiveTab('reports');
        setError('');
        setSuccess('');
      },
    },
    {
      id: 'users',
      label: 'Manage Users',
      shortLabel: 'Users',
      icon: UserCog,
      active: activeTab === 'users',
      onClick: () => {
        setActiveTab('users');
        setError('');
        setSuccess('');
      },
    },
  ];

  return (
    <Layout navItems={adminNavItems}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Portal</h1>
          <p className="page-subtitle">
            {activeTab === 'reports'
              ? 'System-wide complaint volume, area fault distribution, and technician turnaround metrics.'
              : 'Edit Admin, Section Office, Technician, and Consumer names, phone numbers, logins, or passwords.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => (activeTab === 'reports' ? loadReport() : loadUsers())}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }} role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" style={{ marginBottom: '1rem' }} role="status">
          {success}
        </div>
      )}

      {activeTab === 'users' ? (
        <section className="card">
          <div className="card-header" style={{ flexWrap: 'wrap' }}>
            <h2 className="card-title">
              <Users size={18} />
              Staff &amp; Users ({users.length})
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter users by role"
                style={{
                  padding: '0.4rem 0.65rem',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.84rem',
                  background: '#fff',
                }}
              >
                <option value="">All Roles</option>
                <option value="admin">Admin</option>
                <option value="section_office">Section Office</option>
                <option value="technician">Technician</option>
                <option value="consumer">Consumer</option>
              </select>
              <button type="button" className="btn btn-amber btn-sm" onClick={openCreate}>
                <UserPlus size={15} /> Add Staff / User
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Section Office</th>
                  <th>Login Username</th>
                  <th>Phone</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {loadingUsers ? (
                  <tr>
                    <td colSpan={6} className="empty-state">
                      Loading users…
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty-state">
                      No users match the selected filter.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.name}</strong>
                        {currentUser?.id === u.id && (
                          <span
                            style={{
                              marginLeft: '0.45rem',
                              fontSize: '0.7rem',
                              color: 'var(--kseb-blue)',
                              fontWeight: 600,
                            }}
                          >
                            (You)
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="role-chip" style={{ background: 'var(--kseb-blue-soft)', color: 'var(--kseb-navy)' }}>
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>
                      <td className="muted" style={{ fontSize: '0.82rem' }}>
                        {u.role === 'admin' ? 'All Offices' : u.section_office_name || '—'}
                      </td>
                      <td>
                        <span className="code-pill">{u.username}</span>
                      </td>
                      <td>{u.phone}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => openEdit(u)}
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
      ) : loadingReport && !report ? (
        <div className="card">
          <div className="empty-state">Loading analytics…</div>
        </div>
      ) : report ? (
        <>
          {/* Summary KPI Cards */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-icon" style={{ background: '#e9f2f9', color: '#0f2d4a' }}>
                <Zap size={22} />
              </div>
              <div>
                <div className="kpi-value">{report.summary.total_complaints}</div>
                <div className="kpi-label">Total Complaints</div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon" style={{ background: '#fff8e1', color: '#d97706' }}>
                <FolderOpen size={22} />
              </div>
              <div>
                <div className="kpi-value">{report.summary.open_complaints}</div>
                <div className="kpi-label">Open Complaints</div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
                <CheckCircle2 size={22} />
              </div>
              <div>
                <div className="kpi-value">{report.summary.resolved_complaints}</div>
                <div className="kpi-label">Resolved Complaints</div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>
                <Clock size={22} />
              </div>
              <div>
                <div className="kpi-value">{formatHours(report.summary.avg_resolution_hours)}</div>
                <div className="kpi-label">Avg. Resolution Time</div>
              </div>
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: '1.25rem' }}>
            {/* Area-wise Faults Bar Chart */}
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <BarChart3 size={18} />
                  Area-wise Faults
                </h2>
                <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <span className="legend-item">
                    <span className="legend-dot" style={{ background: 'var(--status-resolved)' }} />
                    Resolved
                  </span>
                  <span className="legend-item">
                    <span className="legend-dot" style={{ background: 'var(--kseb-amber-bright)' }} />
                    Open
                  </span>
                </div>
              </div>
              <div className="card-body">
                {report.area_wise_faults.length === 0 ? (
                  <div className="empty-state">No complaint data available yet.</div>
                ) : (
                  <div className="bar-chart" role="img" aria-label="Area-wise faults bar chart">
                    {report.area_wise_faults.map((row) => {
                      const resolvedPct = (row.resolved_count / maxAreaCount) * 100;
                      const openPct = (row.open_count / maxAreaCount) * 100;
                      return (
                        <div key={row.area} className="bar-row">
                          <div className="bar-label-row">
                            <strong>{row.area}</strong>
                            <span className="muted">
                              {row.total} total ({row.resolved_count} resolved · {row.open_count} open)
                            </span>
                          </div>
                          <div className="bar-track" title={`${row.area}: ${row.resolved_count} resolved, ${row.open_count} open`}>
                            <div
                              className="bar-seg-resolved"
                              style={{ width: `${resolvedPct}%` }}
                            />
                            <div
                              className="bar-seg-open"
                              style={{ width: `${openPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* Fault Type Breakdown */}
            <section className="card">
              <div className="card-header">
                <h2 className="card-title">Fault Category Breakdown</h2>
              </div>
              <div className="card-body">
                {report.fault_type_breakdown.length === 0 ? (
                  <div className="empty-state">No fault categories recorded yet.</div>
                ) : (
                  <div className="bar-chart">
                    {report.fault_type_breakdown.map((item) => {
                      const total = Math.max(1, report.summary.total_complaints);
                      const pct = Math.round((item.total / total) * 100);
                      return (
                        <div key={item.fault_type} className="bar-row">
                          <div className="bar-label-row">
                            <strong>{FAULT_TYPE_LABELS[item.fault_type] || item.fault_type}</strong>
                            <span className="muted">{item.total} ({pct}%)</span>
                          </div>
                          <div className="bar-track">
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                background: 'var(--kseb-blue)',
                                transition: 'width 0.3s ease',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Technician Performance Table */}
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Users size={18} />
                Technician Performance
              </h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setActiveTab('users')}
              >
                <Pencil size={13} /> Edit Staff Names
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Technician</th>
                    <th>Section Office</th>
                    <th>Staff ID</th>
                    <th>Phone</th>
                    <th>Assigned</th>
                    <th>Open</th>
                    <th>Resolved</th>
                    <th>Avg. Turnaround</th>
                  </tr>
                </thead>
                <tbody>
                  {report.technician_performance.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="empty-state">
                        No technicians found in database.
                      </td>
                    </tr>
                  ) : (
                    report.technician_performance.map((tech) => (
                      <tr key={tech.id}>
                        <td><strong>{tech.name}</strong></td>
                        <td className="muted" style={{ fontSize: '0.82rem' }}>{tech.section_office_name}</td>
                        <td><span className="code-pill">{tech.username}</span></td>
                        <td>{tech.phone}</td>
                        <td>{tech.assigned_count}</td>
                        <td>{tech.open_count}</td>
                        <td>
                          <span className="badge badge-resolved">{tech.resolved_count}</span>
                        </td>
                        <td>{formatHours(tech.avg_turnaround_hours)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}

      <UserEditModal
        open={modalOpen}
        user={editingUser}
        sectionOffices={sectionOffices}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveUser}
      />
    </Layout>
  );
}
