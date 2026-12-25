import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi, userApi, workspaceApi } from '../services/api';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { ThemeToggle } from '../components/common/ThemeToggle';

export const SettingsPage: React.FC = () => {
  const { user, activeWorkspace, refreshUser, refreshWorkspaces, setActiveWorkspaceId, logout } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [wsName, setWsName] = useState(activeWorkspace?.name ?? '');
  const [newWsName, setNewWsName] = useState('');
  const [saving, setSaving] = useState(false);

  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');

  const hasGoogle = Boolean(user?.identities?.some((id) => id.provider === 'google'));

  const handleRenameWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    setSaving(true);
    try {
      await workspaceApi.update(activeWorkspace.id, wsName);
      await refreshWorkspaces();
      showToast('Workspace updated!', 'success');
    } catch {
      showToast('Failed to update workspace (requires Admin/Owner)', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await workspaceApi.create(newWsName);
      await refreshWorkspaces();
      setActiveWorkspaceId(res.data.data.id);
      setNewWsName('');
      showToast('New workspace created!', 'success');
    } catch {
      showToast('Failed to create workspace', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectGoogle = async () => {
    try {
      const res = await authApi.linkGoogle();
      window.location.href = res.data.data.authorizationUrl;
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Google OAuth is not configured on this server.';
      showToast(msg, 'error');
    }
  };

  const handleDisconnectGoogle = async () => {
    try {
      await authApi.unlinkGoogle();
      await refreshUser();
      showToast('Google account disconnected', 'info');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Could not disconnect Google account';
      showToast(msg, 'error');
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirm !== 'DELETE') {
      showToast('Type DELETE to confirm account deletion', 'error');
      return;
    }
    setSaving(true);
    try {
      await userApi.deleteAccount({
        ...(user?.hasPassword ? { password: deletePassword } : {}),
        confirmText: 'DELETE',
      });
      await logout();
      showToast('Account deleted', 'info');
      navigate('/');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Failed to delete account';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Appearance, connected sign-in methods, and workspace controls</p>
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>
          Theme Preference
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.85rem' }}>
          Choose Light, Dark, or System default. Saved to your account in PostgreSQL.
        </p>
        <ThemeToggle showSystemOption syncToServer />
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>
          Connected Authentication Methods
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <strong>Email &amp; Password</strong>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {user?.hasPassword ? 'Enabled' : 'Not set (set one in Profile)'}
              </div>
            </div>
            <span className={`badge ${user?.hasPassword ? 'badge-success' : 'badge-warning'}`}>
              {user?.hasPassword ? 'Active' : 'Unset'}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <strong>Google OAuth 2.0</strong>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {hasGoogle ? 'Connected to your Google account' : 'Not connected'}
              </div>
            </div>
            {hasGoogle ? (
              <Button variant="secondary" size="sm" onClick={handleDisconnectGoogle}>
                Disconnect Google
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={handleConnectGoogle}>
                Connect Google
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>
          Active Workspace Settings
        </h3>
        <form onSubmit={handleRenameWorkspace}>
          <Input
            id="wsName"
            label="Workspace Name"
            value={wsName}
            onChange={(e) => setWsName(e.target.value)}
            required
          />
          <Button type="submit" loading={saving}>
            Update Workspace
          </Button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>
          Create New Workspace
        </h3>
        <form onSubmit={handleCreateWorkspace}>
          <Input
            id="newWsName"
            label="New Workspace Name"
            value={newWsName}
            onChange={(e) => setNewWsName(e.target.value)}
            placeholder="e.g. Production Platform Team"
            required
          />
          <Button type="submit" variant="secondary" loading={saving}>
            Create Workspace
          </Button>
        </form>
      </div>

      <div className="card" style={{ borderColor: 'var(--error)' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--error)', marginBottom: '0.5rem' }}>
          Delete Account
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
          Permanently delete your account and personal data. If you own shared workspaces, transfer
          ownership first.
        </p>
        <form onSubmit={handleDeleteAccount} style={{ display: 'grid', gap: '0.75rem' }}>
          {user?.hasPassword && (
            <Input
              label="Current Password"
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              required
            />
          )}
          <Input
            label="Type DELETE to confirm"
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder="DELETE"
            required
          />
          <div>
            <Button type="submit" variant="danger" loading={saving}>
              Permanently Delete Account
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
