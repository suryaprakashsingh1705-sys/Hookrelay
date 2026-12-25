import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Server, Database, Layers, Clock } from 'lucide-react';
import { healthApi } from '../services/api';
import { Button } from '../components/common/Button';

interface HealthData {
  status: 'operational' | 'degraded' | 'down';
  checks: {
    backend: string;
    database: string;
    redis: string;
    outboxPending: number;
  };
  uptimeSeconds: number;
  timestamp: string;
}

export const SystemStatusPage: React.FC = () => {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await healthApi.check();
      setHealth(res.data);
    } catch {
      setError('Unable to reach backend health endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const badgeFor = (val?: string) =>
    val === 'up' ? 'badge-success' : val === 'skipped' ? 'badge-info' : 'badge-danger';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">System Status</h1>
          <p className="page-subtitle">Live health checks from PostgreSQL, Redis, and Outbox queue</p>
        </div>
        <Button variant="secondary" loading={loading} onClick={loadHealth}>
          <RefreshCw size={15} /> Refresh
        </Button>
      </div>

      {error && (
        <div className="card" style={{ borderColor: 'var(--error)', color: 'var(--error)' }}>
          {error}
        </div>
      )}

      {health && (
        <div className="grid-2">
          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Server size={20} color="var(--primary)" />
              <div>
                <strong>Express API Backend</strong>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Uptime: {health.uptimeSeconds}s
                </div>
              </div>
            </div>
            <span className={`badge ${badgeFor(health.checks.backend)}`}>
              {health.checks.backend.toUpperCase()}
            </span>
          </div>

          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Database size={20} color="var(--primary)" />
              <div>
                <strong>PostgreSQL (Prisma 7)</strong>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Primary relational &amp; JSONB store
                </div>
              </div>
            </div>
            <span className={`badge ${badgeFor(health.checks.database)}`}>
              {health.checks.database.toUpperCase()}
            </span>
          </div>

          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Layers size={20} color="var(--primary)" />
              <div>
                <strong>Redis + BullMQ</strong>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Outbox Pending Jobs: {health.checks.outboxPending}
                </div>
              </div>
            </div>
            <span className={`badge ${badgeFor(health.checks.redis)}`}>
              {health.checks.redis.toUpperCase()}
            </span>
          </div>

          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Clock size={20} color="var(--primary)" />
              <div>
                <strong>Last Checked</strong>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {new Date(health.timestamp).toLocaleString()}
                </div>
              </div>
            </div>
            <span className="badge badge-info">{health.status.toUpperCase()}</span>
          </div>
        </div>
      )}
    </div>
  );
};
