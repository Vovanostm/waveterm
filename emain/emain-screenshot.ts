// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import * as electron from "electron";
import * as fs from "fs";
import * as path from "path";
import { getWaveDataDir } from "./emain-platform";
import { log } from "./emain-log";

const MAX_SCREENSHOTS = 20;
const SCREENSHOT_DIR_NAME = "screenshots";
const SCREENSHOT_MAX_AGE_DAYS = 7;

interface ScreenshotMetadata {
    filename: string;
    timestamp: number;
    context?: string;
    source?: "manual" | "auto" | "error";
    webContentsId?: number;
    size?: number;
}

/**
 * Get the screenshots directory path
 */
export function getScreenshotDir(): string {
    return path.join(getWaveDataDir(), SCREENSHOT_DIR_NAME);
}

/**
 * Ensure screenshots directory exists
 */
function ensureScreenshotDir(): void {
    const dir = getScreenshotDir();
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        log(`[Screenshot] Created directory: ${dir}`);
    }
}

/**
 * Generate timestamp-based filename
 */
function generateFilename(context?: string): string {
    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, "-").slice(0, -5); // YYYY-MM-DDTHH-mm-ss
    const contextStr = context ? `_${context.replace(/[^a-zA-Z0-9-]/g, "_")}` : "";
    return `${timestamp}${contextStr}.png`;
}

/**
 * Get metadata file path for a screenshot
 */
function getMetadataPath(screenshotPath: string): string {
    return screenshotPath.replace(/\.png$/, ".json");
}

/**
 * Save screenshot metadata
 */
function saveMetadata(screenshotPath: string, metadata: ScreenshotMetadata): void {
    const metadataPath = getMetadataPath(screenshotPath);
    try {
        fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
    } catch (error) {
        log(`[Screenshot] Failed to save metadata: ${error.message}`);
    }
}

/**
 * Load screenshot metadata
 */
function loadMetadata(screenshotPath: string): ScreenshotMetadata | null {
    const metadataPath = getMetadataPath(screenshotPath);
    try {
        if (fs.existsSync(metadataPath)) {
            const data = fs.readFileSync(metadataPath, "utf8");
            return JSON.parse(data);
        }
    } catch (error) {
        log(`[Screenshot] Failed to load metadata: ${error.message}`);
    }
    return null;
}

/**
 * List all screenshots with metadata
 */
export function listScreenshots(): ScreenshotMetadata[] {
    ensureScreenshotDir();
    const dir = getScreenshotDir();
    
    try {
        const files = fs.readdirSync(dir)
            .filter(f => f.endsWith(".png"))
            .map(filename => {
                const fullPath = path.join(dir, filename);
                const stats = fs.statSync(fullPath);
                const metadata = loadMetadata(fullPath) || {
                    filename,
                    timestamp: stats.mtimeMs,
                    size: stats.size,
                };
                return metadata;
            })
            .sort((a, b) => b.timestamp - a.timestamp); // Newest first
        
        return files;
    } catch (error) {
        log(`[Screenshot] Failed to list screenshots: ${error.message}`);
        return [];
    }
}

/**
 * Prune old screenshots (keep max MAX_SCREENSHOTS, delete files older than MAX_AGE_DAYS)
 */
export function pruneScreenshots(): { deleted: number; kept: number } {
    ensureScreenshotDir();
    const dir = getScreenshotDir();
    let deleted = 0;
    let kept = 0;
    
    try {
        const screenshots = listScreenshots();
        const now = Date.now();
        const maxAge = SCREENSHOT_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
        
        screenshots.forEach((meta, index) => {
            const fullPath = path.join(dir, meta.filename);
            const metadataPath = getMetadataPath(fullPath);
            const age = now - meta.timestamp;
            
            // Delete if: older than MAX_AGE_DAYS OR beyond MAX_SCREENSHOTS limit
            if (age > maxAge || index >= MAX_SCREENSHOTS) {
                try {
                    if (fs.existsSync(fullPath)) {
                        fs.unlinkSync(fullPath);
                    }
                    if (fs.existsSync(metadataPath)) {
                        fs.unlinkSync(metadataPath);
                    }
                    deleted++;
                } catch (error) {
                    log(`[Screenshot] Failed to delete ${meta.filename}: ${error.message}`);
                }
            } else {
                kept++;
            }
        });
        
        if (deleted > 0) {
            log(`[Screenshot] Pruned ${deleted} old screenshots, kept ${kept}`);
        }
    } catch (error) {
        log(`[Screenshot] Failed to prune screenshots: ${error.message}`);
    }
    
    return { deleted, kept };
}

/**
 * Capture screenshot from webContents and save to disk
 */
export async function captureAndStoreScreenshot(
    webContents: electron.WebContents,
    options: {
        rect?: electron.Rectangle;
        context?: string;
        source?: "manual" | "auto" | "error";
    } = {}
): Promise<{ success: boolean; filepath?: string; error?: string }> {
    ensureScreenshotDir();
    
    try {
        // Wait for dom-ready if needed
        if (webContents.isLoading()) {
            await new Promise<void>((resolve) => {
                webContents.once("dom-ready", () => resolve());
            });
        }
        
        // Capture screenshot
        const image = await webContents.capturePage(options.rect);
        const buffer = image.toPNG();
        
        // Generate filename and path
        const filename = generateFilename(options.context);
        const filepath = path.join(getScreenshotDir(), filename);
        
        // Save screenshot
        fs.writeFileSync(filepath, buffer);
        
        // Save metadata
        const metadata: ScreenshotMetadata = {
            filename,
            timestamp: Date.now(),
            context: options.context,
            source: options.source || "manual",
            webContentsId: webContents.id,
            size: buffer.length,
        };
        saveMetadata(filepath, metadata);
        
        log(`[Screenshot] Captured and saved: ${filename} (${(buffer.length / 1024).toFixed(1)}KB)`);
        
        // Prune old screenshots after saving
        pruneScreenshots();
        
        return { success: true, filepath };
    } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        log(`[Screenshot] Failed to capture: ${errorMsg}`);
        return { success: false, error: errorMsg };
    }
}

/**
 * Get screenshot file path
 */
export function getScreenshotPath(filename: string): string {
    return path.join(getScreenshotDir(), filename);
}

/**
 * Read screenshot as base64 data URL (for backward compatibility with existing API)
 */
export function readScreenshotAsDataUrl(filename: string): string | null {
    try {
        const filepath = getScreenshotPath(filename);
        if (!fs.existsSync(filepath)) {
            return null;
        }
        const buffer = fs.readFileSync(filepath);
        return `data:image/png;base64,${buffer.toString("base64")}`;
    } catch (error) {
        log(`[Screenshot] Failed to read screenshot: ${error.message}`);
        return null;
    }
}
