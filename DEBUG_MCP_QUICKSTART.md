# debug-electron-mcp Quick Start

## ✅ Integration Complete!

CDP is enabled and working. Here's how to use it.

---

## 🚀 How to Test (3 Steps)

### Step 1: Keep Wave Terminal Running

```bash
# Wave Terminal should already be running
# Keep the window OPEN (don't close it)

# Verify CDP:
curl http://localhost:9222/json | jq '.[].title'
# Should show: "Wave Terminal - T1", "Wave Terminal"
```

### Step 2: Restart Cursor

MCP configuration is loaded at Cursor startup. **You must restart Cursor** to load the new `debug-electron-mcp` server.

```bash
# Quit Cursor completely
Cmd+Q

# Reopen Cursor
open -a Cursor
```

### Step 3: Test MCP Tools in AI Chat

Open Cursor AI chat and try these prompts:

#### Test 1: Connection
```
Use get_electron_window_info tool to show Wave Terminal windows
```

**Expected**: AI returns window information with titles and IDs.

#### Test 2: Page Inspection
```
Use send_command_to_electron with get_page_structure command
to show all interactive elements on the current page
```

**Expected**: AI returns list of buttons, inputs, links with their text.

#### Test 3: Click Action
```
Use send_command_to_electron to click the gear/settings icon
(use click_by_text or click_by_selector)
```

**Expected**: Settings page opens in Wave Terminal.

#### Test 4: Screenshot
```
Use take_screenshot to capture the current window
```

**Expected**: AI saves screenshot and shows the path.

---

## 📚 Available MCP Tools

When you type `@` in Cursor AI chat, you should see:

- `get_electron_window_info` - List windows
- `list_electron_windows` - Get all targets  
- `take_screenshot` - Capture window
- `read_electron_logs` - Stream logs
- **`send_command_to_electron`** - 22+ UI commands

---

## 🎯 Most Useful Commands

### For AI Agents (No Selectors Needed!)

```json
// Click button by text
{"command": "click_by_text", "args": {"text": "Settings"}}

// Fill input by placeholder
{"command": "fill_input", "args": {"placeholder": "Search", "value": "terminal"}}

// Get all UI elements
{"command": "get_page_structure"}

// Verify element visible
{"command": "is_visible", "args": {"selector": "#modal"}}

// Execute JavaScript
{"command": "eval", "args": {"code": "document.title"}}

// Wait for element
{"command": "wait", "args": {"text": "Loading"}}
```

---

## 🎬 Example AI Conversation

```
You: Test if theme switching works in Wave Terminal

AI: I'll test the theme switcher using debug-electron-mcp.

[Uses get_electron_window_info]
✅ Found Wave Terminal window (id: FE591D1903B7A8B60843CED0ACDAD737)

[Uses send_command_to_electron: get_page_structure]
✅ Found buttons: "Light", "Dark", "System"

[Uses send_command_to_electron: click_by_text("Dark")]
✅ Clicked Dark button successfully

[Uses send_command_to_electron: eval("document.documentElement.getAttribute('data-theme')")]
✅ Theme attribute is now "dark"

[Uses take_screenshot]
✅ Screenshot saved: /tmp/wave-dark-theme.png

Result: Theme switching works correctly ✅
```

---

## 🔍 Verification Checklist

Before testing, verify:

- [ ] Wave Terminal is running (`ps aux | grep waveterm`)
- [ ] CDP responds (`curl http://localhost:9222/json`)
- [ ] Window shows "Wave Terminal - T1" in CDP output
- [ ] Cursor was restarted after adding MCP config
- [ ] MCP tools appear when typing `@` in AI chat

---

## 📖 Documentation

| Document | Purpose |
|----------|---------|
| **DEBUG_MCP_QUICKSTART.md** | This file - quick start |
| **DEBUG_ELECTRON_MCP_GUIDE.md** | Complete guide with all 22+ commands |
| **docs/examples/mcp-test-example.md** | 10 practical test scenarios |
| **AGENTS.md** | Quick reference (see `<debug_electron_mcp>`) |
| **AI_CONTROL_API.md** | Wave's internal AI Control API (alternative) |

---

## ⚡ Pro Tips

### 1. Always Start with Inspection

```
You: Show me the page structure

AI: [Uses get_page_structure]
Returns: All buttons, inputs, links with text
```

This helps AI understand what elements exist.

### 2. Use Semantic Targeting

