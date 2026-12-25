import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { ThemeMode, useTheme } from '../../context/ThemeContext';
import { userApi } from '../../services/api';

interface ThemeToggleProps {
  showSystemOption?: boolean;
  syncToServer?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  showSystemOption = false,
  syncToServer = false,
}) => {
  const { theme, themeMode, setThemeMode, toggleTheme } = useTheme();

  const handleSelect = (mode: ThemeMode) => {
    setThemeMode(mode);
    if (syncToServer && localStorage.getItem('hookrelay_token')) {
      userApi.updatePreferences({ theme: mode.toUpperCase() as 'LIGHT' | 'DARK' | 'SYSTEM' }).catch(() => {});
    }
  };

  if (showSystemOption) {
    return (
      <div
        role="group"
        aria-label="Theme preference"
        style={{
          display: 'inline-flex',
          background: 'var(--surface-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-md)',
          padding: '2px',
          gap: '2px',
        }}
      >
        {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => {
          const active = themeMode === mode;
          const Icon = mode === 'light' ? Sun : mode === 'dark' ? Moon : Monitor;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => handleSelect(mode)}
              title={`Theme: ${mode}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.6rem',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.78rem',
                fontWeight: 500,
                background: active ? 'var(--surface-primary)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                boxShadow: active ? 'var(--shadow-sm)' : 'none',
                textTransform: 'capitalize',
              }}
            >
              <Icon size={13} />
              <span>{mode}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={() => {
        const next = theme === 'dark' ? 'light' : 'dark';
        handleSelect(next);
      }}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
    >
      {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
};
