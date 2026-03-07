#!/usr/bin/env node
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
/**
 * Theme verification script via CDP.
 * Connects to Wave Terminal and verifies theme CSS variables.
 */

import WebSocket from "ws";

const CDP_URL = "http://localhost:9222/json";

async function getPageTarget() {
  const res = await fetch(CDP_URL);
  const pages = await res.json();
  // Prefer main Wave Terminal window (index.html, no hash) - exclude webviews
  const main = pages.find(
    (p) =>
      p.type === "page" &&
      p.url?.includes("localhost:5173") &&
      !p.url?.includes("#")
  );
  const ws = main?.webSocketDebuggerUrl ||
    pages.find((p) => p.type === "page" && p.url?.includes("localhost:5173"))
      ?.webSocketDebuggerUrl;
  if (ws) console.log("[CDP] Target URL:", main?.url || "fallback");
  return ws;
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
  let wsUrl = await getPageTarget();
  if (!wsUrl) {
    console.error("No Wave Terminal page found. Is task dev running?");
    process.exit(1);
  }

  console.log("=== Theme Verification ===\n");

  // 1. Reload
  console.log("1. Reloading application...");
  await cdpEval(wsUrl, "location.reload()");
  await new Promise((r) => setTimeout(r, 5000));

  for (let i = 0; i < 8; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    wsUrl = await getPageTarget();
    if (wsUrl) break;
  }
  if (!wsUrl) {
    console.error("Page lost after reload");
    process.exit(1);
  }

  // 2. Light theme state
  console.log("\n2. Verifying LIGHT theme state...");
  const lightState = await cdpEval(
    wsUrl,
    `
    (function() {
      const root = document.documentElement;
      const rootStyle = getComputedStyle(root);
      const bodyStyle = getComputedStyle(document.body);
      const bodyStyle2 = document.body.style;
      const testEl = document.createElement('div');
      testEl.style.background = 'var(--main-bg-color)';
      document.body.appendChild(testEl);
      const resolvedBg = getComputedStyle(testEl).backgroundColor;
      document.body.removeChild(testEl);
      const testEl2 = document.createElement('div');
      testEl2.style.background = 'var(--bg-primary)';
      document.body.appendChild(testEl2);
      const bgPrimaryResolved = getComputedStyle(testEl2).backgroundColor;
      document.body.removeChild(testEl2);
      return {
        dataTheme: root.getAttribute('data-theme'),
        url: location.href,
        hasMain: !!document.getElementById('main'),
        styleSheetCount: document.styleSheets.length,
        tokens: {
          bgPrimary: rootStyle.getPropertyValue('--bg-primary').trim(),
          bgPrimaryResolved: bgPrimaryResolved,
          textPrimary: rootStyle.getPropertyValue('--text-primary').trim()
        },
        legacy: {
          mainBg: rootStyle.getPropertyValue('--main-bg-color').trim() || bodyStyle2.getPropertyValue('--main-bg-color').trim(),
          mainBgResolved: resolvedBg,
          mainText: rootStyle.getPropertyValue('--main-text-color').trim(),
          panelBg: rootStyle.getPropertyValue('--panel-bg-color').trim(),
          borderColor: rootStyle.getPropertyValue('--border-color').trim()
        },
        tailwind: {
          background: rootStyle.getPropertyValue('--color-background').trim(),
          foreground: rootStyle.getPropertyValue('--color-foreground').trim()
        },
        bodyBg: bodyStyle.backgroundColor
      };
    })()
  `
  );
  console.log("   data-theme:", lightState?.dataTheme);
  console.log("   url:", lightState?.url);
  console.log("   hasMain:", lightState?.hasMain);
  console.log("   styleSheets:", lightState?.styleSheetCount);
  console.log("   Token --bg-primary:", lightState?.tokens?.bgPrimary || "(empty)");
  console.log("   Token --bg-primary (resolved):", lightState?.tokens?.bgPrimaryResolved);
  console.log("   Token --text-primary:", lightState?.tokens?.textPrimary || "(empty)");
  console.log("   Legacy --main-bg-color:", lightState?.legacy?.mainBg || "(empty)");
  console.log("   Legacy --main-bg-color (resolved):", lightState?.legacy?.mainBgResolved);
  console.log("   Legacy --main-text-color:", lightState?.legacy?.mainText || "(empty)");
  console.log("   Legacy --panel-bg-color:", lightState?.legacy?.panelBg || "(empty)");
  console.log("   Legacy --border-color:", lightState?.legacy?.borderColor || "(empty)");
  console.log(
    "   Tailwind --color-background:",
    lightState?.tailwind?.background || "(empty)"
  );
  console.log(
    "   Tailwind --color-foreground:",
    lightState?.tailwind?.foreground || "(empty)"
  );
  console.log("   body background:", lightState?.bodyBg);

  // 3. Switch to dark
  console.log("\n3. Switching to DARK theme...");
  await cdpEval(
    wsUrl,
    "document.documentElement.setAttribute('data-theme', 'dark')"
  );
  await new Promise((r) => setTimeout(r, 500));

  const darkState = await cdpEval(
    wsUrl,
    `
    (function() {
      const root = document.documentElement;
      const style = getComputedStyle(root);
      const bodyStyle = getComputedStyle(document.body);
      const testEl = document.createElement('div');
      testEl.style.background = 'var(--main-bg-color)';
      document.body.appendChild(testEl);
      const resolvedBg = getComputedStyle(testEl).backgroundColor;
      document.body.removeChild(testEl);
      const testEl2 = document.createElement('div');
      testEl2.style.background = 'var(--bg-primary)';
      document.body.appendChild(testEl2);
      const bgPrimaryResolved = getComputedStyle(testEl2).backgroundColor;
      document.body.removeChild(testEl2);
      return {
        dataTheme: root.getAttribute('data-theme'),
        tokens: {
          bgPrimary: style.getPropertyValue('--bg-primary').trim(),
          bgPrimaryResolved: bgPrimaryResolved,
          textPrimary: style.getPropertyValue('--text-primary').trim()
        },
        legacy: {
          mainBg: style.getPropertyValue('--main-bg-color').trim(),
          mainBgResolved: resolvedBg,
          mainText: style.getPropertyValue('--main-text-color').trim(),
          panelBg: style.getPropertyValue('--panel-bg-color').trim(),
          borderColor: style.getPropertyValue('--border-color').trim()
        },
        tailwind: {
          background: style.getPropertyValue('--color-background').trim(),
          foreground: style.getPropertyValue('--color-foreground').trim()
        },
        bodyBg: bodyStyle.backgroundColor
      };
    })()
  `
  );
  console.log("   data-theme:", darkState?.dataTheme);
  console.log("   Token --bg-primary:", darkState?.tokens?.bgPrimary || "(empty)");
  console.log("   Token --bg-primary (resolved):", darkState?.tokens?.bgPrimaryResolved);
  console.log("   Token --text-primary:", darkState?.tokens?.textPrimary || "(empty)");
  console.log("   Legacy --main-bg-color:", darkState?.legacy?.mainBg || "(empty)");
  console.log("   Legacy --main-bg-color (resolved):", darkState?.legacy?.mainBgResolved);
  console.log("   Legacy --main-text-color:", darkState?.legacy?.mainText || "(empty)");
  console.log("   Legacy --panel-bg-color:", darkState?.legacy?.panelBg);
  console.log("   Legacy --border-color:", darkState?.legacy?.borderColor);
  console.log(
    "   Tailwind --color-background:",
    darkState?.tailwind?.background
  );
  console.log(
    "   Tailwind --color-foreground:",
    darkState?.tailwind?.foreground
  );
  console.log("   body background:", darkState?.bodyBg);

  // 4. Switch back to light
  console.log("\n4. Switching back to LIGHT theme...");
  await cdpEval(
    wsUrl,
    "document.documentElement.setAttribute('data-theme', 'light')"
  );
  await new Promise((r) => setTimeout(r, 500));

  const lightAgain = await cdpEval(
    wsUrl,
    `
    (function() {
      const root = document.documentElement;
      const style = getComputedStyle(root);
      return {
        dataTheme: root.getAttribute('data-theme'),
        mainBg: style.getPropertyValue('--main-bg-color').trim(),
        bodyBg: getComputedStyle(document.body).backgroundColor
      };
    })()
  `
  );
  console.log("   data-theme:", lightAgain?.dataTheme);
  console.log("   --main-bg-color:", lightAgain?.mainBg);
  console.log("   body background:", lightAgain?.bodyBg);

  // 5. Summary
  console.log("\n=== Verification Summary ===");
  const checks = [];
  if (lightState?.dataTheme) checks.push("Light data-theme present");
  if (lightState?.legacy?.mainBg) checks.push("Light legacy vars set");
  if (darkState?.dataTheme === "dark") checks.push("Dark data-theme set");
  const darkBg = darkState?.legacy?.mainBg || darkState?.bodyBg || "";
  const isDarkBg =
    darkBg &&
    (darkBg.includes("1e") ||
      darkBg.includes("30") ||
      darkBg.includes("rgb(30") ||
      darkBg.includes("26, 26"));
  if (isDarkBg) checks.push("Dark bg is dark");
  if (lightAgain?.dataTheme === "light") checks.push("Revert to light works");

  console.log("Passed:", checks.length, "/", 5);
  checks.forEach((c) => console.log("  ✓", c));

  // Variables that don't update
  const issues = [];
  if (
    !darkState?.legacy?.mainBg ||
    darkState.legacy.mainBg === lightState?.legacy?.mainBg
  ) {
    issues.push("--main-bg-color does not change on dark");
  }
  if (
    !darkState?.legacy?.mainText ||
    darkState.legacy.mainText === lightState?.legacy?.mainText
  ) {
    issues.push("--main-text-color does not change on dark");
  }
  if (issues.length) {
    console.log("\nIssues:");
    issues.forEach((i) => console.log("  ✗", i));
  }

  const successPct = Math.round(
    ((5 - issues.length) / 5) * 100
  );
  console.log("\nSuccess:", successPct + "%");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
