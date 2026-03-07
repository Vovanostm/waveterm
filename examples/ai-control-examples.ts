// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

/**
 * AI Control API Examples
 * 
 * These examples demonstrate how to use the AI Control API
 * for automated testing, debugging, and interaction with Wave Terminal.
 * 
 * NOTE: All examples require dev mode (isDev === true)
 */

import { getApi } from "@/app/store/global";

/**
 * Example 1: Click a button and verify result
 */
export async function exampleClickButton() {
    const api = getApi();
    
    // Click the theme selector
    const clickResult = await api.aiControl({
        command: "click",
        selector: '[data-testid="theme-select-trigger"]',
        timeout: 5000
    });
    
    if (!clickResult.success) {
        console.error("Failed to click:", clickResult.error);
        return;
    }
    
    console.log("Clicked element:", clickResult.data);
    // { found: true, tagName: "DIV", id: "", className: "select__trigger" }
    
    // Capture screenshot after click
    const screenshot = await api.aiControl({
        command: "screenshot",
        context: "after_theme_click"
    });
    
    console.log("Screenshot saved:", screenshot.screenshotPath);
}

/**
 * Example 2: Type text into input field
 */
export async function exampleTypeText() {
    const api = getApi();
    
    // Wait for input to be ready
    await api.aiControl({
        command: "waitFor",
        selector: '#search-input',
        timeout: 10000
    });
    
    // Type text (clear existing value first)
    const typeResult = await api.aiControl({
        command: "type",
        selector: '#search-input',
        text: "terminal emulator",
        clear: true
    });
    
    console.log("Typed text, new value:", typeResult.data?.value);
}

/**
 * Example 3: Execute JavaScript and get result
 */
export async function exampleEvaluateScript() {
    const api = getApi();
    
    // Count all blocks in the current tab
    const countResult = await api.aiControl({
        command: "evaluate",
        script: `
            const blocks = document.querySelectorAll('.block');
            return {
                count: blocks.length,
                ids: Array.from(blocks).map(b => b.id).filter(Boolean)
            };
        `
    });
    
    if (countResult.success) {
        console.log("Block count:", countResult.data);
        // { count: 5, ids: ["block-1", "block-2", ...] }
    }
}

/**
 * Example 4: Wait for element to appear
 */
export async function exampleWaitForElement() {
    const api = getApi();
    
    // Click button that shows a loading spinner
    await api.aiControl({
        command: "click",
        selector: '[data-testid="load-data-button"]'
    });
    
    // Wait for spinner to appear
    const spinnerAppeared = await api.aiControl({
        command: "waitFor",
        selector: '.loading-spinner',
        timeout: 5000
    });
    
    console.log("Spinner appeared:", spinnerAppeared.data?.found);
    
    // Wait for spinner to disappear (by checking for content)
    const contentAppeared = await api.aiControl({
        command: "waitFor",
        selector: '.content-loaded',
        timeout: 10000
    });
    
    console.log("Content loaded:", contentAppeared.data?.found);
}

/**
 * Example 5: Get current page state
 */
export async function exampleGetState() {
    const api = getApi();
    
    const state = await api.aiControl({
        command: "getState"
    });
    
    console.log("Current state:", state.data);
    // {
    //     url: "http://localhost:5173/",
    //     title: "Wave Terminal",
    //     readyState: "complete",
    //     activeElement: { tagName: "INPUT", id: "search", className: "" }
    // }
}

/**
 * Example 6: Complex workflow - Theme switching with verification
 */
export async function exampleThemeSwitchingWorkflow() {
    const api = getApi();
    
    console.log("[1/5] Getting initial state...");
    const initialState = await api.aiControl({ command: "getState" });
    
    console.log("[2/5] Opening theme selector...");
    const clickResult = await api.aiControl({
        command: "click",
        selector: '[data-testid="theme-select-trigger"]'
    });
    
    if (!clickResult.success) {
        throw new Error(`Failed to open theme selector: ${clickResult.error}`);
    }
    
    // Wait for dropdown to open
    await new Promise(resolve => setTimeout(resolve, 300));
    
    console.log("[3/5] Selecting dark theme...");
    await api.aiControl({
        command: "click",
        selector: '[data-testid="theme-select-option-dark"]'
    });
    
    // Wait for theme to apply
    await new Promise(resolve => setTimeout(resolve, 500));
    
    console.log("[4/5] Verifying theme change...");
    const themeResult = await api.aiControl({
        command: "evaluate",
        script: "document.documentElement.getAttribute('data-theme')"
    });
    
    console.log("Current theme:", themeResult.data);
    
    console.log("[5/5] Capturing screenshot...");
    const screenshot = await api.aiControl({
        command: "screenshot",
        context: "dark_theme_applied"
    });
    
    console.log("Screenshot saved:", screenshot.screenshotPath);
    
    return {
        initialUrl: initialState.data?.url,
        themeChanged: themeResult.data === "dark",
        screenshotPath: screenshot.screenshotPath
    };
}

