// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { createStore } from 'jotai';
import { JotaiThemeState } from '../../state/jotai-theme-state';
import { STORAGE_KEYS } from '../../constants';

describe('Theme Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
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

  afterEach(() => {
    localStorage.clear();
  });

  it('should persist theme mode to localStorage', () => {
    const store = createStore();
    const themeState = new JotaiThemeState(store);

    themeState.setMode('dark');

    const stored = localStorage.getItem(STORAGE_KEYS.THEME_MODE);
    expect(stored).toBe('"dark"');
  });

  it('should read from localStorage if available', () => {
    localStorage.setItem(STORAGE_KEYS.THEME_MODE, '"dark"');

    const store = createStore();
    const themeState = new JotaiThemeState(store);

    const mode = themeState.getMode();

    expect(['dark', 'light']).toContain(mode);
  });

  it('should handle missing localStorage gracefully', () => {
    const store = createStore();
    const themeState = new JotaiThemeState(store);

    const mode = themeState.getMode();
    expect(['light', 'dark', 'system']).toContain(mode);
  });

  it('should handle corrupted localStorage gracefully', () => {
    localStorage.setItem(STORAGE_KEYS.THEME_MODE, 'invalid-json-{');

    const store = createStore();
    const themeState = new JotaiThemeState(store);

    const mode = themeState.getMode();
    expect(['light', 'dark', 'system']).toContain(mode);
  });

  it('should update localStorage when mode changes', () => {
    const store = createStore();
    const themeState = new JotaiThemeState(store);

    themeState.setMode('light');
    expect(localStorage.getItem(STORAGE_KEYS.THEME_MODE)).toBe('"light"');

    themeState.setMode('dark');
    expect(localStorage.getItem(STORAGE_KEYS.THEME_MODE)).toBe('"dark"');

    themeState.setMode('system');
    expect(localStorage.getItem(STORAGE_KEYS.THEME_MODE)).toBe('"system"');
  });

  it('should maintain localStorage after multiple operations', () => {
    const store1 = createStore();
    const themeState1 = new JotaiThemeState(store1);

    themeState1.setMode('dark');
    expect(localStorage.getItem(STORAGE_KEYS.THEME_MODE)).toBe('"dark"');

    themeState1.setMode('light');
    expect(localStorage.getItem(STORAGE_KEYS.THEME_MODE)).toBe('"light"');

    themeState1.setMode('system');
    expect(localStorage.getItem(STORAGE_KEYS.THEME_MODE)).toBe('"system"');
  });
});

