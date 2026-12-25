import React, { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Cpu,
  Eye,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
  Webhook,
} from 'lucide-react';
import { AnimatedFeatureCard } from '../components/common/AnimatedFeatureCard';
import { SceneFallback } from '../components/three/SceneFallback';

const HeroScene = lazy(() => import('../components/three/HeroScene'));

const LIFECYCLE_STEPS = [
  {
    step: '01',
    title: 'Receive Webhook',
    detail:
      'Express receiver accepts HTTP POST/PUT/PATCH/GET requests at /hooks/:token, validates the active endpoint, and redacts sensitive headers.',
  },
  {
    step: '02',
    title: 'Store in PostgreSQL',
    detail:
      'The incoming payload, query parameters, and request metadata are persisted as JSONB in the webhook_events table.',
  },
  {
    step: '03',
    title: 'Create OutboxJob',
    detail:
      'Inside the same PostgreSQL transaction, an OutboxJob record is written so no accepted event is ever lost if Redis is briefly unavailable.',
  },
  {
    step: '04',
    title: 'Publish to BullMQ',
    detail:
      'The outbox publisher enqueues the delivery job into Redis-backed BullMQ with idempotent job keys.',
  },
  {
    step: '05',
    title: 'Delivery Worker',
    detail:
      'Background workers pick up jobs concurrently, enforce SSRF protections, and forward payloads with configured timeouts.',
  },
  {
    step: '06',
    title: 'Deliver to Destination',
    detail:
      'The destination application receives the event with X-HookRelay-Event-Id and X-HookRelay-Attempt headers.',
  },
  {
    step: '07',
    title: 'Monitor, Retry, Replay',
    detail:
      'Failed 5xx/network attempts schedule exponential backoff retries automatically; developers can inspect and replay any event with one click.',
  },
];

const SAMPLE_PREVIEW_EVENTS = [
  {
    id: 'evt_sample_01',
    method: 'POST',
    endpoint: 'Stripe Billing Webhook',
    status: 'DELIVERED',
    code: 200,
    duration: '42 ms',
    payload: {
      id: 'evt_sample_01',
      type: 'invoice.paid',
      data: { customer: 'cus_demo_9912', amount_paid: 4900, currency: 'USD' },
    },
  },
  {
    id: 'evt_sample_02',
    method: 'POST',
    endpoint: 'Order Fulfillment Hook',
    status: 'RETRYING',
    code: 503,
    duration: '185 ms',
    payload: {
      id: 'evt_sample_02',
      type: 'order.created',
      data: { orderId: 'ord_demo_441', items: 3 },
    },
  },
  {
    id: 'evt_sample_03',
    method: 'POST',
    endpoint: 'GitHub Deploy Hook',
    status: 'DELIVERED',
    code: 202,
    duration: '64 ms',
    payload: {
      id: 'evt_sample_03',
      type: 'deployment.succeeded',
      data: { ref: 'main', environment: 'staging' },
    },
  },
];

const FAQS = [
  {
    q: 'How does HookRelay prevent webhook loss if Redis goes down?',
    a: 'HookRelay uses the Transactional Outbox pattern. Every accepted webhook is saved in PostgreSQL alongside an OutboxJob row in the same database transaction, and the background worker periodically flushes pending outbox jobs to BullMQ.',
  },
  {
    q: 'How are retries and manual replays handled?',
    a: 'Retryable failures (5xx, 408, 429, and network timeouts) are automatically re-enqueued with exponential backoff up to the endpoint maxRetries limit. Manual replays reuse the same delivery service while preserving all historical attempts.',
  },
  {
    q: 'How is workspace data isolated?',
    a: 'Every project, endpoint, event, and analytics query is scoped to workspaces where the authenticated user holds an explicit WorkspaceMember role (OWNER, ADMIN, DEVELOPER, or VIEWER).',
  },
  {
    q: 'Can I sign in with Google or email and password?',
    a: 'Yes. HookRelay supports email/password authentication with bcrypt hashing as well as Google OAuth 2.0 / OpenID Connect with PKCE and HttpOnly cookie sessions.',
  },
];