/**
 * Example 7: Error handling and screenshot capture
 */
export async function exampleErrorHandling() {
    const api = getApi();
    
    try {
        // Try to click non-existent element
        const result = await api.aiControl({
            command: "click",
            selector: '#non-existent-element',
            timeout: 2000
        });
        
        if (!result.success) {
            console.error("Expected error:", result.error);
            
            // Capture screenshot for debugging
            const screenshot = await api.aiControl({
                command: "screenshot",
                context: "error_element_not_found"
            });
            
            console.log("Error screenshot:", screenshot.screenshotPath);
        }
    } catch (error) {
        console.error("Unexpected error:", error);
    }
}

/**
 * Example 8: List and manage screenshots
 */
export async function exampleListScreenshots() {
    const api = getApi();
    
    // Capture a few screenshots
    await api.aiControl({
        command: "screenshot",
        context: "test_1"
    });
    
    await api.aiControl({
        command: "screenshot",
        context: "test_2"
    });
    
    // List all screenshots
    const screenshots = await api.listScreenshots();
    
    console.log(`Found ${screenshots.length} screenshots:`);
    screenshots.forEach(meta => {
        console.log(`- ${meta.filename}`);
        console.log(`  Timestamp: ${new Date(meta.timestamp).toISOString()}`);
        console.log(`  Context: ${meta.context || "N/A"}`);
        console.log(`  Source: ${meta.source || "unknown"}`);
        console.log(`  Size: ${(meta.size || 0 / 1024).toFixed(1)}KB`);
    });
    
    // Get path to specific screenshot
    if (screenshots.length > 0) {
        const path = await api.getScreenshotPath(screenshots[0].filename);
        console.log("First screenshot path:", path);
    }
}

/**
 * Example 9: Automated UI testing workflow
 */
export async function exampleAutomatedTesting() {
    const api = getApi();
    const testResults: any[] = [];
    
    // Test 1: Verify app loads
    console.log("Test 1: App loads");
    const state = await api.aiControl({ command: "getState" });
    testResults.push({
        test: "App loads",
        passed: state.data?.readyState === "complete",
        data: state.data
    });
    
    // Test 2: Theme selector exists
    console.log("Test 2: Theme selector exists");
    const selectorExists = await api.aiControl({
        command: "waitFor",
        selector: '[data-testid="theme-select-trigger"]',
        timeout: 5000
    });
    testResults.push({
        test: "Theme selector exists",
        passed: selectorExists.success && selectorExists.data?.found,
        data: selectorExists.data
    });
    
    // Test 3: Theme switching works
    console.log("Test 3: Theme switching");
    const themeResult = await exampleThemeSwitchingWorkflow();
    testResults.push({
        test: "Theme switching",
        passed: themeResult.themeChanged,
        data: themeResult
    });
    
    // Summary
    const passed = testResults.filter(r => r.passed).length;
    const total = testResults.length;
    console.log(`\nTest Results: ${passed}/${total} passed`);
    testResults.forEach(r => {
        console.log(`${r.passed ? '✅' : '❌'} ${r.test}`);
    });
    
    // Capture final screenshot
    await api.aiControl({
        command: "screenshot",
        context: "test_complete"
    });
    
    return testResults;
}

/**
 * Example 10: Rate limit handling
 */
export async function exampleRateLimitHandling() {
    const api = getApi();
    
    console.log("Sending 35 commands to test rate limit (30/min)...");
    
    for (let i = 0; i < 35; i++) {
        const result = await api.aiControl({
            command: "getState"
        });
        
        if (!result.success) {
            console.error(`Command ${i + 1} failed:`, result.error);
            
            if (result.error?.includes("rate limit")) {
                console.log("Rate limit reached at command", i + 1);
                console.log("Waiting 60 seconds...");
                await new Promise(resolve => setTimeout(resolve, 60000));
                
                // Try again
                const retryResult = await api.aiControl({
                    command: "getState"
                });
                console.log("Retry succeeded:", retryResult.success);
            }
            break;
        }
        
        // Small delay between commands
        await new Promise(resolve => setTimeout(resolve, 100));
    }
}
