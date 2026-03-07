# Screenshot System + AI Control API — Implementation Plan

**Context**: Electron app with main/renderer/preload separation. Existing console forwarding, IPC handlers, and Winston logging.

---

## 1. File Structure

### New Files to Create

| File | Purpose |
|------|---------|
| `emain/emain-screenshot.ts` | Screenshot capture, storage, rotation, and pruning logic |
| `emain/emain-ai-control.ts` | AI control IPC handlers (open/close panel, send message, get state) |
| `emain/emain-screenshot-types.ts` | Shared types for screenshot metadata and API contracts |
| `emain/__tests__/emain-screenshot.test.ts` | Unit tests for screenshot system |
| `emain/__tests__/emain-ai-control.test.ts` | Unit tests for AI control handlers |
| `docs/SCREENSHOT_AI_CONTROL_API.md` | API documentation for external consumers |

### Files to Modify

| File | Changes |
|------|---------|
| `emain/emain-console-forward.ts` | Add optional auto-screenshot on error; accept callback/hook |
| `emain/emain-ipc.ts` | Register new IPC handlers; extend `capture-screenshot` or delegate to emain-screenshot |
| `emain/emain-window.ts` | Import and wire AI control handlers (or keep in emain-ai-control, called from init) |
| `emain/emain.ts` | Initialize screenshot and AI control modules |
| `emain/preload.ts` | Expose new AI control and screenshot APIs via contextBridge |
| `frontend/types/custom.d.ts` | Add `ElectronApi` types for new methods |

---

## 2. Phase Breakdown

### Phase 1: Screenshot System (Capture, Store, Rotate)

**Goal**: Capture screenshots, persist to disk, rotate/prune old files.

**Tasks**:

1. **Create `emain-screenshot-types.ts`**
   - `ScreenshotMetadata`: `{ id, filePath, timestamp, label?, webContentsId? }`
   - `ScreenshotConfig`: `{ maxCount, maxAgeMs, dirPath }`
   - Constants: `DEFAULT_MAX_SCREENSHOTS = 20`, `DEFAULT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000`

2. **Create `emain-screenshot.ts`**
   - `getScreenshotsDir()`: `path.join(getWaveDataDir(), "screenshots")` — ensure exists
   - `captureAndStoreScreenshot(wc: WebContents, rect?: Rectangle, label?: string): Promise<string>` — capture via `wc.capturePage(rect)`, save PNG to `screenshots/YYYY-MM-DD_HH-mm-ss_label.webContentsId.png`, return file path
   - `pruneScreenshots(config?: Partial<ScreenshotConfig>): { pruned: string[]; error?: Error }` — keep newest N, delete older; respect max age
   - `rotateScreenshotsIfNeeded()`: call prune after each capture
   - Reuse patterns from `emain-log.ts` (pruneOldLogs, rotateLogIfNeeded)

3. **Modify `emain-ipc.ts`**
   - Add `ipcMain.handle("capture-and-store-screenshot", ...)` — capture, store, prune, return `{ filePath, dataUrl? }`
   - Optionally extend existing `capture-screenshot` to support `{ store: boolean }` or keep separate handler for clarity

4. **Dependencies**: `getWaveDataDir` from `emain-platform`, `getWaveTabViewByWebContentsId` from `emain-tabview`, `log` from `emain-log`

---

### Phase 2: AI Control IPC Handlers

**Goal**: Expose IPC for external tools (e.g., IDE extensions, CLI) to control Wave AI.

**Tasks**:

1. **Create `emain-ai-control.ts`**
   - `initAiControlHandlers()`: register IPC handlers
   - Handlers:
     - `ai-control:open-panel` (send) — open Wave AI panel for focused tab
     - `ai-control:close-panel` (send) — close Wave AI panel
     - `ai-control:send-message` (invoke) — `(message: string) => Promise<boolean>` — send message to AI input (requires renderer to expose handler)
     - `ai-control:get-panel-state` (invoke) — `() => Promise<{ isOpen: boolean; tabId?: string }>` — query state
     - `ai-control:focus-input` (send) — focus AI input (renderer listens)

2. **Wire handlers**
   - `ai-control:open-panel` / `ai-control:close-panel`: use existing `set-waveai-open` logic; need to send to correct tab (focused)
   - `ai-control:get-panel-state`: get focused tab from `getWaveTabViewByWebContentsId` or window; return `tabView.isWaveAIOpen`
   - `ai-control:send-message` / `ai-control:focus-input`: main sends `ai-control:renderer-*` to renderer; renderer listens and calls WaveAIModel methods

