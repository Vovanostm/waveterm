// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createStore } from 'jotai';
import { JotaiThemeState, effectiveThemeIdAtom } from '../../state/jotai-theme-state';

describe('System Theme Preference', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    localStorage.clear();
    originalMatchMedia = window.matchMedia;
  });

  afterEach(() => {
    localStorage.clear();
    window.matchMedia = originalMatchMedia;
  });

  it('should resolve system mode to dark when OS prefers dark', () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const store = createStore();
    const themeState = new JotaiThemeState(store);

    themeState.setMode('system');

    expect(themeState.getEffectiveThemeId()).toBe('dark');
  });

  it('should resolve system mode to light when OS prefers light', () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-color-scheme: light)' || !query.includes('dark'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const store = createStore();
    const themeState = new JotaiThemeState(store);

    themeState.setMode('system');

    expect(themeState.getEffectiveThemeId()).toBe('light');
  });

  it('should return explicit theme when not in system mode', () => {
    const store = createStore();
    const themeState = new JotaiThemeState(store);

    themeState.setMode('dark');
    expect(themeState.getEffectiveThemeId()).toBe('dark');

    themeState.setMode('light');
    expect(themeState.getEffectiveThemeId()).toBe('light');
  });

  it('should compute effective theme reactively', () => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const store1 = createStore();
    const themeState1 = new JotaiThemeState(store1);

    themeState1.setMode('system');
    expect(store1.get(effectiveThemeIdAtom)).toBe('dark');

    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query !== '(prefers-color-scheme: dark)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const store2 = createStore();
    const themeState2 = new JotaiThemeState(store2);
    themeState2.setMode('system');

    expect(store2.get(effectiveThemeIdAtom)).toBe('light');
  });
});
