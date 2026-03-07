#!/usr/bin/env node
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
/**
 * Theme verification - NO reload (checks current app state).
 */

import WebSocket from "ws";

const CDP_URL = "http://localhost:9222/json";

async function getPageTarget() {
  const res = await fetch(CDP_URL);
  const pages = await res.json();
  const wavePages = pages.filter(
    (p) => p.type === "page" && p.url?.includes("localhost:5173")
  );
  const main =
    wavePages.find((p) => p.url?.includes("settings/appearance")) ||
    wavePages.find((p) => p.url?.includes("#")) ||
    wavePages[0];
  return main?.webSocketDebuggerUrl;
}

function cdpEval(wsUrl, code) {
  return new Promise((resolve, reject) => {
    const sock = new WebSocket(wsUrl);
    sock.on("open", () => {
      sock.send(
        JSON.stringify({
          id: 1,
          method: "Runtime.evaluate",
          params: { expression: code, returnByValue: true },
        })
      );
    });
    sock.on("message", (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.result?.result?.value !== undefined) {
        resolve(msg.result.result.value);
        sock.close();
      } else if (msg.result?.result?.type === "undefined") {
        resolve(undefined);
        sock.close();
      } else if (msg.error) {
        reject(new Error(msg.error.message));
        sock.close();
      }
    });
    sock.on("error", reject);
  });
}

async function run() {
  const wsUrl = await getPageTarget();
  if (!wsUrl) {
    console.error("No Wave Terminal page found. Is task dev running?");
    process.exit(1);
  }

  console.log("=== Theme Verification ===\n");

  let state = await cdpEval(
    wsUrl,
    `
    (function() {
      const root = document.documentElement;
      const style = getComputedStyle(root);
      const bodyStyle = getComputedStyle(document.body);
      const testEl = document.createElement('div');
      testEl.style.background = 'var(--bg-primary)';
      document.body.appendChild(testEl);
      const bgPrimaryResolved = getComputedStyle(testEl).backgroundColor;
      document.body.removeChild(testEl);
      const testEl2 = document.createElement('div');
      testEl2.style.background = 'var(--main-bg-color)';
      document.body.appendChild(testEl2);
      const mainBgResolved = getComputedStyle(testEl2).backgroundColor;
      document.body.removeChild(testEl2);
      return {
        dataTheme: root.getAttribute('data-theme'),
        url: location.href,
        hasMain: !!document.getElementById('main'),
        tokens: {
          bgPrimary: style.getPropertyValue('--bg-primary').trim(),
          bgPrimaryResolved: bgPrimaryResolved,
          textPrimary: style.getPropertyValue('--text-primary').trim()
        },
        legacy: {
          mainBg: style.getPropertyValue('--main-bg-color').trim(),
          mainBgResolved: mainBgResolved,
          colorBackground: style.getPropertyValue('--color-background').trim()
        },
        bodyBg: bodyStyle.backgroundColor
      };
    })()
  `
  );

  console.log("1. LIGHT theme:");
  console.log("   url:", state?.url);
  console.log("   data-theme:", state?.dataTheme);
  console.log("   --bg-primary:", state?.tokens?.bgPrimary || "(empty)");
  console.log("   --text-primary:", state?.tokens?.textPrimary || "(empty)");
  console.log("   --main-bg-color:", state?.legacy?.mainBg || "(empty)");
  console.log("   --color-background:", state?.legacy?.colorBackground || "(empty)");
  const lightState = state;

  console.log("\n2. Switching to DARK (clicking Dark button)...");
  const btnInfo = await cdpEval(
    wsUrl,
    `(function() {
      const all = document.querySelectorAll('button');
      return [...all].map(b => (b.textContent || '').substring(0, 50));
    })()`
  );
  console.log("   Buttons found:", btnInfo?.slice(0, 15));

  const clicked = await cdpEval(
    wsUrl,
    `(function() {
      const all = document.querySelectorAll('button, [role="button"]');
      for (const el of all) {
        const text = (el.textContent || el.innerText || '').trim();
        if (text.includes('Dark') && !text.includes('dark mode')) {
          el.click();
          return true;
        }
      }
      return false;
    })()`
  );
  if (!clicked) console.error("   Could not find Dark button.");
  await new Promise((r) => setTimeout(r, 600));

  state = await cdpEval(wsUrl, `
    (function() {
      const root = document.documentElement;
      const style = getComputedStyle(root);
      const testEl = document.createElement('div');
      testEl.style.background = 'var(--bg-primary)';
      document.body.appendChild(testEl);
      const bgPrimaryResolved = getComputedStyle(testEl).backgroundColor;
      document.body.removeChild(testEl);
      return {
        dataTheme: root.getAttribute('data-theme'),
        bgPrimary: style.getPropertyValue('--bg-primary').trim(),
        bgPrimaryResolved,
        textPrimary: style.getPropertyValue('--text-primary').trim(),
        mainBg: style.getPropertyValue('--main-bg-color').trim(),
        colorBackground: style.getPropertyValue('--color-background').trim(),
        bodyBg: getComputedStyle(document.body).backgroundColor
      };
    })()
  `);
  console.log("   data-theme:", state?.dataTheme);
  console.log("   --bg-primary:", state?.bgPrimary);
  console.log("   --bg-primary (resolved):", state?.bgPrimaryResolved);
  console.log("   --text-primary:", state?.textPrimary);
  const darkState = state;

  console.log("\n3. Switching back to LIGHT...");
  await cdpEval(
    wsUrl,
    `(function() {
      const all = document.querySelectorAll('button, [role="button"]');
      for (const el of all) {
        if ((el.textContent || el.innerText || '').includes('Light')) {
          el.click();
          return true;
        }
      }
      return false;
    })()`
  );
  await new Promise((r) => setTimeout(r, 600));

  state = await cdpEval(wsUrl, `
    (function() {
      const root = document.documentElement;
      const style = getComputedStyle(root);
      return {
        dataTheme: root.getAttribute('data-theme'),
        bgPrimary: style.getPropertyValue('--bg-primary').trim(),
        bodyBg: getComputedStyle(document.body).backgroundColor
      };
    })()
  `);
  console.log("   data-theme:", state?.dataTheme);
  console.log("   --bg-primary:", state?.bgPrimary);

  console.log("\n=== Summary ===");
  const checks = [];
  if (lightState?.tokens?.bgPrimary) checks.push("Light --bg-primary set");
  if (darkState?.dataTheme === "dark") checks.push("Dark data-theme set");
  const isDark = (darkState?.bgPrimaryResolved || "").includes("30") || (darkState?.bgPrimaryResolved || "").includes("1e");
  if (isDark) checks.push("Dark bg is dark");
  if (state?.dataTheme === "light") checks.push("Revert to light works");
  console.log("Passed:", checks.length, "/", 4);
  checks.forEach((c) => console.log("  ✓", c));
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
