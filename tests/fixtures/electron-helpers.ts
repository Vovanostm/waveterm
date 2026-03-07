// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { chromium, type Browser, type Page } from 'playwright';
import { _electron as electron, type ElectronApplication } from 'playwright';
import { spawn, type ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';

const WAVETERM_ROOT = '/tmp/waveterm';
const CDP_PORT = 9222;
const CDP_URL = `http://127.0.0.1:${CDP_PORT}`;

export interface ElectronCDPConnection {
    browser: Browser;
    window: Page;
    process: ChildProcess | null;
}

export interface ElectronLaunchResult {
    app: ElectronApplication;
    window: Page;
}

async function waitForCDP(maxAttempts = 60): Promise<void> {
    for (let i = 0; i < maxAttempts; i++) {
        try {
            const res = await fetch(`${CDP_URL}/json/version`);
            if (res.ok) {
                return;
            }
        } catch {
            // Port not ready yet
        }
        await new Promise((r) => setTimeout(r, 1000));
    }
    throw new Error(`CDP not available at ${CDP_URL} after ${maxAttempts}s`);
}

export async function connectElectronCDP(options?: {
    timeout?: number;
    env?: Record<string, string>;
}): Promise<ElectronCDPConnection> {
    const testDataDir = `${WAVETERM_ROOT}/test-data-${Date.now()}`;
    
    const devProcess = spawn('npm', ['run', 'dev', '--', `--remoteDebuggingPort=${CDP_PORT}`], {
        cwd: WAVETERM_ROOT,
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: true,
        env: {
            ...process.env,
            ELECTRON_DISABLE_SECURITY_WARNINGS: '1',
            WAVETERM_TEST: '1',
            WAVETERM_DATA_HOME: `${testDataDir}/data`,
            WAVETERM_CONFIG_HOME: `${testDataDir}/config`,
            WAVETERM_NOCONFIRMQUIT: '1',
            ...options?.env,
        },
    });
    devProcess.unref();

    devProcess.stdout?.on('data', (d) => process.stdout.write(d.toString()));
    devProcess.stderr?.on('data', (d) => process.stderr.write(d.toString()));

    await waitForCDP();
    // Extra wait for app UI to initialize
    await new Promise((r) => setTimeout(r, options?.timeout ?? 10000));

    const browser = await chromium.connectOverCDP(CDP_URL);
    const contexts = browser.contexts();
    
    if (contexts.length === 0) {
        throw new Error('No browser contexts found');
    }

    const context = contexts[0];
    const pages = context.pages();
    const mainPage = pages.find((p) => p.url().includes('localhost') || p.url().includes('127.0.0.1'));
    const window = mainPage ?? pages[0];

    await window.waitForLoadState('domcontentloaded');
    await window.waitForLoadState('networkidle').catch(() => {});

    return { browser, window, process: devProcess };
}

export async function launchElectronApp(options?: {
    timeout?: number;
    env?: Record<string, string>;
}): Promise<ElectronLaunchResult> {
    const electronApp = await electron.launch({
        args: [path.join(WAVETERM_ROOT, 'dist', 'main', 'index.js')],
        timeout: options?.timeout ?? 30000,
        env: {
            ...process.env,
            WAVETERM_NOCONFIRMQUIT: '1',
            ELECTRON_DISABLE_SECURITY_WARNINGS: '1',
            WAVETERM_TEST: '1',
            ...options?.env,
        },
    });

    const window = await electronApp.firstWindow();
    await window.waitForLoadState('domcontentloaded');
    await window.waitForLoadState('networkidle').catch(() => {});

    return { app: electronApp, window };
}

export async function openSettings(window: Page): Promise<void> {
    // Click gear icon in sidebar
    const gearIcon = window.locator('i[class*="gear"]').first();
    await gearIcon.waitFor({ state: 'visible', timeout: 10000 });
    await gearIcon.click();
    await window.waitForTimeout(800);

    // Click "Settings" in menu
    const settingsMenuItem = window.locator('text=Settings').first();
    await settingsMenuItem.waitFor({ state: 'visible', timeout: 3000 });
    await settingsMenuItem.click();
    await window.waitForTimeout(4000);
}

export async function openAppearanceSettings(window: Page): Promise<void> {
    await openSettings(window);

    // Click Appearance in sidebar
    const appearanceButton = window.locator('text=Appearance').first();
    await appearanceButton.waitFor({ state: 'visible', timeout: 5000 });
    await appearanceButton.click();
    await window.waitForTimeout(1500);

    // Wait for theme select to be visible
    const themeSelect = window.locator('[data-testid="theme-select"]');
    await themeSelect.waitFor({ state: 'visible', timeout: 5000 });
}

export async function waitForThemeChange(window: Page, expectedTheme: string, timeout = 5000): Promise<void> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
        const dataTheme = await window.locator('html').getAttribute('data-theme');
        if (dataTheme && dataTheme.includes(expectedTheme)) {
            return;
        }
        await window.waitForTimeout(100);
    }
    
    throw new Error(`Theme did not change to ${expectedTheme} within ${timeout}ms`);
}

export async function cleanupTestData(testDataDir?: string): Promise<void> {
    if (!testDataDir) {
        return;
    }
    
    try {
        if (fs.existsSync(testDataDir)) {
            fs.rmSync(testDataDir, { recursive: true, force: true });
        }
    } catch (error) {
        console.warn(`Failed to cleanup test data at ${testDataDir}:`, error);
    }
}

export async function closeCDPConnection(connection: ElectronCDPConnection): Promise<void> {
    if (connection.browser) {
        await connection.browser.close();
    }
    
    if (connection.process?.pid) {
        try {
            process.kill(-connection.process.pid, 'SIGTERM');
        } catch {
            try {
                process.kill(connection.process.pid, 'SIGTERM');
            } catch {
                // Process may have already exited
            }
        }
    }
}

export function createScreenshotsDir(baseDir = WAVETERM_ROOT): string {
    const screenshotsDir = path.join(baseDir, 'test-results');
    fs.mkdirSync(screenshotsDir, { recursive: true });
    return screenshotsDir;
}
