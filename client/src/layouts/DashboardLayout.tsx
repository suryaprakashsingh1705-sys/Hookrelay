import React, { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { Sidebar } from '../components/layout/Sidebar';
import { Navbar } from '../components/layout/Navbar';
import { CommandPalette } from '../components/common/CommandPalette';
import { notificationApi } from '../services/api';
import { useSocket } from '../hooks/useSocket';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export const DashboardLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { showToast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    notificationApi
      .list()
      .then((res) => setUnreadCount(res.data.data.unreadCount ?? 0))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useSocket({
    onNotification: (payload: unknown) => {
      setUnreadCount((c) => c + 1);
      const data = payload as { message?: string };
      if (data?.message) {
        showToast(data.message, 'info');
      }
    },
  });

  return (
    <div className="app-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-area">
        <Navbar
          onMenuClick={() => setSidebarOpen(true)}
          onOpenSearch={() => setPaletteOpen(true)}
          unreadNotifications={unreadCount}
        />
        <main className="page-content">
          {user && !user.onboardingCompleted && (
            <div
              className="card"
              style={{
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                background: 'var(--primary-soft)',
                borderColor: 'var(--primary)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <Sparkles size={18} color="var(--primary)" />
                <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>
                  Complete your HookRelay onboarding setup to configure your workspace, first project,
                  and endpoint.
                </span>
              </div>
              <Link to="/onboarding" className="btn btn-primary btn-sm">
                Continue Setup
              </Link>
            </div>
          )}
          <Outlet />
        </main>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
