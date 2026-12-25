import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { Activity, CheckCircle2, XCircle, Clock, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { analyticsApi } from '../services/api';
import { AnalyticsCard } from '../components/dashboard/AnalyticsCard';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { Button } from '../components/common/Button';
import type { AnalyticsData } from '../types';

export const AnalyticsPage: React.FC = () => {
  const { activeWorkspace } = useAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    if (!activeWorkspace) return;
    setLoading(true);
    analyticsApi
      .get({
        workspaceId: activeWorkspace.id,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      })
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, [activeWorkspace, startDate, endDate]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">
            PostgreSQL-aggregated delivery metrics and throughput trends
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const d = new Date();
              const end = d.toISOString().slice(0, 10);
              d.setDate(d.getDate() - 7);
              setStartDate(d.toISOString().slice(0, 10));
              setEndDate(end);
            }}
          >
            Last 7d
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const d = new Date();
              const end = d.toISOString().slice(0, 10);
              d.setDate(d.getDate() - 30);
              setStartDate(d.toISOString().slice(0, 10));
              setEndDate(end);
            }}
          >
            Last 30d
          </Button>
          <input
            type="date"
            className="form-input"
            style={{ width: 'auto' }}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
          />
          <span style={{ color: 'var(--text-muted)' }}>to</span>
          <input
            type="date"
            className="form-input"
            style={{ width: 'auto' }}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              if (!activeWorkspace) return;
              const res = await analyticsApi.exportCsv({
                workspaceId: activeWorkspace.id,
                startDate: startDate || undefined,
                endDate: endDate || undefined,
              });
              const url = URL.createObjectURL(res.data as Blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'hookrelay-events.csv';
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            <Download size={14} /> Export CSV
          </Button>
        </div>
      </div>

      {loading || !data ? (
        <LoadingSkeleton rows={4} height={80} />
      ) : (
        <>
          <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
            <AnalyticsCard
              label="Total Events"
              value={data.summary.totalEvents}
              icon={<Activity size={18} />}
            />
            <AnalyticsCard
              label="Success Rate"
              value={`${data.summary.successRate}%`}
              sublabel={`${data.summary.deliveredCount} delivered`}
              icon={<CheckCircle2 size={18} />}
              accentColor="var(--success)"
            />
            <AnalyticsCard
              label="Failed Deliveries"
              value={data.summary.failedCount}
              sublabel={`${data.summary.pendingCount} pending`}
              icon={<XCircle size={18} />}
              accentColor="var(--danger)"
            />
            <AnalyticsCard
              label="Avg Delivery Latency"
              value={`${data.summary.avgDeliveryTimeMs} ms`}
              icon={<Clock size={18} />}
              accentColor="var(--info)"
            />
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>
                Events Over Time
              </h3>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <AreaChart data={data.eventsOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} />
                    <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 8,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="delivered"
                      stroke="#10b981"
                      fill="rgba(16, 185, 129, 0.2)"
                      name="Delivered"
                    />
                    <Area
                      type="monotone"
                      dataKey="failed"
                      stroke="#ef4444"
                      fill="rgba(239, 68, 68, 0.2)"
                      name="Failed"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>
                Events by Project
              </h3>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={data.projectDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} />
                    <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 8,
                      }}
                    />
                    <Bar dataKey="events" fill="#6366f1" radius={[6, 6, 0, 0]} name="Events" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
