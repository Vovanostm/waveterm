// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useEffect } from 'react';
import { createThemeManager } from '../theme-factory';
import { isDev } from '@/util/isdev';
import { createLogger } from '@/util/logger-factory';

const log = createLogger('Theme:Initializer');

let themeManager: ReturnType<typeof createThemeManager> | null = null;

export function getThemeManager() {
  if (!themeManager) {
    log.debug('Creating theme manager');
    themeManager = createThemeManager();
  }
  return themeManager;
}

export function ThemeInitializer() {
  useEffect(() => {
    log.info('Initializing theme manager');
    try {
      const manager = getThemeManager();
      manager.initialize();
      if (isDev()) {
        (window as unknown as { themeManager?: typeof manager }).themeManager = manager;
      }
      log.info('Theme manager initialized successfully');
    } catch (error) {
      log.error('Error initializing theme manager', error instanceof Error ? error : new Error(String(error)));
    }

    return () => {
      log.debug('Destroying theme manager');
      if (themeManager) {
        themeManager.destroy();
      }
    };
  }, []);

  return null;
}
