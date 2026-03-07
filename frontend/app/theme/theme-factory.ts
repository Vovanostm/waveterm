// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { globalStore } from '@/app/store/jotaiStore';
import { createLogger } from '@/util/logger-factory';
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

const log = createLogger('Theme:Factory');

export function createThemeManager(): ThemeManager {
  log.debug('Creating theme manager', { hasGlobalStore: !!globalStore });
  
  const themeRegistry = new ThemeRegistry();
  themeRegistry.register(lightTheme);
  themeRegistry.register(darkTheme);
  log.debug('Themes registered', { themes: [lightTheme.id, darkTheme.id] });

  const applier = new ThemeApplier();
  log.debug('Theme applier created');

  const adapterRegistry = new ThemeAdapterRegistry();
  adapterRegistry.register(new MonacoThemeAdapter());
  adapterRegistry.register(new OverlayScrollbarsThemeAdapter());
  adapterRegistry.register(new ShikiThemeAdapter());
  adapterRegistry.register(new MermaidThemeAdapter());
  log.debug('Theme adapters registered', { count: 4 });

  const state = new JotaiThemeState(globalStore);
  log.debug('Jotai theme state created');

  const manager = new ThemeManager(themeRegistry, applier, adapterRegistry, state);
  log.info('Theme manager created successfully');
  
  return manager;
}
