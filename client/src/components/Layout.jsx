import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, LogOut, PhoneCall } from 'lucide-react';
import { useAuth, ROLE_HOME } from '../context/AuthContext';
import { api } from '../api/client';
import { ROLE_LABELS } from '../utils/format';
import NotificationDrawer from './NotificationDrawer';
import KsebLogo from './KsebLogo';

export default function Layout({ children, notifRefreshKey = 0, navItems = [] }) {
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
      <div className="utility-strip">
        <div className="utility-strip-left">
          <span className="kerala-dot" aria-hidden="true" />
          <span>Kerala State Electricity Board Ltd. · A Government of Kerala Undertaking</span>
        </div>
        <div className="utility-helpline">
          <a href="tel:1912" className="helpline-link">
            <PhoneCall size={12} /> 24×7 Helpline: 1912
          </a>
          <span className="user-name-label" style={{ opacity: 0.78 }}>
            WhatsApp: 94960 01912
          </span>
        </div>
      </div>

      {/* Floating iOS 26 Liquid Glass Dashboard Menu */}
      <div className="glass-nav-wrap">
        <header className="glass-nav" role="navigation" aria-label="Dashboard menu">
          <Link to={ROLE_HOME[user?.role] || '/'} className="glass-brand">
            <KsebLogo height={30} surface="plain" />
            <span className="glass-brand-divider" aria-hidden="true" />
            <span className="glass-brand-meta">
              <strong>FaultTrack</strong>
              <span>കേരളത്തിന്റെ ഊർജ്ജം</span>
            </span>
          </Link>

          {navItems.length > 0 && (
            <nav className="glass-menu-container glass-menu-desktop" aria-label="Workspace sections">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`glass-menu-item ${item.active ? 'active' : ''}`}
                    aria-current={item.active ? 'page' : undefined}
                    onClick={item.onClick}
                  >
                    {Icon && <Icon size={15} strokeWidth={2.2} />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          <div className="glass-nav-actions">
            {user && (
              <>
                <div className="glass-user-pill">
                  <span className="user-name-label">{user.name}</span>
                  <span className="role-chip">{ROLE_LABELS[user.role] || user.role}</span>
                </div>
                <button
                  type="button"
                  className="glass-orb-btn"
                  onClick={() => {
                    setDrawerOpen(true);
                    fetchNotifications();
                  }}
                  aria-label="Open notifications"
                  title="Notifications"
                >
                  <Bell size={17} />
                  {inAppCount > 0 && (
                    <span className="notif-count">{inAppCount > 9 ? '9+' : inAppCount}</span>
                  )}
                </button>
                <button
                  type="button"
                  className="glass-action-pill"
                  onClick={logout}
                  title="Logout"
                >
                  <LogOut size={15} />
                  <span className="user-name-label">Logout</span>
                </button>
              </>
            )}
          </div>
        </header>
      </div>

      <main className={`main-content ${navItems.length > 0 ? 'has-bottom-dock' : ''}`}>
        {children}
      </main>

      {/* Mobile Floating Liquid Glass Bottom Dock */}
      {navItems.length > 0 && (
        <nav className="glass-mobile-dock" aria-label="Mobile workspace menu">
          <div className="glass-menu-container glass-mobile-dock-inner">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`glass-menu-item ${item.active ? 'active' : ''}`}
                  aria-current={item.active ? 'page' : undefined}
                  onClick={item.onClick}
                >
                  {Icon && <Icon size={17} strokeWidth={2.2} />}
                  <span>{item.shortLabel || item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <footer className="app-footer">
        <div className="footer-inner">
          <span>
            <strong>KSEB FaultTrack</strong> · Real-Time Electricity Complaint Registration &amp; Technician Tracking
          </span>
          <span>
            Emergency Toll-Free: <strong>1912</strong> · Stay clear of fallen power lines
          </span>
        </div>
      </footer>

      <NotificationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        notifications={notifications}
        loading={loadingNotifs}
      />
    </div>
  );
}
