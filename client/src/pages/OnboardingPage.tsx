import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { endpointApi, projectApi, userApi, workspaceApi } from '../services/api';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { HookRelayLogo } from '../components/common/HookRelayLogo';

export const OnboardingPage: React.FC = () => {
  const { user, activeWorkspace, refreshUser, refreshWorkspaces } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // Step 2: Profile
  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [country, setCountry] = useState(user?.country ?? '');

  // Step 3: Workspace
  const [workspaceName, setWorkspaceName] = useState(activeWorkspace?.name ?? 'My Workspace');

  // Step 4: Project
  const [projectName, setProjectName] = useState('');
  const [projectCategory, setProjectCategory] = useState('SAAS');
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);

  // Step 5: Endpoint
  const [endpointName, setEndpointName] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('https://example.com/webhooks');
  const [createdWebhookUrl, setCreatedWebhookUrl] = useState<string | null>(null);

  const finishOnboarding = async () => {
    setSaving(true);
    try {
      await userApi.completeOnboarding();
      await refreshUser();
      showToast('Onboarding completed!', 'success');
      navigate('/dashboard');
    } catch {
      navigate('/dashboard');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userApi.updateProfile({
        name,
        ...(username.trim() ? { username: username.trim() } : {}),
        city,
        country,
      });
      await refreshUser();
      setStep(3);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Could not update profile';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace) {
      setStep(4);
      return;
    }
    setSaving(true);
    try {
      await workspaceApi.update(activeWorkspace.id, workspaceName);
      await refreshWorkspaces();
      setStep(4);
    } catch {
      showToast('Could not rename workspace', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !projectName.trim()) return;
    setSaving(true);
    try {
      const res = await projectApi.create({
        workspaceId: activeWorkspace.id,
        name: projectName.trim(),
        category: projectCategory,
      });
      setCreatedProjectId(res.data.data.id);
      setStep(5);
    } catch {
      showToast('Failed to create project', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdProjectId || !endpointName.trim()) return;
    setSaving(true);
    try {
      const res = await endpointApi.create({
        projectId: createdProjectId,
        name: endpointName.trim(),
        destinationUrl,
      });
      setCreatedWebhookUrl(res.data.data.webhookUrl);
      setStep(6);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Failed to create endpoint';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: '1rem auto' }}>
      <div className="card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <HookRelayLogo size={28} />
          <span className="badge badge-info">Step {step} of 6</span>
        </div>

        {step === 1 && (
          <div>
            <Sparkles size={28} color="var(--primary)" style={{ marginBottom: '0.75rem' }} />
            <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Welcome to HookRelay</h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
              Let&apos;s set up your profile, workspace, first project, and webhook endpoint. You
              can skip any optional step at any time.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Button onClick={() => setStep(2)}>Start Setup</Button>
              <Button variant="ghost" loading={saving} onClick={finishOnboarding}>
                Skip to Dashboard
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleSaveProfile} style={{ display: 'grid', gap: '0.85rem' }}>
            <h2>Complete your profile</h2>
            <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input
              label="Username (optional)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="alex_rivera"
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
              <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <Button type="submit" loading={saving}>Save & Continue</Button>
              <Button type="button" variant="ghost" onClick={() => setStep(3)}>Skip</Button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleSaveWorkspace} style={{ display: 'grid', gap: '0.85rem' }}>
            <h2>Name your workspace</h2>
            <Input
              label="Workspace Name"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              required
            />
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <Button type="submit" loading={saving}>Save & Continue</Button>
              <Button type="button" variant="ghost" onClick={() => setStep(4)}>Skip</Button>
            </div>
          </form>
        )}

        {step === 4 && (
          <form onSubmit={handleCreateProject} style={{ display: 'grid', gap: '0.85rem' }}>
            <h2>Create your first project</h2>
            <Input
              label="Project Name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Stripe Billing Sync"
              required
            />
            <div className="input-group">
              <label className="input-label">Category</label>
              <select
                className="form-select"
                value={projectCategory}
                onChange={(e) => setProjectCategory(e.target.value)}
              >
                <option value="PAYMENT">Payment</option>
                <option value="ECOMMERCE">E-commerce</option>
                <option value="AUTHENTICATION">Authentication</option>
                <option value="API_INTEGRATION">API Integration</option>
                <option value="SAAS">SaaS</option>
                <option value="AUTOMATION">Automation</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <Button type="submit" loading={saving}>Create Project</Button>
              <Button type="button" variant="ghost" onClick={() => setStep(6)}>Skip</Button>
            </div>
          </form>
        )}

        {step === 5 && (
          <form onSubmit={handleCreateEndpoint} style={{ display: 'grid', gap: '0.85rem' }}>
            <h2>Generate your first webhook endpoint</h2>
            <Input
              label="Endpoint Name"
              value={endpointName}
              onChange={(e) => setEndpointName(e.target.value)}
              placeholder="Production Webhook"
              required
            />
            <Input
              label="Destination URL"
              type="url"
              value={destinationUrl}
              onChange={(e) => setDestinationUrl(e.target.value)}
              required
            />
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <Button type="submit" loading={saving}>Generate Endpoint</Button>
              <Button type="button" variant="ghost" onClick={() => setStep(6)}>Skip</Button>
            </div>
          </form>
        )}

        {step === 6 && (
          <div>
            <CheckCircle2 size={34} color="var(--success)" style={{ marginBottom: '0.75rem' }} />
            <h2 style={{ marginBottom: '0.5rem' }}>You&apos;re all set!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Your HookRelay workspace is ready for webhook ingestion, inspection, and replay.
            </p>
            {createdWebhookUrl && (
              <div
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--surface-secondary)',
                  border: '1px solid var(--border-color)',
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                }}
              >
                <strong>Webhook URL:</strong> <code className="mono">{createdWebhookUrl}</code>
              </div>
            )}
            <Button loading={saving} onClick={finishOnboarding}>
              Open Dashboard
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
