import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi, userApi } from '../services/api';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { ImageUploader } from '../components/common/ImageUploader';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [contactNumber, setContactNumber] = useState(user?.contactNumber ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [state, setState] = useState(user?.state ?? '');
  const [country, setCountry] = useState(user?.country ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl ?? '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl ?? '');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await userApi.updateProfile({
        name,
        username: username.trim() || null,
        email,
        contactNumber: contactNumber.trim() || null,
        city: city.trim() || null,
        state: state.trim() || null,
        country: country.trim() || null,
        bio: bio.trim() || null,
        githubUrl: githubUrl.trim() || null,
        linkedinUrl: linkedinUrl.trim() || null,
      });
      await refreshUser();
      showToast('Profile updated!', 'success');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Failed to update profile';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authApi.updatePassword({
        ...(user?.hasPassword ? { currentPassword } : {}),
        newPassword,
      });
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated!', 'success');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Failed to update password';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    setUploadingAvatar(true);
    try {
      await userApi.uploadAvatar(file);
      await refreshUser();
      showToast('Profile picture updated!', 'success');
    } catch {
      showToast('Failed to upload profile picture', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAvatarRemove = async () => {
    setUploadingAvatar(true);
    try {
      await userApi.removeAvatar();
      await refreshUser();
      showToast('Profile picture removed', 'info');
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <div style={{ maxWidth: 740, display: 'grid', gap: '1.5rem' }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Profile</h1>
          <p className="page-subtitle">Manage your personal account details, avatar, and password</p>
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.85rem' }}>
          Profile Picture
        </h3>
        <ImageUploader
          currentUrl={user?.profileImageUrl}
          label="Avatar"
          loading={uploadingAvatar}
          onUpload={handleAvatarUpload}
          onRemove={handleAvatarRemove}
        />
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <Input
              id="profileName"
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              id="profileUsername"
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="alex_rivera"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <Input
              id="profileEmail"
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              id="profileContact"
              label="Contact Number"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              placeholder="+1 555 0100"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem' }}>
            <Input id="profileCity" label="City" value={city} onChange={(e) => setCity(e.target.value)} />
            <Input id="profileState" label="State" value={state} onChange={(e) => setState(e.target.value)} />
            <Input id="profileCountry" label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="profileBio">
              Bio
            </label>
            <textarea
              id="profileBio"
              className="form-textarea"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Developer bio..."
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <Input
              id="profileGithub"
              label="GitHub URL"
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/username"
            />
            <Input
              id="profileLinkedin"
              label="LinkedIn URL"
              type="url"
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/username"
            />
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Account created: {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
          </div>

          <div>
            <Button type="submit" loading={saving}>
              Save Profile
            </Button>
          </div>
        </form>
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem' }}>
          {user?.hasPassword ? 'Change Password' : 'Set a Password'}
        </h3>
        <form onSubmit={handlePasswordSubmit} style={{ display: 'grid', gap: '0.75rem' }}>
          {user?.hasPassword && (
            <Input
              id="currentPwd"
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          )}
          <Input
            id="newPwd"
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={8}
            required
          />
          <div>
            <Button type="submit" variant="secondary" loading={saving}>
              {user?.hasPassword ? 'Update Password' : 'Set Password'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
