#!/usr/bin/env node
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
/**
 * Theme verification via Playwright CDP - connects to EXISTING running app.
 * Run: task dev (in another terminal), then: node scripts/verify-theme-playwright.mjs
 */

import { chromium } from 'playwright';

const CDP_URL = 'http://127.0.0.1:9222';

async function getMainPage(browser) {
  const contexts = browser.contexts();
  if (contexts.length === 0) throw new Error('No contexts');
  const pages = contexts[0].pages();
  // Prefer main Wave window (page type, localhost) - exclude webviews
  const wavePages = pages.filter((p) => p.url().includes('localhost:5173'));
  const main = wavePages.find((p) => !p.url().includes('webview')) ?? wavePages[0];
  const page = main ?? pages.find((p) => p.url().includes('localhost'));
  if (!page) throw new Error('No Wave page found. Is task dev running?');
  console.log('Connected to:', page.url());
  return page;
}

async function openAppearance(page) {
  const url = page.url();
  if (url.includes('#settings/appearance')) {
    console.log('  Already on Appearance page');
    await page.waitForTimeout(500);
    return;
  }
  await page.goto('http://localhost:5173/index.html#settings/appearance');
  await page.waitForTimeout(2500);
}

async function getThemeState(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const st = getComputedStyle(root);
    const t = document.createElement('div');
    t.style.background = 'var(--bg-primary)';
    document.body.appendChild(t);
    const bg = getComputedStyle(t).backgroundColor;
    document.body.removeChild(t);
    return {
      dataTheme: root.getAttribute('data-theme'),
      bgPrimary: st.getPropertyValue('--bg-primary').trim(),
      bgPrimaryResolved: bg,
      textPrimary: st.getPropertyValue('--text-primary').trim(),
      mainBg: st.getPropertyValue('--main-bg-color').trim(),
      colorBg: st.getPropertyValue('--color-background').trim(),
    };
  });
}

async function run() {
  console.log('Connecting to CDP at', CDP_URL, '...');
  const browser = await chromium.connectOverCDP(CDP_URL);
  const page = await getMainPage(browser);

  console.log('\n=== 1. Application state (no reload) ===');
  await page.waitForLoadState('domcontentloaded').catch(() => {});
  await page.waitForTimeout(1000);

  console.log('=== 2. Verify LIGHT theme (default) ===');
  let state = await getThemeState(page);
  console.log('  data-theme:', state.dataTheme);
  console.log('  --bg-primary:', state.bgPrimary);
  console.log('  --bg-primary (resolved):', state.bgPrimaryResolved);
  console.log('  --text-primary:', state.textPrimary);
  console.log('  --main-bg-color:', state.mainBg);
  console.log('  --color-background:', state.colorBg);

  const lightOk =
    state.dataTheme &&
    state.bgPrimary &&
    (state.bgPrimaryResolved.includes('255') || state.bgPrimary.startsWith('#'));
  console.log('  Light theme OK:', lightOk);

  console.log('\n=== 3. Open Appearance, switch to DARK via UI ===');
  await openAppearance(page);

  const darkBtn = page.locator('button:has-text("Dark")').first();
  await darkBtn.waitFor({ state: 'visible', timeout: 5000 });
  await darkBtn.click();
  await page.waitForTimeout(600);

  state = await getThemeState(page);
  console.log('  data-theme:', state.dataTheme);
  console.log('  --bg-primary:', state.bgPrimary);
  console.log('  --bg-primary (resolved):', state.bgPrimaryResolved);
  console.log('  --text-primary:', state.textPrimary);
  console.log('  --main-bg-color:', state.mainBg);
  console.log('  --color-background:', state.colorBg);

  const darkOk =
    state.dataTheme === 'dark' &&
    (state.bgPrimaryResolved.includes('30') ||
      state.bgPrimaryResolved.includes('26') ||
      state.bgPrimaryResolved.includes('1e'));
  console.log('  Dark theme OK:', darkOk);

  console.log('\n=== 4. Switch back to LIGHT ===');
  const lightBtn = page.locator('button:has-text("Light")').first();
  await lightBtn.click();
  await page.waitForTimeout(600);

  state = await getThemeState(page);
  console.log('  data-theme:', state.dataTheme);
  console.log('  --bg-primary:', state.bgPrimary);
  const revertOk = state.dataTheme === 'light' && state.bgPrimary;
  console.log('  Revert to light OK:', revertOk);

  await browser.close();

  console.log('\n=== Summary ===');
  const passed = [lightOk, darkOk, revertOk].filter(Boolean).length;
  console.log('Passed:', passed, '/ 3');
  if (passed === 3) {
    console.log('SUCCESS: Theme system verified.');
  } else {
    console.log('ISSUES: Some checks failed.');
    process.exit(1);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
