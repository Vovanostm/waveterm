/**
 * Playwright E2E тест для проверки светлой темы Wave Terminal
 * Запуск: npx playwright test test-light-theme.spec.js
 */

import { test, expect, _electron } from '@playwright/test';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test.describe('Wave Terminal Light Theme', () => {
    let electronApp;
    let window;

    test.beforeAll(async () => {
        // Запускаем установленное приложение Wave
        electronApp = await _electron.launch({
            executablePath: '/Applications/Wave.app/Contents/MacOS/Wave',
            timeout: 60000,
            env: {
                ...process.env,
                WAVETERM_NOCONFIRMQUIT: '1'
            }
        });

        // Получаем контекст и ждем окно
        const context = electronApp.context();
        await context.waitForEvent('page', { timeout: 30000 });
        
        // Получаем первое окно
        const pages = context.pages();
        window = pages[0] || await electronApp.firstWindow();
        
        await window.waitForLoadState('domcontentloaded', { timeout: 30000 });
        await window.waitForTimeout(5000); // Даем время на инициализацию
        
        console.log('✅ Wave Terminal launched, URL:', window.url());
    });

    test.afterAll(async () => {
        await electronApp.close();
    });

    test('should have light theme CSS variables', async () => {
        const bgColor = await window.evaluate(() => {
            return getComputedStyle(document.documentElement)
                .getPropertyValue('--main-bg-color')
                .trim();
        });

        const textColor = await window.evaluate(() => {
            return getComputedStyle(document.documentElement)
                .getPropertyValue('--main-text-color')
                .trim();
        });

        console.log('Background color:', bgColor);
        console.log('Text color:', textColor);

        // Проверяем что фон светлый (белый)
        expect(bgColor).toMatch(/(#FFFFFF|rgb\(255,\s*255,\s*255\))/);
        
        // Проверяем что текст темный
        expect(textColor).toMatch(/(#3B3B3B|rgb\(59,\s*59,\s*59\))/);
    });

    test('should have nativeTheme set to light', async () => {
        const themeSource = await electronApp.evaluate(async ({ nativeTheme }) => {
            return nativeTheme.themeSource;
        });

        console.log('nativeTheme.themeSource:', themeSource);
        expect(themeSource).toBe('light');
    });

    test('should have Cursor blue accent color', async () => {
        const accentColor = await window.evaluate(() => {
            return getComputedStyle(document.documentElement)
                .getPropertyValue('--accent-color')
                .trim();
        });

        console.log('Accent color:', accentColor);
        expect(accentColor).toMatch(/rgb\(4,\s*81,\s*165\)/);
    });

    test('Wave AI should have light background', async () => {
        // Открываем Wave AI
        await window.keyboard.press('Meta+Shift+A');
        await window.waitForTimeout(1500);

        // Проверяем наличие элемента Wave AI
        const waveaiElement = await window.locator('.waveai').first();
        await expect(waveaiElement).toBeVisible();

        // Проверяем фон Wave AI
        const bgColor = await waveaiElement.evaluate((el) => {
            return window.getComputedStyle(el).backgroundColor;
        });

        console.log('Wave AI background:', bgColor);
        expect(bgColor).toMatch(/rgb\(255,\s*255,\s*255\)|rgba\(255,\s*255,\s*255,\s*1\)/);
    });

    test('should take screenshots', async () => {
        // Главный экран
        await window.screenshot({ 
            path: 'test-results/wave-light-main.png',
            fullPage: true 
        });

        // Wave AI панель
        await window.keyboard.press('Meta+Shift+A');
        await window.waitForTimeout(1000);
        await window.screenshot({ 
            path: 'test-results/wave-light-ai.png',
            fullPage: true 
        });

        console.log('✅ Скриншоты сохранены в test-results/');
    });
});
