import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, LifeBuoy, Mail, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const SupportCenterPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="hr-public-page-container">
      <h1 style={{ marginBottom: '0.5rem' }}>Support Center</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
        Documentation, troubleshooting guides, and 24/7 ticket submission.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem',
        }}
      >
        <Link to="/docs" className="hr-public-card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <BookOpen size={22} color="var(--primary)" style={{ marginBottom: '0.6rem' }} />
          <h3>Documentation</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Learn how to configure endpoints, inspect payloads, and replay events.
          </p>
        </Link>

        <Link
          to={user ? '/tickets' : '/login'}
          className="hr-public-card"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <Ticket size={22} color="var(--primary)" style={{ marginBottom: '0.6rem' }} />
          <h3>Support Tickets</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {user
              ? 'Open a support ticket or track existing conversations.'
              : 'Sign in to create and track support tickets.'}
          </p>
        </Link>

        <Link to="/contact" className="hr-public-card" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Mail size={22} color="var(--primary)" style={{ marginBottom: '0.6rem' }} />
          <h3>Contact Form</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Reach out directly with questions or feedback.
          </p>
        </Link>
      </div>

      <div className="hr-public-card">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <LifeBuoy size={20} color="var(--primary)" /> Getting Started Checklist
        </h2>
        <ol style={{ color: 'var(--text-secondary)', lineHeight: 1.85, paddingLeft: '1.25rem' }}>
          <li>Create an account or sign in with Google to initialize your default workspace.</li>
          <li>Create a project and optionally upload a project logo.</li>
          <li>Generate a webhook endpoint and point it to your destination URL.</li>
          <li>Send a test event via curl or the Developer Playground and inspect it in real time.</li>
        </ol>
      </div>
    </div>
  );
};
