import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  FolderKanban,
  Grid,
  List,
  Plus,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { projectApi } from '../services/api';
import { ProjectCard } from '../components/dashboard/ProjectCard';
import { Button } from '../components/common/Button';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';
import type { Project } from '../types';

export const ProjectsPage: React.FC = () => {
  const { activeWorkspace } = useAuth();
  const { showToast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [recentProjects, setRecentProjects] = useState<Array<{ project: Project }>>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'ARCHIVED' | 'ALL'>('ACTIVE');
  const [category, setCategory] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadProjects = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const [res, recentRes] = await Promise.all([
        projectApi.list({
          workspaceId: activeWorkspace.id,
          status,
          category: category || undefined,
          search: search.trim() || undefined,
          favoritesOnly,
          page,
          limit: 12,
        }),
        projectApi.recent(activeWorkspace.id),
      ]);
      setProjects(res.data.data ?? []);
      setTotalPages(res.data.pagination?.totalPages ?? 1);
      setRecentProjects(recentRes.data.data ?? []);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, status, category, search, favoritesOnly, page]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const toggleFavorite = async (project: Project) => {
    try {
      if (project.isFavorite) {
        await projectApi.unfavorite(project.id);
      } else {
        await projectApi.favorite(project.id);
      }
      loadProjects();
    } catch {
      showToast('Failed to update favorite', 'error');
    }
  };

  const handleArchiveToggle = async (project: Project) => {
    try {
      if (project.status === 'ARCHIVED') {
        await projectApi.restore(project.id);
        showToast('Project restored', 'success');
      } else {
        await projectApi.archive(project.id);
        showToast('Project archived', 'info');
      }
      loadProjects();
    } catch {
      showToast('Failed to update project status (Admin/Owner required)', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Organize webhook endpoints by service or application</p>
        </div>
        <Link to="/projects/new">
          <Button>
            <Plus size={16} /> Create Project
          </Button>
        </Link>
      </div>

      {recentProjects.length > 0 && (
        <div style={{ marginBottom: '1.25rem' }}>
          <span className="form-label" style={{ display: 'block', marginBottom: '0.5rem' }}>
            Recently Viewed
          </span>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {recentProjects.map((r) => (
              <Link
                key={r.project.id}
                to={`/projects/${r.project.id}`}
                className="btn btn-secondary btn-sm"
              >
                {r.project.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div
        className="card"
        style={{
          marginBottom: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          alignItems: 'center',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: '0.75rem', top: '0.7rem', color: 'var(--text-muted)' }}
          />
          <input
            className="input-field"
            style={{ paddingLeft: '2.2rem' }}
            placeholder="Search projects..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          className="form-select"
          style={{ width: 'auto' }}
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Categories</option>
          <option value="PAYMENT">Payment</option>
          <option value="ECOMMERCE">E-commerce</option>
          <option value="AUTHENTICATION">Authentication</option>
          <option value="API_INTEGRATION">API Integration</option>
          <option value="SAAS">SaaS</option>
          <option value="AUTOMATION">Automation</option>
          <option value="OTHER">Other</option>
        </select>

        <select
          className="form-select"
          style={{ width: 'auto' }}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as 'ACTIVE' | 'ARCHIVED' | 'ALL');
            setPage(1);
          }}
        >
          <option value="ACTIVE">Active</option>
          <option value="ARCHIVED">Archived</option>
          <option value="ALL">All Statuses</option>
        </select>

        <Button
          type="button"
          variant={favoritesOnly ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => {
            setFavoritesOnly((prev) => !prev);
            setPage(1);
          }}
        >
          <Star size={14} /> Favorites
        </Button>

        <div style={{ display: 'flex', gap: '0.25rem' }}>
          <Button
            type="button"
            variant={viewMode === 'grid' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
          >
            <Grid size={15} />
          </Button>
          <Button
            type="button"
            variant={viewMode === 'list' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            aria-label="List view"
          >
            <List size={15} />
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} height={110} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban size={24} />}
          title="No matching projects"
          description="Create a project or adjust your search and filter criteria."
          action={
            <Link to="/projects/new">
              <Button>Create First Project</Button>
            </Link>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid-3">
          {projects.map((p) => (
            <div key={p.id} style={{ position: 'relative' }}>
              <ProjectCard project={p} />
              <div
                style={{
                  position: 'absolute',
                  top: '0.75rem',
                  right: '0.75rem',
                  display: 'flex',
                  gap: '0.25rem',
                }}
              >
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => toggleFavorite(p)}
                  title={p.isFavorite ? 'Remove favorite' : 'Favorite project'}
                >
                  <Star
                    size={15}
                    fill={p.isFavorite ? 'var(--warning)' : 'none'}
                    color={p.isFavorite ? 'var(--warning)' : 'var(--text-muted)'}
                  />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => handleArchiveToggle(p)}
                  title={p.status === 'ARCHIVED' ? 'Restore project' : 'Archive project'}
                >
                  {p.status === 'ARCHIVED' ? <RotateCcw size={14} /> : <Archive size={14} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Endpoints</th>
                  <th>Events</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/projects/${p.id}`} style={{ fontWeight: 600 }}>
                        {p.name}
                      </Link>
                    </td>
                    <td>{p.category}</td>
                    <td>
                      <span className={`badge ${p.status === 'ACTIVE' ? 'badge-success' : 'badge-warning'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>{p.endpointCount ?? 0}</td>
                    <td>{p.eventCount ?? 0}</td>
                    <td style={{ display: 'flex', gap: '0.35rem' }}>
                      <Button size="sm" variant="ghost" onClick={() => toggleFavorite(p)}>
                        <Star
                          size={14}
                          fill={p.isFavorite ? 'var(--warning)' : 'none'}
                          color={p.isFavorite ? 'var(--warning)' : 'currentColor'}
                        />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleArchiveToggle(p)}>
                        {p.status === 'ARCHIVED' ? <RotateCcw size={14} /> : <Archive size={14} />}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.25rem' }}>
          <Button
            size="sm"
            variant="secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span style={{ alignSelf: 'center', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Page {page} of {totalPages}
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};
