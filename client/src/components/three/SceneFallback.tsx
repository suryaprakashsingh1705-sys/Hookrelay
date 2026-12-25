import React from 'react';
import { ArrowRight, Cpu, Database, Layers, Send, Webhook } from 'lucide-react';

export interface ArchitectureNodeInfo {
  id: string;
  label: string;
  title: string;
  description: string;
}

export const ARCHITECTURE_NODES: ArchitectureNodeInfo[] = [
  {
    id: 'receiver',
    label: 'Webhook Receiver',
    title: 'Webhook Receiver (/hooks/:token)',
    description:
      'Accepts incoming HTTP requests, validates endpoint tokens, enforces payload limits, and redacts sensitive headers.',
  },
  {
    id: 'core',
    label: 'HookRelay Core',
    title: 'PostgreSQL + Transactional Outbox',
    description:
      'Atomically persists each WebhookEvent alongside an OutboxJob inside a single PostgreSQL transaction.',
  },
  {
    id: 'queue',
    label: 'BullMQ Queue',
    title: 'Redis + BullMQ Job Queue',
    description:
      'Publishes outbox jobs into Redis-backed BullMQ queues with idempotent scheduling and exponential backoff.',
  },
  {
    id: 'worker',
    label: 'Delivery Worker',
    title: 'Asynchronous Delivery Worker',
    description:
      'Processes delivery jobs concurrently, enforces SSRF protections and timeouts, and records every DeliveryAttempt.',
  },
  {
    id: 'destination',
    label: 'Destination App',
    title: 'Destination Application',
    description:
      'Receives the forwarded webhook with HookRelay metadata headers and responds with HTTP status.',
  },
];

interface SceneFallbackProps {
  selectedId: string;
  onSelect: (id: string) => void;
  reason?: string;
}

export const SceneFallback: React.FC<SceneFallbackProps> = ({
  selectedId,
  onSelect,
  reason,
}) => {
  const icons: Record<string, React.ReactNode> = {
    receiver: <Webhook size={18} />,
    core: <Database size={18} />,
    queue: <Layers size={18} />,
    worker: <Cpu size={18} />,
    destination: <Send size={18} />,
  };

  const selected = ARCHITECTURE_NODES.find((n) => n.id === selectedId) ?? ARCHITECTURE_NODES[1];

  return (
    <div className="hr-scene-fallback">
      <div className="hr-fallback-pipeline">
        {ARCHITECTURE_NODES.map((node, idx) => (
          <React.Fragment key={node.id}>
            <button
              type="button"
              onClick={() => onSelect(node.id)}
              className={`hr-fallback-node ${selectedId === node.id ? 'active' : ''}`}
            >
              <span className="hr-fallback-icon">{icons[node.id]}</span>
              <span>{node.label}</span>
            </button>
            {idx < ARCHITECTURE_NODES.length - 1 && (
              <ArrowRight size={16} className="hr-fallback-arrow" />
            )}
          </React.Fragment>
        ))}
      </div>
      <div className="hr-scene-info-card">
        <strong>{selected.title}</strong>
        <p>{selected.description}</p>
        {reason && <span className="hr-scene-reason">{reason}</span>}
      </div>
    </div>
  );
};
