/**
 * E2E tests for Wave Terminal theme selection using built Electron app.
 * Tests persistence, theme modes, and user interactions with custom Select component.
 *
 * Prerequisites:
 * - Build the app: npm run build:dev
 * - Run: npx playwright test tests/theme-select-electron.spec.ts
 */

import { test, expect } from '@playwright/test';
import path from 'path';
import {
  launchElectronApp,
  openAppearanceSettings,
  waitForThemeChange,
  createScreenshotsDir,
  type ElectronLaunchResult,
} from './fixtures/electron-helpers';

const WAVETERM_ROOT = '/tmp/waveterm';

test.describe('Theme Select - Built App', () => {
  test('theme persists after app restart', async () => {
    const screenshotsDir = createScreenshotsDir(WAVETERM_ROOT);

    // Launch, change theme to dark
    let result: ElectronLaunchResult = await launchElectronApp();
    let { app, window } = result;

    await openAppearanceSettings(window);

    // Select dark theme using custom Select component
    const selectTrigger = window.locator('[data-testid="theme-select-trigger"]');
    await expect(selectTrigger).toBeVisible({ timeout: 5000 });
    await selectTrigger.click();
    
    const darkOption = window.locator('[data-testid="theme-select-option-dark"]');
    await expect(darkOption).toBeVisible({ timeout: 3000 });
    await darkOption.click();
    await waitForThemeChange(window, 'dark');

    // Verify theme is dark
    const dataThemeDark = await window.locator('html').getAttribute('data-theme');
    expect(dataThemeDark).toMatch(/dark/);

    // Screenshot: dark theme applied
    await window.screenshot({
      path: path.join(screenshotsDir, 'built-app-dark-theme.png'),
      fullPage: true,
    });

    await app.close();

    // Relaunch and verify theme is still dark
    result = await launchElectronApp();
    ({ app, window } = result);

    await window.waitForTimeout(2000);

    const persistedTheme = await window.locator('html').getAttribute('data-theme');
    expect(persistedTheme).toMatch(/dark/);

    // Screenshot: persisted dark theme
    await window.screenshot({
      path: path.join(screenshotsDir, 'built-app-dark-theme-persisted.png'),
      fullPage: true,
    });

    await app.close();
  });

  test('all theme modes work correctly', async () => {
    const screenshotsDir = createScreenshotsDir(WAVETERM_ROOT);
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);

    // Test each mode
    for (const mode of ['light', 'dark', 'system']) {
      const selectTrigger = window.locator('[data-testid="theme-select-trigger"]');
      await selectTrigger.click();
      await window.waitForTimeout(300);

      const option = window.locator(`[data-testid="theme-select-option-${mode}"]`);
      await expect(option).toBeVisible({ timeout: 3000 });
      await option.click();
      await window.waitForTimeout(500);

      if (mode === 'system') {
        // System mode resolves to actual theme
        const dataTheme = await window.locator('html').getAttribute('data-theme');
        expect(dataTheme).toMatch(/(light|dark)/);
      } else {
        await waitForThemeChange(window, mode);
        const dataTheme = await window.locator('html').getAttribute('data-theme');
        expect(dataTheme).toMatch(new RegExp(mode));
      }

      // Screenshot for each mode
      await window.screenshot({
        path: path.join(screenshotsDir, `built-app-theme-${mode}.png`),
        fullPage: true,
      });
    }

    await app.close();
  });

  test('custom Select dropdown interactions', async () => {
    const screenshotsDir = createScreenshotsDir(WAVETERM_ROOT);
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);

    // Test opening dropdown
    const selectTrigger = window.locator('[data-testid="theme-select-trigger"]');
    await expect(selectTrigger).toBeVisible({ timeout: 5000 });
    
    // Click to open
    await selectTrigger.click();
    await window.waitForTimeout(300);

    const selectContent = window.locator('[data-testid="theme-select-content"]');
    await expect(selectContent).toBeVisible({ timeout: 3000 });

    // Verify all options are visible
    const lightOption = window.locator('[data-testid="theme-select-option-light"]');
    const darkOption = window.locator('[data-testid="theme-select-option-dark"]');
    const systemOption = window.locator('[data-testid="theme-select-option-system"]');

    await expect(lightOption).toBeVisible();
    await expect(darkOption).toBeVisible();
    await expect(systemOption).toBeVisible();

    // Screenshot: dropdown open with all options
    await window.screenshot({
      path: path.join(screenshotsDir, 'built-app-select-dropdown-open.png'),
      fullPage: true,
    });

    // Click outside to close
    await window.locator('body').click({ position: { x: 10, y: 10 } });
    await window.waitForTimeout(300);

    // Verify dropdown closed
    await expect(selectContent).not.toBeVisible();

    await app.close();
  });

  test('keyboard navigation in custom Select', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);

    // Focus trigger
    const selectTrigger = window.locator('[data-testid="theme-select-trigger"]');
    await selectTrigger.focus();

    // Open with Enter
    await window.keyboard.press('Enter');
    await window.waitForTimeout(300);

    const selectContent = window.locator('[data-testid="theme-select-content"]');
    await expect(selectContent).toBeVisible({ timeout: 3000 });

    // Navigate with arrow keys
    await window.keyboard.press('ArrowDown');
    await window.waitForTimeout(200);
    await window.keyboard.press('ArrowDown');
    await window.waitForTimeout(200);

    // Select with Enter
    await window.keyboard.press('Enter');
    await window.waitForTimeout(500);

    // Verify dropdown closed
    await expect(selectContent).not.toBeVisible();

    // Verify theme changed
    const dataTheme = await window.locator('html').getAttribute('data-theme');
    expect(dataTheme).toBeTruthy();

    await app.close();
  });

  test('Escape key closes dropdown', async () => {
    const { app, window } = await launchElectronApp();

    await openAppearanceSettings(window);

    // Open dropdown
    const selectTrigger = window.locator('[data-testid="theme-select-trigger"]');
    await selectTrigger.click();
    await window.waitForTimeout(300);

    const selectContent = window.locator('[data-testid="theme-select-content"]');
    await expect(selectContent).toBeVisible({ timeout: 3000 });

    // Press Escape
    await window.keyboard.press('Escape');
    await window.waitForTimeout(300);

    // Verify dropdown closed
    await expect(selectContent).not.toBeVisible();

    await app.close();
  });
});
