import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from '../context/ThemeContext';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { SceneFallback } from '../components/three/SceneFallback';

describe('Frontend: Theme & 3D Fallback Components', () => {
  it('switches between light, dark, and system themes and persists in localStorage', () => {
    render(
      <ThemeProvider>
        <ThemeToggle showSystemOption />
      </ThemeProvider>
    );

    const darkBtn = screen.getByTitle('Theme: dark');
    fireEvent.click(darkBtn);
    expect(localStorage.getItem('hookrelay_theme_mode')).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    const lightBtn = screen.getByTitle('Theme: light');
    fireEvent.click(lightBtn);
    expect(localStorage.getItem('hookrelay_theme_mode')).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('renders SceneFallback and allows selecting architecture nodes', () => {
    let selected = 'core';
    const { rerender } = render(
      <SceneFallback
        selectedId={selected}
        onSelect={(id) => {
          selected = id;
        }}
        reason="Test fallback"
      />
    );

    expect(screen.getByText('Test fallback')).toBeTruthy();
    fireEvent.click(screen.getByText('BullMQ Queue'));
    expect(selected).toBe('queue');

    rerender(
      <SceneFallback selectedId={selected} onSelect={() => {}} reason="Test fallback" />
    );
    expect(screen.getByText('Redis + BullMQ Job Queue')).toBeTruthy();
  });
});
