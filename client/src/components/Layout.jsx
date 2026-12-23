import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, LogOut, Zap } from 'lucide-react';
import { useAuth, ROLE_HOME } from '../context/AuthContext';
import { api } from '../api/client';
import { ROLE_LABELS } from '../utils/format';
import NotificationDrawer from './NotificationDrawer';

export default function Layout({ children, notifRefreshKey = 0 }) {
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setLoadingNotifs(true);
    try {
      const data = await api.listNotifications(40);
      setNotifications(data.notifications || []);
    } catch {
      // Keep UI quiet on transient notification poll errors
    } finally {
      setLoadingNotifs(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications, notifRefreshKey]);

  const inAppCount = notifications.filter((n) => n.channel === 'in_app').length;

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to={ROLE_HOME[user?.role] || '/'} className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Zap size={20} strokeWidth={2.5} />
          </span>
          <span>
            KSEB FaultTrack
            <span className="brand-sub">Complaint &amp; Technician Tracking</span>
          </span>
        </Link>

        <div className="topbar-right">
          {user && (
            <>
              <div className="user-pill">
                <span className="user-name-label">{user.name}</span>
                <span className="role-chip">{ROLE_LABELS[user.role] || user.role}</span>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  setDrawerOpen(true);
                  fetchNotifications();
                }}
                aria-label="Open notifications"
              >
                <Bell size={17} />
                {inAppCount > 0 && <span className="notif-count">{inAppCount > 9 ? '9+' : inAppCount}</span>}
              </button>
              <button type="button" className="icon-btn" onClick={logout}>
                <LogOut size={16} />
                <span className="user-name-label">Logout</span>
              </button>
            </>
          )}
        </div>
      </header>

      <main className="main-content">{children}</main>

      <NotificationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        notifications={notifications}
        loading={loadingNotifs}
      />
    </div>
  );
}
