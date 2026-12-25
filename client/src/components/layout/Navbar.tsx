import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Bell, LogOut, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../common/ThemeToggle';

interface NavbarProps {
  onMenuClick: () => void;
  onOpenSearch?: () => void;
  unreadNotifications?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onMenuClick,
  onOpenSearch,
  unreadNotifications = 0,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="btn btn-ghost btn-sm mobile-menu-btn"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        {onOpenSearch && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenSearch}
            style={{ gap: '0.5rem', color: 'var(--text-muted)' }}
          >
            <Search size={14} />
            <span>Search...</span>
            <kbd
              style={{
                fontSize: '0.7rem',
                padding: '0.1rem 0.35rem',
                borderRadius: 4,
                border: '1px solid var(--border-color)',
                background: 'var(--surface-primary)',
              }}
            >
              ⌘K
            </kbd>
          </button>
        )}
      </div>

      <div className="navbar-right">
        <ThemeToggle syncToServer />

        <Link
          to="/notifications"
          className="btn btn-ghost btn-sm navbar-badge-btn"
          aria-label="Notifications"
        >
          <Bell size={18} />
          {unreadNotifications > 0 && (
            <span className="navbar-unread-dot">{unreadNotifications}</span>
          )}
        </Link>

        <Link
          to="/profile"
          className="navbar-user-chip"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
        >
          {user?.profileImageUrl && (
            <img
              src={user.profileImageUrl}
              alt={user.name}
              style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover' }}
            />
          )}
          <span>{user?.name}</span>
        </Link>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={handleLogout}
          title="Logout"
          aria-label="Logout"
        >
          <LogOut size={17} />
        </button>
      </div>
    </header>
  );
};
