import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, Copy, Webhook, ArrowLeft, Archive, RotateCcw, Edit3 } from 'lucide-react';
import { endpointApi, eventApi, projectApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { ImageUploader } from '../components/common/ImageUploader';
import type { Endpoint, Project, WebhookEvent } from '../types';

export const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [epName, setEpName] = useState('');
  const [epUrl, setEpUrl] = useState('http://localhost:4000/api/health');
  const [epRetries, setEpRetries] = useState(3);
  const [epDelay, setEpDelay] = useState(5000);
  const [epTimeout, setEpTimeout] = useState(10000);
  const [saving, setSaving] = useState(false);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] = useState('OTHER');
  const [uploadingImage, setUploadingImage] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [pRes, epRes, evRes] = await Promise.all([
        projectApi.get(id),
        endpointApi.list({ projectId: id }),
        eventApi.list({ projectId: id, limit: 10 }),
      ]);
      setProject(pRes.data.data);
      setEndpoints(epRes.data.data);
      setEvents(evRes.data.data.items);
    } catch {
      showToast('Failed to load project', 'error');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await endpointApi.create({
        projectId: id,
        name: epName,
        destinationUrl: epUrl,
        maxRetries: Number(epRetries),
        retryDelay: Number(epDelay),
        timeout: Number(epTimeout),
      });
      showToast('Endpoint created!', 'success');
      setModalOpen(false);
      setEpName('');
      loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Failed to create endpoint';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await projectApi.delete(id);
      showToast('Project deleted', 'success');
      navigate('/projects');
    } catch {
      showToast('Failed to delete project (requires Admin/Owner)', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await projectApi.update(id, {
        name: editName,
        description: editDesc || null,
        category: editCategory,
      });
      setEditModalOpen(false);
      showToast('Project updated', 'success');
      loadData();
    } catch {
      showToast('Failed to update project', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!project) return;
    try {
      if (project.status === 'ARCHIVED') {
        await projectApi.restore(project.id);
        showToast('Project restored', 'success');
      } else {
        await projectApi.archive(project.id);
        showToast('Project archived', 'info');
      }
      loadData();
    } catch {
      showToast('Failed to update archive status (Admin/Owner required)', 'error');
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!project) return;
    setUploadingImage(true);
    try {
      await projectApi.uploadImage(project.id, file);
      showToast('Project image updated', 'success');
      loadData();
    } finally {
      setUploadingImage(false);
    }
  };

  const handleImageRemove = async () => {
    if (!project) return;
    setUploadingImage(true);
    try {
      await projectApi.removeImage(project.id);
      showToast('Project image removed', 'info');
      loadData();
    } finally {
      setUploadingImage(false);
    }
  };

  const copyUrl = async (url: string) => {
    await navigator.clipboard.writeText(url);
    showToast('Webhook URL copied to clipboard', 'success');
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (!project) return null;

  return (
    <div>
      <Link
        to="/projects"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          fontSize: '0.85rem',
          color: 'var(--text-secondary)',
          marginBottom: '1rem',
        }}
      >
        <ArrowLeft size={14} /> Back to Projects
      </Link>

      <div className="page-header">
        <div>
          <h1 className="page-title">{project.name}</h1>
          <p className="page-subtitle">
            {project.category} · {project.status} · {project.description || 'No description'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button onClick={() => setModalOpen(true)}>
            <Plus size={16} /> New Endpoint
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setEditName(project.name);
              setEditDesc(project.description ?? '');
              setEditCategory(project.category ?? 'OTHER');
              setEditModalOpen(true);
            }}
          >
            <Edit3 size={15} /> Edit
          </Button>
          <Button variant="secondary" onClick={handleArchiveToggle}>
            {project.status === 'ARCHIVED' ? (
              <>
                <RotateCcw size={15} /> Restore
              </>
            ) : (
              <>
                <Archive size={15} /> Archive
              </>
            )}
          </Button>
          <Button variant="danger" onClick={() => setDeleteModalOpen(true)}>
            <Trash2 size={16} /> Delete
          </Button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '0.75rem' }}>
          Project Logo / Image
        </h3>
        <ImageUploader
          currentUrl={project.imageUrl}
          label="Project Image"
          loading={uploadingImage}
          onUpload={handleImageUpload}
          onRemove={handleImageRemove}
        />
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.85rem' }}>
          Webhook Endpoints ({endpoints.length})
        </h2>
        {endpoints.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
            <Webhook size={24} color="var(--text-muted)" style={{ marginBottom: '0.5rem' }} />
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              No endpoints yet. Create one to get a unique receiver URL.
            </p>
            <Button onClick={() => setModalOpen(true)}>Create Endpoint</Button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Webhook URL</th>
                  <th>Destination</th>
                  <th>Status</th>
                  <th>Retry Policy</th>
                </tr>
              </thead>
              <tbody>
                {endpoints.map((ep) => (
                  <tr key={ep.id}>
                    <td style={{ fontWeight: 600 }}>{ep.name}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <code className="mono" style={{ fontSize: '0.8rem' }}>
                          {ep.webhookUrl}
                        </code>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => copyUrl(ep.webhookUrl)}
                          title="Copy URL"
                        >
                          <Copy size={14} />
                        </button>
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {ep.destinationUrl}
                    </td>
                    <td>
                      <StatusBadge status={ep.isActive ? 'ACTIVE' : 'DISABLED'} />
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {ep.maxRetries} retries / {ep.retryDelay}ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.85rem' }}>
          Recent Project Events
        </h2>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Method</th>
                <th>Endpoint</th>
                <th>Status</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {events.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                    No events received for this project yet.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr
                    key={ev.id}
                    onClick={() => navigate(`/events/${ev.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {ev.httpMethod}
                    </td>
                    <td>{ev.endpoint?.name}</td>
                    <td>
                      <StatusBadge status={ev.status} />
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(ev.receivedAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Webhook Endpoint">
        <form onSubmit={handleCreateEndpoint}>
          <Input
            id="epName"
            label="Endpoint Name"
            value={epName}
            onChange={(e) => setEpName(e.target.value)}
            placeholder="e.g. Stripe Production"
            required
          />
          <Input
            id="epUrl"
            label="Destination URL"
            type="url"
            value={epUrl}
            onChange={(e) => setEpUrl(e.target.value)}
            placeholder="https://api.myapp.com/webhooks/stripe"
            required
          />
          <div className="grid-3">
            <Input
              id="epRetries"
              label="Max Retries"
              type="number"
              min={0}
              max={10}
              value={epRetries}
              onChange={(e) => setEpRetries(Number(e.target.value))}
            />
            <Input
              id="epDelay"
              label="Retry Delay (ms)"
              type="number"
              min={1000}
              step={500}
              value={epDelay}
              onChange={(e) => setEpDelay(Number(e.target.value))}
            />
            <Input
              id="epTimeout"
              label="Timeout (ms)"
              type="number"
              min={1000}
              step={500}
              value={epTimeout}
              onChange={(e) => setEpTimeout(Number(e.target.value))}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
            <Button type="submit" loading={saving}>
              Create Endpoint
            </Button>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={editModalOpen} onClose={() => setEditModalOpen(false)} title="Edit Project">
        <form onSubmit={handleUpdateProject} style={{ display: 'grid', gap: '0.85rem' }}>
          <Input
            label="Project Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
          />
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
            >
              <option value="ECOMMERCE">E-commerce</option>
              <option value="PAYMENT">Payment</option>
              <option value="AUTHENTICATION">Authentication</option>
              <option value="API_INTEGRATION">API Integration</option>
              <option value="SAAS">SaaS</option>
              <option value="AUTOMATION">Automation</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button type="submit" loading={saving}>Save Changes</Button>
            <Button type="button" variant="secondary" onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Delete Project">
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', lineHeight: 1.6 }}>
          Are you sure you want to permanently delete <strong>{project.name}</strong>? This will
          also delete all associated endpoints, webhook events, and delivery attempts.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Button variant="danger" loading={saving} onClick={handleDeleteProject}>
            Permanently Delete
          </Button>
          <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
            Cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
};
