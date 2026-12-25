import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  Webhook,
  Activity,
  History,
  BarChart3,
  Users,
  Bell,
  Settings,
  UserCircle,
  Terminal,
  Ticket,
  ShieldAlert,
  HeartPulse,
  BookOpen,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { HookRelayLogo } from '../common/HookRelayLogo';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ open, onClose }) => {
  const { user, workspaces, activeWorkspace, setActiveWorkspaceId } = useAuth();

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/projects', label: 'Projects', icon: FolderKanban },
    { to: '/endpoints', label: 'Endpoints', icon: Webhook },
    { to: '/events', label: 'Event Logs', icon: Activity },
    { to: '/deliveries', label: 'Delivery History', icon: History },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/playground', label: 'Playground', icon: Terminal },
    { to: '/status', label: 'System Status', icon: HeartPulse },
  ];

  const workspaceItems = [
    { to: '/team', label: 'Team & Members', icon: Users },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/tickets', label: 'Support Tickets', icon: Ticket },
    ...(user?.appRole === 'SUPPORT_ADMIN'
      ? [{ to: '/admin/support', label: 'Support Admin', icon: ShieldAlert }]
      : []),
    { to: '/profile', label: 'Profile', icon: UserCircle },
    { to: '/settings', label: 'Settings', icon: Settings },
    { to: '/docs', label: 'Documentation', icon: BookOpen },
  ];

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-header">
        <NavLink to="/dashboard" className="brand" onClick={onClose}>
          <HookRelayLogo size={28} />
        </NavLink>
        <button
          type="button"
          className="btn btn-ghost btn-sm mobile-menu-btn"
          onClick={onClose}
          aria-label="Close sidebar"
        >
          <X size={18} />
        </button>
      </div>

      {workspaces.length > 0 && (
        <div style={{ padding: '0.85rem 0.75rem 0.25rem' }}>
          <label
            className="form-label"
            style={{ display: 'block', marginBottom: '0.35rem', paddingLeft: '0.25rem' }}
          >
            Workspace
          </label>
          <select
            className="form-select"
            value={activeWorkspace?.id ?? ''}
            onChange={(e) => setActiveWorkspaceId(e.target.value)}
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name} ({ws.role})
              </option>
            ))}
          </select>
        </div>
      )}

      <nav className="sidebar-nav">
        <div className="nav-section-label">Platform</div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        <div className="nav-section-label">Workspace & Account</div>
        {workspaceItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={onClose}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};
