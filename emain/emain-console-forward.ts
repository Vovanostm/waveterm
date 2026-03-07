// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { WebContents } from "electron";
import { isDev } from "./emain-platform";
import { log } from "./emain-log";
import { captureAndStoreScreenshot } from "./emain-screenshot";

const LEVEL_NAMES = ["verbose", "info", "warning", "error"] as const;
const LEVEL_COLORS = {
    verbose: "\x1b[90m", // gray
    info: "\x1b[36m", // cyan
    warning: "\x1b[33m", // yellow
    error: "\x1b[31m", // red
};
const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";

// Log level filtering via environment variable
const MIN_LOG_LEVEL = (process.env.WAVE_LOG_LEVEL ?? "verbose") as keyof typeof LEVEL_COLORS;
const LEVEL_ORDER = { verbose: 0, info: 1, warning: 2, error: 3 } as const;

// Auto-screenshot on errors (throttled)
const AUTO_SCREENSHOT_ENABLED = process.env.WAVE_AUTO_SCREENSHOT !== "false"; // Enabled by default in dev
const AUTO_SCREENSHOT_THROTTLE_MS = 10000; // Max 1 screenshot per 10 seconds per webContents
const lastErrorScreenshots = new Map<number, number>(); // webContentsId -> timestamp

export function attachConsoleForwarding(wc: WebContents, label = "renderer"): void {
    // Only in dev mode
    if (!isDev) {
        return;
    }

    const minLevelNum = LEVEL_ORDER[MIN_LOG_LEVEL] ?? 0;

    wc.on("console-message", (_ev, level, message, line, file) => {
        const levelName = LEVEL_NAMES[level] ?? "info";
        
        // Apply log level filter
        if (LEVEL_ORDER[levelName] < minLevelNum) {
            return;
        }

        const color = LEVEL_COLORS[levelName] ?? "";
        const loc = file ? ` \x1b[90m(${file}:${line})\x1b[0m` : "";
        const prefix = `${BOLD}${color}[${label}]${RESET}`;
        const levelTag = `${color}[${levelName.toUpperCase()}]${RESET}`;

        // Format for terminal with colors and structure
        process.stdout.write(`${prefix} ${levelTag} ${message}${loc}\n`);

        // Also log to Winston for persistence (file logging)
        const logMessage = `[${label}] ${message} (${file}:${line})`;
        log(logMessage);

        // Auto-screenshot on errors (throttled)
        if (AUTO_SCREENSHOT_ENABLED && levelName === "error") {
            const now = Date.now();
            const lastScreenshot = lastErrorScreenshots.get(wc.id) || 0;
            
            if (now - lastScreenshot > AUTO_SCREENSHOT_THROTTLE_MS) {
                lastErrorScreenshots.set(wc.id, now);
                
                // Capture screenshot async (don't block logging)
                captureAndStoreScreenshot(wc, {
                    context: `error_${file}_${line}`,
                    source: "error",
                }).then((result) => {
                    if (result.success) {
                        log(`[ConsoleForward] Auto-screenshot on error: ${result.filepath}`);
                    }
                }).catch((error) => {
                    log(`[ConsoleForward] Failed to capture error screenshot: ${error.message}`);
                });
            }
        }
    });

    console.log(`\x1b[32m[CONSOLE-FORWARD]\x1b[0m Attached console forwarding for: ${label} (min level: ${MIN_LOG_LEVEL})`);
}
