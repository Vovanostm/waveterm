// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useEffect } from 'react';
import { createThemeManager } from '../theme-factory';
import { isDev } from '@/util/isdev';

let themeManager: ReturnType<typeof createThemeManager> | null = null;

export function getThemeManager() {
  if (!themeManager) {
    console.log('[ThemeInitializer] Creating theme manager');
    themeManager = createThemeManager();
  }
  return themeManager;
}

export function ThemeInitializer() {
  useEffect(() => {
    console.log('[ThemeInitializer] Initializing theme manager');
    try {
      const manager = getThemeManager();
      manager.initialize();
      if (isDev()) {
        (window as unknown as { themeManager?: typeof manager }).themeManager = manager;
      }
      console.log('[ThemeInitializer] Theme manager initialized successfully');
    } catch (error) {
      console.error('[ThemeInitializer] Error initializing theme manager:', error);
    }

    return () => {
      console.log('[ThemeInitializer] Destroying theme manager');
      if (themeManager) {
        themeManager.destroy();
      }
    };
  }, []);

  return null;
}
