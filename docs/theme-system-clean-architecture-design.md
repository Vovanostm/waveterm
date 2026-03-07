# Clean Theme System Architecture — Design Document

## Executive Summary

**Recommendation: Option A variant — Token names as single source of truth, remove legacy bridge, migrate consumers.**

The existing token architecture (`bg-primary`, `text-primary`, `border-default`, etc.) is already semantic and well-structured. The cleanest path is to **eliminate the legacy bridge** and **migrate all consumers** to use token variable names directly. Tailwind gets a thin reference layer in `@theme` that points to tokens — no duplication of values.

---

## Current State (Investigation Summary)

| Variable System | Usages | Files | Source |
|----------------|--------|-------|--------|
| Legacy SCSS (`--main-*`, `--accent-color`, etc.) | ~120 | 28 | theme.scss + applyLegacyVariables bridge |
| Token vars (`--bg-primary`, `--text-primary`) | ~25 | 3 | ThemeApplier from light/dark-theme.ts |
| Tailwind semantic (`--color-*`) | 100+ | 30+ | tailwindsetup.css @theme (static, duplicated) |

**Critical finding**: Three parallel systems exist. `ThemeApplier.applyLegacyVariables()` maps tokens → legacy names. `tailwindsetup.css` defines `--color-*` with hardcoded values that are **not** driven by tokens — they duplicate theme definitions.

---

## Recommended Solution: Token-First Consolidation

### Principle: One Source of Truth

- **Tokens** (in `light-theme.ts`, `dark-theme.ts`) = single source of truth
- **ThemeApplier** sets `--${tokenKey}` on `document.documentElement` only
- **No bridge layer** — all CSS/SCSS/TSX reference token names directly
- **Tailwind** references tokens via `var()` in `@theme` — zero value duplication

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  light-theme.ts / dark-theme.ts                             │
│  tokens: Map([['bg-primary', '#FFF'], ['text-primary', ...]])│
└───────────────────────────┬─────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  ThemeApplier.apply(theme)                                   │
│  theme.tokens.forEach((v, k) => root.style.setProperty(`--${k}`, v)) │
│  (NO applyLegacyVariables)                                   │
└───────────────────────────┬─────────────────────────────────┘
                            │
            ┌───────────────┼───────────────┐
            ▼               ▼               ▼
