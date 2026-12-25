import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { HookRelayLogo } from '../components/common/HookRelayLogo';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { GoogleSignInButton } from '../components/common/GoogleSignInButton';

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_canceled: 'Google sign-in was canceled.',
  invalid_oauth_state: 'Invalid OAuth state. Please try again.',
  expired_oauth_state: 'Your Google sign-in session expired. Please try again.',
  email_exists_link_required:
    'An account with this email already exists. Sign in with your password, then link Google in Account Settings.',
  google_not_configured: 'Google OAuth is not configured on this server.',
  google_auth_failed: 'Google authentication failed. Please try again.',
};

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [searchParams] = useSearchParams();

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const errKey = searchParams.get('error');
    if (errKey && OAUTH_ERROR_MESSAGES[errKey]) {
      setError(OAUTH_ERROR_MESSAGES[errKey]);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      showToast('Welcome back to HookRelay!', 'success');
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Login failed. Please check your credentials.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div style={{ position: 'fixed', top: '1rem', right: '1rem' }}>
        <ThemeToggle />
      </div>
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <Link to="/" style={{ display: 'inline-flex', textDecoration: 'none', marginBottom: '0.75rem' }}>
            <HookRelayLogo size={32} />
          </Link>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 700 }}>Welcome back</h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Demo: <span className="mono">alex@hookrelay.dev</span> /{' '}
            <span className="mono">Password123!</span>
          </p>
        </div>

        {error && (
          <div
            className="badge badge-danger"
            style={{
              width: '100%',
              padding: '0.65rem 0.85rem',
              marginBottom: '1rem',
              borderRadius: 8,
              whiteSpace: 'normal',
              textAlign: 'left',
            }}
          >
            {error}
          </div>
        )}

        <GoogleSignInButton label="Continue with Google" />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            margin: '1.15rem 0',
            color: 'var(--text-muted)',
            fontSize: '0.75rem',
            fontWeight: 600,
          }}
        >
          <span style={{ flex: 1, height: 1, background: 'var(--border-color)' }} />
          <span>OR</span>
          <span style={{ flex: 1, height: 1, background: 'var(--border-color)' }} />
        </div>

        <form onSubmit={handleSubmit}>
          <Input
            id="email"
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
          />
          <div style={{ position: 'relative' }}>
            <Input
              id="password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{
                position: 'absolute',
                right: '0.75rem',
                top: '2.15rem',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: 2,
              }}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <Button type="submit" loading={submitting} style={{ width: '100%', marginTop: '0.5rem' }}>
            Sign In
          </Button>
        </form>

        <p
          style={{
            textAlign: 'center',
            marginTop: '1.25rem',
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
          }}
        >
          Don&apos;t have an account?{' '}
          <Link to="/signup" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
};
