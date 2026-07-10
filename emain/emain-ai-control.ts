// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import * as electron from "electron";
import { log } from "./emain-log";
import { isDev } from "./emain-platform";
import { captureAndStoreScreenshot } from "./emain-screenshot";

/**
 * AI Control API - allows AI agents to interact with the application
 * Dev-only for security reasons
 */

interface AIControlCommand {
    command: "click" | "type" | "evaluate" | "screenshot" | "waitFor" | "navigate" | "getState";
    selector?: string;
    text?: string;
    script?: string;
    url?: string;
    timeout?: number;
    rect?: electron.Rectangle;
    context?: string;
}

interface AIControlResponse {
    success: boolean;
    command: string;
    data?: any;
    error?: string;
    screenshot?: string;
    screenshotPath?: string;
    timestamp: number;
}

// Rate limiting
const commandHistory: number[] = [];
const screenshotHistory: number[] = [];
const MAX_COMMANDS_PER_MINUTE = 30;
const MAX_SCREENSHOTS_PER_MINUTE = 5;

/**
 * Validate selector for security
 */
function validateSelector(selector: string): boolean {
    if (!selector || selector.length > 500) {
        return false;
    }
    // Block dangerous patterns
    const dangerous = /script|javascript:|on\w+|<|>|eval|function/i;
    return !dangerous.test(selector);
}

/**
 * Check rate limits
 */
function checkRateLimit(isScreenshot = false): boolean {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;

    if (isScreenshot) {
        // Clean old entries
        while (screenshotHistory.length > 0 && screenshotHistory[0] < oneMinuteAgo) {
            screenshotHistory.shift();
        }
        if (screenshotHistory.length >= MAX_SCREENSHOTS_PER_MINUTE) {
            return false;
        }
        screenshotHistory.push(now);
    } else {
        // Clean old entries
        while (commandHistory.length > 0 && commandHistory[0] < oneMinuteAgo) {
            commandHistory.shift();
        }
        if (commandHistory.length >= MAX_COMMANDS_PER_MINUTE) {
            return false;
        }
        commandHistory.push(now);
    }

    return true;
}

/**
 * Execute click command
 */
