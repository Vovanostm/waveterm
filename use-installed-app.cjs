/**
 * Use the installed Wave.app instead of building from source
 */
const path = require('path');
const fs = require('fs');
const { _electron: electron } = require('playwright');

const SCREENSHOTS_DIR = path.join(__dirname, 'screenshots');
const WAVE_APP_PATH = '/Applications/Wave.app/Contents/MacOS/Wave';

async function main() {
    if (!fs.existsSync(WAVE_APP_PATH)) {
        console.error('❌ Wave.app not found at:', WAVE_APP_PATH);
        console.error('   Please install Wave Terminal first');
        process.exit(1);
    }

    if (!fs.existsSync(SCREENSHOTS_DIR)) {
        fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
    }

    console.log('🚀 Launching installed Wave.app...\n');

    const electronApp = await electron.launch({
        executablePath: WAVE_APP_PATH,
        timeout: 120000,
        env: {
            ...process.env,
            WAVETERM_NOCONFIRMQUIT: '1',
        },
    });

    try {
        const window = await electronApp.firstWindow();
        await window.setViewportSize({ width: 1600, height: 1200 });
        
        console.log('⏳ Waiting for app to load...');
        await window.waitForLoadState('networkidle', { timeout: 30000 });
        
        // Wait for React
        console.log('⏳ Waiting for UI to render...');
        await window.waitForSelector('[class*="workspace"]', { timeout: 30000 });
        
        console.log('✅ App loaded:', window.url());
        
        // Main window
        await window.screenshot({ path: path.join(SCREENSHOTS_DIR, 'wave-main.png') });
        console.log('📸 Saved: wave-main.png');
        
        // Open settings
        console.log('\n📂 Opening Settings (Cmd+,)...');
        await window.keyboard.press('Meta+Comma');
        await window.waitForTimeout(2000);
        
        // Click Appearance
        console.log('📂 Looking for Appearance...');
        const appearance = window.locator('text=Appearance');
        if (await appearance.isVisible({ timeout: 5000 })) {
            await appearance.click();
            await window.waitForTimeout(1500);
            
            await window.screenshot({ path: path.join(SCREENSHOTS_DIR, 'wave-appearance.png') });
            console.log('📸 Saved: wave-appearance.png');
        } else {
            console.log('⚠️  Appearance not found');
        }
        
        console.log('\n✅ Done!');
        
    } catch (error) {
        console.error('\n❌ Error:', error.message);
    } finally {
        await electronApp.close();
    }
}

main();
