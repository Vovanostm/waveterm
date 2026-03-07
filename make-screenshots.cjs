const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  console.log('📸 Creating screenshots...');
  
  // Screenshot 1: HTML Demo - Light theme
  console.log('1. Opening HTML demo...');
  await page.goto(`file://${path.join(__dirname, 'theme-switcher-demo.html')}`);
  await page.waitForLoadState('networkidle');
  
  await page.locator('button[data-theme="light"]').click();
  await page.waitForTimeout(500);
  await page.screenshot({ 
    path: 'screenshots/demo-light-theme.png',
    fullPage: true 
  });
  console.log('✅ Saved: screenshots/demo-light-theme.png');
  
  // Screenshot 2: HTML Demo - Dark theme
  await page.locator('button[data-theme="dark"]').click();
  await page.waitForTimeout(500);
  await page.screenshot({ 
    path: 'screenshots/demo-dark-theme.png',
    fullPage: true 
  });
  console.log('✅ Saved: screenshots/demo-dark-theme.png');
  
  // Screenshot 3: Select component (first switcher)
  await page.locator('button[data-theme="light"]').click();
  await page.waitForTimeout(300);
  
  const selectSwitcher = page.locator('.switcher').first();
  await selectSwitcher.screenshot({ 
    path: 'screenshots/theme-select-component.png' 
  });
  console.log('✅ Saved: screenshots/theme-select-component.png');
  
  // Screenshot 4: Buttons component (second switcher)
  const buttonsSwitcher = page.locator('.switcher').nth(1);
  await buttonsSwitcher.screenshot({ 
    path: 'screenshots/theme-buttons-component.png' 
  });
  console.log('✅ Saved: screenshots/theme-buttons-component.png');
  
  // Screenshot 5: Dark mode
  await page.locator('button[data-theme="dark"]').click();
  await page.waitForTimeout(300);
  await buttonsSwitcher.screenshot({ 
    path: 'screenshots/theme-buttons-dark.png' 
  });
  console.log('✅ Saved: screenshots/theme-buttons-dark.png');

  console.log('\n🎉 All screenshots created!');
  console.log('📁 Location: /tmp/waveterm/screenshots/');
  
  await browser.close();
})();
