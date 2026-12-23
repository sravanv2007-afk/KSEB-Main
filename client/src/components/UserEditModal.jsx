import { useEffect, useState } from 'react';
import { Save, UserPlus, X } from 'lucide-react';
import { ROLE_LABELS } from '../utils/format';

export default function UserEditModal({ open, user, onClose, onSave }) {
  const isEditing = Boolean(user);

  const [form, setForm] = useState({
    name: '',
    username: '',
    phone: '',
    role: 'technician',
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
        role: user.role || 'technician',
        password: '',
      });
    } else {
      setForm({
        name: '',
        username: '',
        phone: '',
        role: 'technician',
        password: '',
      });
    }
  }, [open, user]);

  if (!open) return null;

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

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
                  <option value="section_office">Section Office</option>
                  <option value="admin">Admin</option>
                  <option value="consumer">Consumer</option>
                </select>
              </div>
            ) : (
              <div className="field">
                <label>Role</label>
                <input
                  type="text"
                  value={ROLE_LABELS[user.role] || user.role}
                  disabled
                  style={{ background: 'var(--surface-alt)', color: 'var(--text-muted)' }}
                />
              </div>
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
