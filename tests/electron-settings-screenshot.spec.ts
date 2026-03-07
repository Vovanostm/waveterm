import { test, expect, _electron as electron } from '@playwright/test';
import path from 'path';

test('screenshot Wave Terminal Electron settings with Appearance', async () => {
  // Launch Electron app
  const electronApp = await electron.launch({
    args: [path.join(__dirname, '..', 'dist', 'emain', 'emain-client.js')],
    timeout: 30000,
  });

  // Wait for the first window
  const window = await electronApp.firstWindow();
  await window.waitForLoadState('domcontentloaded');
  
  // Wait a bit for app to initialize
  await window.waitForTimeout(3000);

  // Take initial screenshot
  await window.screenshot({ 
    path: 'screenshots/electron-main-window.png',
    fullPage: true 
  });

  // Open settings with keyboard shortcut (Cmd+, on Mac)
  await window.keyboard.press('Meta+Comma');
  await window.waitForTimeout(1500);

  // Screenshot of settings opened
  await window.screenshot({ 
    path: 'screenshots/electron-settings-general.png',
    fullPage: true 
  });

  // Try to find and click Appearance in sidebar
  const appearanceButton = window.locator('text=Appearance').first();
  
  if (await appearanceButton.isVisible({ timeout: 2000 })) {
    console.log('✅ Found Appearance button');
    await appearanceButton.click();
    await window.waitForTimeout(1000);
    
    // Screenshot of Appearance settings
    await window.screenshot({ 
      path: 'screenshots/electron-appearance-settings.png',
      fullPage: true 
    });
    
    // Try to find theme switcher
    const themeSwitcher = window.locator('[class*="theme"]').first();
    if (await themeSwitcher.isVisible({ timeout: 1000 })) {
      await themeSwitcher.screenshot({ 
        path: 'screenshots/electron-theme-switcher.png' 
      });
      console.log('✅ Captured theme switcher');
    }
    
    // Try clicking light theme button
    const lightButton = window.locator('button:has-text("Light")').first();
    if (await lightButton.isVisible({ timeout: 1000 })) {
      await lightButton.click();
      await window.waitForTimeout(500);
      await window.screenshot({ 
        path: 'screenshots/electron-light-theme-active.png',
        fullPage: true 
      });
      console.log('✅ Captured light theme');
    }
    
    // Try clicking dark theme button
    const darkButton = window.locator('button:has-text("Dark")').first();
    if (await darkButton.isVisible({ timeout: 1000 })) {
      await darkButton.click();
      await window.waitForTimeout(500);
      await window.screenshot({ 
        path: 'screenshots/electron-dark-theme-active.png',
        fullPage: true 
      });
      console.log('✅ Captured dark theme');
    }
    
  } else {
    console.log('❌ Appearance button not found in sidebar');
    
    // List all visible text in sidebar for debugging
    const sidebarItems = await window.locator('[class*="sidebar"] div, [class*="config"] div').allTextContents();
    console.log('Sidebar items:', sidebarItems.slice(0, 20));
  }

  console.log('✅ All Electron screenshots saved to screenshots/');
  
  // Close app
  await electronApp.close();
});
