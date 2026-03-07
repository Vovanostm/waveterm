# AI Control API для Wave Terminal

## Обзор

AI Control API позволяет AI агентам взаимодействовать с Wave Terminal программно: навигировать, кликать, вводить текст, выполнять скрипты и делать скриншоты для верификации.

**🔒 Security**: API работает **только в dev mode** (`isDev === true`) и полностью отключен в production builds.

---

## Архитектура

```
AI Agent (MCP / External)
    ↓
Frontend API: getApi().aiControl(command)
    ↓
Preload Bridge (contextBridge)
    ↓
IPC Channel: "ai-control"
    ↓
Main Process: emain-ai-control.ts
    ↓
webContents.executeJavaScript()
    ↓
Renderer Process (React app)
```

---

## 🚀 Быстрый Старт

### Из Frontend (TypeScript)

```typescript
// Click button
const result = await getApi().aiControl({
    command: "click",
    selector: '[data-testid="theme-select-trigger"]',
    timeout: 5000
});

console.log(result);
// {
//     success: true,
//     command: "click",
//     data: { found: true, tagName: "DIV", id: "", className: "select__trigger" },
//     timestamp: 1709764800000
// }

// Type text
await getApi().aiControl({
    command: "type",
    selector: 'input[type="text"]',
    text: "Hello World"
});

// Capture screenshot
const screenshot = await getApi().aiControl({
    command: "screenshot",
    context: "after_click"
});
console.log(screenshot.screenshotPath);
// "/Users/username/.wave/screenshots/2026-03-06T22-15-30_after_click.png"
```

### Из External Script (Node.js)

```javascript
// Используйте Playwright MCP для подключения к Electron через CDP
const { chromium } = require('playwright');

const browser = await chromium.connectOverCDP('http://localhost:9222');
const context = browser.contexts()[0];
const page = context.pages()[0];

// Evaluate AI control command
const result = await page.evaluate(async () => {
    return await window.api.aiControl({
        command: "click",
        selector: '[data-testid="settings-button"]'
    });
});

console.log(result);
```

---

## 📚 API Reference

### Commands

#### 1. `click` - Click Element

**Parameters**:
- `selector` (string, required): CSS selector
- `timeout` (number, optional): Max wait time in ms (default: 5000)

**Returns**:
```typescript
{
    success: boolean;
    data: {
        found: boolean;
        tagName: string;
        id: string;
        className: string;
    };
}
```

**Example**:
```typescript
await getApi().aiControl({
    command: "click",
    selector: '[data-testid="close-button"]'
});
```

---

#### 2. `type` - Type Text

**Parameters**:
- `selector` (string, required): CSS selector for input element
- `text` (string, required): Text to type
- `clear` (boolean, optional): Clear existing value first (default: false)

**Returns**:
```typescript
{
    success: boolean;
    data: {
        found: boolean;
        value: string; // Current value after typing
    };
}
```

**Example**:
```typescript
await getApi().aiControl({
    command: "type",
    selector: '#search-input',
    text: "terminal emulator",
    clear: true
});
```

---

#### 3. `evaluate` - Execute JavaScript

**Parameters**:
- `script` (string, required): JavaScript code to execute (max 2000 chars)
- `timeout` (number, optional): Max execution time in ms (default: 5000)

**Returns**:
```typescript
{
    success: boolean;
    data: any; // Result of script execution
}
```

**Example**:
```typescript
const result = await getApi().aiControl({
    command: "evaluate",
    script: "document.querySelectorAll('.block').length"
});
console.log(result.data); // 5
```

**⚠️ Security**: Scripts are sandboxed but have full DOM access. Only use in dev mode!

---

#### 4. `waitFor` - Wait for Element

**Parameters**:
- `selector` (string, required): CSS selector to wait for
- `timeout` (number, optional): Max wait time in ms (default: 5000)

**Returns**:
```typescript
{
    success: boolean;
    data: {
        found: boolean;
        tagName: string;
        visible: boolean; // offsetParent !== null
    };
}
```