3. **Modify `emain-window.ts` or `emain.ts`**
   - Call `initAiControlHandlers()` during app init (after IPC setup)

4. **Dependencies**: `getWaveTabViewByWebContentsId`, `getWaveWindowByWebContentsId`, focused window/tab resolution

---

### Phase 3: Integration with Console Forwarding (Auto-Screenshot on Errors)

**Goal**: Automatically capture a screenshot when renderer logs `console.error`.

**Tasks**:

1. **Modify `emain-console-forward.ts`**
   - Add optional `onErrorCapture?: (wc: WebContents) => Promise<void>` parameter to `attachConsoleForwarding`
   - When `level === 3` (error): call `onErrorCapture?.(wc)` after logging
   - Throttle: max 1 auto-screenshot per 30 seconds per webContents (avoid spam)

2. **Wire in `emain-tabview.ts`**
   - Pass `onErrorCapture: async (wc) => { await captureAndStoreScreenshot(wc, undefined, "error"); }` to `attachConsoleForwarding`
   - Or: call from a shared hook in `emain-screenshot.ts` that `emain-console-forward` invokes

3. **Config**
   - Respect `WAVE_AUTO_SCREENSHOT_ON_ERROR=0` to disable (default: enabled in dev only)

---

### Phase 4: Preload API Exposure

**Goal**: Expose new APIs to renderer and document for external use.

**Tasks**:

1. **Modify `preload.ts`**
   - `captureAndStoreScreenshot(rect?: Rectangle, label?: string): Promise<{ filePath: string; dataUrl?: string }>`
   - `aiControlOpenPanel(): void`
   - `aiControlClosePanel(): void`
   - `aiControlSendMessage(message: string): Promise<boolean>`
   - `aiControlGetPanelState(): Promise<{ isOpen: boolean; tabId?: string }>`
   - `aiControlFocusInput(): void`
   - `onAiControlSendMessage(callback: (message: string) => void)` — for renderer to receive external messages

2. **Modify `frontend/types/custom.d.ts`**
   - Add corresponding `ElectronApi` entries

3. **Renderer integration**
   - In `wave.ts` or `aipanel`: subscribe to `onAiControlSendMessage` and call `WaveAIModel.getInstance().setMessageAndFocus(message)`

---

### Phase 5: Documentation

**Goal**: Document API for external consumers (IDE extensions, scripts).

**Tasks**:

1. **Create `docs/SCREENSHOT_AI_CONTROL_API.md`**
   - Overview of IPC channels and preload API
   - Usage examples (from Node script, from extension)
   - Environment variables: `WAVE_AUTO_SCREENSHOT_ON_ERROR`, `WAVE_SCREENSHOTS_MAX_COUNT`
   - Screenshot storage location and naming
   - Security considerations (who can invoke these)

2. **Update `AGENTS.md`**
   - Add references to new modules and docs

---

## 3. File Descriptions (Summary)

| File | Contents |
|------|----------|
| `emain-screenshot-types.ts` | Types, constants, config for screenshot system |
| `emain-screenshot.ts` | `captureAndStoreScreenshot`, `pruneScreenshots`, `getScreenshotsDir`, `rotateScreenshotsIfNeeded` |
| `emain-ai-control.ts` | `initAiControlHandlers`, IPC handlers for open/close/send/get-state/focus |
| `emain-console-forward.ts` | `onErrorCapture` callback, throttle, `WAVE_AUTO_SCREENSHOT_ON_ERROR` |
| `emain-ipc.ts` | `capture-and-store-screenshot` handler |
| `emain.ts` | `initAiControlHandlers()` call |
| `preload.ts` | New `api` methods |
| `custom.d.ts` | `ElectronApi` types |

---

## 4. Dependencies (Existing Code to Import/Use)

| Module | Imports |
|--------|---------|
| `emain-screenshot.ts` | `getWaveDataDir` from `./emain-platform`, `log` from `./emain-log`, `WebContents`, `Rectangle` from `electron`, `fs`, `path` |
| `emain-ai-control.ts` | `getWaveTabViewByWebContentsId` from `./emain-tabview`, `focusedWaveWindow`, `getWaveWindowByWebContentsId` from `./emain-window`, `ipcMain` from `electron` |
| `emain-console-forward.ts` | `captureAndStoreScreenshot` from `./emain-screenshot` (optional, to avoid circular deps: use callback injection) |

