import { useEffect, useState } from 'react';
import { Save, UserPlus, X } from 'lucide-react';
import { ROLE_LABELS } from '../utils/format';

export default function UserEditModal({
  open,
  user,
  sectionOffices = [],
  scopedOffice = null,
  defaultRole = 'technician',
  onClose,
  onSave,
}) {
  const isEditing = Boolean(user);

  const [form, setForm] = useState({
    name: '',
    username: '',
    phone: '',
    role: defaultRole,
    section_office_id: '',
    password: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (user) {
      setForm({
        name: user.name || '',
        username: user.username || '',
        phone: user.phone || '',
        role: user.role || defaultRole,
        section_office_id: scopedOffice
          ? String(scopedOffice.id)
          : user.section_office_id
            ? String(user.section_office_id)
            : '',
        password: '',
      });
    } else {
      setForm({
        name: '',
        username: '',
        phone: '',
        role: defaultRole,
        section_office_id: scopedOffice
          ? String(scopedOffice.id)
          : sectionOffices[0]
            ? String(sectionOffices[0].id)
            : '',
        password: '',
      });
    }
  }, [open, user, sectionOffices, scopedOffice, defaultRole]);

  if (!open) return null;

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const needsOffice = form.role !== 'admin';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        username: form.username.trim(),
        phone: form.phone.trim(),
      };
      if (needsOffice && form.section_office_id) {
        payload.section_office_id = Number(form.section_office_id);
      }
      if (!isEditing) {
        payload.role = form.role;
        payload.password = form.password;
      } else if (form.password) {
        payload.password = form.password;
      }
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-modal-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h2 id="user-modal-title" className="card-title">
            {isEditing ? (
              <>
                <Save size={17} />
                Edit {ROLE_LABELS[user.role] || 'User'}
              </>
            ) : (
              <>
                <UserPlus size={17} />
                Add Staff / User
              </>
            )}
          </h2>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>

        <div className="card-body">
          {error && (
            <div className="alert alert-error" style={{ marginBottom: '0.9rem' }} role="alert">
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="um-name">Full Name</label>
              <input
                id="um-name"
                type="text"
                placeholder="e.g. Arun Kumar"
                value={form.name}
                onChange={handleChange('name')}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="um-username">Login Username / Consumer No.</label>
              <input
                id="um-username"
                type="text"
                minLength={4}
                placeholder="e.g. tech_arun"
                value={form.username}
                onChange={handleChange('username')}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="um-phone">Phone Number</label>
              <input
                id="um-phone"
                type="tel"
                placeholder="+91 94471 20001"
                value={form.phone}
                onChange={handleChange('phone')}
                required
              />
            </div>

            {!isEditing ? (
              <div className="field">
                <label htmlFor="um-role">Role</label>
                <select id="um-role" value={form.role} onChange={handleChange('role')}>
                  <option value="technician">Technician</option>
                  <option value="consumer">Consumer</option>
                  {!scopedOffice && (
                    <>
                      <option value="section_office">Section Office</option>
                      <option value="admin">Admin</option>
                    </>
                  )}
                </select>
              </div>
            ) : (
              <div className="field">
                <label>Role</label>
                <input
                  type="text"
                  value={ROLE_LABELS[user.role] || user.role}
                  disabled
                  style={{ background: 'rgba(255,255,255,0.45)', color: 'var(--text-muted)' }}
                />
              </div>
            )}

            {needsOffice && (
              scopedOffice ? (
                <div className="field">
                  <label>Section Office</label>
                  <input
                    type="text"
                    value={scopedOffice.name}
                    disabled
                    style={{ background: 'rgba(255,255,255,0.45)', color: 'var(--text-muted)' }}
                  />
                </div>
              ) : (
              <div className="field">
                <label htmlFor="um-office">Section Office</label>
                <select
                  id="um-office"
                  value={form.section_office_id}
                  onChange={handleChange('section_office_id')}
                  required
                >
                  <option value="">Select Section Office…</option>
                  {Array.from(
                    sectionOffices.reduce((map, o) => {
                      const d = o.district || 'Other';
                      if (!map.has(d)) map.set(d, []);
                      map.get(d).push(o);
                      return map;
                    }, new Map()).entries()
                  ).map(([district, items]) => (
                    <optgroup key={district} label={district}>
                      {items.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} ({o.areas})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              )
            )}

            <div className="field">
              <label htmlFor="um-password">
                {isEditing ? 'New Password (Optional)' : 'Password'}
              </label>
              <input
                id="um-password"
                type="password"
                minLength={6}
                placeholder={isEditing ? 'Leave blank to keep current password' : 'Minimum 6 characters'}
                value={form.password}
                onChange={handleChange('password')}
                required={!isEditing}
              />
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create User'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
