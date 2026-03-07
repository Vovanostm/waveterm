# AI Control API Design for Wave Terminal

## Overview

The AI Control API enables AI agents to programmatically navigate, interact with, and verify the Wave Terminal application. It is **dev-only** for security and intended for automation, testing, and AI-assisted development workflows.

---

## 1. IPC Channel Structure

**Recommendation: Single `ai-control` channel with command discrimination**

| Approach | Pros | Cons |
|----------|------|------|
| **Single channel** | One handler, unified validation, easier rate limiting, simpler preload | Slightly larger payloads (command field) |
| **Multiple channels** | Per-command handlers, smaller payloads | More IPC surface, harder to secure uniformly |

**Chosen: Single `ai-control` channel**

- One `ipcMain.handle("ai-control", ...)` in main process
- One `getApi().aiControl(request)` in preload
- All commands validated through a single security gate
- Easier to add dev-only guard, rate limiting, and audit logging in one place

```typescript
// Invocation
const result = await getApi().aiControl({ command: "click", selector: "[data-testid=submit]" });
```

---

## 2. Command Format

**Unified request envelope:**

```typescript
type AiControlRequest = {
    id?: string;                    // Optional correlation ID for logging
    command: AiControlCommand;
    options?: Record<string, unknown>;
};

type AiControlCommand =
    | { type: "navigate"; url: string }
    | { type: "click"; selector: string; options?: ClickOptions }
    | { type: "type"; selector: string; text: string; options?: TypeOptions }
    | { type: "evaluate"; expression: string; options?: EvaluateOptions }
    | { type: "screenshot"; options?: ScreenshotOptions }
    | { type: "waitFor"; options: WaitForOptions }
    | { type: "verify"; options: VerifyOptions };
```

**Command-specific options:**

```typescript
interface ClickOptions {
    button?: "left" | "right";
    clickCount?: number;
    timeout?: number;  // ms
}

interface TypeOptions {
    delay?: number;   // ms between keystrokes
    clear?: boolean; // clear before typing
    timeout?: number;
}

interface EvaluateOptions {
    timeout?: number;
    userGesture?: boolean;  // for APIs that require user activation
}

interface ScreenshotOptions {
    rect?: { x: number; y: number; width: number; height: number };
    fullPage?: boolean;     // capture full scrollable area (via renderer)
    includeMetadata?: boolean;  // return filename, timestamp
}

interface WaitForOptions {
    selector?: string;     // wait until element exists
    timeout?: number;       // max wait ms
    state?: "visible" | "attached" | "hidden";
}

interface VerifyOptions {
    selector: string;
    attribute?: string;    // e.g. "disabled", "value"
    text?: string;        // innerText contains
    count?: number;       // expected match count
}
```

**Alternative: flat command object (simpler for AI parsing)**

```typescript
type AiControlRequest =
    | { command: "navigate"; url: string }
    | { command: "click"; selector: string; button?: "left" | "right"; timeout?: number }
    | { command: "type"; selector: string; text: string; clear?: boolean; timeout?: number }
    | { command: "evaluate"; expression: string; userGesture?: boolean; timeout?: number }
    | { command: "screenshot"; rect?: Rectangle; includeMetadata?: boolean }
    | { command: "waitFor"; selector?: string; timeout?: number; state?: "visible" | "attached" }
    | { command: "verify"; selector: string; attribute?: string; text?: string; count?: number };
```

**Recommendation:** Use the flat format for simpler AI consumption and smaller payloads.

---

## 3. Response Format

**Unified response envelope:**

```typescript
type AiControlResponse = {
    success: boolean;
    command: string;           // echo back for correlation
    data?: unknown;            // command-specific result
    error?: string;            // human-readable error
    screenshot?: string;       // base64 PNG or data URL (when requested)
    screenshotPath?: string;   // file path when stored to disk
    timestamp: number;         // Unix ms
};
```

**Per-command `data` shapes:**

| Command | `data` on success |
|---------|--------------------|
| `navigate` | `{ url: string }` |
| `click` | `{ clicked: true }` |
| `type` | `{ typed: number }` (char count) |
| `evaluate` | `{ value: unknown }` (JSON-serializable result) |
| `screenshot` | `{ path?: string, width: number, height: number }` |
| `waitFor` | `{ found: true, elapsed: number }` |
| `verify` | `{ matched: boolean, count?: number, value?: unknown }` |

**Example responses:**

```json
{
  "success": true,
  "command": "click",
  "data": { "clicked": true },
  "timestamp": 1709769600000
}
```

```json
{
  "success": false,
  "command": "verify",
  "error": "Selector '[data-testid=modal]' not found within 5000ms",
  "timestamp": 1709769600000
}
```

