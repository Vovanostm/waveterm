const { chromium } = require('playwright');

(async () => {
  console.log('🚀 Starting screenshot capture...');
  console.log('📝 Make sure Wave Terminal is running on http://localhost:5173');
  console.log('');
  
  const browser = await chromium.launch({ 
    headless: false,
    args: ['--window-size=1280,900']
  });
  
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  
  const page = await context.newPage();
  
  try {
    // Connect to running dev server
    await page.goto('http://localhost:5173', { timeout: 10000 });
    await page.waitForLoadState('networkidle');
    console.log('✅ Connected to Wave Terminal');
    
    // Wait for app to load
    await page.waitForTimeout(2000);
    
    // Screenshot 1: Main window
    await page.screenshot({ 
      path: 'screenshots/electron-main-window.png',
      fullPage: true 
    });
    console.log('✅ Saved: electron-main-window.png');
    
    // Open settings with Cmd+, (or try clicking settings button)
    console.log('⏳ Opening settings...');
    
    // Try keyboard shortcut
    await page.keyboard.press('Meta+Comma');
    await page.waitForTimeout(2000);
    
    // Screenshot 2: Settings window
    await page.screenshot({ 
      path: 'screenshots/electron-settings-opened.png',
      fullPage: true 
    });
    console.log('✅ Saved: electron-settings-opened.png');
    
    // Try to find Appearance in sidebar
    console.log('⏳ Looking for Appearance section...');
    
    const appearanceSelectors = [
      'text=Appearance',
      '[class*="config"] >> text=Appearance',
      'button:has-text("Appearance")',
      'div:has-text("Appearance")',
    ];
    
    let clicked = false;
    for (const selector of appearanceSelectors) {
      try {
        const element = page.locator(selector).first();
        if (await element.isVisible({ timeout: 1000 })) {
          console.log(`✅ Found Appearance with selector: ${selector}`);
          await element.click();
          await page.waitForTimeout(1000);
          clicked = true;
          break;
        }
      } catch (e) {
        // Try next selector
      }
    }
    
    if (clicked) {
      // Screenshot 3: Appearance settings page
      await page.screenshot({ 
        path: 'screenshots/electron-appearance-page.png',
        fullPage: true 
      });
      console.log('✅ Saved: electron-appearance-page.png');
      
      // Try to capture just the theme switcher
      const switcherSelectors = [
        '[class*="switcher"]',
        '[class*="theme-switch"]',
        'div:has-text("APPEARANCE") + div',
      ];
      
      for (const selector of switcherSelectors) {
        try {
          const switcher = page.locator(selector).first();
          if (await switcher.isVisible({ timeout: 1000 })) {
            await switcher.screenshot({ 
              path: 'screenshots/electron-theme-switcher-only.png' 
            });
            console.log('✅ Saved: electron-theme-switcher-only.png');
            break;
          }
        } catch (e) {
          // Try next selector
        }
      }
      
      // Try clicking theme buttons
      console.log('⏳ Testing theme switching...');
      
      // Click Light
      try {
        const lightBtn = page.locator('button:has-text("Light")').first();
        if (await lightBtn.isVisible({ timeout: 1000 })) {
          await lightBtn.click();
          await page.waitForTimeout(500);
          await page.screenshot({ 
            path: 'screenshots/electron-light-theme.png',
            fullPage: true 
          });
          console.log('✅ Saved: electron-light-theme.png');
        }
      } catch (e) {}
      
      // Click Dark
      try {
        const darkBtn = page.locator('button:has-text("Dark")').first();
        if (await darkBtn.isVisible({ timeout: 1000 })) {
          await darkBtn.click();
          await page.waitForTimeout(500);
          await page.screenshot({ 
            path: 'screenshots/electron-dark-theme.png',
            fullPage: true 
          });
          console.log('✅ Saved: electron-dark-theme.png');
        }
      } catch (e) {}
      
    } else {
      console.log('⚠️  Could not find Appearance section');
      
      // Debug: screenshot what we see
      await page.screenshot({ 
        path: 'screenshots/electron-debug-view.png',
        fullPage: true 
      });
      console.log('📸 Saved debug screenshot');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
  
  console.log('\n🎉 Done! Screenshots saved to screenshots/');
  console.log('Press Ctrl+C to close browser');
  
  // Keep browser open for manual inspection
  await page.waitForTimeout(60000);
  await browser.close();
})();
