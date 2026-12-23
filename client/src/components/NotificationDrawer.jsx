import { X, Bell } from 'lucide-react';
import { formatDateTime } from '../utils/format';

export default function NotificationDrawer({ open, onClose, notifications = [], loading }) {
  if (!open) return null;

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Notifications" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h2 className="card-title">
            <Bell size={18} />
            Notifications
          </h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} aria-label="Close notifications">
            <X size={16} />
          </button>
        </div>
        <div className="drawer-body">
          {loading ? (
            <div className="empty-state">Loading notifications…</div>
          ) : notifications.length === 0 ? (
            <div className="empty-state">No notifications yet.</div>
          ) : (
            notifications.map((item) => (
              <div key={item.id} className="notif-item">
                <div className="notif-meta">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span className="channel-tag">{item.channel}</span>
                    {item.complaint_code && <span className="code-pill">{item.complaint_code}</span>}
                  </span>
                  <span>{formatDateTime(item.at)}</span>
                </div>
                <p style={{ margin: 0, fontSize: '0.86rem' }}>{item.message}</p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
