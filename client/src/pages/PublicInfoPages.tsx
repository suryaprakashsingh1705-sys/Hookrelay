import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Code2,
  Cpu,
  Database,
  Layers,
  Lock,
  RefreshCw,
  RotateCcw,
  Shield,
  Webhook,
} from 'lucide-react';
import { AnimatedFeatureCard } from '../components/common/AnimatedFeatureCard';

export const AboutPage: React.FC = () => (
  <div className="hr-public-page-container">
    <h1 style={{ marginBottom: '0.75rem' }}>About HookRelay</h1>
    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1.05rem' }}>
      HookRelay is a full-stack developer platform for receiving, inspecting, forwarding, and
      replaying webhooks with transactional reliability.
    </p>

    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div className="hr-public-card">
        <h2 style={{ marginBottom: '0.5rem' }}>Problem Statement</h2>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65 }}>
          Modern applications depend on webhooks from payment gateways, identity providers, CI/CD
          pipelines, and SaaS APIs. Without dedicated webhook infrastructure, transient network
          failures, destination downtime, and opaque payloads lead to silent event loss and slow
          debugging.
        </p>
      </div>

      <div className="hr-public-card">
        <h2 style={{ marginBottom: '0.5rem' }}>Proposed Solution</h2>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65 }}>
          HookRelay decouples webhook ingestion from destination delivery. Every incoming request is
          persisted in PostgreSQL alongside a transactional outbox job, published to Redis + BullMQ,
          and forwarded by background workers with exponential backoff, SSRF safeguards, full attempt
          logs, one-click replay, and real-time Socket.IO updates.
        </p>
      </div>

      <div className="hr-public-card">
        <h2 style={{ marginBottom: '0.75rem' }}>Technology Stack</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
          <div>
            <strong>Frontend</strong>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              React 19, TypeScript, Vite, React Router, Plain CSS + CSS Variables, Recharts,
              Socket.IO Client, Three.js / React Three Fiber.
            </p>
          </div>
          <div>
            <strong>Backend</strong>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Node.js, Express, TypeScript (ESM), Zod, JWT + HttpOnly Cookies, Google OAuth 2.0 /
              OIDC, Socket.IO.
            </p>
          </div>
          <div>
            <strong>Data &amp; Queues</strong>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              PostgreSQL (JSONB + aggregations), Prisma ORM 7 (@prisma/adapter-pg), Redis, BullMQ
              workers, Transactional Outbox.
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const FeaturesPage: React.FC = () => (
  <div className="hr-public-page-container">
    <h1 style={{ marginBottom: '0.75rem' }}>Platform Features</h1>
    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
      Everything you need to ingest, inspect, deliver, and monitor webhooks across teams.
    </p>
    <div className="hr-features-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
      <AnimatedFeatureCard
        icon={<Webhook size={20} />}
        title="Unique Webhook URLs"
        description="Generate cryptographically random /hooks/:token endpoints per project with configurable retry policies and timeouts."
      />
      <AnimatedFeatureCard
        icon={<Database size={20} />}
        title="Transactional Outbox"
        description="Events and outbox jobs are committed atomically in PostgreSQL before acknowledging the sender."
      />
      <AnimatedFeatureCard
        icon={<RefreshCw size={20} />}
        title="Exponential Backoff Retries"
        description="Automatic retries for 5xx, 408, 429, and network timeouts with full attempt history."
      />
      <AnimatedFeatureCard
        icon={<RotateCcw size={20} />}
        title="One-Click Manual Replay"
        description="Re-drive any failed or historical event to its destination without losing previous attempt logs."
      />
      <AnimatedFeatureCard
        icon={<Shield size={20} />}
        title="SSRF &amp; Auth Security"
        description="Blocks private/internal destination IPs by default, redacts sensitive headers, and supports Google OAuth + PKCE."
      />
      <AnimatedFeatureCard
        icon={<Activity size={20} />}
        title="Real-Time &amp; Analytics"
        description="Live Socket.IO updates, PostgreSQL-aggregated metrics, Recharts visualizations, and CSV export."
      />
    </div>
  </div>
);

export const HowItWorksPage: React.FC = () => (
  <div className="hr-public-page-container">
    <h1 style={{ marginBottom: '0.75rem' }}>How HookRelay Works</h1>
    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
      End-to-end event lifecycle from HTTP ingestion to background delivery and replay.
    </p>
    <div style={{ display: 'grid', gap: '1rem' }}>
      {[
        ['1. Webhook Ingestion', 'External providers POST to /hooks/:token. HookRelay validates the active endpoint, enforces body size limits, and redacts sensitive headers.'],
        ['2. PostgreSQL Transaction', 'WebhookEvent and OutboxJob rows are created atomically inside a single Prisma 7 transaction.'],
        ['3. Redis + BullMQ Queue', 'The outbox publisher enqueues the job into BullMQ; if Redis was briefly offline, the worker outbox flusher recovers pending jobs automatically.'],
        ['4. Delivery Worker & Retries', 'Workers validate destination URLs against SSRF rules, forward the payload, record DeliveryAttempt latency/status, and schedule exponential backoff retries on transient failures.'],
        ['5. Real-Time Dashboard & Replay', 'Socket.IO pushes live status updates to authorized workspace rooms. Developers can inspect payloads and trigger manual replays anytime.'],
      ].map(([title, desc]) => (
        <div key={title} className="hr-public-card">
          <h3 style={{ marginBottom: '0.4rem' }}>{title}</h3>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{desc}</p>
        </div>
      ))}
    </div>
  </div>
);

