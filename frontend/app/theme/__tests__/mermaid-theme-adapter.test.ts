// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MermaidThemeAdapter } from '../adapters/mermaid-theme-adapter';

describe('MermaidThemeAdapter', () => {
  let adapter: MermaidThemeAdapter;
  let dispatchEventSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    adapter = new MermaidThemeAdapter();
    dispatchEventSpy = vi.spyOn(window, 'dispatchEvent');
  });

  afterEach(() => {
    dispatchEventSpy.mockRestore();
  });

  it('should have correct name', () => {
    expect(adapter.name).toBe('mermaid');
  });

  it('should apply light theme', () => {
    adapter.apply('light');

    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'wave:theme:mermaid',
        detail: expect.objectContaining({
          theme: 'default'
        })
      })
    );
  });

  it('should apply dark theme', () => {
    adapter.apply('dark');

    expect(dispatchEventSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'wave:theme:mermaid',
        detail: expect.objectContaining({
          theme: 'dark'
        })
      })
    );
  });
});
