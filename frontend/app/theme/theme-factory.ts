// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { globalStore } from '@/app/store/jotaiStore';
import { ThemeManager } from './core/theme-manager';
import { ThemeRegistry } from './core/theme-registry';
import { ThemeApplier } from './core/theme-applier';
import { ThemeAdapterRegistry } from './core/theme-adapter-registry';
import { JotaiThemeState } from './state/jotai-theme-state';
import { MonacoThemeAdapter } from './adapters/monaco-theme-adapter';
import { OverlayScrollbarsThemeAdapter } from './adapters/overlay-scrollbars-theme-adapter';
import { ShikiThemeAdapter } from './adapters/shiki-theme-adapter';
import { MermaidThemeAdapter } from './adapters/mermaid-theme-adapter';
import { lightTheme } from './themes/light-theme';
import { darkTheme } from './themes/dark-theme';

export function createThemeManager(): ThemeManager {
  console.log('[ThemeFactory] Creating theme manager with globalStore:', globalStore);
  
  const themeRegistry = new ThemeRegistry();
  themeRegistry.register(lightTheme);
  themeRegistry.register(darkTheme);
  console.log('[ThemeFactory] Themes registered:', lightTheme.id, darkTheme.id);

  const applier = new ThemeApplier();
  console.log('[ThemeFactory] Theme applier created');

  const adapterRegistry = new ThemeAdapterRegistry();
  adapterRegistry.register(new MonacoThemeAdapter());
  adapterRegistry.register(new OverlayScrollbarsThemeAdapter());
  adapterRegistry.register(new ShikiThemeAdapter());
  adapterRegistry.register(new MermaidThemeAdapter());
  console.log('[ThemeFactory] Theme adapters registered: 4 adapters');

  const state = new JotaiThemeState(globalStore);
  console.log('[ThemeFactory] Jotai theme state created');

  const manager = new ThemeManager(themeRegistry, applier, adapterRegistry, state);
  console.log('[ThemeFactory] Theme manager created successfully');
  
  return manager;
}