┌───────────────┐ ┌─────────────────┐ ┌──────────────────────┐
│ SCSS          │ │ tailwindsetup   │ │ TSX inline styles    │
│ var(--bg-*)   │ │ @theme {        │ │ style={{ color:     │
│ var(--text-*) │ │   --color-*:    │ │   "var(--accent-*)" }}│
│               │ │   var(--bg-*);  │ │                      │
└───────────────┘ └─────────────────┘ └──────────────────────┘
```

---

## KISS, DRY, SOLID Alignment

| Principle | How This Design Follows It |
|-----------|----------------------------|
| **KISS** | One mechanism: tokens → CSS vars. No bridge, no mapping tables, no fallback chains. |
| **DRY** | Color values exist only in theme token Maps. Tailwind and theme.scss reference them via `var()`, never duplicate hex/rgb. |
| **Single Responsibility** | ThemeApplier: apply tokens. Themes: define tokens. Consumers: consume. |
| **Open/Closed** | New themes = new token Maps. New tokens = add to THEME_TOKENS + themes. No changes to ThemeApplier. |
| **Dependency Inversion** | Consumers depend on token names (abstraction), not on legacy variable names. |

---

## Implementation Steps

### Phase 1: Remove Legacy Bridge (1 file)

1. **theme-applier.ts**: Delete `applyLegacyVariables()` and its call from `applyTokens()`.
2. Keep only: `theme.tokens.forEach((v, k) => this.root.style.setProperty(\`--${k}\`, v))`.

### Phase 2: Migrate theme.scss (1 file)

1. Replace `:root` legacy variables with token variables (light defaults for initial load before ThemeApplier runs):

| Legacy | Token |
|--------|-------|
| `--main-bg-color` | `--bg-primary` |
| `--main-text-color` | `--text-primary` |
| `--panel-bg-color` | `--bg-secondary` |
| `--border-color` | `--border-default` |
| `--accent-color` | `--accent-primary` |
| `--hover-bg-color` | `--bg-hover` |
| `--secondary-text-color`, `--grey-text-color` | `--text-muted` |
| `--highlight-bg-color` | `--bg-active` |
| `--block-bg-color` | `--bg-secondary` |
| `--block-bg-solid-color` | `--bg-primary` |
| `--modal-bg-color` | `--popover-bg` |
| `--keybinding-color` | `--text-primary` |
| `--keybinding-bg-color` | `--bg-tertiary` |
| `--keybinding-border-color` | `--border-default` |
| `--error-color` | `--error` |
| `--warning-color` | `--warning` |
| `--success-color` | `--success` |

2. Update any `var(--legacy)` references in theme.scss that point to other legacy vars (e.g. `--form-element-bg-color: var(--main-bg-color)` → `var(--bg-primary)`).
3. **Reduce** `[data-theme="dark"]` to only vars not in tokens: `scrollbar-*`, `button-grey-*`, `button-red-*`, `button-yellow-*`, `link-color`, `modal-shadow-color`, `form-element-secondary-color`. Derive `form-element-border-color`, `modal-border-color` from `var(--border-default)`.
4. Keep non-theme variables in :root: z-index, fonts, conn-icon, term palette, etc.

### Phase 3: Migrate tailwindsetup.css (1 file)

1. Replace hardcoded `@theme` color values with `var()` references to tokens:

```css
@theme {
  --color-background: var(--bg-primary);
  --color-foreground: var(--text-primary);
  --color-muted-foreground: var(--text-muted);
  --color-secondary: var(--text-secondary);
  --color-muted: var(--text-muted);
  --color-panel: var(--bg-secondary);
  --color-hover: var(--bg-hover);
  --color-border: var(--border-default);
  --color-modalbg: var(--popover-bg);
  --color-accentbg: var(--bg-active);
  --color-highlightbg: var(--bg-active);
  --color-accent: var(--accent-primary);
  --color-error: var(--error);
  --color-warning: var(--warning);
  --color-success: var(--success);
  /* accent-50..900: keep or derive from accent-primary if needed */
}
```

2. **Delete** `[data-theme="dark"]` block in tailwindsetup.css — `--color-*` reference tokens, so ThemeApplier handles theme switching.

### Phase 4: Migrate SCSS Files (~18 files)

Replace legacy variable references with token names. Use the mapping table from Phase 2. Files to update:

- `app.scss`, `block.scss`, `button.scss`, `modal.scss`, `select.scss`
- `search.scss`, `flyoutmenu.scss`, `markdown.scss`, `progressbar.scss`, `iconbutton.scss`
- `typeaheadmodal.scss`, `directorypreview.scss`, `term.scss`, `csvview.scss`
- `tilelayout.scss`, `workspaceswitcher.scss`, `workspaceeditor.scss`
- `webview.scss`, `copybutton.scss`, `typingindicator.scss`

### Phase 5: Migrate TSX Inline Styles (~8 files)

Replace `var(--accent-color)` → `var(--accent-primary)`, `var(--main-text-color)` → `var(--text-primary)`, etc. in:

- `connectionbutton.tsx`, `conntypeahead.tsx`, `menubutton.tsx`, `updatebanner.tsx`
- `waveai.tsx`, `sysinfo.tsx`, `aipanel.tsx`, `TileLayout.tsx`

### Phase 6: Add Missing Tokens (if needed)

Some theme.scss vars have no token today (e.g. `--form-element-border-color`). Options:

- Add tokens: `form-element-border` → `border-default` (or new token).
- Or keep as derived: `--form-element-border-color: var(--border-default);` in theme.scss.

Prefer derivation over new tokens when semantic meaning is identical.

---

## File Change Estimate

| Category | Files | Changes |
|----------|-------|---------|
| ThemeApplier | 1 | Remove ~30 lines (applyLegacyVariables) |
| theme.scss | 1 | Replace ~40 vars, remove [data-theme="dark"] block |
| tailwindsetup.css | 1 | Replace @theme values, remove [data-theme="dark"] |
| SCSS components | ~18 | ~120 find/replace (legacy → token) |
| TSX inline styles | ~8 | ~25 find/replace |
| **Total** | **~29** | **~215 edits** |

---

## Breaking Changes

| Change | Impact | Mitigation |
|--------|--------|------------|
| Removal of `--main-*`, `--accent-color`, etc. | Any external CSS/extension using legacy names breaks | Document migration; no known external consumers |
| Removal of `[data-theme="dark"]` CSS overrides | None if ThemeApplier runs before first paint | ThemeApplier runs in app init; ensure it runs early |
| Tailwind `--color-*` now reference tokens | Tailwind classes behave identically if mapping is correct | Verify `bg-background`, `text-foreground`, etc. after migration |

---

## Token Name Choice: Why Not Tailwind Names?

**Option A** proposed `color-background` to match Tailwind. We recommend **keeping** `bg-primary`, `text-primary` because:

1. **Existing tokens** already match this pattern; changing would touch theme definitions + all demos.
2. **Tailwind** can reference any var: `--color-background: var(--bg-primary)` — no need to rename tokens.
3. **Semantic clarity**: `bg-primary` vs `text-primary` encodes role; `color-background` is generic.
4. **Future-proof**: If Tailwind v5 changes naming, we only update the `@theme` references, not 50+ token definitions.

---

## Migration Order (Recommended)

1. Phase 2 (theme.scss) + Phase 3 (tailwindsetup.css) — establish token vars and Tailwind refs.
2. Phase 1 (remove bridge) — after consumers no longer use legacy names.
3. Phases 4–5 (SCSS + TSX) — can be done incrementally with a script or manual pass.
4. Phase 6 — address any missing tokens discovered during migration.

**Alternative**: Do Phase 4–5 first (migrate all consumers to token names), then Phase 1 (remove bridge). This keeps the app working at each step.

---

## Verification Checklist

- [ ] `task dev` — no visual regressions in light/dark
- [ ] Theme switcher — instant update, no flash
- [ ] `npm run test` — theme tests pass
- [ ] `task preview` — theme demo renders correctly
- [ ] Grep for `--main-`, `--accent-color`, `--panel-bg-color` — zero results in frontend/

---

## Summary

| Criterion | Result |
|-----------|--------|
| **Single source of truth** | Tokens in theme definitions only |
| **No legacy bridge** | applyLegacyVariables removed |
| **Minimal code changes** | ~29 files, ~215 edits; mechanical find/replace |
| **SOLID** | SRP, OCP, DIP satisfied |
| **KISS** | One apply path, one variable namespace |
| **DRY** | No value duplication; Tailwind references tokens |
