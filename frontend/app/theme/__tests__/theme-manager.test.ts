// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ThemeManager } from '../core/theme-manager';
import { ThemeRegistry } from '../core/theme-registry';
import { ThemeApplier } from '../core/theme-applier';
import { ThemeAdapterRegistry } from '../core/theme-adapter-registry';
import { IThemeState } from '../types/theme-state';
import { IThemeDefinition } from '../types/theme';

describe('ThemeManager', () => {
  let manager: ThemeManager;
  let mockRegistry: ThemeRegistry;
  let mockApplier: ThemeApplier;
  let mockAdapterRegistry: ThemeAdapterRegistry;
  let mockState: IThemeState;
  let mockLightTheme: IThemeDefinition;
  let mockDarkTheme: IThemeDefinition;

  beforeEach(() => {
    mockLightTheme = {
      id: 'light',
      name: 'Light',
      tokens: new Map([['bg-primary', '#FFFFFF']]),
    };

    mockDarkTheme = {
      id: 'dark',
      name: 'Dark',
      tokens: new Map([['bg-primary', '#1E1E1E']]),
    };

    mockRegistry = new ThemeRegistry();
    mockRegistry.register(mockLightTheme);
    mockRegistry.register(mockDarkTheme);

    mockApplier = {
      apply: vi.fn(),
    } as any;

    mockAdapterRegistry = {
      applyAll: vi.fn(),
      destroy: vi.fn(),
    } as any;

    mockState = {
      getMode: vi.fn(() => 'light' as const),
      setMode: vi.fn(),
      getEffectiveThemeId: vi.fn(() => 'light'),
      subscribe: vi.fn(() => vi.fn()),
    };

    manager = new ThemeManager(
      mockRegistry,
      mockApplier,
      mockAdapterRegistry,
      mockState
    );
  });

  it('should apply current theme on initialize', () => {
    manager.initialize();

    expect(mockApplier.apply).toHaveBeenCalledWith(mockLightTheme);
  });

  it('should sync adapters on initialize', () => {
    manager.initialize();
    
    expect(mockAdapterRegistry.applyAll).toHaveBeenCalledWith('light');
  });

  it('should subscribe to state changes', () => {
    manager.initialize();
    
    expect(mockState.subscribe).toHaveBeenCalled();
  });

  it('should apply theme when mode changes', () => {
    let listener: (themeId: string) => void = () => {};
    
    (mockState.subscribe as any).mockImplementation((cb: any) => {
      listener = cb;
      return vi.fn();
    });

    manager.initialize();
    listener('dark');
    
    expect(mockApplier.apply).toHaveBeenCalledTimes(2);
  });

  it('should cleanup on destroy', () => {
    manager.initialize();
    manager.destroy();
    
    expect(mockAdapterRegistry.destroy).toHaveBeenCalled();
  });
});
