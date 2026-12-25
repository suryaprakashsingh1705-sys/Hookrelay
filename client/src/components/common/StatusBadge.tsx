import React from 'react';

interface StatusBadgeProps {
  status: string;
}

const STATUS_CLASS: Record<string, string> = {
  DELIVERED: 'badge-success',
  SUCCESS: 'badge-success',
  ACTIVE: 'badge-success',
  ACCEPTED: 'badge-success',
  FAILED: 'badge-danger',
  DECLINED: 'badge-danger',
  DISABLED: 'badge-danger',
  RETRYING: 'badge-warning',
  PENDING: 'badge-warning',
  EXPIRED: 'badge-warning',
  PROCESSING: 'badge-info',
  QUEUED: 'badge-info',
  RECEIVED: 'badge-neutral',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const cls = STATUS_CLASS[status.toUpperCase()] ?? 'badge-neutral';
  return <span className={`badge ${cls}`}>{status}</span>;
};