**Example**:
```typescript
await getApi().aiControl({
    command: "waitFor",
    selector: '.loading-spinner',
    timeout: 10000
});
```

---

#### 5. `getState` - Get Current State

**Parameters**: None

**Returns**:
```typescript
{
    success: boolean;
    data: {
        url: string;
        title: string;
        readyState: "loading" | "interactive" | "complete";
        activeElement: {
            tagName: string;
            id: string;
            className: string;
        } | null;
    };
}
```

**Example**:
```typescript
const state = await getApi().aiControl({
    command: "getState"
});
console.log(state.data);
// {
//     url: "http://localhost:5173/",
//     title: "Wave Terminal",
//     readyState: "complete",
//     activeElement: { tagName: "INPUT", id: "search", className: "" }
// }
```

---

#### 6. `screenshot` - Capture Screenshot

**Parameters**:
- `rect` (Rectangle, optional): Capture specific area (default: full window)
- `context` (string, optional): Context label for filename (default: "ai-control")

**Returns**:
```typescript
{
    success: boolean;
    screenshotPath: string; // Full path to saved PNG
    timestamp: number;
}
```

**Example**:
```typescript
const screenshot = await getApi().aiControl({
    command: "screenshot",
    context: "settings_page"
});
console.log(screenshot.screenshotPath);
// "/Users/username/.wave/screenshots/2026-03-06T22-15-30_settings_page.png"
```

---

## 🔒 Security Features

### 1. Dev-Only Mode
- API полностью отключен когда `isDev === false`
- Все команды возвращают `{ success: false, error: "Only available in dev mode" }`

### 2. Selector Validation
- Max length: 500 characters
- Blocked patterns: `script`, `javascript:`, `on*` event handlers, `<`, `>`, `eval`, `function`

### 3. Script Sandboxing
- Max length: 2000 characters
- Timeout: 5 seconds
- No access to Node.js APIs (renderer only)

### 4. Rate Limiting
- **Commands**: Max 30 per minute
- **Screenshots**: Max 5 per minute
- Per-webContents tracking

### 5. Screenshot Rotation
- Max 20 screenshots stored
- Automatic cleanup of old files (7+ days)
- Stored in `~/.wave/screenshots/`

---

## 📊 Screenshot System

### Auto-Screenshot on Errors

По умолчанию, система автоматически делает скриншоты при появлении **ERROR** в console logs:

```
[tab:1] [ERROR] Uncaught TypeError: Cannot read property 'foo'
→ Auto-screenshot saved: ~/.wave/screenshots/2026-03-06T22-15-30_error_app.tsx_42.png
```

**Throttling**: Max 1 auto-screenshot per 10 seconds per tab.

**Disable**:
```bash
WAVE_AUTO_SCREENSHOT=false task dev
```

### Manual Screenshots

```typescript
// Via AI Control API
const result = await getApi().aiControl({
    command: "screenshot",
    context: "test_scenario_1"
});

// Via direct screenshot API
const result = await getApi().captureScreenshotToDisk({
    context: "manual_capture"
});
```

### List Screenshots

```typescript
const screenshots = await getApi().listScreenshots();
console.log(screenshots);
// [
//     {
//         filename: "2026-03-06T22-15-30_error_app.tsx_42.png",
//         timestamp: 1709764530000,
//         context: "error_app.tsx_42",
//         source: "error",
//         size: 125847
//     },
//     ...
// ]
```

### Storage Details

- **Location**: `~/.wave/screenshots/`
- **Format**: PNG
- **Naming**: `YYYY-MM-DDTHH-mm-ss_[context].png`
- **Metadata**: Stored in `.json` files alongside images
- **Rotation**: Keeps max 20 files, deletes oldest when limit exceeded
- **Age limit**: Deletes files older than 7 days

---

## 🎯 Use Cases

### 1. Automated Testing

