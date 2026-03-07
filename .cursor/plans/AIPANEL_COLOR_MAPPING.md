# AI Panel Color Mapping

## Audit Summary

**Total Instances**: 50+ hardcoded color classes across 9 files
**Root Cause**: Direct Tailwind gray/white classes that don't respond to `data-theme` attribute

## Background Colors

| Hardcoded | Theme Class | CSS Variable | Usage |
|-----------|-------------|--------------|-------|
| `bg-white` | `bg-background` | `var(--bg-primary)` | Panel background |
| `bg-gray-50/50` | `bg-background` | `var(--bg-primary)` | Subtle backgrounds |
| `bg-gray-50` | `bg-background` or `bg-panel` | `var(--bg-primary)` or `var(--bg-secondary)` | Card backgrounds |
| `bg-gray-100/60` | `bg-panel/60` | `var(--bg-secondary)` with opacity | Message bubbles |
| `bg-gray-100` | `bg-panel` | `var(--bg-secondary)` | Card backgrounds |
| `bg-gray-200` | `bg-hover` | `var(--bg-hover)` | Hover states, icon backgrounds |

## Text Colors

| Hardcoded | Theme Class | CSS Variable | Usage |
|-----------|-------------|--------------|-------|
| `text-gray-900` | `text-primary` | `var(--text-primary)` | Main text, filenames |
| `text-gray-800` | `text-primary` | `var(--text-primary)` | Main text |
| `text-gray-700` | `text-foreground` | `var(--text-secondary)` | Secondary text, buttons |
| `text-gray-600` | `text-secondary` | `var(--text-muted)` | Muted text, status |
| `text-gray-500` | `text-muted` | `var(--text-muted)` | Very muted text |
| `text-zinc-300` | `text-foreground` | `var(--text-secondary)` | Mode dropdown |
| `text-zinc-500` | `text-muted` | `var(--text-muted)` | Disabled states |

## Border Colors

| Hardcoded | Theme Class | CSS Variable | Usage |
|-----------|-------------|--------------|-------|
| `border-gray-300` | `border-border` | `var(--border-default)` | Default borders |
| `border-gray-300/50` | `border-border/50` | `var(--border-default)` with opacity | Subtle borders |

## Hover/Active States

| Hardcoded | Theme Class | CSS Variable | Usage |
|-----------|-------------|--------------|-------|
| `hover:bg-gray-100` | `hover:bg-hover` | `var(--bg-hover)` | Button hover states |
| `hover:text-gray-900` | `hover:text-primary` | `var(--text-primary)` | Text hover states |
| `hover:border-gray-500` | `hover:border-accent` | `var(--accent-primary)` | Border hover states |
| `hover:border-zinc-500` | `hover:border-accent` | `var(--accent-primary)` | Tool use buttons |

## Special Cases

| Pattern | Action | Reason |
|---------|--------|--------|
| `text-white` | Keep as-is | Already theme-aware via `--text-primary` in dark mode |
| `text-accent`, `bg-accent-600` | Keep as-is | Already theme-aware accent colors |
| `text-error`, `text-warning`, `text-success` | Keep as-is | Semantic colors already theme-aware |
| `bg-red-500 hover:bg-red-600` | Keep as-is | Delete button - semantic color |
| `text-red-400` | Keep as-is | Error messages - semantic color |
| `text-zinc-400` | `text-secondary` | Tool use icons |

## File-by-File Breakdown

### 1. aipanel.tsx (3 instances)
- Line 76: `bg-gray-100` → `bg-panel` (KeyCap component)
- Line 76: `border-gray-300` → `border-border` (KeyCap border)
- Line 551: `bg-white` → `bg-background` (main panel) **ROOT CAUSE**
- Line 553: `bg-gray-50` → `bg-hover` (drag over state)

### 2. aimode.tsx (12 instances)
- Line 33: `text-zinc-300 hover:bg-gray-100` → `text-foreground hover:bg-hover`
- Line 46: `text-gray-500` → `text-muted`
- Line 218: `text-gray-700 hover:text-gray-900` → `text-foreground hover:text-primary`
- Line 218: `border-gray-300/50` → `border-border/50`
- Line 219: `bg-gray-100` → `bg-hover` (isOpen state)
- Line 219: `bg-gray-50/50 hover:bg-gray-100` → `bg-background hover:bg-hover`
- Line 249: `bg-gray-50 border-gray-300` → `bg-background border-border`
- Line 256: `border-gray-300` → `border-border`
- Line 261: `text-gray-600` → `text-muted`
- Line 307: `border-gray-300` → `border-border`
- Line 310: `text-gray-700 hover:bg-gray-100` → `text-foreground hover:bg-hover`
- Line 317: `text-gray-700 hover:bg-gray-100` → `text-foreground hover:bg-hover`

### 3. aipanelheader.tsx (8 instances)
- Line 24: `border-gray-300` → `border-border`
- Line 27: `text-gray-900` → `text-primary`
- Line 35: `text-gray-700` → `text-foreground`
- Line 36: `text-gray-700` → `text-foreground`
- Line 45: `bg-gray-200` → `bg-panel` (toggle OFF state)
- Line 50: `bg-white` → `bg-background` (toggle thumb)
- Line 55: `text-gray-900` → `text-primary`
- Line 67: `text-gray-600 hover:text-gray-900` → `text-secondary hover:text-primary`

### 4. aipanelinput.tsx (4 instances)
- Line 136: `border-gray-300` → `border-border`
- Line 156: `text-gray-900` → `text-primary`
- Line 156: `bg-gray-50/50` → `bg-background`
- Line 166: `text-gray-600` → `text-secondary`
- Line 193: `text-gray-600` → `text-secondary`

