import React from 'react';

interface AnalyticsCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  accentColor?: string;
}

export const AnalyticsCard: React.FC<AnalyticsCardProps> = ({
  label,
  value,
  sublabel,
  icon,
  accentColor = 'var(--accent)',
}) => {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          {label}
        </span>
        {icon && <span style={{ color: accentColor }}>{icon}</span>}
      </div>
      <div style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.02em' }}>{value}</div>
      {sublabel && (
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{sublabel}</span>
      )}
    </div>
  );
};
