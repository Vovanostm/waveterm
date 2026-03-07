# debug-electron-mcp Test Examples for Wave Terminal

## Prerequisites

1. Wave Terminal must be running in dev mode:
   ```bash
   cd /Users/vovanostm/learn/wave
   task dev
   ```

2. Verify CDP is active:
   ```bash
   curl http://localhost:9222/json
   # Should return JSON with window information
   ```

3. MCP server is pre-configured in `.cursor/mcp.json`

---

## Test 1: Verify Connection (In Cursor AI Chat)

**Prompt to AI**:
```
Use get_electron_window_info tool to show me Wave Terminal windows
```

**Expected Response**:
```json
{
  "windows": [
    {
      "id": "bf73faf3-ce90-4f24-9e15-b7b3385fb4a9",
      "title": "Wave Terminal",
      "type": "page",
      "url": "http://localhost:5173/"
    }
  ]
}
```

---

## Test 2: Inspect UI Structure

**Prompt to AI**:
```
Use send_command_to_electron with get_page_structure command to show me all interactive elements
```

**Expected**: List of buttons, inputs, links with their text content.

---

## Test 3: Click Settings Button

**Prompt to AI**:
```
Use send_command_to_electron to click the Settings button (look for button with text "Settings" or gear icon)
```

**MCP Command**:
```json
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "click_by_text",
    "args": {
      "text": "Settings"
    }
  }
}
```

**Expected**: Settings page opens.

---

## Test 4: Navigate to Appearance Settings

**Prompt to AI**:
```
1. Click Settings
2. Click Appearance
3. Take a screenshot
4. Show me the page structure
```

**MCP Commands**:
```json
// 1. Click Settings
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "click_by_text",
    "args": { "text": "Settings" }
  }
}

// 2. Wait for page load
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "wait",
    "args": { "duration": 500 }
  }
}

// 3. Click Appearance
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "click_by_text",
    "args": { "text": "Appearance" }
  }
}

// 4. Take screenshot
{
  "tool": "take_screenshot",
  "args": {
    "outputPath": "/tmp/wave-appearance.png"
  }
}

// 5. Get page structure
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "get_page_structure"
  }
}
```

---

## Test 5: Test Theme Switching

**Prompt to AI**:
```
Test the theme switcher:
1. Get current theme
2. Click "Dark" button
3. Verify theme changed to dark
4. Take screenshot
5. Click "Light" button
6. Verify theme changed to light
```

**MCP Commands**:
```json
// 1. Get current theme
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "eval",
    "args": {
      "code": "document.documentElement.getAttribute('data-theme')"
    }
  }
}

// 2. Click Dark button
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "click_by_text",
    "args": { "text": "Dark" }
  }
}

// 3. Wait for theme to apply
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "wait",
    "args": { "duration": 300 }
  }
}

// 4. Verify theme is dark
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "eval",
    "args": {
      "code": "document.documentElement.getAttribute('data-theme')"
    }
  }
}
// Expected: "dark"

// 5. Take screenshot
{
  "tool": "take_screenshot",
  "args": {
    "outputPath": "/tmp/wave-dark-theme.png"
  }
}

// 6. Click Light button
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "click_by_text",
    "args": { "text": "Light" }
  }
}

// 7. Verify theme is light
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "eval",
    "args": {
      "code": "document.documentElement.getAttribute('data-theme')"
    }
  }
}
// Expected: "light"
```

---

## Test 6: Keyboard Navigation

**Prompt to AI**:
```
Test keyboard navigation on the theme selector:
1. Focus on the theme select dropdown
2. Press Enter to open
3. Press ArrowDown to navigate
4. Press Enter to select
5. Verify theme changed
```

**MCP Commands**:
```json
// 1. Click to focus
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "click_by_selector",
    "args": { "selector": "[data-testid='theme-select-trigger']" }
  }
}

// 2. Press Enter
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "send_keyboard_shortcut",
    "args": { "text": "Enter" }
  }
}

// 3. Press ArrowDown
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "send_keyboard_shortcut",
    "args": { "text": "ArrowDown" }
  }
}

// 4. Press Enter to select
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "send_keyboard_shortcut",
    "args": { "text": "Enter" }
  }
}

// 5. Verify theme changed
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "eval",
    "args": {
      "code": "document.documentElement.getAttribute('data-theme')"
    }
  }
}
```

---

## Test 7: Debug Elements

**Prompt to AI**:
```
Show me all buttons and inputs on the Appearance page
```

**MCP Command**:
```json
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "debug_elements"
  }
}
```

**Expected**: Detailed list with:
- All buttons with text, classes, IDs
- All inputs with placeholders, types, values
- Visibility status

---

## Test 8: Form Interaction

**Prompt to AI**:
```
Find an input field and type some text into it
```

**MCP Commands**:
```json
// 1. Find inputs
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "find_elements"
  }
}

// 2. Type into first input (if exists)
{
  "tool": "send_command_to_electron",
  "args": {
    "command": "type",
    "args": {
      "text": "Test input",
      "slowly": false
    }
  }
}
```

---

## Test 9: Screenshot Specific Area

**Prompt to AI**:
```
Take a screenshot of just the theme section
```

**MCP Command**:
```json
{
  "tool": "take_screenshot",
  "args": {
    "outputPath": "/tmp/theme-section.png",
    "windowTitle": "Wave Terminal"
  }
}
```

---

## Test 10: Complex Workflow - Full Theme Test

**Prompt to AI**:
```
Test all three themes (Light, Dark, System) and verify each one works:
1. Get page structure
2. For each theme button:
   - Click the button
   - Wait 300ms
   - Verify theme attribute changed
   - Take screenshot
3. Report which themes work
```

**This tests**:
- Multi-step automation
- Verification logic
- Screenshot capture
- State inspection

---

## Debugging Tips

### If MCP tools don't appear in AI chat:

1. Check MCP config:
   ```bash
   cat ~/.cursor/mcp.json  # or .cursor/mcp.json
   ```

2. Restart Cursor to reload MCP config

3. Check MCP server logs (usually in Cursor → Help → Toggle Developer Tools → Console)

### If "No running Electron application" error:

1. Verify Wave is running:
   ```bash
   ps aux | grep electron | grep wave
   ```

2. Check CDP endpoint:
   ```bash
   curl http://localhost:9222/json
   ```

3. Restart Wave:
   ```bash
   pkill -f waveterm
   task dev
   ```

### If commands fail:

1. Use `get_page_structure` first to see available elements
2. Try `click_by_selector` with `data-testid` attributes
3. Add `wait` commands between actions
4. Take screenshots to verify state

---

## Manual Testing via curl

You can also test CDP directly:

```bash
# Get window list
curl http://localhost:9222/json | jq

# Get window ID
WINDOW_ID=$(curl -s http://localhost:9222/json | jq -r '.[0].id')

# Connect to WebSocket (requires wscat or websocat)
wscat -c "ws://127.0.0.1:9222/devtools/page/$WINDOW_ID"

# Send CDP command (after connected)
{"id":1,"method":"Runtime.evaluate","params":{"expression":"document.title"}}
```

---

## Success Criteria

✅ MCP tools appear in Cursor AI chat  
✅ `get_electron_window_info` returns Wave Terminal window  
✅ `send_command_to_electron` with `get_page_structure` returns UI map  
✅ `click_by_text` successfully clicks buttons  
✅ Screenshots save to specified paths  
✅ Theme switching works via MCP commands  

---

**Status**: ✅ CDP Integration Complete  
**Date**: 2026-03-06
