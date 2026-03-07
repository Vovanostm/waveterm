// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createThemeManager } from '../../theme-factory';

describe('Theme Switching Integration', () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  it('should switch from light to dark theme', () => {
    const manager = createThemeManager();
    manager.initialize();

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    manager.setMode('dark');

    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(
      document.documentElement.style.getPropertyValue('--bg-primary')
    ).toBe('#1E1E1E');

    manager.destroy();
  });

  it('should handle system theme mode', () => {
    const manager = createThemeManager();
    manager.initialize();

    manager.setMode('system');

    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const expectedTheme = isDark ? 'dark' : 'light';

    expect(document.documentElement.getAttribute('data-theme')).toBe(expectedTheme);

    manager.destroy();
  });
});

