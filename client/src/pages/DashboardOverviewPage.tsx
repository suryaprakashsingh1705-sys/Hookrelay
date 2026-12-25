import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, CheckCircle2, XCircle, Clock, Plus, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { analyticsApi, eventApi, projectApi } from '../services/api';
import { useSocket } from '../hooks/useSocket';
import { AnalyticsCard } from '../components/dashboard/AnalyticsCard';
import { ProjectCard } from '../components/dashboard/ProjectCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';
import type { AnalyticsData, Project, WebhookEvent } from '../types';

export const DashboardOverviewPage: React.FC = () => {
  const { activeWorkspace } = useAuth();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [recentEvents, setRecentEvents] = useState<WebhookEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const [aRes, pRes, eRes] = await Promise.all([
        analyticsApi.get({ workspaceId: activeWorkspace.id }),
        projectApi.list(activeWorkspace.id),
        eventApi.list({ workspaceId: activeWorkspace.id, limit: 8, page: 1 }),
      ]);
      setAnalytics(aRes.data.data);
      setProjects(pRes.data.data);
      setRecentEvents(eRes.data.data.items);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  useSocket({
    onEventReceived: () => fetchData(),
    onEventUpdated: () => fetchData(),
  });

  if (loading) {
    return <LoadingSkeleton rows={5} height={60} />;
  }

  const summary = analytics?.summary;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard Overview</h1>
          <p className="page-subtitle">
            Live webhook activity for <strong>{activeWorkspace?.name}</strong>
          </p>
        </div>
        <Link to="/projects/new">
          <Button>
            <Plus size={16} /> New Project
          </Button>
        </Link>
      </div>

      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <AnalyticsCard
          label="Total Events"
          value={summary?.totalEvents ?? 0}
          sublabel="All received webhooks"
          icon={<Activity size={18} />}
        />
        <AnalyticsCard
          label="Delivered"
          value={summary?.deliveredCount ?? 0}
          sublabel={`${summary?.successRate ?? 0}% success rate`}
          icon={<CheckCircle2 size={18} />}
          accentColor="var(--success)"
        />
        <AnalyticsCard
          label="Failed"
          value={summary?.failedCount ?? 0}
          sublabel="Exhausted retries"
          icon={<XCircle size={18} />}
          accentColor="var(--danger)"
        />
        <AnalyticsCard
          label="Avg Delivery Time"
          value={`${summary?.avgDeliveryTimeMs ?? 0} ms`}
          sublabel={`${summary?.pendingCount ?? 0} currently in-flight`}
          icon={<Clock size={18} />}
          accentColor="var(--info)"
        />
      </div>

      <div style={{ marginBottom: '1.75rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.85rem',
          }}
        >
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Projects</h2>
          <Link to="/projects" style={{ fontSize: '0.85rem', color: 'var(--accent)' }}>
            View all <ArrowRight size={14} style={{ verticalAlign: 'middle' }} />
          </Link>
        </div>
        {projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            description="Create your first project to generate unique webhook endpoints."
            action={
              <Link to="/projects/new">
                <Button>Create Project</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid-3">
            {projects.slice(0, 3).map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>

      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.85rem',
          }}
        >
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Recent Events (Live)</h2>
          <Link to="/events" style={{ fontSize: '0.85rem', color: 'var(--accent)' }}>
            Inspect all events <ArrowRight size={14} style={{ verticalAlign: 'middle' }} />
          </Link>
        </div>

        {recentEvents.length === 0 ? (
          <EmptyState
            title="No webhook events yet"
            description="Send an HTTP request to any of your endpoint URLs to see events stream in real time."
          />
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Method</th>
                  <th>Endpoint</th>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Received</th>
                </tr>
              </thead>
              <tbody>
                {recentEvents.map((ev) => (
                  <tr
                    key={ev.id}
                    onClick={() => navigate(`/events/${ev.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {ev.httpMethod}
                      </span>
                    </td>
                    <td>{ev.endpoint?.name || ev.endpointId}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {ev.endpoint?.project?.name || '-'}
                    </td>
                    <td>
                      <StatusBadge status={ev.status} />
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(ev.receivedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
