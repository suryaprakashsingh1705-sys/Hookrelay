import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, Trash2, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { workspaceApi } from '../services/api';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import type { WorkspaceInvitation, WorkspaceMember, WorkspaceRole } from '../types';

export const WorkspaceMembersPage: React.FC = () => {
  const { activeWorkspace, refreshWorkspaces } = useAuth();
  const { showToast } = useToast();

  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invitations, setInvitations] = useState<WorkspaceInvitation[]>([]);
  const [myInvitations, setMyInvitations] = useState<WorkspaceInvitation[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>('DEVELOPER');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const [mRes, myInvRes] = await Promise.all([
        workspaceApi.listMembers(activeWorkspace.id),
        workspaceApi.listMyInvitations(),
      ]);
      setMembers(mRes.data.data.members);
      setInvitations(mRes.data.data.invitations);
      setMyInvitations(myInvRes.data.data);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    setSubmitting(true);
    try {
      await workspaceApi.inviteMember(activeWorkspace.id, {
        email: inviteEmail,
        role: inviteRole,
      });
      showToast('Invitation sent!', 'success');
      setInviteEmail('');
      setModalOpen(false);
      loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Failed to invite member';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (memberId: string, role: string) => {
    if (!activeWorkspace) return;
    try {
      await workspaceApi.updateMemberRole(activeWorkspace.id, memberId, role);
      showToast('Member role updated', 'success');
      loadData();
    } catch {
      showToast('Failed to update role (requires Admin/Owner)', 'error');
    }
  };

  const handleRemove = async (memberId: string) => {
    if (!activeWorkspace || !window.confirm('Remove this member from the workspace?')) return;
    try {
      await workspaceApi.removeMember(activeWorkspace.id, memberId);
      showToast('Member removed', 'success');
      loadData();
    } catch {
      showToast('Failed to remove member', 'error');
    }
  };

  const handleRespond = async (invitationId: string, accept: boolean) => {
    try {
      await workspaceApi.respondInvitation(invitationId, accept);
      showToast(accept ? 'Joined workspace!' : 'Invitation declined', 'success');
      await refreshWorkspaces();
      loadData();
    } catch {
      showToast('Failed to respond to invitation', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team & Workspace Members</h1>
          <p className="page-subtitle">
            Manage roles and invitations for <strong>{activeWorkspace?.name}</strong>
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <UserPlus size={16} /> Invite Member
        </Button>
      </div>

      {myInvitations.length > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem', borderColor: 'var(--accent)' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem' }}>
            Your Pending Workspace Invitations
          </h3>
          {myInvitations.map((inv) => (
            <div
              key={inv.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.6rem 0',
                borderTop: '1px solid var(--border-color)',
              }}
            >
              <span>
                Invited to <strong>{inv.workspace?.name}</strong> as <StatusBadge status={inv.role} />
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button size="sm" onClick={() => handleRespond(inv.id, true)}>
                  <Check size={14} /> Accept
                </Button>
                <Button size="sm" variant="secondary" onClick={() => handleRespond(inv.id, false)}>
                  <X size={14} /> Decline
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <>
          <div className="table-wrapper" style={{ marginBottom: '1.5rem' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 600 }}>{m.user.name}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{m.user.email}</td>
                    <td>
                      {m.role === 'OWNER' ? (
                        <StatusBadge status="OWNER" />
                      ) : (
                        <select
                          className="form-select"
                          style={{ width: 'auto', padding: '0.3rem 0.5rem' }}
                          value={m.role}
                          onChange={(e) => handleRoleChange(m.id, e.target.value)}
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="DEVELOPER">DEVELOPER</option>
                          <option value="VIEWER">VIEWER</option>
                        </select>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                      {new Date(m.joinedAt).toLocaleDateString()}
                    </td>
                    <td>
                      {m.role !== 'OWNER' && (
                        <Button variant="ghost" size="sm" onClick={() => handleRemove(m.id)}>
                          <Trash2 size={14} color="var(--danger)" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {invitations.length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem' }}>
                Sent Pending Invitations
              </h3>
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0',
                    borderTop: '1px solid var(--border-color)',
                    fontSize: '0.875rem',
                  }}
                >
                  <span>{inv.email}</span>
                  <StatusBadge status={inv.role} />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Invite Team Member">
        <form onSubmit={handleInvite}>
          <Input
            id="inviteEmail"
            label="Email Address"
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="teammate@company.com"
            required
          />
          <div className="form-group">
            <label className="form-label" htmlFor="inviteRole">
              Role
            </label>
            <select
              id="inviteRole"
              className="form-select"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as WorkspaceRole)}
            >
              <option value="ADMIN">Admin</option>
              <option value="DEVELOPER">Developer</option>
              <option value="VIEWER">Viewer</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button type="submit" loading={submitting}>
              Send Invitation
            </Button>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
