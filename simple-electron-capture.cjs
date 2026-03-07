/**
 * Simplified Electron screenshot capture with extensive waiting and debugging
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
        : path.join(WAVETERM_DIR, 'node_modules', 'electron', 'dist', 'electron');

async function waitAndLog(message, ms) {
    console.log(`⏳ ${message} (${ms}ms)...`);
    await new Promise(resolve => setTimeout(resolve, ms));
}

async function captureWithRetry(window, filename, attempts = 3) {
    for (let i = 0; i < attempts; i++) {
        try {
            const buffer = await window.screenshot();
            if (buffer && buffer.length > 0) {
                fs.writeFileSync(path.join(SCREENSHOTS_DIR, filename), buffer);
                console.log(`   ✅ Saved: ${filename} (${(buffer.length / 1024).toFixed(1)} KB)`);
                return true;
            }
        } catch (e) {
            console.log(`   ⚠️  Attempt ${i + 1}/${attempts} failed: ${e.message}`);
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }
    console.log(`   ❌ Could not capture: ${filename}`);
    return false;
}

async function main() {
    if (!fs.existsSync(MAIN_SCRIPT)) {
        console.error('❌ Build not found. Run: npm run build:dev');
        process.exit(1);
    }

    if (!fs.existsSync(SCREENSHOTS_DIR)) {
        fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
    }

    console.log('🚀 Launching Wave Terminal...\n');

    const electronApp = await electron.launch({
        executablePath: ELECTRON_PATH,
        args: [MAIN_SCRIPT],
        cwd: WAVETERM_DIR,
        timeout: 120000,
        env: {
            ...process.env,
            WAVETERM_NOCONFIRMQUIT: '1',
            ELECTRON_ENABLE_LOGGING: '1',
        },
    });

    try {
        // Capture console messages
        const consoleMessages = [];
        electronApp.on('console', msg => {
            const text = msg.text();
            consoleMessages.push(text);
            if (text.includes('error') || text.includes('Error')) {
                console.log('   ⚠️  Console:', text);
            }
        });

        const window = await electronApp.firstWindow();
        await window.waitForLoadState('domcontentloaded');

        // Set viewport size explicitly
        await window.setViewportSize({ width: 1600, height: 1200 });
        console.log('🖥️  Set viewport: 1600x1200');

        await waitAndLog('App initialization (backend + frontend)', 12000);
        console.log(`✅ App ready: ${window.url()}\n`);

        // Wait for React to mount (check for non-empty #main)
        console.log('⏳ Waiting for React to mount...');
        let reactMounted = false;
        for (let i = 0; i < 20; i++) {
            const hasContent = await window.evaluate(() => {
                const main = document.getElementById('main');
                return main && main.children.length > 0;
            });
            
            if (hasContent) {
                reactMounted = true;
                console.log(`   ✅ React mounted (after ${i * 500}ms)`);
                break;
            }
            
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        if (!reactMounted) {
            console.log('   ❌ React did not mount - app may not work');
            console.log('   📋 Last 10 console messages:');
            consoleMessages.slice(-10).forEach(msg => console.log(`      ${msg}`));
        }

        // Debug: Check actual window size and content
        const debugInfo = await window.evaluate(() => {
            const rootEl = document.getElementById('root') || document.querySelector('[id*="root"]');
            return {
                innerWidth: window.innerWidth,
                innerHeight: window.innerHeight,
                documentReady: document.readyState,
                bodyChildren: document.body?.children?.length || 0,
                bodyHTML: document.body?.innerHTML?.substring(0, 300) || 'No body',
                rootFound: !!rootEl,
                rootHTML: rootEl?.innerHTML?.substring(0, 300) || 'No root',
            };
        });
        console.log('📏 Window size:', debugInfo.innerWidth, 'x', debugInfo.innerHeight);
        console.log('📄 Document ready:', debugInfo.documentReady);
        console.log('📦 Body children:', debugInfo.bodyChildren);
        console.log('🔍 Root found:', debugInfo.rootFound);
        console.log('📝 Body preview:', debugInfo.bodyHTML.substring(0, 150));
        console.log('📝 Root preview:', debugInfo.rootHTML.substring(0, 150));

        // Screenshot 1: Main app window
        await captureWithRetry(window, '00-main-window.png');

        // Open settings
        console.log('📂 Opening Settings...');
        await window.keyboard.press('Meta+Comma');
        await waitAndLog('Settings modal animation', 3000);

        // Screenshot 2: After Cmd+,
        await captureWithRetry(window, '01-after-cmd-comma.png');

        // Debug: print all visible text
        console.log('🔍 Debugging - Looking for Appearance...');
        const allText = await window.locator('*').allTextContents();
        const appearanceMatches = allText.filter(t => t && t.toLowerCase().includes('appearance'));
        console.log('   Found text with "appearance":', appearanceMatches.slice(0, 5));

        // Try to find and click Appearance
        const appearanceSelectors = [
            'text="Appearance"',
            'div:has-text("Appearance")',
            'button:has-text("Appearance")',
            '[class*="sidebar"] >> text=Appearance',
            '[class*="config"] >> text=Appearance',
        ];

        let clicked = false;
        for (const selector of appearanceSelectors) {
            try {
                console.log(`   Trying selector: ${selector}`);
                const element = window.locator(selector).first();
                const isVisible = await element.isVisible({ timeout: 2000 });
                
                if (isVisible) {
                    console.log(`   ✅ Found! Clicking...`);
                    await element.click();
                    await waitAndLog('Page load', 2000);
                    clicked = true;
                    break;
                }
            } catch (e) {
                console.log(`   ❌ Not found: ${selector}`);
            }
        }

        if (!clicked) {
            console.log('\n❌ Could not find Appearance section automatically');
            console.log('📝 Please click on "Appearance" manually in the app');
            console.log('⏳ Waiting 15 seconds...\n');
            await new Promise(resolve => setTimeout(resolve, 15000));
        }

        // Screenshot 3: Appearance page
        await captureWithRetry(window, '02-appearance-page.png');

        // Debug: Check what's rendered
        const bodyHtml = await window.evaluate(() => {
            const modal = document.querySelector('[class*="modal"], [class*="config"]');
            return modal ? modal.innerHTML.substring(0, 500) : 'No modal found';
        });
        console.log('\n🔍 Modal content preview:', bodyHtml.substring(0, 200), '...\n');

        // Try to find ThemeSelect and ThemeSwitcher
        console.log('🎨 Looking for theme components...');
        
        const themeComponents = [
            { name: 'ThemeSelect', selectors: ['#theme-select', 'select[id="theme-select"]', 'label:has-text("Theme Mode")'] },
            { name: 'ThemeSwitcher', selectors: ['button:has-text("Light")', 'button:has-text("Dark")', '[class*="theme-btn"]'] },
        ];

        for (const comp of themeComponents) {
            console.log(`\n   Looking for ${comp.name}...`);
            let found = false;
            
            for (const sel of comp.selectors) {
                try {
                    const element = window.locator(sel).first();
                    if (await element.isVisible({ timeout: 1000 })) {
                        console.log(`   ✅ Found: ${comp.name} (${sel})`);
                        found = true;
                        break;
                    }
                } catch (e) {}
            }
            
            if (!found) {
                console.log(`   ❌ ${comp.name} not found - may not be rendered`);
            }
        }

        console.log('\n🎉 Capture complete! Check screenshots/\n');

        // List all created screenshots
        const files = fs.readdirSync(SCREENSHOTS_DIR)
            .filter(f => f.match(/^\d\d-.*\.png$/))
            .sort();
        
        if (files.length > 0) {
            console.log('📸 Captured:');
            files.forEach(f => console.log(`   - ${f}`));
        }

    } catch (error) {
        console.error('\n❌ Error:', error.message);
        console.error('Stack:', error.stack);
    } finally {
        await electronApp.close();
    }
}

main();