export const LandingPage: React.FC = () => {
  const [activeLifecycle, setActiveLifecycle] = useState(0);
  const [previewTab, setPreviewTab] = useState<'logs' | 'inspector'>('logs');
  const [selectedSampleId, setSelectedSampleId] = useState(SAMPLE_PREVIEW_EVENTS[0].id);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const selectedSample =
    SAMPLE_PREVIEW_EVENTS.find((e) => e.id === selectedSampleId) ?? SAMPLE_PREVIEW_EVENTS[0];

  return (
    <div>
      {/* Hero Section */}
      <section className="hr-hero-section">
        <div className="hr-reveal">
          <div className="hr-hero-eyebrow">
            <Webhook size={14} />
            <span>Developer Webhook Infrastructure</span>
          </div>
          <h1 className="hr-hero-title">Receive. Inspect. Deliver. Replay.</h1>
          <p className="hr-hero-subtitle">
            The developer platform for managing, inspecting, forwarding, and replaying webhooks in
            real time—backed by PostgreSQL, Prisma 7, Redis, BullMQ, and Socket.IO.
          </p>
          <div className="hr-hero-cta">
            <Link to="/signup" className="btn btn-primary btn-lg">
              Get Started
            </Link>
            <Link to="/login" className="btn btn-secondary btn-lg">
              Sign In
            </Link>
            <Link to="/features" className="btn btn-ghost btn-lg">
              Explore Features
            </Link>
          </div>
          <div className="hr-hero-stack-pills">
            <span>PostgreSQL + Prisma 7</span>
            <span>Redis + BullMQ</span>
            <span>Transactional Outbox</span>
            <span>Socket.IO</span>
            <span>Google OAuth 2.0</span>
          </div>
        </div>

        <Suspense
          fallback={
            <SceneFallback
              selectedId="core"
              onSelect={() => {}}
              reason="Loading interactive 3D architecture..."
            />
          }
        >
          <HeroScene />
        </Suspense>
      </section>

      {/* Feature Cards */}
      <section className="hr-section">
        <div className="hr-section-header">
          <h2>Built for reliable webhook engineering</h2>
          <p>
            Every component is designed for observability, durability, and multi-workspace team
            collaboration.
          </p>
        </div>
        <div className="hr-features-grid">
          <AnimatedFeatureCard
            icon={<Webhook size={20} />}
            title="Webhook Receiver"
            badge="Ingestion"
            description="Generate cryptographically random endpoint tokens and ingest JSON or raw HTTP payloads with size limits and header redaction."
          />
          <AnimatedFeatureCard
            icon={<Eye size={20} />}
            title="Event Inspector"
            badge="Debugging"
            description="Inspect formatted or raw JSON payloads, query parameters, request metadata, and per-attempt HTTP responses."
          />
          <AnimatedFeatureCard
            icon={<RefreshCw size={20} />}
            title="Automatic Retries"
            badge="Resilience"
            description="Exponential backoff retries for 5xx, 408, 429, and network timeouts with configurable retry limits and delays."
          />
          <AnimatedFeatureCard
            icon={<RotateCcw size={20} />}
            title="Manual Replay"
            badge="Recovery"
            description="Replay any historical webhook event on demand without losing prior delivery attempt records."
          />
          <AnimatedFeatureCard
            icon={<BarChart3 size={20} />}
            title="Real-Time Analytics"
            badge="PostgreSQL"
            description="Track delivery success rates, average latency, retry counts, and project breakdowns with CSV export."
          />
          <AnimatedFeatureCard
            icon={<Users size={20} />}
            title="Team Workspaces"
            badge="RBAC"
            description="Collaborate across workspaces with OWNER, ADMIN, DEVELOPER, and VIEWER role enforcement."
          />
          <AnimatedFeatureCard
            icon={<Activity size={20} />}
            title="Delivery Monitoring"
            badge="Socket.IO"
            description="Watch live event statuses, delivery attempts, and notifications stream into your dashboard without refreshing."
          />
          <AnimatedFeatureCard
            icon={<Cpu size={20} />}
            title="Background Workers"
            badge="BullMQ"
            description="Redis-backed BullMQ workers paired with a transactional outbox ensure zero dropped events across restarts."
          />
        </div>
      </section>

      {/* How HookRelay Works */}
      <section className="hr-section">
        <div className="hr-section-header">
          <h2>How HookRelay Works</h2>
          <p>Select any stage in the event pipeline to inspect how HookRelay guarantees delivery.</p>
        </div>
        <div className="hr-lifecycle-box">
          <div className="hr-lifecycle-steps">
            {LIFECYCLE_STEPS.map((item, idx) => (
              <button
                key={item.step}
                type="button"
                className={`hr-lifecycle-step ${activeLifecycle === idx ? 'active' : ''}`}
                onClick={() => setActiveLifecycle(idx)}
              >
                <span className="hr-lifecycle-num">{item.step}</span>
                <span className="hr-lifecycle-title">{item.title}</span>
              </button>
            ))}
          </div>
          <div className="hr-scene-info-card">
            <strong>
              Step {LIFECYCLE_STEPS[activeLifecycle].step}: {LIFECYCLE_STEPS[activeLifecycle].title}
            </strong>
            <p>{LIFECYCLE_STEPS[activeLifecycle].detail}</p>
          </div>
        </div>
      </section>

      {/* Interactive Dashboard Preview (Sample Data) */}
      <section className="hr-section">
        <div className="hr-section-header">
          <h2>Interactive Dashboard Preview</h2>
          <p>
            Explore the event log and payload inspector experience. Sample entries below are for
            product preview purposes only.
          </p>
        </div>
        <div className="hr-preview-shell">
          <div className="hr-preview-topbar">
            <span className="hr-preview-label">Product Preview — Sample Data</span>
            <div className="hr-preview-tabs">
              <button
                type="button"
                className={`btn btn-sm ${previewTab === 'logs' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setPreviewTab('logs')}
              >
                Event Logs
              </button>
              <button
                type="button"
                className={`btn btn-sm ${previewTab === 'inspector' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setPreviewTab('inspector')}
              >
                Request Inspector
              </button>
            </div>
          </div>

          <div className="hr-preview-body">
            {previewTab === 'logs' ? (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Event ID</th>
                      <th>Method</th>
                      <th>Endpoint</th>
                      <th>Status</th>
                      <th>Response</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SAMPLE_PREVIEW_EVENTS.map((ev) => (
                      <tr
                        key={ev.id}
                        onClick={() => {
                          setSelectedSampleId(ev.id);
                          setPreviewTab('inspector');
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <td className="mono">{ev.id}</td>
                        <td>
                          <span className="badge badge-info">{ev.method}</span>
                        </td>
                        <td>{ev.endpoint}</td>
                        <td>
                          <span
                            className={`badge ${
                              ev.status === 'DELIVERED' ? 'badge-success' : 'badge-warning'
                            }`}
                          >
                            {ev.status}
                          </span>
                        </td>
                        <td className="mono">{ev.code}</td>
                        <td className="mono">{ev.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.75rem',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                  }}
                >
                  <div>
                    <strong>{selectedSample.endpoint}</strong>{' '}
                    <span className="mono text-muted">({selectedSample.id})</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    {SAMPLE_PREVIEW_EVENTS.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        className={`btn btn-xs ${
                          ev.id === selectedSample.id ? 'btn-primary' : 'btn-secondary'
                        }`}
                        onClick={() => setSelectedSampleId(ev.id)}
                      >
                        {ev.id}
                      </button>
                    ))}
                  </div>
                </div>
                <pre
                  className="json-viewer"
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--surface-secondary)',
                    border: '1px solid var(--border-color)',
                    overflowX: 'auto',
                  }}
                >
                  {JSON.stringify(selectedSample.payload, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="hr-section">
        <div className="hr-section-header">
          <h2>Frequently Asked Questions</h2>
        </div>
        <div className="hr-faq-list">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="hr-faq-item">
                <button
                  type="button"
                  className="hr-faq-trigger"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                >
                  <span>{item.q}</span>
                  {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
                {isOpen && <div className="hr-faq-answer">{item.a}</div>}
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="hr-section" style={{ textAlign: 'center' }}>
        <div className="hr-public-card" style={{ padding: '2.5rem' }}>
          <ShieldCheck size={32} color="var(--primary)" style={{ margin: '0 auto 0.75rem' }} />
          <h2 style={{ marginBottom: '0.5rem' }}>Ready to inspect and relay webhooks reliably?</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
            Create a free workspace, generate your first webhook endpoint, and monitor deliveries in
            real time.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/signup" className="btn btn-primary btn-lg">
              Create Free Account
            </Link>
            <Link to="/contact" className="btn btn-secondary btn-lg">
              Contact Support
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
