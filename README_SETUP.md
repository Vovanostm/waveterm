# Wave Terminal - Development Setup

**Location:** `~/learn/wave`  
**Created:** 2026-03-05  
**Purpose:** Development workspace for Wave Terminal theme system

---

## 🚀 Quick Start

### Open in Cursor
```bash
cd ~/learn/wave
cursor .
```

Or use the quick script:
```bash
~/learn/wave/open-in-cursor.sh
```

---

## 📁 What's Here

```
~/learn/wave/
├── .cursor/              # Cursor configuration (rules, skills, MCP)
├── frontend/             # React/TypeScript frontend
│   └── app/
│       └── theme/        # Theme system implementation
├── emain/                # Electron main process
├── pkg/                  # Go backend
├── screenshots/          # Generated screenshots
└── docs/                 # Documentation
```

---

## 📋 Important Files

### Plans & Analysis
- `/tmp/WAVE_TERMINAL_DEV_PLAN.md` - Comprehensive development plan
- `/tmp/QUICK_ACTION_PLAN.md` - Quick action checklist
- `/tmp/ELECTRON_DEBUG_GUIDE.md` - Debugging guide
- `/tmp/CDP_ELECTRON_GUIDE.md` - CDP integration
- `/tmp/ELECTRON_THEME_TESTING_MASTER_GUIDE.md` - Testing guide

### Key Implementation Files
- `frontend/app/theme/theme-factory.ts` - Theme manager factory (needs globalStore fix)
- `frontend/app/view/waveconfig/waveconfig-model.ts` - Config model (needs import + virtual file)
- `frontend/app/view/waveconfig/appearancevisual.tsx` - Appearance settings UI
- `frontend/app/theme/components/theme-select.tsx` - Theme dropdown
- `frontend/app/theme/components/theme-switcher.tsx` - Theme buttons

---

## 🔧 Setup Instructions

### 1. Install Dependencies
```bash
cd ~/learn/wave
npm install
```

### 2. Build Frontend
```bash
npm run build:dev
```

### 3. Run with CDP Debugging
```bash
# Add to package.json first:
# "dev": "npm run build:dev && electron . --remote-debugging-port=9222"

npm run dev
```

### 4. Enable Theme Logging
```javascript
// In Chrome DevTools Console:
localStorage.debug = "wave:theme*"
```

---

## ⚡ Critical Fixes Needed

See `/tmp/QUICK_ACTION_PLAN.md` for detailed instructions.

### 1. Fix Store (15 min)
**File:** `frontend/app/theme/theme-factory.ts`

```typescript
// Change:
const store = createStore();
// To:
import { globalStore } from '@/app/store/jotaiStore';
const state = new JotaiThemeState(globalStore);
```

### 2. Add Import (2 min)
**File:** `frontend/app/view/waveconfig/waveconfig-model.ts`

```typescript
import { AppearanceVisualSettings } from './appearancevisual';
```

### 3. Virtual File (5 min)
**File:** `frontend/app/view/waveconfig/waveconfig-model.ts`

```typescript
{
  name: "Appearance",
  path: "appearance",  // Remove .json
  isVirtual: true,     // Add flag
  hasJsonView: false,
  visualComponent: AppearanceVisualSettings,
}
```

---

## 🧪 Testing

### Unit Tests
```bash
npm run test -- theme-integration
```

### E2E Tests
```bash
npx playwright test appearance-settings
```

### Screenshot Capture
```bash
node capture-real-electron.cjs
```

---

## 🐛 Debugging

### Chrome DevTools
1. Start with: `npm run dev` (with --remote-debugging-port=9222)
2. Open: `chrome://inspect`
3. Configure: `localhost:9222`
4. Click "Inspect"

### Logs
```bash
# View Electron logs
tail -f ~/.waveterm/waveapp.log

# Enable debug output
localStorage.debug = "wave:theme*"
```

### Quick Checks
```javascript
// Check current theme
globalStore.get(themeModeAtom)

// Manually switch
globalStore.set(themeModeAtom, 'dark')

// Check DOM attributes
document.documentElement.getAttribute('data-theme')
```

---

## 📚 Documentation

- [Main Plan](/tmp/WAVE_TERMINAL_DEV_PLAN.md) - Full development plan
- [Quick Actions](/tmp/QUICK_ACTION_PLAN.md) - Immediate fixes
- [Electron Debug](/tmp/ELECTRON_DEBUG_GUIDE.md) - Debugging guide
- [CDP Guide](/tmp/CDP_ELECTRON_GUIDE.md) - Chrome DevTools Protocol
- [Testing Master](/tmp/ELECTRON_THEME_TESTING_MASTER_GUIDE.md) - Testing strategy

---

## 🎯 Goals

1. ✅ Normal dev debugging (hot reload, CDP, logging)
2. ✅ Theme selection in settings (ThemeSelect + ThemeSwitcher working)

---

## 🔗 Links

- **Original location:** `/tmp/waveterm`
- **Cursor workspace:** `~/learn/wave`
- **Theme system:** `frontend/app/theme/`
- **Settings UI:** `frontend/app/view/waveconfig/`

---

## 📞 Help

If stuck, check:
1. `/tmp/QUICK_ACTION_PLAN.md` - Quick fixes
2. `/tmp/WAVE_TERMINAL_DEV_PLAN.md` - Detailed plan
3. Console logs with `localStorage.debug = "wave:theme*"`
4. Chrome DevTools (chrome://inspect)

---

**Status:** Ready for development  
**Estimated time to working themes:** 5-9 hours  
**Critical fixes:** 3 items, ~20 minutes total
