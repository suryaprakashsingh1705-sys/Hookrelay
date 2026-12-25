import React from 'react';

interface HookRelayLogoProps {
  compact?: boolean;
  size?: number;
  className?: string;
}

export const HookRelayLogo: React.FC<HookRelayLogoProps> = ({
  compact = false,
  size = 30,
  className = '',
}) => {
  return (
    <span
      className={`hr-logo ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.625rem',
        fontWeight: 700,
        letterSpacing: '-0.025em',
        color: 'var(--text-primary)',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hr_brand_grad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="55%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#hr_brand_grad)" />
        <circle cx="14.5" cy="14.5" r="2.5" fill="#ffffff" />
        <circle cx="25.5" cy="14.5" r="2.5" fill="#ffffff" />
        <circle cx="20" cy="25.5" r="2.5" fill="#ffffff" />
        <path
          d="M16.5 16L20 23.5L23.5 16"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17 14.5H23"
          stroke="#e0e7ff"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray="2 2"
        />
      </svg>
      {!compact && <span style={{ fontSize: '1.125rem' }}>HookRelay</span>}
    </span>
  );
};
