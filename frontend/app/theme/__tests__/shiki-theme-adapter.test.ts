// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ShikiThemeAdapter } from '../adapters/shiki-theme-adapter';

describe('ShikiThemeAdapter', () => {
  let adapter: ShikiThemeAdapter;
  let dispatchEventSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    adapter = new ShikiThemeAdapter();
    dispatchEventSpy = vi.spyOn(window, 'dispatchEvent');
  });

  afterEach(() => {
    dispatchEventSpy.mockRestore();
  });

  it('should have correct name', () => {
    expect(adapter.name).toBe('shiki');
  });

  it('should apply light theme', () => {
    adapter.apply('light');

    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'wave:theme:shiki',
        detail: expect.objectContaining({
          theme: 'github-light'
        })
      })
    );
  });

  it('should apply dark theme', () => {
    adapter.apply('dark');

    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'wave:theme:shiki',
        detail: expect.objectContaining({
          theme: 'github-dark-high-contrast'
        })
      })
    );
  });
});