```json
{
  "success": true,
  "command": "screenshot",
  "data": { "path": "/path/to/ai-control/screenshots/ai-ctrl-001.png", "width": 1920, "height": 1080 },
  "screenshot": "data:image/png;base64,...",
  "timestamp": 1709769600000
}
```

---

## 4. Async Operations (waitFor, Animations)

**Strategy: Promise-based with configurable timeout**

| Operation | Approach |
|-----------|----------|
| `waitFor` | Poll `document.querySelector` in renderer via `executeJavaScript` until found or timeout. Use `requestAnimationFrame` or `setTimeout` loop. |
| Animations | `waitFor` with `state: "visible"` + optional `delay` after click/type. Add optional `waitAfter` ms to commands. |

**Implementation sketch for `waitFor`:**

```typescript
// Main process sends IPC to renderer: "run-wait-for"
// Renderer executes:
const waitForElement = (selector: string, timeout: number, state: "visible" | "attached") => {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      const el = document.querySelector(selector);
      const elapsed = Date.now() - start;
      if (elapsed > timeout) {
        reject(new Error(`Timeout: ${selector} not found`));
        return;
      }
      if (el) {
        const visible = state === "attached" || (el as HTMLElement).offsetParent != null;
        if (visible) {
          resolve({ found: true, elapsed });
          return;
        }
      }
      requestAnimationFrame(check);
    };
    check();
  });
};
```

**Alternative:** Use `webContents.executeJavaScript` with an inline async IIFE that polls. Main process awaits the promise.

---

## 5. Security Considerations and Mitigations

| Risk | Mitigation |
|------|------------|
| **Production exposure** | Guard: `if (!isDev) return { success: false, error: "AI Control API is dev-only" }` |
| **Selector injection** | Validate selector: alphanumeric, `[]`, `#`, `.`, `:`, ` `, `>`, `+`, `~` only. Reject `script`, `javascript:`, `onclick`, etc. |
| **evaluate code injection** | Sandbox: allow only specific patterns (e.g. `document.querySelector`, `element.click`, `element.value`). Or use a DSL instead of raw JS. |
| **Rate limiting** | Token bucket: e.g. 30 commands/min, 5 screenshots/min. Return 429 with retry-after. |
| **Screenshot storage** | Store only in dev data dir, 20-item rotation, no sensitive paths in filenames |
| **External access** | If HTTP/WS server added: bind to 127.0.0.1 only, require WAVETERM_AI_CONTROL=1 |

**Selector validation (strict):**

```typescript
const SAFE_SELECTOR_REGEX = /^[\w\s\[\]\.\#\:\-\>\+\~\*\"\'\,\=]+$/;
function validateSelector(s: string): boolean {
  if (s.length > 500) return false;
  return SAFE_SELECTOR_REGEX.test(s) && !/script|javascript:|on\w+\s*=/i.test(s);
}
```

**evaluate sandbox options:**

1. **Restricted whitelist**: Only allow `document.querySelector`, `element.innerText`, `element.value`, `element.click`, etc. via a small DSL.
2. **Timeout + isolation**: Run in `executeJavaScript` with 5s timeout. Block `fetch`, `XMLHttpRequest`, `eval`, `Function` via static analysis (regex on expression).
3. **Recommendation**: Start with timeout + length limit (e.g. 2000 chars). Add whitelist in v2 if needed.

---

## 6. Screenshot Storage

**Directory:** `{getWaveDataDir()}/ai-control/screenshots/`

**Filename format:** `ai-ctrl-{index}.png` where index is 0–19 (circular).

**Rotation strategy:**

- Keep exactly 20 files: `ai-ctrl-000.png` … `ai-ctrl-019.png`
- On each new screenshot: overwrite `ai-ctrl-{nextIndex}.png`, increment index mod 20
- Optional: `ai-ctrl-metadata.json` with `{ index: number, lastUpdated: number }` for debugging

**Metadata JSON (optional):**

```json
{
  "files": [
    { "path": "ai-ctrl-000.png", "timestamp": 1709769600000, "command": "screenshot" }
  ],
  "rotationIndex": 5
}
```

**Cleanup:** On app start (dev only), ensure directory exists. No automatic prune of old files beyond rotation.

---

## 7. Complete TypeScript Types

```typescript
// emain/ai-control/types.ts

// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export type AiControlRequest =
    | { command: "navigate"; url: string }
    | { command: "click"; selector: string; button?: "left" | "right"; timeout?: number }
    | { command: "type"; selector: string; text: string; clear?: boolean; timeout?: number }
    | { command: "evaluate"; expression: string; userGesture?: boolean; timeout?: number }
    | { command: "screenshot"; rect?: Electron.Rectangle; includeMetadata?: boolean }
    | { command: "waitFor"; selector?: string; timeout?: number; state?: "visible" | "attached" }
    | { command: "verify"; selector: string; attribute?: string; text?: string; count?: number };

export type AiControlResponse = {
    success: boolean;
    command: string;
    data?: unknown;
    error?: string;
    screenshot?: string;
    screenshotPath?: string;
    timestamp: number;
};

export const AI_CONTROL_SCREENSHOT_MAX = 20;
export const AI_CONTROL_RATE_LIMIT_COMMANDS = 30;  // per minute
export const AI_CONTROL_RATE_LIMIT_SCREENSHOTS = 5; // per minute
```

