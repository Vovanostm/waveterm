import { test, expect } from '@playwright/test';

test.describe('Theme Switcher Screenshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.waitForLoadState('networkidle');
  });

  test('screenshot of theme switcher in settings', async ({ page }) => {
    // Open settings (assuming there's a settings button or command)
    await page.keyboard.press('Meta+,');
    
    // Wait for settings to open
    await page.waitForTimeout(1000);
    
    // Take full page screenshot
    await page.screenshot({ 
      path: 'screenshots/settings-page.png',
      fullPage: true 
    });
    
    // Try to find and click Appearance section
    const appearanceButton = page.locator('text=Appearance').first();
    if (await appearanceButton.isVisible()) {
      await appearanceButton.click();
      await page.waitForTimeout(500);
      
      // Screenshot of Appearance settings
      await page.screenshot({ 
        path: 'screenshots/appearance-settings.png',
        fullPage: true 
      });
      
      // Screenshot of just the theme switcher component
      const themeSwitcher = page.locator('[class*="theme"]').first();
      if (await themeSwitcher.isVisible()) {
        await themeSwitcher.screenshot({ 
          path: 'screenshots/theme-switcher-component.png' 
        });
      }
    }
  });

  test('screenshot of standalone HTML demo', async ({ page }) => {
    await page.goto('file:///tmp/waveterm/theme-switcher-demo.html');
    await page.waitForLoadState('networkidle');
    
    // Light theme
    await page.locator('[data-theme="light"]').click();
    await page.waitForTimeout(300);
    await page.screenshot({ 
      path: 'screenshots/demo-light-theme.png',
      fullPage: true 
    });
    
    // Dark theme
    await page.locator('[data-theme="dark"]').click();
    await page.waitForTimeout(300);
    await page.screenshot({ 
      path: 'screenshots/demo-dark-theme.png',
      fullPage: true 
    });
    
    // System theme
    await page.locator('[data-theme="system"]').click();
    await page.waitForTimeout(300);
    await page.screenshot({ 
      path: 'screenshots/demo-system-theme.png',
      fullPage: true 
    });
  });
});
