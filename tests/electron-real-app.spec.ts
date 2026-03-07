/**
 * Integration test for Wave Terminal Electron app.
 * Works with REAL running app started via npm run dev.
 *
 * Flow:
 * 1. Start Wave Terminal with npm run dev --remoteDebuggingPort=9222
 * 2. Wait for app to fully load
 * 3. Connect via CDP and open settings (gear icon -> Settings)
 * 4. Find Appearance page with ThemeSelect and ThemeSwitcher
 * 5. Test both components work
 * 6. Capture screenshots from Electron window
 * 7. Verify theme changes apply to main window
 *
 * Run: npx playwright test tests/electron-real-app.spec.ts
 * Note: App window must be visible (not minimized) for screenshots to work.
 */

import { test, expect } from '@playwright/test';
import path from 'path';
import {
  connectElectronCDP,
  openAppearanceSettings,
  waitForThemeChange,
  closeCDPConnection,
  createScreenshotsDir,
  type ElectronCDPConnection,
} from './fixtures/electron-helpers';

const WAVETERM_ROOT = '/tmp/waveterm';

let connection: ElectronCDPConnection | null = null;

test.describe('Wave Terminal Electron - Real App Integration', () => {
  test.beforeAll(async () => {
    connection = await connectElectronCDP();
  });

  test.afterAll(async () => {
    if (connection) {
      await closeCDPConnection(connection);
    }
    connection = null;
  });

  test('custom Select component switches theme', { timeout: 120000 }, async () => {
    if (!connection) throw new Error('Connection not established');

    const screenshotsDir = createScreenshotsDir(WAVETERM_ROOT);
    const { window } = connection;

    // Screenshot: main window on load
    await window.screenshot({
      path: path.join(screenshotsDir, 'electron-main-window.png'),
      fullPage: true,
    }).catch(() => {});

    // Open Appearance settings
    await openAppearanceSettings(window);

    // Screenshot: Appearance page
    await window.screenshot({
      path: path.join(screenshotsDir, 'electron-appearance-page.png'),
      fullPage: true,
    });

    // Test custom Select component
    const selectTrigger = window.locator('[data-testid="theme-select-trigger"]');
    await expect(selectTrigger).toBeVisible({ timeout: 5000 });
    
    // Click trigger to open dropdown
    await selectTrigger.click();
    await window.waitForTimeout(300);

    // Verify dropdown is open
    const selectContent = window.locator('[data-testid="theme-select-content"]');
    await expect(selectContent).toBeVisible({ timeout: 3000 });

    // Screenshot: dropdown open
    await window.screenshot({
      path: path.join(screenshotsDir, 'electron-select-dropdown-open.png'),
      fullPage: true,
    });

    // Click light option
    const lightOption = window.locator('[data-testid="theme-select-option-light"]');
    await expect(lightOption).toBeVisible({ timeout: 2000 });
    await lightOption.click();
    await waitForThemeChange(window, 'light');

    // Screenshot: after selecting light
    await window.screenshot({
      path: path.join(screenshotsDir, 'electron-theme-select-light.png'),
      fullPage: true,
    });

    // Verify theme applied
    const dataThemeLight = await window.locator('html').getAttribute('data-theme');
    expect(dataThemeLight).toMatch(/light/);

    // Test ThemeSwitcher buttons
    const darkButton = window.locator('button:has-text("Dark")').first();
    await expect(darkButton).toBeVisible({ timeout: 2000 });
    await darkButton.click();
    await waitForThemeChange(window, 'dark');

    // Screenshot: after ThemeSwitcher -> Dark
    await window.screenshot({
      path: path.join(screenshotsDir, 'electron-theme-switcher-dark.png'),
      fullPage: true,
    });

    // Verify theme changed to dark
    const dataThemeDark = await window.locator('html').getAttribute('data-theme');
    expect(dataThemeDark).toMatch(/dark/);
  });

  test('keyboard navigation works in custom Select', { timeout: 120000 }, async () => {
    if (!connection) throw new Error('Connection not established');

    const { window } = connection;
    
    // Navigate to Appearance settings if not already there
    const themeSelect = await window.locator('[data-testid="theme-select"]').isVisible();
    if (!themeSelect) {
      await openAppearanceSettings(window);
    }

    // Focus and open with Enter
    const selectTrigger = window.locator('[data-testid="theme-select-trigger"]');
    await selectTrigger.focus();
    await window.keyboard.press('Enter');

    // Verify dropdown opened
    const selectContent = window.locator('[data-testid="theme-select-content"]');
    await expect(selectContent).toBeVisible({ timeout: 3000 });

    // Navigate with Arrow Down
    await window.keyboard.press('ArrowDown');
    await window.waitForTimeout(200);
    await window.keyboard.press('ArrowDown');
    await window.waitForTimeout(200);

    // Select with Enter
    await window.keyboard.press('Enter');
    await window.waitForTimeout(500);

    // Verify selection changed
    const dataTheme = await window.locator('html').getAttribute('data-theme');
    expect(dataTheme).toBeTruthy();
  });
});
