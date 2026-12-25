import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, RefreshCw, Search, RotateCcw, BookmarkPlus, Trash2, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { analyticsApi, endpointApi, eventApi, projectApi, savedFilterApi } from '../services/api';
import { useSocket } from '../hooks/useSocket';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';
import type { Endpoint, Project, SavedFilter, WebhookEvent } from '../types';

export const EventLogsPage: React.FC = () => {
  const { activeWorkspace } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>([]);
  const [filterName, setFilterName] = useState('');
  const [loading, setLoading] = useState(true);

  const [projectId, setProjectId] = useState('');
  const [endpointId, setEndpointId] = useState('');
  const [status, setStatus] = useState('');
  const [httpMethod, setHttpMethod] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchEvents = useCallback(async () => {
    if (!activeWorkspace) return;
    try {
      const res = await eventApi.list({
        workspaceId: activeWorkspace.id,
        projectId: projectId || undefined,
        endpointId: endpointId || undefined,
        status: status || undefined,
        httpMethod: httpMethod || undefined,
        search: search || undefined,
        page,
        limit: 15,
      });
      setEvents(res.data.data.items);
      setTotalPages(res.data.data.pagination.totalPages);
      setTotal(res.data.data.pagination.total);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, projectId, endpointId, status, httpMethod, search, page]);

  useEffect(() => {
    if (!activeWorkspace) return;
    Promise.all([
      projectApi.list(activeWorkspace.id),
      endpointApi.list({ workspaceId: activeWorkspace.id }),
      savedFilterApi.list(activeWorkspace.id),
    ]).then(([pRes, epRes, sfRes]) => {
      setProjects(pRes.data.data);
      setEndpoints(epRes.data.data);
      setSavedFilters(sfRes.data.data ?? []);
    });
  }, [activeWorkspace]);

  useEffect(() => {
    setLoading(true);
    fetchEvents();
  }, [fetchEvents]);

  useSocket({
    onEventReceived: () => fetchEvents(),
    onEventUpdated: () => fetchEvents(),
  });

  const resetFilters = () => {
    setProjectId('');
    setEndpointId('');
    setStatus('');
    setHttpMethod('');
    setSearch('');
    setPage(1);
  };

  const handleSaveFilter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !filterName.trim()) return;
    try {
      const res = await savedFilterApi.create({
        workspaceId: activeWorkspace.id,
        name: filterName.trim(),
        filterConfig: { projectId, endpointId, status, httpMethod, search },
      });
      setSavedFilters((prev) => [res.data.data, ...prev]);
      setFilterName('');
      showToast('Filter saved', 'success');
    } catch {
      showToast('Failed to save filter', 'error');
    }
  };

  const applySavedFilter = (sf: SavedFilter) => {
    const cfg = sf.filterConfig || {};
    setProjectId(cfg.projectId || '');
    setEndpointId(cfg.endpointId || '');
    setStatus(cfg.status || '');
    setHttpMethod(cfg.httpMethod || '');
    setSearch(cfg.search || '');
    setPage(1);
  };

  const deleteSavedFilter = async (id: string) => {
    await savedFilterApi.delete(id);
    setSavedFilters((prev) => prev.filter((f) => f.id !== id));
    showToast('Saved filter deleted', 'info');
  };

  const handleExportCsv = async () => {
    if (!activeWorkspace) return;
    const res = await analyticsApi.exportCsv({
      workspaceId: activeWorkspace.id,
      projectId: projectId || undefined,
    });
    const url = URL.createObjectURL(res.data as Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hookrelay-events.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Event Logs</h1>
          <p className="page-subtitle">
            Filter, inspect, and replay incoming webhook events in real time
          </p>
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV
          </Button>
          <Button variant="secondary" onClick={resetFilters}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
          <Button variant="secondary" onClick={fetchEvents}>
            <RefreshCw size={15} /> Refresh
          </Button>
        </div>
      </div>

      <div className="card events-filter-card">
        <div className="grid-4">
          <div className="form-group form-group-compact">
            <label className="form-label">Search</label>
            <div className="search-input-wrap">
              <input
                className="form-input"
                placeholder="Endpoint or project..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              <Search size={15} className="search-input-icon" />
            </div>
          </div>

          <div className="form-group form-group-compact">
            <label className="form-label">Project</label>
            <select
              className="form-select"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group form-group-compact">
            <label className="form-label">Endpoint</label>
            <select
              className="form-select"
              value={endpointId}
              onChange={(e) => {
                setEndpointId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Endpoints</option>
              {endpoints.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  {ep.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid-2 gap-2">
            <div className="form-group form-group-compact">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All</option>
                <option value="RECEIVED">RECEIVED</option>
                <option value="QUEUED">QUEUED</option>
                <option value="PROCESSING">PROCESSING</option>
                <option value="DELIVERED">DELIVERED</option>
                <option value="RETRYING">RETRYING</option>
                <option value="FAILED">FAILED</option>
              </select>
            </div>
            <div className="form-group form-group-compact">
              <label className="form-label">Method</label>
              <select
                className="form-select"
                value={httpMethod}
                onChange={(e) => {
                  setHttpMethod(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="GET">GET</option>
                <option value="DELETE">DELETE</option>
              </select>
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: '0.85rem',
            paddingTop: '0.85rem',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.6rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Saved Filters:</span>
            {savedFilters.length === 0 && (
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>None yet</span>
            )}
            {savedFilters.map((sf) => (
              <span
                key={sf.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  background: 'var(--surface-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '999px',
                  padding: '0.15rem 0.55rem',
                  fontSize: '0.78rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => applySavedFilter(sf)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    fontWeight: 500,
                  }}
                >
                  {sf.name}
                </button>
                <button
                  type="button"
                  onClick={() => deleteSavedFilter(sf.id)}
                  aria-label={`Delete ${sf.name}`}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </span>
            ))}
          </div>

          <form onSubmit={handleSaveFilter} style={{ display: 'flex', gap: '0.4rem' }}>
            <input
              className="form-input"
              style={{ width: 170, padding: '0.3rem 0.6rem', fontSize: '0.82rem' }}
              placeholder="Save current filter as..."
              value={filterName}
              onChange={(e) => setFilterName(e.target.value)}
            />
            <Button type="submit" size="sm" variant="secondary" disabled={!filterName.trim()}>
              <BookmarkPlus size={14} /> Save
            </Button>
          </form>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<Activity size={24} />}
          title="No matching webhook events"
          description="Try adjusting your filters or send a test webhook to one of your endpoints."
        />
      ) : (
        <>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event ID</th>
                  <th>Method</th>
                  <th>Endpoint</th>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Attempts</th>
                  <th>Received</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr
                    key={ev.id}
                    onClick={() => navigate(`/events/${ev.id}`)}
                    className="table-row-clickable"
                  >
                    <td className="mono events-id-cell">{ev.id.slice(0, 8)}...</td>
                    <td>
                      <span className="mono events-method-cell">{ev.httpMethod}</span>
                    </td>
                    <td>{ev.endpoint?.name}</td>
                    <td className="text-secondary">{ev.endpoint?.project?.name}</td>
                    <td>
                      <StatusBadge status={ev.status} />
                    </td>
                    <td>{ev._count?.deliveryAttempts ?? 0}</td>
                    <td className="text-secondary">
                      {new Date(ev.receivedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
};
