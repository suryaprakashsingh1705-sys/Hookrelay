import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Plus, Power, Trash2, Edit2, Webhook } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { endpointApi, projectApi } from '../services/api';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';
import type { Endpoint, Project } from '../types';

export const EndpointManagementPage: React.FC = () => {
  const { activeWorkspace } = useAuth();
  const { showToast } = useToast();

  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Endpoint | null>(null);
  const [projectId, setProjectId] = useState('');
  const [name, setName] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [maxRetries, setMaxRetries] = useState(3);
  const [retryDelay, setRetryDelay] = useState(5000);
  const [timeout, setTimeoutVal] = useState(10000);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const [epRes, pRes] = await Promise.all([
        endpointApi.list({ workspaceId: activeWorkspace.id }),
        projectApi.list(activeWorkspace.id),
      ]);
      setEndpoints(epRes.data.data);
      setProjects(pRes.data.data);
      if (pRes.data.data.length > 0 && !projectId) {
        setProjectId(pRes.data.data[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDestinationUrl('http://localhost:4000/api/health');
    setMaxRetries(3);
    setRetryDelay(5000);
    setTimeoutVal(10000);
    setModalOpen(true);
  };

  const openEdit = (ep: Endpoint) => {
    setEditing(ep);
    setProjectId(ep.projectId);
    setName(ep.name);
    setDestinationUrl(ep.destinationUrl);
    setMaxRetries(ep.maxRetries);
    setRetryDelay(ep.retryDelay);
    setTimeoutVal(ep.timeout);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await endpointApi.update(editing.id, {
          name,
          destinationUrl,
          maxRetries: Number(maxRetries),
          retryDelay: Number(retryDelay),
          timeout: Number(timeout),
        });
        showToast('Endpoint updated!', 'success');
      } else {
        await endpointApi.create({
          projectId,
          name,
          destinationUrl,
          maxRetries: Number(maxRetries),
          retryDelay: Number(retryDelay),
          timeout: Number(timeout),
        });
        showToast('Endpoint created!', 'success');
      }
      setModalOpen(false);
      loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Operation failed';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (ep: Endpoint) => {
    try {
      await endpointApi.update(ep.id, { isActive: !ep.isActive });
      showToast(`Endpoint ${!ep.isActive ? 'enabled' : 'disabled'}`, 'info');
      loadData();
    } catch {
      showToast('Failed to update endpoint status', 'error');
    }
  };

  const handleDelete = async (ep: Endpoint) => {
    if (!window.confirm(`Delete endpoint "${ep.name}"?`)) return;
    try {
      await endpointApi.delete(ep.id);
      showToast('Endpoint deleted', 'success');
      loadData();
    } catch {
      showToast('Failed to delete endpoint', 'error');
    }
  };

  const copyUrl = async (url: string) => {
    await navigator.clipboard.writeText(url);
    showToast('Endpoint URL copied', 'success');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Endpoint Management</h1>
          <p className="page-subtitle">
            Generate unique webhook URLs and configure forwarding & retry policies
          </p>
        </div>
        <Button onClick={openCreate} disabled={projects.length === 0}>
          <Plus size={16} /> Create Endpoint
        </Button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : endpoints.length === 0 ? (
        <EmptyState
          icon={<Webhook size={24} />}
          title="No endpoints configured"
          description={
            projects.length === 0
              ? 'Create a project first before adding webhook endpoints.'
              : 'Create a webhook endpoint to receive and forward incoming events.'
          }
          action={
            projects.length > 0 ? <Button onClick={openCreate}>Create Endpoint</Button> : undefined
          }
        />
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Project</th>
                <th>Webhook Receiver URL</th>
                <th>Destination URL</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {endpoints.map((ep) => (
                <tr key={ep.id}>
                  <td style={{ fontWeight: 600 }}>{ep.name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{ep.project?.name}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <code className="mono" style={{ fontSize: '0.78rem' }}>
                        {ep.webhookUrl}
                      </code>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => copyUrl(ep.webhookUrl)}
                        title="Copy Webhook URL"
                      >
                        <Copy size={14} />
                      </button>
                    </div>
                  </td>
                  <td className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {ep.destinationUrl}
                  </td>
                  <td>
                    <StatusBadge status={ep.isActive ? 'ACTIVE' : 'DISABLED'} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleActive(ep)}
                        title={ep.isActive ? 'Disable' : 'Enable'}
                      >
                        <Power size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(ep)}
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(ep)}
                        title="Delete"
                      >
                        <Trash2 size={14} color="var(--danger)" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Endpoint' : 'Create Endpoint'}
      >
        <form onSubmit={handleSave}>
          {!editing && (
            <div className="form-group">
              <label className="form-label" htmlFor="epProject">
                Project
              </label>
              <select
                id="epProject"
                className="form-select"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Input
            id="epName"
            label="Endpoint Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            id="epDest"
            label="Destination URL"
            type="url"
            value={destinationUrl}
            onChange={(e) => setDestinationUrl(e.target.value)}
            required
          />
          <div className="grid-3">
            <Input
              id="epMaxRetries"
              label="Max Retries"
              type="number"
              min={0}
              max={10}
              value={maxRetries}
              onChange={(e) => setMaxRetries(Number(e.target.value))}
            />
            <Input
              id="epRetryDelay"
              label="Base Delay (ms)"
              type="number"
              min={1000}
              step={500}
              value={retryDelay}
              onChange={(e) => setRetryDelay(Number(e.target.value))}
            />
            <Input
              id="epTimeout"
              label="Timeout (ms)"
              type="number"
              min={1000}
              step={500}
              value={timeout}
              onChange={(e) => setTimeoutVal(Number(e.target.value))}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Create Endpoint'}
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