async function executeClick(
    webContents: electron.WebContents,
    selector: string,
    timeout = 5000
): Promise<{ success: boolean; error?: string; data?: any }> {
    if (!validateSelector(selector)) {
        return { success: false, error: "Invalid selector" };
    }

    try {
        const script = `
            (function() {
                const element = document.querySelector(${JSON.stringify(selector)});
                if (!element) {
                    return { found: false };
                }
                element.click();
                return { found: true, tagName: element.tagName, id: element.id, className: element.className };
            })()
        `;

        const result = await webContents.executeJavaScript(script);

        if (!result.found) {
            return { success: false, error: "Element not found" };
        }

        return { success: true, data: result };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Execute type command
 */
async function executeType(
    webContents: electron.WebContents,
    selector: string,
    text: string,
    options: { clear?: boolean } = {}
): Promise<{ success: boolean; error?: string; data?: any }> {
    if (!validateSelector(selector)) {
        return { success: false, error: "Invalid selector" };
    }

    try {
        const script = `
            (function() {
                const element = document.querySelector(${JSON.stringify(selector)});
                if (!element) {
                    return { found: false };
                }
                if (${options.clear || false}) {
                    element.value = '';
                }
                element.value = ${JSON.stringify(text)};
                element.dispatchEvent(new Event('input', { bubbles: true }));
                element.dispatchEvent(new Event('change', { bubbles: true }));
                return { found: true, value: element.value };
            })()
        `;

        const result = await webContents.executeJavaScript(script);

        if (!result.found) {
            return { success: false, error: "Element not found" };
        }

        return { success: true, data: result };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Execute evaluate command (sandboxed script execution)
 */
async function executeEvaluate(
    webContents: electron.WebContents,
    script: string,
    timeout = 5000
): Promise<{ success: boolean; error?: string; data?: any }> {
    if (!script || script.length > 2000) {
        return { success: false, error: "Script too long or empty" };
    }

    try {
        const result = await webContents.executeJavaScript(script);
        return { success: true, data: result };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Execute waitFor command
 */
async function executeWaitFor(
    webContents: electron.WebContents,
    selector: string,
    timeout = 5000
): Promise<{ success: boolean; error?: string; data?: any }> {
    if (!validateSelector(selector)) {
        return { success: false, error: "Invalid selector" };
    }

    try {
        const script = `
            new Promise((resolve, reject) => {
                const startTime = Date.now();
                const timeout = ${timeout};
                
                function check() {
                    const element = document.querySelector(${JSON.stringify(selector)});
                    if (element) {
                        resolve({ found: true, tagName: element.tagName, visible: element.offsetParent !== null });
                    } else if (Date.now() - startTime > timeout) {
                        reject(new Error('Timeout waiting for element'));
                    } else {
                        requestAnimationFrame(check);
                    }
                }
                
                check();
            })
        `;

        const result = await webContents.executeJavaScript(script);
        return { success: true, data: result };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Get current state (URL, title, etc.)
 */
async function getState(webContents: electron.WebContents): Promise<{ success: boolean; error?: string; data?: any }> {
    try {
        const script = `
            ({
                url: window.location.href,
                title: document.title,
                readyState: document.readyState,
                activeElement: document.activeElement ? {
                    tagName: document.activeElement.tagName,
                    id: document.activeElement.id,
                    className: document.activeElement.className
                } : null
            })
        `;

        const result = await webContents.executeJavaScript(script);
        return { success: true, data: result };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Main AI control handler
 */
export async function handleAIControlCommand(
    webContents: electron.WebContents,
    command: AIControlCommand
): Promise<AIControlResponse> {
    const startTime = Date.now();

    // Security: dev-only
    if (!isDev) {
        return {
            success: false,
            command: command.command,
            error: "AI control is only available in development mode",
            timestamp: startTime,
        };
    }

    // Rate limiting
    const isScreenshot = command.command === "screenshot";
    if (!checkRateLimit(isScreenshot)) {
        return {
            success: false,
            command: command.command,
            error: isScreenshot
                ? "Screenshot rate limit exceeded (max 5/min)"
                : "Command rate limit exceeded (max 30/min)",
            timestamp: startTime,
        };
    }

    log(`[AIControl] Executing command: ${command.command}`);

    try {
        let result: { success: boolean; error?: string; data?: any };

        switch (command.command) {
            case "click":
                if (!command.selector) {
                    return {
                        success: false,
                        command: command.command,
                        error: "Selector required",
                        timestamp: startTime,
                    };
                }
                result = await executeClick(webContents, command.selector, command.timeout);
                break;

            case "type":
                if (!command.selector || !command.text) {
                    return {
                        success: false,
                        command: command.command,
                        error: "Selector and text required",
                        timestamp: startTime,
                    };
                }
                result = await executeType(webContents, command.selector, command.text);
                break;

            case "evaluate":
                if (!command.script) {
                    return { success: false, command: command.command, error: "Script required", timestamp: startTime };
                }
                result = await executeEvaluate(webContents, command.script, command.timeout);
                break;

            case "waitFor":
                if (!command.selector) {
                    return {
                        success: false,
                        command: command.command,
                        error: "Selector required",
                        timestamp: startTime,
                    };
                }
                result = await executeWaitFor(webContents, command.selector, command.timeout);
                break;

            case "getState":
                result = await getState(webContents);
                break;

            case "screenshot": {
                const screenshotResult = await captureAndStoreScreenshot(webContents, {
                    rect: command.rect,
                    context: command.context || "ai-control",
                    source: "manual",
                });

                if (!screenshotResult.success) {
                    return {
                        success: false,
                        command: command.command,
                        error: screenshotResult.error,
                        timestamp: startTime,
                    };
                }

                return {
                    success: true,
                    command: command.command,
                    screenshotPath: screenshotResult.filepath,
                    timestamp: startTime,
                };
            }

            default:
                return {
                    success: false,
                    command: command.command,
                    error: `Unknown command: ${command.command}`,
                    timestamp: startTime,
                };
        }

        return {
            success: result.success,
            command: command.command,
            data: result.data,
            error: result.error,
            timestamp: startTime,
        };
    } catch (error) {
        log(`[AIControl] Error executing ${command.command}: ${error.message}`);
        return {
            success: false,
            command: command.command,
            error: error.message,
            timestamp: startTime,
        };
    }
}