export const DocumentationPage: React.FC = () => (
  <div className="hr-public-page-container">
    <h1 style={{ marginBottom: '0.75rem' }}>Documentation</h1>
    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
      Quickstart guide, webhook ingestion format, and API reference.
    </p>

    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div className="hr-public-card">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Code2 size={20} color="var(--primary)" /> Sending a Test Webhook
        </h2>
        <pre
          style={{
            padding: '1rem',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-secondary)',
            border: '1px solid var(--border-color)',
            overflowX: 'auto',
            fontSize: '0.85rem',
          }}
        >{`curl -X POST http://localhost:5000/hooks/YOUR_ENDPOINT_TOKEN \\
  -H "Content-Type: application/json" \\
  -d '{"type":"payment.success","amount":4900,"currency":"USD"}'`}</pre>
      </div>

      <div className="hr-public-card">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Layers size={20} color="var(--primary)" /> Forwarded Headers
        </h2>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          When HookRelay forwards an event to your destination URL, it includes{' '}
          <code>X-HookRelay-Event-Id</code> and <code>X-HookRelay-Attempt</code> so your
          application can deduplicate deliveries idempotently.
        </p>
      </div>

      <div className="hr-public-card">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Lock size={20} color="var(--primary)" /> Core REST API Endpoints
        </h2>
        <ul style={{ color: 'var(--text-secondary)', lineHeight: 1.8, paddingLeft: '1.2rem' }}>
          <li><code>POST /api/auth/register</code>, <code>POST /api/auth/login</code>, <code>GET /api/auth/google</code></li>
          <li><code>GET /api/projects</code>, <code>POST /api/projects</code>, <code>POST /api/projects/:id/archive</code></li>
          <li><code>GET /api/endpoints</code>, <code>POST /api/endpoints</code></li>
          <li><code>GET /api/events</code>, <code>GET /api/events/:id</code>, <code>POST /api/events/:id/replay</code></li>
          <li><code>GET /api/analytics</code>, <code>GET /api/analytics/export</code></li>
          <li><code>GET /api/health</code> — PostgreSQL, Redis, and outbox health check</li>
        </ul>
      </div>
    </div>
  </div>
);

export const PrivacyPolicyPage: React.FC = () => (
  <div className="hr-public-page-container">
    <h1 style={{ marginBottom: '0.75rem' }}>Privacy Policy</h1>
    <div className="hr-public-card" style={{ display: 'grid', gap: '1rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
      <p>
        HookRelay stores account profile information, workspace memberships, project metadata,
        webhook payloads, and delivery attempt logs solely to provide webhook routing, inspection,
        and analytics functionality.
      </p>
      <p>
        Sensitive HTTP headers (such as <code>Authorization</code>, <code>Cookie</code>, and API
        keys) are redacted before webhook metadata is stored. Passwords are hashed with bcrypt, and
        Google OAuth uses OpenID Connect without storing unnecessary OAuth refresh tokens.
      </p>
      <p>
        You may update or delete your account and uploaded assets at any time from Account Settings.
      </p>
    </div>
  </div>
);

export const TermsOfServicePage: React.FC = () => (
  <div className="hr-public-page-container">
    <h1 style={{ marginBottom: '0.75rem' }}>Terms of Service</h1>
    <div className="hr-public-card" style={{ display: 'grid', gap: '1rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
      <p>
        HookRelay is provided under the MIT License for developer webhook management, inspection,
        and forwarding.
      </p>
      <p>
        Users are responsible for ensuring they have authorization to forward webhooks to configured
        destination URLs and must not use the service to probe private or unauthorized networks.
      </p>
    </div>
  </div>
);

export const NotFoundPage: React.FC = () => (
  <div className="hr-public-page-container" style={{ textAlign: 'center', padding: '4rem 1.5rem' }}>
    <Cpu size={40} color="var(--primary)" style={{ margin: '0 auto 1rem' }} />
    <h1 style={{ marginBottom: '0.5rem' }}>404 — Page Not Found</h1>
    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
      The page you requested does not exist or has been moved.
    </p>
    <Link to="/" className="btn btn-primary">
      Return Home
    </Link>
  </div>
);
