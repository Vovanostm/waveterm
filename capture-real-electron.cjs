/**
 * Playwright script to capture screenshots from real Wave Terminal Electron app.
 * Uses playwright _electron module to launch and control the actual Electron application.
 *
 * Run: node capture-real-electron.cjs  (or: npm run capture:screenshots)
 *
 * Flow: Launch Electron -> Open Settings (gear icon) -> Appearance section ->
 *       Capture ThemeSelect, ThemeSwitcher -> Test light/dark theme switching
 *
 * Prerequisites:
 * - npm run build:dev (or build:prod) before running
 * - Close any running Wave Terminal instances (single-instance lock)
 */

const path = require('path');
const fs = require('fs');
const { _electron: electron } = require('playwright');

const WAVETERM_DIR = path.resolve(__dirname);
const SCREENSHOTS_DIR = path.join(WAVETERM_DIR, 'screenshots');
const MAIN_SCRIPT = path.join(WAVETERM_DIR, 'dist', 'main', 'index.js');

const ELECTRON_PATH =
    process.platform === 'darwin'
        ? path.join(WAVETERM_DIR, 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron')
        : process.platform === 'win32'
          ? path.join(WAVETERM_DIR, 'node_modules', 'electron', 'dist', 'electron.exe')
          : path.join(WAVETERM_DIR, 'node_modules', 'electron', 'dist', 'electron');

async function main() {
    if (!fs.existsSync(MAIN_SCRIPT)) {
        console.error('❌ Main script not found. Run: npm run build:dev');
        process.exit(1);
    }

    console.log('🚀 Launching Wave Terminal Electron app...');
    console.log('   Main script:', MAIN_SCRIPT);
    console.log('   CWD:', WAVETERM_DIR);
    console.log('');

    const electronApp = await electron.launch({
        executablePath: ELECTRON_PATH,
        args: [MAIN_SCRIPT],
        cwd: WAVETERM_DIR,
        timeout: 90000,
        env: {
            ...process.env,
            WAVETERM_NOCONFIRMQUIT: '1',
        },
    });

    try {
        const window = await electronApp.firstWindow();
        await window.waitForLoadState('domcontentloaded');

        console.log('⏳ Waiting for app initialization (Go backend + UI)...');
        await window.waitForTimeout(5000);

        console.log('✅ App ready, URL:', window.url());

        if (!fs.existsSync(SCREENSHOTS_DIR)) {
            fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
        }

        // Open Settings: try multiple methods
        console.log('⌨️  Opening Settings...');
        
        // Method 1: Try keyboard shortcut
        try {
            await window.keyboard.press('Meta+Comma');
            await window.waitForTimeout(2000);
            console.log('   ✅ Used keyboard shortcut (Cmd+,)');
        } catch (e) {
            console.log('   ⚠️  Keyboard shortcut failed, trying click...');
            
            // Method 2: Try clicking settings icon (various selectors)
            const settingsSelectors = [
                '[data-testid="settings"]',
                'button:has-text("Settings")',
                '[aria-label="Settings"]',
                '.settings-button',
                'i.fa-cog',
                'i.fa-gear',
            ];
            
            let opened = false;
            for (const selector of settingsSelectors) {
                try {
                    const element = window.locator(selector).first();
                    if (await element.isVisible({ timeout: 1000 })) {
                        await element.click({ force: true });
                        await window.waitForTimeout(1500);
                        opened = true;
                        console.log(`   ✅ Clicked: ${selector}`);
                        break;
                    }
                } catch (e) {}
            }
            
            if (!opened) {
                console.log('   ⚠️  Could not open settings automatically');
                console.log('   📝 Please open settings manually in the app window');
                await window.waitForTimeout(10000);
            }
        }

        // Save screenshot of settings state
        try {
            await window.screenshot({
                path: path.join(SCREENSHOTS_DIR, '01-settings-opened.png'),
                fullPage: false,
            });
            console.log('   ✅ Saved: 01-settings-opened.png');
        } catch (e) {
            console.log('   ⚠️  Could not capture full screenshot:', e.message);
        }

        // Navigate to Appearance section (in config sidebar)
        console.log('📂 Navigating to Appearance section...');
        const appearanceButton = window.locator('text=Appearance').first();
        await appearanceButton.waitFor({ state: 'visible', timeout: 10000 });
        await appearanceButton.click();
        await window.waitForTimeout(1500);

        // Capture ThemeSelect component (dropdown with "Theme Mode" label)
        console.log('📸 Capturing ThemeSelect component...');
        const themeSelectSelectors = [
            'div:has(#theme-select)',
            'div:has([id="theme-select"])',
            'label:has-text("Theme Mode")',
        ];
        let themeSelectSaved = false;
        for (const sel of themeSelectSelectors) {
            const el = window.locator(sel).first();
            if (await el.isVisible({ timeout: 1500 }).catch(() => false)) {
                await el.screenshot({ path: path.join(SCREENSHOTS_DIR, 'theme-select-component.png') });
                console.log('   ✅ Saved: theme-select-component.png');
                themeSelectSaved = true;
                break;
            }
        }
        if (!themeSelectSaved) console.log('   ⚠️  ThemeSelect component not captured');

        // Capture ThemeSwitcher component (buttons Light/Dark/System)
        console.log('📸 Capturing ThemeSwitcher component...');
        const themeSwitcherSelectors = [
            'div:has(button:has-text("Light")):has(button:has-text("Dark"))',
            'div:has-text("Quick Switch")',
        ];
        let themeSwitcherSaved = false;
        for (const sel of themeSwitcherSelectors) {
            const el = window.locator(sel).first();
            if (await el.isVisible({ timeout: 1500 }).catch(() => false)) {
                await el.screenshot({ path: path.join(SCREENSHOTS_DIR, 'theme-switcher-component.png') });
                console.log('   ✅ Saved: theme-switcher-component.png');
                themeSwitcherSaved = true;
                break;
            }
        }
        if (!themeSwitcherSaved) console.log('   ⚠️  ThemeSwitcher component not captured');

        // Full Appearance page screenshot
        try {
            await window.screenshot({
                path: path.join(SCREENSHOTS_DIR, 'appearance-full-page.png'),
                fullPage: false,
            });
            console.log('   ✅ Saved: appearance-full-page.png');
        } catch (e) {
            console.log('   ⚠️  Could not capture appearance page:', e.message);
        }

        // Test theme switching: Light
        console.log('🔄 Testing theme switch to Light...');
        const lightButton = window.locator('button:has-text("Light")').first();
        if (await lightButton.isVisible({ timeout: 2000 })) {
            await lightButton.click();
            await window.waitForTimeout(800);
            await window.screenshot({
                path: path.join(SCREENSHOTS_DIR, 'theme-light-active.png'),
                fullPage: false,
            });
            console.log('   ✅ Saved: theme-light-active.png');
        }

        // Test theme switching: Dark
        console.log('🔄 Testing theme switch to Dark...');
        const darkButton = window.locator('button:has-text("Dark")').first();
        if (await darkButton.isVisible({ timeout: 2000 })) {
            await darkButton.click();
            await window.waitForTimeout(800);
            await window.screenshot({
                path: path.join(SCREENSHOTS_DIR, 'theme-dark-active.png'),
                fullPage: false,
            });
            console.log('   ✅ Saved: theme-dark-active.png');
        }

        console.log('');
        console.log('🎉 Done! Screenshots saved to:', SCREENSHOTS_DIR);
        console.log('');
        console.log('Captured files:');
        const files = fs.readdirSync(SCREENSHOTS_DIR).filter((f) => f.endsWith('.png'));
        files.forEach((f) => console.log('  -', f));
    } finally {
        await electronApp.close();
    }
}

main().catch((err) => {
    console.error('❌ Error:', err.message);
    if (err.message.includes('closed') || err.message.includes('Target page')) {
        console.error('');
        console.error('💡 Tip: Close any running Wave Terminal instances first (single-instance lock).');
    }
    process.exit(1);
});