### 5. aimessage.tsx (9 instances)
- Line 50: `text-gray-600` → `text-secondary`
- Line 52: `text-gray-500` → `text-muted`
- Line 70: `border-gray-300` → `border-border`
- Line 73: `bg-gray-100` → `bg-panel`
- Line 75: `bg-gray-200` → `bg-hover`
- Line 85: `text-gray-700` → `text-foreground`
- Line 92: `text-gray-800` → `text-primary`
- Line 126: `text-gray-900` → `text-primary`
- Line 226: `bg-gray-100/60 text-gray-900` → `bg-panel/60 text-primary`

### 6. aidroppedfiles.tsx (7 instances)
- Line 22: `border-gray-300` → `border-border`
- Line 25: `bg-gray-100` → `bg-panel`
- Line 28: `text-gray-900` → `text-primary` (close button)
- Line 43: `bg-gray-200` → `bg-hover`
- Line 45: `text-gray-700` → `text-foreground`
- Line 50: `text-gray-800` → `text-primary`
- Line 53: `text-gray-600` → `text-secondary`

### 7. aitooluse.tsx (10 instances)
- Line 98: `border-gray-300 text-gray-700 hover:border-gray-500 hover:text-gray-900` → `border-border text-foreground hover:border-accent hover:text-primary`
- Line 104: `border-gray-300 text-gray-700 hover:border-gray-500 hover:text-gray-900` → `border-border text-foreground hover:border-accent hover:text-primary`
- Line 126: `text-gray-600` → `text-secondary`
- Line 133: `text-gray-600` → `text-secondary`
- Line 169: `bg-gray-50/60 border-gray-300` → `bg-panel/60 border-border`
- Line 203: `text-gray-600` → `text-secondary`
- Line 270: `bg-gray-50/60 border-gray-300` → `bg-panel/60 border-border`
- Line 288: `border-gray-300 hover:border-zinc-500 hover:bg-gray-100` → `border-border hover:border-accent hover:bg-hover`
- Line 298: `border-gray-300 hover:border-zinc-500 hover:bg-gray-100` → `border-border hover:border-accent hover:bg-hover`
- Line 306: `text-gray-600` → `text-secondary`
- Line 330: `bg-gray-50/60 border-gray-300` → `bg-panel/60 border-border`
- Line 332: `text-gray-600` → `text-secondary`
- Line 336: `text-gray-600` → `text-secondary`

### 8. aifeedbackbuttons.tsx (3 instances)
- Line 51: `hover:bg-gray-100` → `hover:bg-hover`
- Line 63: `hover:bg-gray-100` → `hover:bg-hover`
- Line 76: `hover:bg-gray-100` → `hover:bg-hover`

### 9. restorebackupmodal.tsx (7 instances)
- Line 46: `text-gray-700` → `text-foreground`
- Line 47: `text-gray-900` → `text-primary`
- Line 60: `text-gray-700` → `text-foreground`
- Line 63: `bg-gray-50` → `bg-panel`
- Line 84: `text-gray-700` → `text-foreground`
- Line 85: `text-gray-900` → `text-primary`
- Line 89: `text-gray-700` → `text-foreground`

## Theme System Reference

### Existing CSS Variables (from tailwindsetup.css)

```css
/* Light theme */
--bg-primary: #ffffff;
--bg-secondary: #f5f5f5;
--bg-hover: #e5e5e5;
--text-primary: #0a0a0a;
--text-secondary: #525252;
--text-muted: #737373;
--border-default: #d4d4d4;

/* Dark theme */
--bg-primary: #0a0a0a;
--bg-secondary: #171717;
--bg-hover: #262626;
--text-primary: #fafafa;
--text-secondary: #a3a3a3;
--text-muted: #737373;
--border-default: #404040;
```

### Tailwind Class Mapping

```typescript
// Background classes → CSS variables
"bg-background" → var(--bg-primary)
"bg-panel" → var(--bg-secondary)
"bg-hover" → var(--bg-hover)

// Text classes → CSS variables
"text-primary" → var(--text-primary)
"text-foreground" → var(--text-secondary)
"text-secondary" → var(--text-muted)
"text-muted" → var(--text-muted)

// Border classes → CSS variables
"border-border" → var(--border-default)
```

## Implementation Strategy

1. **Phase 1**: Fix root cause (aipanel.tsx line 551: `bg-white` → `bg-background`)
2. **Phase 2**: Fix all background colors (`bg-gray-*` → theme classes)
3. **Phase 3**: Fix all text colors (`text-gray-*` → theme classes)
4. **Phase 4**: Fix all border colors (`border-gray-*` → theme classes)
5. **Phase 5**: Fix all hover states (`hover:bg-gray-*` → `hover:bg-hover`)

## Verification Checklist

After each file change:
- [ ] No `bg-white` in file (except semantic uses)
- [ ] No `bg-gray-*` patterns (except commented examples)
- [ ] No `text-gray-*` patterns (except commented examples)
- [ ] No `border-gray-*` patterns (except commented examples)
- [ ] No `text-zinc-*` patterns (except commented examples)
- [ ] File uses only theme-aware classes
- [ ] MCP verification: classes changed correctly

## References

- **Theme System**: `frontend/app/theme/` - ThemeApplier, theme constants
- **Tailwind Setup**: `frontend/tailwindsetup.css` - CSS variable definitions
- **Example Component**: `frontend/app/aipanel/telemetryrequired.tsx` - Already theme-aware
- **Design Tokens**: Uses existing tokens, no new variables needed
