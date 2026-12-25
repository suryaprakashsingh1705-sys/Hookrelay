import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { endpointApi, eventApi, projectApi, supportApi } from '../../services/api';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  to: string;
}

const STATIC_COMMANDS: SearchHit[] = [
  { id: 'nav-overview', title: 'Go to Overview', subtitle: 'Dashboard', to: '/dashboard' },
  { id: 'nav-projects', title: 'Go to Projects', subtitle: 'Manage projects', to: '/projects' },
  { id: 'nav-new-project', title: 'Create Project', subtitle: 'New webhook project', to: '/projects/new' },
  { id: 'nav-endpoints', title: 'Go to Endpoints', subtitle: 'Webhook endpoints', to: '/endpoints' },
  { id: 'nav-events', title: 'Go to Event Logs', subtitle: 'Inspect incoming webhooks', to: '/events' },
  { id: 'nav-analytics', title: 'Go to Analytics', subtitle: 'Metrics & CSV export', to: '/analytics' },
  { id: 'nav-playground', title: 'Open Developer Playground', subtitle: 'Send test webhook', to: '/playground' },
  { id: 'nav-status', title: 'Open System Status', subtitle: 'PostgreSQL, Redis & Queue health', to: '/status' },
  { id: 'nav-tickets', title: 'Open Support Tickets', subtitle: 'Help & ticket history', to: '/tickets' },
  { id: 'nav-profile', title: 'Open Profile', subtitle: 'Account details & avatar', to: '/profile' },
  { id: 'nav-settings', title: 'Open Settings', subtitle: 'Theme, Google link & workspace', to: '/settings' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const { activeWorkspace } = useAuth();
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) {
      setQuery('');
      setHits([]);
      return;
    }

    const q = query.trim();
    if (!q) {
      setHits(STATIC_COMMANDS);
      return;
    }

    const lower = q.toLowerCase();
    const matchedStatic = STATIC_COMMANDS.filter(
      (c) => c.title.toLowerCase().includes(lower) || c.subtitle.toLowerCase().includes(lower)
    );

    let cancelled = false;
    const timer = setTimeout(async () => {
      const dynamic: SearchHit[] = [];
      try {
        const [projRes, epRes, evRes, tickRes] = await Promise.all([
          projectApi.list({ workspaceId: activeWorkspace?.id, search: q, limit: 5 }),
          endpointApi.list({ workspaceId: activeWorkspace?.id }),
          eventApi.list({ workspaceId: activeWorkspace?.id, search: q, limit: 5 }),
          supportApi.listTickets(),
        ]);

        for (const p of projRes.data?.data ?? []) {
          dynamic.push({
            id: `p-${p.id}`,
            title: p.name,
            subtitle: `Project · ${p.category}`,
            to: `/projects/${p.id}`,
          });
        }
        for (const ep of (epRes.data?.data ?? []).filter((e: { name: string }) =>
          e.name.toLowerCase().includes(lower)
        ).slice(0, 4)) {
          dynamic.push({
            id: `ep-${ep.id}`,
            title: ep.name,
            subtitle: 'Endpoint',
            to: '/endpoints',
          });
        }
        for (const ev of evRes.data?.data ?? []) {
          dynamic.push({
            id: `ev-${ev.id}`,
            title: `Event ${ev.id.slice(0, 8)} (${ev.httpMethod})`,
            subtitle: `Status: ${ev.status}`,
            to: `/events/${ev.id}`,
          });
        }
        for (const t of (tickRes.data?.data ?? []).filter((tk: { subject: string }) =>
          tk.subject.toLowerCase().includes(lower)
        ).slice(0, 4)) {
          dynamic.push({
            id: `tk-${t.id}`,
            title: t.subject,
            subtitle: `Support Ticket · ${t.status}`,
            to: '/tickets',
          });
        }
      } catch {
        // non-fatal
      }

      if (!cancelled) {
        setHits([...dynamic, ...matchedStatic]);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, activeWorkspace]);

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 'var(--z-palette)' as unknown as number,
        background: 'rgba(2, 6, 23, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '12vh',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 'min(620px, 92vw)',
          background: 'var(--surface-primary)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-md)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            padding: '0.85rem 1rem',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <Search size={18} color="var(--text-muted)" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, endpoints, event IDs, tickets, or jump to page..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontSize: '0.95rem',
            }}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close command palette"
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ maxHeight: 360, overflowY: 'auto', padding: '0.5rem' }}>
          <button
            type="button"
            onClick={() => {
              toggleTheme();
              onClose();
            }}
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              padding: '0.6rem 0.75rem',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              background: 'transparent',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              textAlign: 'left',
              fontSize: '0.88rem',
            }}
          >
            <span>Toggle Light / Dark Theme</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Action</span>
          </button>

          {hits.map((hit) => (
            <button
              key={hit.id}
              type="button"
              onClick={() => {
                navigate(hit.to);
                onClose();
              }}
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.6rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '0.88rem',
              }}
            >
              <span>{hit.title}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                {hit.subtitle}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
