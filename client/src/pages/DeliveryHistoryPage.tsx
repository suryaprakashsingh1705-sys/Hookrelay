import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { eventApi } from '../services/api';
import { StatusBadge } from '../components/common/StatusBadge';
import { Button } from '../components/common/Button';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';
import { Pagination } from '../components/common/Pagination';
import type { WebhookEvent } from '../types';

export const DeliveryHistoryPage: React.FC = () => {
  const { activeWorkspace } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const load = async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const res = await eventApi.list({
        workspaceId: activeWorkspace.id,
        page,
        limit: 15,
      });
      setEvents(res.data.data.items);
      setTotalPages(res.data.data.pagination.totalPages);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkspace, page]);

  const handleQuickReplay = async (e: React.MouseEvent, eventId: string) => {
    e.stopPropagation();
    try {
      await eventApi.replay(eventId);
      showToast('Replay job queued!', 'success');
      load();
    } catch {
      showToast('Failed to queue replay', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Delivery History</h1>
          <p className="page-subtitle">
            Track latest delivery outcomes, response codes, and latency across endpoints
          </p>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<History size={24} />}
          title="No delivery history yet"
          description="Incoming webhooks and their delivery attempts will appear here."
        />
      ) : (
        <>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Endpoint</th>
                  <th>Event Status</th>
                  <th>Attempts</th>
                  <th>Last Code</th>
                  <th>Latency</th>
                  <th>Last Attempt</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => {
                  const last = ev.deliveryAttempts?.[0];
                  return (
                    <tr
                      key={ev.id}
                      onClick={() => navigate(`/events/${ev.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ fontWeight: 600 }}>{ev.endpoint?.name}</td>
                      <td>
                        <StatusBadge status={ev.status} />
                      </td>
                      <td>{ev._count?.deliveryAttempts ?? 0}</td>
                      <td className="mono">{last?.responseCode ?? '-'}</td>
                      <td>{typeof last?.durationMs === 'number' ? `${last.durationMs} ms` : '-'}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                        {last ? new Date(last.startedAt).toLocaleString() : 'Not attempted'}
                      </td>
                      <td>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={(e) => handleQuickReplay(e, ev.id)}
                        >
                          <RotateCcw size={13} /> Replay
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};
