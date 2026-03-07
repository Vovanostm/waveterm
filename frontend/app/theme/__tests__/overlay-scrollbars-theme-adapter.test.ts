// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { OverlayScrollbarsThemeAdapter } from '../adapters/overlay-scrollbars-theme-adapter';

describe('OverlayScrollbarsThemeAdapter', () => {
  let adapter: OverlayScrollbarsThemeAdapter;

  beforeEach(() => {
    document.body.innerHTML = '';
    adapter = new OverlayScrollbarsThemeAdapter();
  });

  afterEach(() => {
    adapter.destroy();
  });

  it('should have correct name', () => {
    expect(adapter.name).toBe('overlayScrollbars');
  });

  it('should apply light theme to cached instances', () => {
    const mockInstance = {
      options: vi.fn(),
    };

    const element = document.createElement('div');
    element.setAttribute('data-overlayscrollbars', '');
    (element as any).osInstance = () => mockInstance;
    document.body.appendChild(element);

    const newAdapter = new OverlayScrollbarsThemeAdapter();
    newAdapter.apply('light');

    expect(mockInstance.options).toHaveBeenCalledWith({
      scrollbars: { theme: 'os-theme-light' }
    });

    newAdapter.destroy();
  });

  it('should apply dark theme to cached instances', () => {
    const mockInstance = {
      options: vi.fn(),
    };

    const element = document.createElement('div');
    element.setAttribute('data-overlayscrollbars', '');
    (element as any).osInstance = () => mockInstance;
    document.body.appendChild(element);

    const newAdapter = new OverlayScrollbarsThemeAdapter();
    newAdapter.apply('dark');

    expect(mockInstance.options).toHaveBeenCalledWith({
      scrollbars: { theme: 'os-theme-dark' }
    });

    newAdapter.destroy();
  });

  it('should handle elements without osInstance gracefully', () => {
    const element = document.createElement('div');
    element.setAttribute('data-overlayscrollbars', '');
    document.body.appendChild(element);

    expect(() => {
      const newAdapter = new OverlayScrollbarsThemeAdapter();
      newAdapter.apply('dark');
      newAdapter.destroy();
    }).not.toThrow();
  });
});
