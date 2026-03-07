# Debug Electron MCP Integration Guide

## Overview

Wave Terminal now integrates with [debug-electron-mcp](https://github.com/TheDarkSkyXD/debug-electron-mcp) - a Model Context Protocol server that enables AI agents to interact with Electron applications programmatically.

**Status**: ✅ Integrated in dev mode  
**CDP Port**: 9222  
**Protocol**: Chrome DevTools Protocol (CDP)

---

## What is debug-electron-mcp?

An MCP server that provides AI agents with Playwright-like capabilities for Electron apps:
- **Smart targeting**: Click buttons by text, fill inputs by placeholder
- **DOM inspection**: Get page structure, find elements
- **Visual verification**: Take screenshots
- **Advanced interactions**: Hover, drag, keyboard shortcuts
- **Log streaming**: Read console and main process logs

---

## Architecture

```
AI Agent (Cursor/Claude)
    ↓
debug-electron-mcp (npx)
    ↓
CDP (http://localhost:9222)
    ↓
Wave Terminal Electron App
```

**Key difference from Wave AI Control API**:
- **Wave AI Control**: Internal IPC → `getApi().aiControl()` from frontend code
- **debug-electron-mcp**: External MCP → connects via CDP, no code changes needed

---

## Quick Start

### 1. Verify CDP is Enabled

CDP is automatically enabled in dev mode. Verify by running:

```bash
task dev
# Should see: 🔧 CDP enabled on http://localhost:9222 (dev-only)
```

Check CDP endpoint:
```bash
curl http://localhost:9222/json | jq
# Should return JSON array of Electron windows
```

### 2. Use MCP Tools in AI Chat

The debug-electron-mcp server is pre-configured in `.cursor/mcp.json`. Just ask the AI:

```
You: Test if the theme switcher works correctly

AI: [Uses debug-electron-mcp tools automatically]
1. get_electron_window_info → finds Wave Terminal window
2. send_command_to_electron: get_page_structure → inspects UI
3. send_command_to_electron: click_by_text("Settings") → opens settings
4. send_command_to_electron: click_by_text("Dark") → switches theme
5. take_screenshot → captures result
6. Verifies theme applied correctly
```

---

## Available MCP Tools

### High-Level Tools

| Tool | Purpose | Example |
|------|---------|---------|
| `get_electron_window_info` | List all open windows with IDs | `{"includeChildren": true}` |
| `list_electron_windows` | Get window targets across apps | `{"includeDevTools": false}` |
| `take_screenshot` | Capture window screenshot | `{"windowTitle": "Wave Terminal"}` |
| `read_electron_logs` | Stream console logs | `{"logType": "console", "lines": 100}` |
| **`send_command_to_electron`** | **Execute UI interactions** | See commands below ⬇️ |

### UI Interaction Commands

Use these with `send_command_to_electron`:

#### 🎯 Smart Targeting (Best for AI)

```json
// Click button by visible text
{
  "command": "click_by_text",
  "args": { "text": "Settings" }
}

// Fill input by placeholder
{
  "command": "fill_input",
  "args": {
    "placeholder": "Enter your name",
    "value": "John Doe"
  }
}

// Select dropdown option
{
  "command": "select_option",
  "args": {
    "text": "Theme",
    "value": "dark"
  }
}
```

#### 🔍 DOM Inspection

```json
// Get full page structure (buttons, inputs, links)
{
  "command": "get_page_structure"
}

// Find all interactive elements
{
  "command": "find_elements"
}

// Debug specific elements
{
  "command": "debug_elements"
}

// Check visibility
{
  "command": "is_visible",
  "args": { "selector": "#modal" }
}

// Count elements
{
  "command": "count",
  "args": { "selector": ".block" }
}
```

#### 🖱️ Advanced Interactions

```json
// Hover over element
{
  "command": "hover",
  "args": { "selector": ".tooltip-trigger" }
}

// Drag and drop
{
  "command": "drag",
  "args": {
    "startSelector": "#item",
    "endSelector": "#dropzone"
  }
}

// Keyboard shortcut
{
  "command": "send_keyboard_shortcut",
  "args": { "text": "Cmd+K" }
}

// Type slowly (character by character)
{
  "command": "type",
  "args": {
    "text": "Hello World",
    "slowly": true
  }
}
```

#### ⏱️ Waiting & Navigation

```json
// Wait for element
{
  "command": "wait",
  "args": { "text": "Loading" }
}

// Wait duration
{
  "command": "wait",
  "args": { "duration": 2000 }
}

// Navigate to hash route
{
  "command": "navigate_to_hash",
  "args": { "text": "settings" }
}
```

#### 📊 State & Info

```json
// Get page title
{ "command": "get_title" }

// Get current URL
{ "command": "get_url" }

// Get body text
{ "command": "get_body_text" }

// Get element attribute
{
  "command": "get_attribute",
  "args": {
    "selector": "img.logo",
    "attribute": "src"
  }
}
```

#### 🛠️ Custom JavaScript

```json
// Execute custom code
{
  "command": "eval",
  "args": {
    "code": "document.querySelectorAll('.block').length"
  }
}

// Console log
{
  "command": "console_log",
  "args": { "message": "Test checkpoint" }
}
```

---

## Common Workflows

### Workflow 1: Test Theme Switching

```typescript
// 1. Get page structure
send_command_to_electron({ command: "get_page_structure" })
// → Returns list of all buttons and their text

// 2. Click settings (by text, no selector needed!)
send_command_to_electron({
  command: "click_by_text",
  args: { text: "Settings" }
})

// 3. Wait for page load
send_command_to_electron({
  command: "wait",
  args: { duration: 500 }
})

// 4. Click Appearance
send_command_to_electron({
  command: "click_by_text",
  args: { text: "Appearance" }
})

// 5. Click Dark theme button
send_command_to_electron({
  command: "click_by_text",
  args: { text: "Dark" }
})

// 6. Verify theme applied
send_command_to_electron({
  command: "eval",
  args: {
    code: "document.documentElement.getAttribute('data-theme')"
  }
})
// → Should return "dark"

// 7. Take screenshot to verify visually
take_screenshot({ outputPath: "/tmp/theme-dark.png" })
```

### Workflow 2: Debug Component Rendering

```typescript
// 1. Check if component exists
send_command_to_electron({
  command: "find_elements"
})
// → Returns all interactive elements with details

// 2. Debug specific elements
send_command_to_electron({
  command: "debug_elements"
})
// → Detailed button/input analysis

// 3. Check element attributes
send_command_to_electron({
  command: "eval",
  args: {
    code: `
      const elem = document.querySelector('[data-testid="my-component"]');
      return {
        exists: !!elem,
        visible: elem?.offsetParent !== null,
        classes: elem?.className,
        text: elem?.textContent
      };
    `
  }
})

// 4. Take screenshot for visual debugging
take_screenshot()
```

### Workflow 3: Test Keyboard Navigation

```typescript
// 1. Focus element
send_command_to_electron({
  command: "click_by_selector",
  args: { "selector": "#search-input" }
})

// 2. Type text
send_command_to_electron({
  command: "type",
  args: { "text": "hello world" }
})

// 3. Send keyboard shortcut
send_command_to_electron({
  command: "send_keyboard_shortcut",
  args: { "text": "Cmd+A" }
})

// 4. Delete selected text
send_command_to_electron({
  command: "send_keyboard_shortcut",
  args: { "text": "Backspace" }
})

// 5. Verify input is empty
send_command_to_electron({
  command: "eval",
  args: {
    code: "document.querySelector('#search-input').value"
  }
})
```

---

## Comparison: Wave AI Control vs debug-electron-mcp

### When to Use Wave AI Control API

**Best for internal code**:
```typescript
// In frontend/test/integration code
await getApi().aiControl({
  command: "click",
  selector: '[data-testid="button"]'
});
```

**Advantages**:
- ✅ Direct access to Jotai atoms, WOS objects
- ✅ No external dependencies
- ✅ Lower latency (no CDP overhead)
- ✅ Integrated with Winston logging

**Use cases**:
- Unit/integration tests in codebase
- Internal debugging scripts
- Testing internal state management

### When to Use debug-electron-mcp

**Best for AI agents**:
```json
// AI agent in Cursor chat
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "click_by_text",
    "args": { "text": "Save" }
  }
}
```

**Advantages**:
- ✅ Semantic targeting (by text, placeholder)
- ✅ Rich DOM inspection (`get_page_structure`)
- ✅ 22+ commands vs 6 in Wave API
- ✅ Works from AI chat (no code needed)
- ✅ Universal (works with any Electron app)

**Use cases**:
- AI-driven testing from Cursor chat
- Exploring UI without knowing selectors
- Visual verification with screenshots
- E2E testing automation

---

## Security

### CDP Port (9222)

- ✅ **Dev-only**: Only enabled when `isDev === true`
- ✅ **Local binding**: `127.0.0.1` only (no external access)
- ⚠️ **Warning**: CDP allows full app control - use only in development

### Production Build

In production (`npm run package`):
- ❌ CDP disabled (port 9222 not opened)
- ❌ debug-electron-mcp cannot connect
- ✅ Zero security impact

---

## Troubleshooting

### "No running Electron application" Error

**Problem**: MCP cannot find Wave Terminal.

**Solutions**:
1. Verify Wave is running: `ps aux | grep waveterm`
2. Check CDP endpoint: `curl http://localhost:9222/json`
3. Ensure dev mode: `task dev` (not `task start`)
4. Check firewall: Allow localhost:9222

### "Target not found" Error

**Problem**: MCP found app but cannot connect to window.

**Solutions**:
1. List windows: Use `list_electron_windows` tool
2. Target specific window: Add `windowTitle` parameter
3. Wait for app: Add 2-3 second delay after starting

### Port 9222 Already in Use

**Problem**: Another Electron app is using port 9222.

**Solutions**:
```bash
# Find process using port
lsof -ti:9222

# Kill it
kill -9 $(lsof -ti:9222)

# Or use different port in emain.ts:
app.commandLine.appendSwitch("remote-debugging-port", "9223");
```

### Commands Return "undefined" or fail

**Problem**: Element not found or action failed.

**Debug strategy**:
1. Use `get_page_structure` first to see available elements
2. Try `find_elements` for detailed info
3. Use `debug_elements` for button/input debugging
4. Check with `is_visible` if element exists
5. Add `wait` command before action
6. Take screenshot to see actual state

---

## Testing the Integration

### Manual Test

1. **Start Wave Terminal**:
   ```bash
   task dev
   # Should see: 🔧 CDP enabled on http://localhost:9222
   ```

2. **Verify CDP endpoint**:
   ```bash
   curl http://localhost:9222/json | jq
   # Should return window list with titles
   ```

3. **Test in Cursor AI chat**:
   ```
   You: Use debug-electron-mcp to click the Settings button
   
   AI: [Uses get_electron_window_info → send_command_to_electron]
   ```

### Automated Test

See `tests/electron-real-app.spec.ts` for Playwright + CDP integration example.

---

## Comparison with Playwright

| Feature | debug-electron-mcp | Playwright (direct) |
|---------|-------------------|---------------------|
| **Click by text** | ✅ Built-in | ✅ `getByText()` |
| **Fill input** | ✅ Smart (placeholder) | ✅ `getByPlaceholder()` |
| **DOM inspection** | ✅ `get_page_structure` | ✅ `evaluate()` |
| **Screenshots** | ✅ | ✅ |
| **Keyboard** | ✅ | ✅ |
| **Setup** | MCP config only | Code integration |
| **AI integration** | ✅ Native (MCP) | ❌ Requires wrapper |
| **Multi-app** | ✅ Any Electron | ❌ One at a time |

**Key advantage**: debug-electron-mcp is designed for AI agents, with semantic targeting that works naturally with LLM reasoning.

---

## Best Practices

### 1. Use Semantic Targeting First

```json
// ✅ Prefer this (resilient to UI changes)
{ "command": "click_by_text", "args": { "text": "Save" } }

// ⚠️ Fallback to this if text-based fails
{ "command": "click_by_selector", "args": { "selector": "#save-btn" } }
```

### 2. Always Inspect Before Acting

```json
// Good workflow:
1. get_page_structure → see what's available
2. click_by_text → interact
3. take_screenshot → verify
```

### 3. Handle Dynamic Content

```json
// Wait for element first
{ "command": "wait", "args": { "text": "Loading" } }

// Then interact
{ "command": "click_by_text", "args": { "text": "Submit" } }
```

### 4. Add Visual Verification

```json
// After critical actions, take screenshots
{ "command": "click_by_text", "args": { "text": "Delete" } }
take_screenshot({ outputPath: "/tmp/after-delete.png" })
```

### 5. Use data-testid for Stable Targeting

When building components, add `data-testid`:
```tsx
<button data-testid="theme-switch-dark">Dark</button>
```

Then target reliably:
```json
{ 
  "command": "click_by_selector",
  "args": { "selector": "[data-testid='theme-switch-dark']" }
}
```

---

## Integration with Wave AI Control API

Both APIs coexist and serve different purposes:

| Scenario | Use Wave AI Control | Use debug-electron-mcp |
|----------|---------------------|------------------------|
| Internal test code | ✅ | ❌ |
| AI agent in Cursor | ❌ | ✅ |
| Testing Jotai state | ✅ | ❌ |
| Testing UI interactions | Either | ✅ (richer API) |
| Visual regression | Either | ✅ (screenshots) |
| Multi-window testing | ❌ | ✅ |

### Example: Combining Both

```typescript
// Internal test (Wave AI Control)
const theme = await getApi().aiControl({
  command: "evaluate",
  script: "globalStore.get(themeAtom)"
});
// → Direct access to Jotai state

// External AI agent (debug-electron-mcp)
send_command_to_electron({
  command: "get_page_structure"
})
// → Semantic UI map for AI reasoning
```

---

## Limitations

### CDP-Specific

1. **Dev-only**: CDP disabled in production builds
2. **Port 9222**: Only one Electron app can use this port
3. **Localhost**: No remote debugging (security)
4. **Windows only**: Cannot control individual webviews/iframes easily

### debug-electron-mcp Specific

1. **External process**: MCP server must be running
2. **No internal state**: Cannot access Jotai atoms, WOS directly
3. **Async only**: All commands are async
4. **Rate limits**: Depends on MCP server config

---

## Future Enhancements

### Short-term

- [ ] Document common selectors in Wave UI
- [ ] Add `data-testid` to all interactive elements
- [ ] Create AI testing scenarios library
- [ ] Add screenshot diff/comparison

### Long-term

- [ ] Port best commands to Wave AI Control API (`click_by_text`, `get_page_structure`)
- [ ] Hybrid API: Internal + CDP for best of both worlds
- [ ] Multi-window support in Wave AI Control
- [ ] Video recording for complex flows

---

## References

- **MCP Server**: https://github.com/TheDarkSkyXD/debug-electron-mcp
- **CDP Protocol**: https://chromedevtools.github.io/devtools-protocol/
- **Wave AI Control**: See `AI_CONTROL_API.md`
- **Wave Testing**: See `tests/electron-real-app.spec.ts`
- **MCP Configuration**: `.cursor/mcp.json`

---

## Quick Command Reference

```bash
# Start Wave with CDP
task dev

# Check CDP endpoint
curl http://localhost:9222/json

# Test MCP connection (in AI chat)
"Use get_electron_window_info to show Wave Terminal windows"

# Take screenshot
take_screenshot

# Get page structure
send_command_to_electron({ command: "get_page_structure" })

# Click by text
send_command_to_electron({
  command: "click_by_text",
  args: { text: "Settings" }
})
```

---

**Status**: ✅ Integrated  
**Version**: debug-electron-mcp@latest  
**Date**: 2026-03-06
