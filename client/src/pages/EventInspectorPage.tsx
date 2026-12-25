import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { eventApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useSocket } from '../hooks/useSocket';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/StatusBadge';
import { JSONViewer } from '../components/common/JSONViewer';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import type { WebhookEvent } from '../types';

export const EventInspectorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [event, setEvent] = useState<WebhookEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [replaying, setReplaying] = useState(false);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    try {
      const res = await eventApi.get(id);
      setEvent(res.data.data);
    } catch {
      showToast('Failed to load event details', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  useSocket({
    onEventUpdated: (payload: unknown) => {
      const p = payload as { eventId?: string };
      if (p?.eventId === id) {
        loadEvent();
      }
    },
  });

  const handleReplay = async () => {
    if (!id) return;
    setReplaying(true);
    try {
      await eventApi.replay(id);
      showToast('Event queued for manual replay!', 'success');
      loadEvent();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Replay failed';
      showToast(msg, 'error');
    } finally {
      setReplaying(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (!event) return null;

  const attempts = event.deliveryAttempts ?? [];
  const lastAttempt = attempts[attempts.length - 1];

  return (
    <div>
      <Link to="/events" className="back-link">
        <ArrowLeft size={14} /> Back to Event Logs
      </Link>

      <div className="page-header">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="page-title">Event Inspector</h1>
            <StatusBadge status={event.status} />
          </div>
          <p className="page-subtitle mono">ID: {event.id}</p>
        </div>
        <Button onClick={handleReplay} loading={replaying}>
          <RotateCcw size={16} /> Replay Event
        </Button>
      </div>

      <div className="grid-4 mb-6">
        <div className="card">
          <span className="form-label">HTTP Method</span>
          <div className="inspector-stat-value mono">{event.httpMethod}</div>
        </div>
        <div className="card">
          <span className="form-label">Endpoint</span>
          <div className="inspector-stat-value">{event.endpoint?.name}</div>
          <div className="inspector-stat-sub mono">{event.endpoint?.destinationUrl}</div>
        </div>
        <div className="card">
          <span className="form-label">Received At</span>
          <div className="inspector-stat-value">
            {new Date(event.receivedAt).toLocaleString()}
          </div>
        </div>
        <div className="card">
          <span className="form-label">Latest Response</span>
          <div className="inspector-stat-value">
            {lastAttempt?.responseCode ? `HTTP ${lastAttempt.responseCode}` : 'Pending'}
            {typeof lastAttempt?.durationMs === 'number' ? ` (${lastAttempt.durationMs}ms)` : ''}
          </div>
        </div>
      </div>

      <div className="grid-2 mb-6">
        <JSONViewer title="Request Body (JSONB)" data={event.requestBody} />
        <div className="inspector-meta-stack">
          <JSONViewer title="Query Parameters" data={event.queryParams} />
          <JSONViewer title="Request Metadata & Headers" data={event.requestMetadata} />
        </div>
      </div>

      <div>
        <h2 className="section-title">Delivery Attempts ({attempts.length})</h2>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Attempt #</th>
                <th>Status</th>
                <th>Response Code</th>
                <th>Duration</th>
                <th>Started At</th>
                <th>Failure Reason / Details</th>
              </tr>
            </thead>
            <tbody>
              {attempts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-empty-cell">
                    No delivery attempts recorded yet. Ensure the background worker is running.
                  </td>
                </tr>
              ) : (
                attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="events-method-cell">Attempt {a.attemptNumber}</td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="mono">{a.responseCode ?? '-'}</td>
                    <td>{typeof a.durationMs === 'number' ? `${a.durationMs} ms` : '-'}</td>
                    <td className="text-secondary">
                      {new Date(a.startedAt).toLocaleString()}
                    </td>
                    <td className="text-secondary">
                      {a.failureReason || 'Delivered cleanly'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
