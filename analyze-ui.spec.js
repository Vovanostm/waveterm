/**
 * Playwright тест для анализа UI Wave Terminal
 * Анализирует цвета, контраст, читаемость
 */

import { test, expect, _electron as electron } from '@playwright/test';
import path from 'path';

test.describe('Wave Terminal UI Analysis', () => {
    let app;
    let window;

    test.beforeAll(async () => {
        console.log('🚀 Launching Wave Terminal...');
        
        app = await electron.launch({
            executablePath: '/Applications/Wave.app/Contents/MacOS/Wave',
            timeout: 60000,
            env: {
                ...process.env,
                WAVETERM_NOCONFIRMQUIT: '1'
            }
        });

        // Пробуем разные способы получить окно
        try {
            window = await app.firstWindow();
        } catch (e) {
            console.log('firstWindow failed, trying alternative...');
            await app.evaluate(({ BrowserWindow }) => {
                const windows = BrowserWindow.getAllWindows();
                return windows.length;
            }).then(count => console.log('Window count:', count));
            
            // Ждем немного
            await new Promise(resolve => setTimeout(resolve, 5000));
            window = await app.firstWindow();
        }
        
        await window.waitForLoadState('domcontentloaded', { timeout: 30000 });
        await window.waitForTimeout(3000);
        
        console.log('✅ Wave Terminal launched');
        console.log('   URL:', window.url());
    });

    test.afterAll(async () => {
        await app.close();
    });

    test('Analyze theme colors', async () => {
        console.log('\n🎨 Analyzing theme colors...\n');

        const colors = await window.evaluate(() => {
            const root = document.documentElement;
            const styles = getComputedStyle(root);
            
            return {
                bgColor: styles.getPropertyValue('--main-bg-color').trim(),
                textColor: styles.getPropertyValue('--main-text-color').trim(),
                accentColor: styles.getPropertyValue('--accent-color').trim(),
                panelBg: styles.getPropertyValue('--panel-bg-color').trim(),
                borderColor: styles.getPropertyValue('--border-color').trim(),
                highlightBg: styles.getPropertyValue('--highlight-bg-color').trim(),
            };
        });

        console.log('CSS Variables:');
        console.log('  --main-bg-color:', colors.bgColor);
        console.log('  --main-text-color:', colors.textColor);
        console.log('  --accent-color:', colors.accentColor);
        console.log('  --panel-bg-color:', colors.panelBg);
        console.log('  --border-color:', colors.borderColor);
        console.log('  --highlight-bg-color:', colors.highlightBg);

        // Проверяем светлую тему
        expect(colors.bgColor).toMatch(/#FFFFFF|rgb\(255,\s*255,\s*255\)/i);
        expect(colors.textColor).toMatch(/#3B3B3B|rgb\(59,\s*59,\s*59\)/i);
    });

    test('Check tab visibility', async () => {
        console.log('\n📑 Analyzing tabs...\n');

        const tabInfo = await window.evaluate(() => {
            const tabs = document.querySelectorAll('.tab');
            const activeTab = document.querySelector('.tab.active');
            
            if (!tabs.length) return { found: false };
            
            const firstTab = tabs[0];
            const firstTabStyles = window.getComputedStyle(firstTab);
            
            let activeTabStyles = null;
            if (activeTab) {
                const activeInner = activeTab.querySelector('.tab-inner');
                activeTabStyles = window.getComputedStyle(activeInner);
            }
            
            return {
                found: true,
                count: tabs.length,
                firstTabColor: firstTabStyles.color,
                firstTabBg: firstTabStyles.backgroundColor,
                activeTabBg: activeTabStyles ? activeTabStyles.backgroundColor : null,
                opacity: firstTabStyles.opacity
            };
        });

        console.log('Tabs found:', tabInfo.count);
        console.log('First tab color:', tabInfo.firstTabColor);
        console.log('First tab bg:', tabInfo.firstTabBg);
        console.log('Active tab bg:', tabInfo.activeTabBg);
        console.log('Opacity:', tabInfo.opacity);

        expect(tabInfo.found).toBeTruthy();
        expect(tabInfo.count).toBeGreaterThan(0);
    });

    test('Check Wave AI panel', async () => {
        console.log('\n🤖 Checking Wave AI...\n');

        // Открываем Wave AI
        await window.keyboard.press('Meta+Shift+A');
        await window.waitForTimeout(2000);

        const aiInfo = await window.evaluate(() => {
            const waveai = document.querySelector('.waveai');
            if (!waveai) return { found: false };

            const styles = window.getComputedStyle(waveai);
            const inputWrapper = waveai.querySelector('.waveai-input-wrapper');
            const input = waveai.querySelector('.waveai-input');
            
            return {
                found: true,
                visible: waveai.offsetParent !== null,
                bgColor: styles.backgroundColor,
                color: styles.color,
                inputBg: inputWrapper ? window.getComputedStyle(inputWrapper).backgroundColor : null,
                inputColor: input ? window.getComputedStyle(input).color : null,
            };
        });

        console.log('Wave AI found:', aiInfo.found);
        console.log('Wave AI visible:', aiInfo.visible);
        console.log('Wave AI bg:', aiInfo.bgColor);
        console.log('Wave AI text:', aiInfo.color);
        console.log('Input bg:', aiInfo.inputBg);
        console.log('Input color:', aiInfo.inputColor);

        expect(aiInfo.found).toBeTruthy();
        expect(aiInfo.visible).toBeTruthy();
        expect(aiInfo.bgColor).toMatch(/rgb\(255,\s*255,\s*255\)/);
    });

    test('Take screenshots for visual analysis', async () => {
        console.log('\n📸 Taking screenshots...\n');

        // Главный экран
        await window.screenshot({
            path: 'test-results/ui-analysis-main.png',
            fullPage: false
        });
        console.log('✅ Main screen: test-results/ui-analysis-main.png');

        // Wave AI
        await window.keyboard.press('Meta+Shift+A');
        await window.waitForTimeout(1500);
        await window.screenshot({
            path: 'test-results/ui-analysis-waveai.png',
            fullPage: false
        });
        console.log('✅ Wave AI: test-results/ui-analysis-waveai.png');

        // Закрываем AI
        await window.keyboard.press('Escape');
        await window.waitForTimeout(500);
    });

    test('Analyze contrast ratios', async () => {
        console.log('\n🔍 Analyzing contrast...\n');

        const contrast = await window.evaluate(() => {
            // Функция для расчета контраста
            const getLuminance = (rgb) => {
                const [r, g, b] = rgb.match(/\d+/g).map(Number);
                const [rs, gs, bs] = [r, g, b].map(val => {
                    val = val / 255;
                    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
                });
                return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
            };

            const getContrast = (rgb1, rgb2) => {
                const l1 = getLuminance(rgb1);
                const l2 = getLuminance(rgb2);
                const lighter = Math.max(l1, l2);
                const darker = Math.min(l1, l2);
                return (lighter + 0.05) / (darker + 0.05);
            };

            const root = document.documentElement;
            const rootStyles = window.getComputedStyle(root);
            const bgColor = rootStyles.getPropertyValue('--main-bg-color').trim();
            const textColor = rootStyles.getPropertyValue('--main-text-color').trim();

            // Преобразуем в rgb если hex
            const bgRgb = bgColor.startsWith('#') ? 
                `rgb(${parseInt(bgColor.slice(1,3), 16)}, ${parseInt(bgColor.slice(3,5), 16)}, ${parseInt(bgColor.slice(5,7), 16)})` : 
                bgColor;
            const textRgb = textColor.startsWith('#') ?
                `rgb(${parseInt(textColor.slice(1,3), 16)}, ${parseInt(textColor.slice(3,5), 16)}, ${parseInt(textColor.slice(5,7), 16)})` :
                textColor;

            return {
                bgColor: bgRgb,
                textColor: textRgb,
                contrast: getContrast(bgRgb, textRgb).toFixed(2)
            };
        });

        console.log('Background:', contrast.bgColor);
        console.log('Text:', contrast.textColor);
        console.log('Contrast ratio:', contrast.contrast + ':1');
        
        const ratio = parseFloat(contrast.contrast);
        if (ratio >= 7) {
            console.log('✅ AAA level (excellent readability)');
        } else if (ratio >= 4.5) {
            console.log('✅ AA level (good readability)');
        } else {
            console.log('⚠️  Below AA level (poor readability)');
        }

        // WCAG AA требует минимум 4.5:1 для обычного текста
        expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
});
