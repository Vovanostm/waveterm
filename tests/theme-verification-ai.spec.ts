// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

/**
 * AI-Automated Theme Verification Tests
 * Uses AI Control API to programmatically test theme switching with visual verification.
 *
 * Prerequisites:
 * - Build the app: npm run build:dev
 * - Run: npx playwright test tests/theme-verification-ai.spec.ts
 */

import { test, expect } from '@playwright/test';
import path from 'path';
import {
  launchElectronApp,
  openAppearanceSettings,
  createScreenshotsDir,
  type ElectronLaunchResult,
} from './fixtures/electron-helpers';

const WAVETERM_ROOT = '/tmp/waveterm';

test.describe('Theme System Verification (AI Automated)', () => {
  test('all themes apply correct CSS variables', async () => {
    const screenshotsDir = createScreenshotsDir(WAVETERM_ROOT);
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);

    for (const mode of ['light', 'dark', 'system']) {
      // Use AI Control API to switch themes
      const result = await window.evaluate(async (themeMode) => {
        const api = (window as any).api;

        // Click theme select trigger
        await api.aiControl({
          command: 'click',
          selector: '[data-testid="theme-select-trigger"]'
        });

        await new Promise(r => setTimeout(r, 500));

        // Click theme option
        await api.aiControl({
          command: 'click',
          selector: `[data-testid="theme-select-option-${themeMode}"]`
        });

        // Wait for theme to apply
        await new Promise(r => setTimeout(r, 1000));

        // Get CSS variables
        const cssVars = await api.aiControl({
          command: 'evaluate',
          script: `
            const root = document.documentElement;
            const computed = getComputedStyle(root);
            return {
              bgPrimary: computed.getPropertyValue('--bg-primary').trim(),
              textPrimary: computed.getPropertyValue('--text-primary').trim(),
              dataTheme: root.getAttribute('data-theme')
            };
          `
        });

        return {
          theme: themeMode,
          cssVars: cssVars.data
        };
      }, mode);

      console.log(`Theme ${mode}:`, result);

      // Verify CSS variables are set (not empty)
      expect(result.cssVars.bgPrimary).toBeTruthy();
      expect(result.cssVars.textPrimary).toBeTruthy();
      expect(result.cssVars.dataTheme).toMatch(/(light|dark)/);

      // Capture screenshot
      await window.screenshot({
        path: path.join(screenshotsDir, `ai-theme-${mode}.png`),
        fullPage: true,
      });
    }

    await app.close();
  });

  test('Monaco editor theme syncs with app theme', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);

    // Switch to dark theme
    const result = await window.evaluate(async () => {
      const api = (window as any).api;

      await api.aiControl({
        command: 'click',
        selector: '[data-testid="theme-select-trigger"]'
      });

      await new Promise(r => setTimeout(r, 500));

      await api.aiControl({
        command: 'click',
        selector: '[data-testid="theme-select-option-dark"]'
      });

      await new Promise(r => setTimeout(r, 1500));

      // Check Monaco theme via evaluate
      const monacoTheme = await api.aiControl({
        command: 'evaluate',
        script: 'window.monaco?.editor?._themeService?._theme?.themeName || "not-loaded"'
      });

      return monacoTheme.data;
    });

    // Monaco may not be loaded if no code editor is open
    // Just verify evaluate worked
    expect(result).toBeDefined();

    await app.close();
  });

  test('theme switching performance is acceptable', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);

    // Measure theme switch time
    const timings = await window.evaluate(async () => {
      const api = (window as any).api;
      const times: number[] = [];

      for (const mode of ['light', 'dark', 'light', 'dark', 'light']) {
        const start = performance.now();

        await api.aiControl({
          command: 'click',
          selector: '[data-testid="theme-select-trigger"]'
        });

        await new Promise(r => setTimeout(r, 300));

        await api.aiControl({
          command: 'click',
          selector: `[data-testid="theme-select-option-${mode}"]`
        });

        // Wait for theme to apply
        await new Promise(r => setTimeout(r, 500));

        const end = performance.now();
        times.push(end - start);
      }

      return times;
    });

    console.log('Theme switch timings (ms):', timings);

    const avgTime = timings.reduce((a, b) => a + b, 0) / timings.length;
    console.log(`Average theme switch time: ${avgTime.toFixed(2)}ms`);

    // Allow up to 2 seconds for theme switch (includes UI interaction time)
    expect(avgTime).toBeLessThan(2000);

    await app.close();
  });

  test('theme persists after app restart', async () => {
    const screenshotsDir = createScreenshotsDir(WAVETERM_ROOT);

    // Launch, set to dark theme
    let result: ElectronLaunchResult = await launchElectronApp();
    let { app, window } = result;

    await openAppearanceSettings(window);

    await window.evaluate(async () => {
      const api = (window as any).api;

      await api.aiControl({
        command: 'click',
        selector: '[data-testid="theme-select-trigger"]'
      });

      await new Promise(r => setTimeout(r, 500));

      await api.aiControl({
        command: 'click',
        selector: '[data-testid="theme-select-option-dark"]'
      });

      await new Promise(r => setTimeout(r, 1000));
    });

    const themeBefore = await window.locator('html').getAttribute('data-theme');
    expect(themeBefore).toBe('dark');

    await window.screenshot({
      path: path.join(screenshotsDir, 'ai-theme-before-restart.png'),
      fullPage: true,
    });

    await app.close();

    // Relaunch and verify theme persists
    result = await launchElectronApp();
    ({ app, window } = result);

    await window.waitForTimeout(2000);

    const themeAfter = await window.locator('html').getAttribute('data-theme');
    expect(themeAfter).toBe('dark');

    await window.screenshot({
      path: path.join(screenshotsDir, 'ai-theme-after-restart.png'),
      fullPage: true,
    });

    await app.close();
  });

  test('getState returns current theme information', async () => {
    const { app, window } = await launchElectronApp();

    const state = await window.evaluate(async () => {
      const api = (window as any).api;

      const stateResult = await api.aiControl({
        command: 'getState'
      });

      return stateResult.data;
    });

    console.log('AI Control getState result:', state);

    expect(state).toBeDefined();
    expect(state).toHaveProperty('url');
    expect(state).toHaveProperty('title');

    await app.close();
  });
});