```typescript
// Test theme switching
await getApi().aiControl({
    command: "click",
    selector: '[data-testid="theme-select-trigger"]'
});

await getApi().aiControl({
    command: "click",
    selector: '[data-testid="theme-select-option-dark"]'
});

const screenshot = await getApi().aiControl({
    command: "screenshot",
    context: "dark_theme_applied"
});

// Verify
const state = await getApi().aiControl({
    command: "evaluate",
    script: "document.documentElement.getAttribute('data-theme')"
});
console.assert(state.data === "dark", "Theme should be dark");
```

### 2. AI Agent Debugging

```typescript
// AI agent encounters error, captures context
const error = "Failed to load component";

// Capture current state
const state = await getApi().aiControl({ command: "getState" });

// Capture screenshot
const screenshot = await getApi().aiControl({
    command: "screenshot",
    context: `error_${error.replace(/\s+/g, "_")}`
});

// Send to AI for analysis
console.log({
    error,
    state: state.data,
    screenshot: screenshot.screenshotPath
});
```

### 3. Onboarding Flow Automation

```typescript
// Navigate through onboarding
const steps = [
    { selector: '[data-testid="welcome-next"]', action: "click" },
    { selector: '[data-testid="username-input"]', action: "type", text: "testuser" },
    { selector: '[data-testid="submit-button"]', action: "click" },
];

for (const step of steps) {
    await getApi().aiControl({
        command: step.action,
        selector: step.selector,
        text: step.text
    });
    
    // Wait for transition
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Capture screenshot
    await getApi().aiControl({
        command: "screenshot",
        context: `onboarding_step_${steps.indexOf(step)}`
    });
}
```

---

## 🔧 Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `WAVE_AUTO_SCREENSHOT` | `true` | Enable auto-screenshot on errors |
| `WAVE_LOG_LEVEL` | `verbose` | Log level (affects which logs are captured) |

### Rate Limits

Edit `emain-ai-control.ts`:
```typescript
const MAX_COMMANDS_PER_MINUTE = 30; // Change to your needs
const MAX_SCREENSHOTS_PER_MINUTE = 5;
```

### Screenshot Settings

Edit `emain-screenshot.ts`:
```typescript
const MAX_SCREENSHOTS = 20; // Max files to keep
const SCREENSHOT_MAX_AGE_DAYS = 7; // Delete files older than this
```

---

## ⚠️ Limitations

1. **Dev-only**: Полностью отключено в production
2. **Single tab**: Команды выполняются в контексте текущей активной вкладки
3. **Visible viewport**: `capturePage` захватывает только видимую область
4. **Sync only**: Нет поддержки iframe или webview navigation
5. **No file upload**: `type` работает только с text inputs

---

## 🐛 Troubleshooting

### "Element not found"
```typescript
// Wait for element first
await getApi().aiControl({
    command: "waitFor",
    selector: '#my-element',
    timeout: 10000
});

// Then click
await getApi().aiControl({
    command: "click",
    selector: '#my-element'
});
```

### "Rate limit exceeded"
```
// Wait 60 seconds or adjust rate limits in emain-ai-control.ts
await new Promise(resolve => setTimeout(resolve, 60000));
```

### "Screenshot failed"
```
// Check that webContents is ready
const state = await getApi().aiControl({ command: "getState" });
if (state.data.readyState !== "complete") {
    await new Promise(resolve => setTimeout(resolve, 1000));
}
```

---

## 📖 Related Documentation

- `CONSOLE_FORWARDING.md` - Console log forwarding to terminal
- `AGENTS.md` - Wave Terminal architecture and patterns
- `ELECTRON_DEBUG_GUIDE.md` - Debugging Electron apps
- `tests/fixtures/electron-helpers.ts` - E2E test utilities

---

## 🚀 Future Enhancements

- [ ] Multi-tab support (target specific tab by ID)
- [ ] Webview/iframe navigation
- [ ] File upload simulation
- [ ] Network request interception
- [ ] Performance profiling integration
- [ ] Video recording for complex flows
- [ ] Integration with Playwright MCP for external control

---

**Status**: ✅ Implemented, ⚡ Production-ready (dev-only)  
**Version**: 1.0.0  
**Last Updated**: 2026-03-06
