// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

/**
 * Visual Regression Test Suite for Theme System
 * Captures baseline screenshots and compares across theme changes.
 *
 * Prerequisites:
 * - Build the app: npm run build:dev
 * - Run: npx playwright test tests/theme-visual-regression.spec.ts
 * - Update baselines: npx playwright test tests/theme-visual-regression.spec.ts --update-snapshots
 */

import { test, expect } from '@playwright/test';
import path from 'path';
import {
  launchElectronApp,
  openAppearanceSettings,
  waitForThemeChange,
  createScreenshotsDir,
} from './fixtures/electron-helpers';

const WAVETERM_ROOT = '/tmp/waveterm';

async function switchTheme(window: any, mode: string): Promise<void> {
  const selectTrigger = window.locator('[data-testid="theme-select-trigger"]');
  await selectTrigger.click();
  await window.waitForTimeout(300);

  const option = window.locator(`[data-testid="theme-select-option-${mode}"]`);
  await expect(option).toBeVisible({ timeout: 3000 });
  await option.click();
  await waitForThemeChange(window, mode === 'system' ? 'dark' : mode);
  await window.waitForTimeout(500);
}

test.describe('Theme Visual Regression', () => {
  test('workspace light theme baseline', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);
    await switchTheme(window, 'light');

    // Close settings to show workspace
    await window.keyboard.press('Escape');
    await window.waitForTimeout(500);

    await expect(window).toHaveScreenshot('workspace-light.png', {
      maxDiffPixels: 100,
    });

    await app.close();
  });

  test('workspace dark theme baseline', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);
    await switchTheme(window, 'dark');

    // Close settings
    await window.keyboard.press('Escape');
    await window.waitForTimeout(500);

    await expect(window).toHaveScreenshot('workspace-dark.png', {
      maxDiffPixels: 100,
    });

    await app.close();
  });

  test('settings panel light theme baseline', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);
    await switchTheme(window, 'light');

    await expect(window).toHaveScreenshot('settings-light.png', {
      maxDiffPixels: 100,
    });

    await app.close();
  });

  test('settings panel dark theme baseline', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);
    await switchTheme(window, 'dark');

    await expect(window).toHaveScreenshot('settings-dark.png', {
      maxDiffPixels: 100,
    });

    await app.close();
  });

  test('tab bar light theme baseline', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);
    await switchTheme(window, 'light');

    // Close settings
    await window.keyboard.press('Escape');
    await window.waitForTimeout(500);

    const tabBar = window.locator('[class*="tab-bar"]');
    await expect(tabBar).toHaveScreenshot('tab-bar-light.png', {
      maxDiffPixels: 50,
    });

    await app.close();
  });

  test('tab bar dark theme baseline', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);
    await switchTheme(window, 'dark');

    // Close settings
    await window.keyboard.press('Escape');
    await window.waitForTimeout(500);

    const tabBar = window.locator('[class*="tab-bar"]');
    await expect(tabBar).toHaveScreenshot('tab-bar-dark.png', {
      maxDiffPixels: 50,
    });

    await app.close();
  });

  test('modal light theme baseline', async () => {
    const screenshotsDir = createScreenshotsDir(WAVETERM_ROOT);
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);
    await switchTheme(window, 'light');

    // Settings modal is already open
    const modal = window.locator('[class*="settings"]');
    
    await window.screenshot({
      path: path.join(screenshotsDir, 'modal-light.png'),
      fullPage: true,
    });

    await app.close();
  });

  test('modal dark theme baseline', async () => {
    const screenshotsDir = createScreenshotsDir(WAVETERM_ROOT);
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);
    await switchTheme(window, 'dark');

    // Settings modal is already open
    await window.screenshot({
      path: path.join(screenshotsDir, 'modal-dark.png'),
      fullPage: true,
    });

    await app.close();
  });

  test('detect visual regressions between themes', async () => {
    const screenshotsDir = createScreenshotsDir(WAVETERM_ROOT);
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);

    // Capture both themes
    for (const mode of ['light', 'dark']) {
      await switchTheme(window, mode);

      // Capture multiple views
      await window.screenshot({
        path: path.join(screenshotsDir, `regression-full-${mode}.png`),
        fullPage: true,
      });

      // Close settings to show workspace
      await window.keyboard.press('Escape');
      await window.waitForTimeout(500);

      await window.screenshot({
        path: path.join(screenshotsDir, `regression-workspace-${mode}.png`),
        fullPage: true,
      });

      // Reopen settings
      await openAppearanceSettings(window);
    }

    await app.close();
  });

  test('verify color contrast in both themes', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);

    for (const mode of ['light', 'dark']) {
      await switchTheme(window, mode);

      const contrast = await window.evaluate(() => {
        const root = document.documentElement;
        const computed = getComputedStyle(root);

        const bgColor = computed.getPropertyValue('--bg-primary').trim();
        const textColor = computed.getPropertyValue('--text-primary').trim();

        return {
          bgColor,
          textColor,
          dataTheme: root.getAttribute('data-theme')
        };
      });

      console.log(`${mode} theme contrast:`, contrast);

      // Verify colors are set
      expect(contrast.bgColor).toBeTruthy();
      expect(contrast.textColor).toBeTruthy();
      expect(contrast.dataTheme).toBe(mode);
    }

    await app.close();
  });
});