**Circular dependency avoidance**: `emain-console-forward` should NOT import `emain-screenshot` directly. Instead, `emain-tabview` passes `onErrorCapture` that calls `captureAndStoreScreenshot`. Thus `emain-console-forward` stays generic.

---

## 5. Testing Strategy

### Unit Tests (Vitest)

| Component | Tests |
|-----------|-------|
| `emain-screenshot` | `pruneScreenshots` with mock fs; `getScreenshotsDir` returns correct path; `captureAndStoreScreenshot` mocks `capturePage` |
| `emain-ai-control` | Mock `getWaveTabViewByWebContentsId`, verify IPC handlers call correct logic |

### Integration / Manual

| Scenario | How to Test |
|----------|-------------|
| Capture and store | Call `api.captureAndStoreScreenshot()` from renderer, check `~/.../waveterm/screenshots/` |
| Prune | Create 25 screenshots, capture one more, verify only 20 remain |
| Auto-screenshot on error | `console.error("test")` in renderer, verify screenshot created |
| AI open/close | Call `api.aiControlOpenPanel()`, verify panel opens |
| AI send message | Call `api.aiControlSendMessage("hello")`, verify message appears in input |

### E2E (Playwright)

- Optional: `tests/screenshot-ai-control.spec.ts` — invoke IPC via CDP, assert screenshot file exists, panel state.

---

## 6. Estimated Effort

| Phase | Effort | Notes |
|-------|--------|-------|
| Phase 1: Screenshot system | 4–6 hours | Core logic, storage, prune |
| Phase 2: AI control IPC | 3–4 hours | Handlers + renderer integration |
| Phase 3: Console integration | 1–2 hours | Callback + throttle |
| Phase 4: Preload API | 1–2 hours | Exposure + types |
| Phase 5: Documentation | 1–2 hours | API doc + AGENTS.md |
| **Total** | **10–16 hours** | |

---

## 7. Step-by-Step Implementation Order

1. **Phase 1.1**: Create `emain-screenshot-types.ts` (types, constants)
2. **Phase 1.2**: Create `emain-screenshot.ts` (capture, store, prune)
3. **Phase 1.3**: Add `capture-and-store-screenshot` handler in `emain-ipc.ts`
4. **Phase 1.4**: Add `captureAndStoreScreenshot` to preload + `custom.d.ts`
5. **Phase 2.1**: Create `emain-ai-control.ts` with `initAiControlHandlers`
6. **Phase 2.2**: Add renderer listener for `ai-control:renderer-send-message` in `waveai-model` or `wave.ts`
7. **Phase 2.3**: Call `initAiControlHandlers()` from `emain.ts`
8. **Phase 3.1**: Add `onErrorCapture` to `attachConsoleForwarding`
9. **Phase 3.2**: In `emain-tabview`, pass `onErrorCapture` that calls `captureAndStoreScreenshot`
10. **Phase 4.1**: Add all AI control methods to preload + `custom.d.ts`
11. **Phase 5.1**: Write `docs/SCREENSHOT_AI_CONTROL_API.md`
12. **Phase 5.2**: Add unit tests for `emain-screenshot` and `emain-ai-control`

---

## 8. Key Code Snippets

### 8.1 `emain-screenshot.ts` — capture and store

