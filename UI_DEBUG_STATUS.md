# Wave Terminal UI Debug Status

## ✅ What's Working

1. **Dev server is RUNNING** ✓
   - Vite dev server: http://localhost:5173 (responding)
   - Wave backend server: 127.0.0.1:61416 (web) and 61417 (websocket)
   - Electron app process: PID 8323 (running)

2. **All fixes applied** ✓
   - Missing import added: `AppearanceVisualSettings` in `waveconfig-model.ts`
   - Generic forwardRef pattern fixed in `select.tsx`
   - Copyright headers added
   - Logging added to theme initialization

3. **Build artifacts created** ✓
   - Frontend dist files exist
   - Go server binary exists
   - All dependencies installed

## 🔍 What You Need to Do NOW

### Step 1: Find the Wave Terminal Window

The Electron app **IS RUNNING** but the window might be:
- Behind other windows
- On a different desktop/space (Mission Control)
- Minimized in the Dock

**Action**: Look for:
- Window titled "Wave Terminal" or "Wave" 
- Electron icon in Dock
- Use **Mission Control** (F3 or swipe up with 3 fingers) to see all windows

### Step 2: Open Chrome DevTools

Once you find the window:

1. Click on the Wave Terminal window to focus it
2. Press: **Cmd + Option + I**
3. Go to the **Console** tab
4. Look for our debug logs (they should appear):
   ```
   [ThemeFactory] Creating theme manager...
   [ThemeInitializer] Initializing theme manager
   ```

### Step 3: Check Console for Errors

In the DevTools Console, look for:
- ❌ Red error messages
- ⚠️ Yellow warnings
- Any `ReferenceError` or `Import` errors

**Take a screenshot** of the Console tab and share it.

### Step 4: Check What's Displayed

What does the window actually show?
- [ ] Blank/black screen
- [ ] White screen
- [ ] Error message
- [ ] Loading spinner
- [ ] Partial UI (some elements visible)
- [ ] Working UI

## 🐛 If Window is Blank/Black

Run these commands:

```bash
# Stop current dev server
pkill -f "task dev"

# Clean and restart
cd /Users/vovanostm/learn/wave
rm -rf node_modules/.vite
task dev
```

Wait 10 seconds, then check the window again.

## 📸 Share These

Please provide:
1. **Screenshot** of the Wave Terminal window (what you actually see)
2. **Screenshot** of Chrome DevTools Console (Cmd+Option+I → Console tab)
3. **Output** of this command:
   ```bash
   ps aux | grep -E "electron|wave" | grep -v grep
   ```

## 🔧 Alternative: Force Window to Front

If you can't find the window, run:

```bash
# This will log the window title
osascript -e 'tell application "System Events" to get name of every window of every process whose name contains "Electron"'
```

## 🎯 Expected Behavior

When working correctly, you should see:
- Wave Terminal main window
- Sidebar on the left with icons
- Terminal tab in the center
- Menu bar at top (in dev mode)

## 📊 Current Process Status

```
PID   APP           STATUS
8323  Electron      Running (main process)
8451  GPU Helper    Running
8455  Network       Running
8522  Renderer      Running
8634  Renderer      Running
7933  electron-vite Running (dev server)
```

## 🆘 If Still Not Working

Run this to get complete debug info:

```bash
cd /Users/vovanostm/learn/wave
echo "=== Server Logs ===" 
tail -50 /Users/vovanostm/.config/waveterm-dev/wavesrv.log

echo "=== Electron Processes ==="
ps aux | grep -i electron | grep -v grep

echo "=== Network Ports ==="
lsof -nP -iTCP -sTCP:LISTEN | grep -E "5173|6141"
```

---

**Status**: App is COMPILED and RUNNING. Need to locate and inspect the actual window.
**Next Action**: Find the Electron window and open DevTools (Cmd+Option+I)