---

## 8. IPC Message Formats

### Request (Renderer → Main)

```typescript
// Channel: "ai-control"
// Method: ipcRenderer.invoke("ai-control", request: AiControlRequest)
// Returns: Promise<AiControlResponse>
```

### Response (Main → Renderer)

Returned as resolved promise value from `invoke`. No separate event.

### External Access (Optional, Dev-Only)

If an HTTP server is added for external AI agents:

```
POST http://127.0.0.1:39222/ai-control
Content-Type: application/json

{ "command": "screenshot" }

Response: 200 OK, application/json
{ "success": true, "command": "screenshot", "data": {...}, "timestamp": ... }
```

---

## 9. File Structure

### New Files

| Path | Purpose |
|------|---------|
| `emain/ai-control/types.ts` | TypeScript types for request/response |
| `emain/ai-control/validator.ts` | Selector validation, rate limiting |
| `emain/ai-control/screenshot-store.ts` | 20-item rotation, file I/O |
| `emain/ai-control/handler.ts` | Command dispatch, executeJavaScript, capturePage |
| `emain/ai-control/index.ts` | Init, register IPC handler |

### Modified Files

| Path | Changes |
|------|---------|
| `emain/emain-ipc.ts` | Call `initAiControlHandlers()` from `initIpcHandlers()` (when isDev) |
| `emain/preload.ts` | Add `aiControl: (req) => ipcRenderer.invoke("ai-control", req)` |
| `frontend/types/custom.d.ts` | Extend `ElectronApi` with `aiControl(request: AiControlRequest): Promise<AiControlResponse>` |

### Directory Layout

```
emain/
  ai-control/
    index.ts         # initAiControlHandlers()
    types.ts         # AiControlRequest, AiControlResponse
    validator.ts     # validateSelector, checkRateLimit
    screenshot-store.ts  # saveScreenshot, getRotationIndex
    handler.ts       # handleAiControlCommand()
```

---

## 10. Integration with Console Forwarding

**Logging:** Use existing `log()` from `emain-log.ts` for audit trail:

```typescript
log("[AI-CONTROL]", command, success ? "OK" : "FAIL", error ?? "");
```

**Optional:** Forward AI control events to terminal (like console forwarding) when `WAVE_LOG_LEVEL=verbose`:

```typescript
if (process.env.WAVE_LOG_LEVEL === "verbose") {
  process.stdout.write(`[AI-CONTROL] ${command} ${success ? "OK" : "FAIL"}\n`);
}
```

**No changes to `emain-console-forward.ts`** — console forwarding is for renderer `console.*`. AI control logging is main-process-only and goes through `log()`.

---

## 11. Implementation Order

1. **Phase 1:** Types, validator, screenshot store, handler skeleton
2. **Phase 2:** Implement `navigate`, `click`, `type`, `screenshot` (reuse existing `capturePage`)
3. **Phase 3:** Implement `evaluate`, `waitFor`, `verify`
4. **Phase 4:** Rate limiting, dev guard, preload + ElectronApi
5. **Phase 5 (optional):** HTTP server for external AI agents

---

## 12. Example Usage (from Renderer)

```typescript
const api = getApi();

// Navigate (if applicable - Wave is SPA, may need internal route)
await api.aiControl({ command: "navigate", url: "wave://workspace/abc" });

// Click button
await api.aiControl({ command: "click", selector: "[data-testid=submit]", timeout: 5000 });

// Type into input
await api.aiControl({ command: "type", selector: "#search", text: "hello", clear: true });

// Wait for modal
await api.aiControl({ command: "waitFor", selector: "[role=dialog]", timeout: 3000 });

// Verify element exists
const r = await api.aiControl({ command: "verify", selector: ".success-message", text: "Saved" });
if (r.success && r.data?.matched) { /* ... */ }

// Screenshot with storage
const shot = await api.aiControl({ command: "screenshot", includeMetadata: true });
// shot.screenshotPath, shot.screenshot (base64)
```

---

## Appendix: Security Checklist

- [ ] `isDev` guard at handler entry
- [ ] Selector validation (length, charset, no script/event handlers)
- [ ] `evaluate` expression length limit (e.g. 2000 chars)
- [ ] `evaluate` timeout (e.g. 5s)
- [ ] Rate limiting (commands + screenshots)
- [ ] Screenshots only in `{dataDir}/ai-control/screenshots/`
- [ ] No exposure of `ai-control` in production preload
