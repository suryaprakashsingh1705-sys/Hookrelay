import React from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, Webhook, Activity, ArrowRight } from 'lucide-react';
import type { Project } from '../../types';

interface ProjectCardProps {
  project: Project;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  return (
    <Link
      to={`/projects/${project.id}`}
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.85rem',
        transition: 'border-color 0.15s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FolderKanban size={18} />
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>{project.name}</h3>
            {project.workspace && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {project.workspace.name}
              </span>
            )}
          </div>
        </div>
        <ArrowRight size={16} color="var(--text-muted)" />
      </div>

      <p
        style={{
          fontSize: '0.85rem',
          color: 'var(--text-secondary)',
          minHeight: '2.4em',
        }}
      >
        {project.description || 'No description provided.'}
      </p>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          paddingTop: '0.75rem',
          borderTop: '1px solid var(--border-color)',
          fontSize: '0.8rem',
          color: 'var(--text-secondary)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <Webhook size={14} /> {project.endpointCount ?? 0} endpoints
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <Activity size={14} /> {project.eventCount ?? 0} events
        </span>
      </div>
    </Link>
  );
};
