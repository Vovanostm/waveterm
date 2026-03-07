import { test, expect } from '@playwright/test';

test.describe('Theme Visual Regression', () => {
  test('light theme renders correctly', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.evaluate(() => {
      (window as any).themeManager.setMode('light');
    });
    
    await expect(page).toHaveScreenshot('light-theme-workspace.png');
  });

  test('dark theme renders correctly', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.evaluate(() => {
      (window as any).themeManager.setMode('dark');
    });
    
    await expect(page).toHaveScreenshot('dark-theme-workspace.png');
  });

  test('AI chat panel colors in light theme', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.evaluate(() => {
      (window as any).themeManager.setMode('light');
    });
    
    await page.click('[data-testid="ai-panel-toggle"]');
    await expect(page.locator('.waveai')).toHaveScreenshot('ai-panel-light.png');
  });

  test('tabs render correctly in light theme', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.evaluate(() => {
      (window as any).themeManager.setMode('light');
    });
    
    await expect(page.locator('.tabbar')).toHaveScreenshot('tabs-light.png');
  });
});