```typescript
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { Rectangle, WebContents } from "electron";
import fs from "fs";
import path from "path";
import { getWaveDataDir } from "./emain-platform";
import { log } from "./emain-log";

const DEFAULT_MAX_SCREENSHOTS = 20;
const DEFAULT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function getScreenshotsDir(): string {
    const dir = path.join(getWaveDataDir(), "screenshots");
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
}

export async function captureAndStoreScreenshot(
    wc: WebContents,
    rect?: Rectangle,
    label = "unknown"
): Promise<string> {
    const image = await wc.capturePage(rect ?? undefined);
    const buffer = image.toPNG();
    const now = new Date();
    const safeLabel = label.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 32);
    const fileName = `${now.toISOString().slice(0, 19).replace(/[:-]/g, "-")}_${safeLabel}_${wc.id}.png`;
    const filePath = path.join(getScreenshotsDir(), fileName);
    await fs.promises.writeFile(filePath, buffer);
    rotateScreenshotsIfNeeded();
    log("screenshot saved:", filePath);
    return filePath;
}

export function pruneScreenshots(maxCount = DEFAULT_MAX_SCREENSHOTS): { pruned: string[]; error?: Error } {
    const dir = getScreenshotsDir();
    const files = fs.readdirSync(dir)
        .filter((f) => f.endsWith(".png"))
        .map((f) => ({ name: f, path: path.join(dir, f), mtime: fs.statSync(path.join(dir, f)).mtimeMs }))
        .sort((a, b) => b.mtime - a.mtime);
    const toDelete = files.slice(maxCount);
    const pruned: string[] = [];
    let err: Error | undefined;
    for (const f of toDelete) {
        try {
            fs.unlinkSync(f.path);
            pruned.push(f.name);
        } catch (e) {
            err = e as Error;
        }
    }
    return { pruned, error: err };
}

function rotateScreenshotsIfNeeded(): void {
    pruneScreenshots(DEFAULT_MAX_SCREENSHOTS);
}
```

### 8.2 `emain-console-forward.ts` — onErrorCapture

```typescript
// Add to attachConsoleForwarding signature:
export function attachConsoleForwarding(
    wc: WebContents,
    label = "renderer",
    opts?: { onErrorCapture?: (wc: WebContents) => Promise<void>; throttleMs?: number }
): void {
    const { onErrorCapture, throttleMs = 30_000 } = opts ?? {};
    const lastErrorCapture = new Map<number, number>(); // wc.id -> timestamp

    wc.on("console-message", async (_ev, level, message, line, file) => {
        // ... existing logging ...

        if (level === 3 && onErrorCapture && isDev) {
            const now = Date.now();
            const last = lastErrorCapture.get(wc.id) ?? 0;
            if (now - last >= throttleMs) {
                lastErrorCapture.set(wc.id, now);
                onErrorCapture(wc).catch((e) => console.error("onErrorCapture failed:", e));
            }
        }
    });
}
```

### 8.3 `emain-ai-control.ts` — open/close handlers

```typescript
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { ipcMain } from "electron";
import { getWaveTabViewByWebContentsId } from "./emain-tabview";
import { focusedWaveWindow } from "./emain-window";

export function initAiControlHandlers(): void {
    ipcMain.on("ai-control:open-panel", (event) => {
        const tabView = getWaveTabViewByWebContentsId(event.sender.id);
        if (tabView) {
            tabView.isWaveAIOpen = true;
            event.sender.send("ai-control:set-panel-open", true);
        }
    });

    ipcMain.on("ai-control:close-panel", (event) => {
        const tabView = getWaveTabViewByWebContentsId(event.sender.id);
        if (tabView) {
            tabView.isWaveAIOpen = false;
            event.sender.send("ai-control:set-panel-open", false);
        }
    });

    ipcMain.handle("ai-control:get-panel-state", (event) => {
        const tabView = getWaveTabViewByWebContentsId(event.sender.id);
        return {
            isOpen: tabView?.isWaveAIOpen ?? false,
            tabId: tabView?.waveTabId,
        };
    });

    // ai-control:send-message requires main to forward to renderer; renderer listens and calls WaveAIModel
    ipcMain.on("ai-control:send-message", (event, message: string) => {
        event.sender.send("ai-control:renderer-send-message", message);
    });
}
```

---

## 9. Testing Checklist

- [ ] `captureAndStoreScreenshot` creates file in `getWaveDataDir()/screenshots/`
- [ ] `pruneScreenshots(5)` keeps only 5 newest files
- [ ] `api.captureAndStoreScreenshot()` returns `{ filePath }` from renderer
- [ ] `console.error("x")` in dev triggers screenshot (throttled)
- [ ] `api.aiControlOpenPanel()` opens AI panel
- [ ] `api.aiControlClosePanel()` closes AI panel
- [ ] `api.aiControlGetPanelState()` returns correct `isOpen`
- [ ] `api.aiControlSendMessage("hi")` populates AI input (renderer listens)
- [ ] `WAVE_AUTO_SCREENSHOT_ON_ERROR=0` disables auto-screenshot
- [ ] Unit tests pass: `npm run test -- emain-screenshot emain-ai-control`