```
You: Click the Save button

AI: [Uses click_by_text("Save")]
✅ Works without knowing selector
```

### 3. Take Screenshots to Verify

```
You: Switch to dark theme and show me a screenshot

AI: [Clicks Dark button, takes screenshot]
✅ Visual verification
```

### 4. Combine Multiple Actions

```
You: Open Settings, go to Appearance, 
     test all three themes, take screenshots of each

AI: [Executes 10+ commands automatically]
✅ Complete test in 10 seconds
```

---

## 🐛 Troubleshooting

### MCP Tools Don't Appear

**Problem**: Tools not showing in AI chat.

**Solution**:
1. Check `.cursor/mcp.json` has `debug-electron-mcp` entry ✅ (already added)
2. **Restart Cursor completely** (Cmd+Q, reopen)
3. Type `@` in chat to see available tools
4. Check Cursor DevTools Console for MCP errors

### "Connection refused" to 9222

**Problem**: CDP not responding.

**Solution**:
```bash
# Check if Wave is running with CDP
tail -20 /tmp/wave-dev.log | grep CDP
# Should see: "🔧 CDP enabled on http://localhost:9222"

# If not found, restart Wave
pkill -f waveterm
cd /Users/vovanostm/learn/wave
task dev
```

### "No running Electron application"

**Problem**: MCP can't find Wave Terminal.

**Solution**:
```bash
# Verify CDP endpoint
curl http://localhost:9222/json | jq '.[].title'

# Should show Wave Terminal windows
# If empty, Wave might have closed - check it's still open
```

### Commands Return "Element not found"

**Problem**: Selector doesn't match anything.

**Solution**:
1. First use: `get_page_structure` to see what exists
2. Try: `click_by_text` instead of `click_by_selector`
3. Use: `find_elements` for detailed element info
4. Add: `wait` command before clicking
5. Check: `is_visible` to verify element exists

---

## 🎓 Learn More

### Quick Examples

See `docs/examples/mcp-test-example.md` for:
- Theme switching test
- Settings navigation
- Keyboard navigation
- Form filling
- Visual verification
- Complex workflows

### Complete Guide

See `DEBUG_ELECTRON_MCP_GUIDE.md` for:
- All 22+ commands with syntax
- Architecture diagrams
- Security considerations
- Comparison with Wave AI Control
- Best practices

---

## ✨ What This Enables

### Before Integration

```
Developer: AI, can you test if theme switching works?
AI: I cannot interact with Electron apps directly.
    You'll need to test manually in the app.
```

### After Integration

```
Developer: AI, can you test if theme switching works?

AI: I'll test it using debug-electron-mcp.

[Executes 10 commands automatically]
✅ Opened Settings
✅ Navigated to Appearance  
✅ Tested Light theme - works
✅ Tested Dark theme - works
✅ Tested System theme - works
✅ Screenshots saved to /tmp/

All themes working correctly! 🎉
```

---

## 🎉 Summary

### What Was Added

✅ **CDP enabled** in `emain/emain.ts` (dev-only)  
✅ **MCP server** configured in `.cursor/mcp.json`  
✅ **900+ lines** of documentation  
✅ **Zero breaking changes** - Wave AI Control still works  
✅ **Production-safe** - CDP disabled in builds  

### What You Get

✅ **22+ AI-friendly commands** for UI automation  
✅ **Semantic targeting** - click by text, fill by placeholder  
✅ **DOM inspection** - full page structure for AI  
✅ **Visual verification** - screenshots on demand  
✅ **Works from AI chat** - no code changes needed  

### Next Steps

1. ✅ Integration complete
2. 🔄 **Restart Cursor** to load MCP config
3. 🔄 Keep Wave Terminal window **open**
4. 🎯 **Test in AI chat** - try the prompts above!

---

**Files Changed**: 2 (emain.ts, mcp.json)  
**Files Created**: 4 (guides + examples)  
**Lines Added**: ~1000 (mostly docs)  
**Time to integrate**: 15 minutes  

**Status**: ✅ **Ready to Use!**

---

## 🚀 Try It Now!

1. **Ensure Wave Terminal window is open and visible**
2. **Restart Cursor** (Cmd+Q → reopen)
3. **Open AI chat in Cursor**
4. **Type**: `Use get_electron_window_info`
5. **Press Enter** and watch the magic! ✨

If it works, you'll see Wave Terminal window information returned by AI.

**Happy testing!** 🎊
