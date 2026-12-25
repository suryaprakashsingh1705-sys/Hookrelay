import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { projectApi } from '../services/api';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';

export const CreateProjectPage: React.FC = () => {
  const { activeWorkspace, workspaces, setActiveWorkspaceId } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('SAAS');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) return;
    setSubmitting(true);
    try {
      const res = await projectApi.create({
        workspaceId: activeWorkspace.id,
        name,
        description: description || undefined,
        category,
      });
      const createdId: string = res.data.data.id;
      if (selectedFile) {
        await projectApi.uploadImage(createdId, selectedFile).catch(() => {
          showToast('Project created, but image upload failed.', 'info');
        });
      }
      showToast('Project created!', 'success');
      navigate(`/projects/${createdId}`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Failed to create project';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 620 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Create Project</h1>
          <p className="page-subtitle">
            Workspace: <strong>{activeWorkspace?.name}</strong>
          </p>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
          {workspaces.length > 1 && (
            <div className="form-group">
              <label className="form-label" htmlFor="wsSelect">
                Workspace
              </label>
              <select
                id="wsSelect"
                className="form-select"
                value={activeWorkspace?.id ?? ''}
                onChange={(e) => setActiveWorkspaceId(e.target.value)}
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Input
            id="projectName"
            label="Project Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Stripe Billing Sync"
            required
          />

          <div className="form-group">
            <label className="form-label" htmlFor="projectCategory">
              Category
            </label>
            <select
              id="projectCategory"
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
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
            <label className="form-label" htmlFor="description">
              Description (optional)
            </label>
            <textarea
              id="description"
              className="form-textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What webhooks does this project handle?"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="projectLogo">
              Project Logo / Image (optional)
            </label>
            <input
              id="projectLogo"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleFileChange}
            />
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Preview"
                style={{ width: 64, height: 64, borderRadius: 10, marginTop: '0.5rem', objectFit: 'cover' }}
              />
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button type="submit" loading={submitting}>
              Create Project
            </Button>
            <Button type="button" variant="secondary" onClick={() => navigate('/projects')}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
