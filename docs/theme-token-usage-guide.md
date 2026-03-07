# Theme Token Usage Guide

**Audience:** Developers adding or modifying UI components in Wave Terminal  
**Last updated:** 2026-03-07

---

## Overview

Wave uses a **token-first** theme system. Color values live only in `light-theme.ts` and `dark-theme.ts`. Components reference tokens via CSS variables—never hardcode hex, rgb, or rgba values for theme-dependent colors.

---

## How to Use Tokens in New Components

### 1. SCSS / CSS

**Preferred:** Use token variable names directly.

```scss
.my-component {
  background-color: var(--bg-primary);
  color: var(--text-primary);
  border: 1px solid var(--border-default);
}
```

**Legacy (backward compatible):** Use legacy aliases if you're touching existing code that already uses them.

```scss
.my-component {
  background-color: var(--main-bg-color);  /* alias for --bg-primary */
  color: var(--main-text-color);         /* alias for --text-primary */
}
```

**Avoid:** Hardcoded colors.

```scss
/* ❌ BAD - won't respond to theme switch */
.my-component {
  background-color: #FFFFFF;
  color: #3B3B3B;
}
```

### 2. Tailwind Classes

Use semantic Tailwind classes that map to tokens (defined in `tailwindsetup.css`):

```tsx
<div className="bg-background text-foreground border border-border">
  <span className="text-muted-foreground">Secondary text</span>
  <button className="bg-accent text-primary">Action</button>
</div>
```

**Common mappings:**

| Tailwind class | Token |
|---------------|-------|
| `bg-background` | `--bg-primary` |
| `text-foreground` | `--text-primary` |
| `text-muted-foreground` | `--text-muted` |
| `bg-panel` | `--bg-secondary` |
| `bg-hover` | `--bg-hover` |
| `border-border` | `--border-default` |
| `bg-accent` | `--accent-primary` |
| `text-error` | `--error` |
| `text-warning` | `--warning` |
| `text-success` | `--success` |

### 3. Inline Styles (TSX)

When Tailwind or SCSS isn't suitable:

```tsx
<div style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
  Content
</div>
```

### 4. Dynamic Opacity / Color Mixing

Use `color-mix` or `rgb(from var(...) r g b / alpha)` for derived colors:

```scss
/* Semi-transparent overlay */
.overlay {
  background-color: rgb(from var(--accent-primary) r g b / 0.5);
}

/* Muted border */
.border-muted {
  border-color: color-mix(in srgb, var(--text-primary) 15%, transparent);
}
```

---

## Available Tokens

Core tokens (from `constants.ts`):

| Token | Purpose |
|-------|---------|
| `bg-primary` | Main background |
| `bg-secondary` | Panel/secondary background |
| `bg-tertiary` | Tertiary background |
| `text-primary` | Primary text |
| `text-secondary` | Secondary text |
| `text-muted` | Muted/disabled text |
| `border-default` | Default border |
| `accent-primary` | Accent color |
| `error` | Error state |
| `warning` | Warning state |
| `success` | Success state |

Extended tokens (see `light-theme.ts` / `dark-theme.ts`):

- `bg-hover`, `bg-active`, `tab-bg`, `tab-active-bg`, `tab-hover-bg`
- `popover-bg`, `modal-backdrop`, `scrollbar-thumb`, `scrollbar-thumb-hover`, `scrollbar-thumb-active`
- `accent-50` … `accent-900`, `accentbg`, `accenthover`
- `ai-user-msg-bg`, `ai-assistant-msg-bg`
- `ansi-*` (terminal colors)
- `conn-icon-2`, `conn-icon-3`, `conn-icon-7`, `bulb-color`, `pin-highlight`

---

## Common Patterns

### Pattern 1: Card / Panel

```scss
.card {
  background-color: var(--bg-secondary);
  border: 1px solid var(--border-default);
  color: var(--text-primary);
}
```

### Pattern 2: Hover State

```scss
.button {
  background-color: var(--bg-primary);
  &:hover {
    background-color: var(--bg-hover);
  }
}
```

### Pattern 3: Accent Button

```scss
.button-accent {
  background-color: var(--accent-primary);
  color: var(--text-primary); /* or --button-text-color from theme.scss */
}
```

### Pattern 4: Error / Warning / Success

```scss
.alert-error {
  background-color: var(--error-bg);
  color: var(--error);
  border-color: var(--error);
}
```

### Pattern 5: Modal / Popover

```scss
.modal {
  background-color: var(--popover-bg);
  box-shadow: 0 8px 24px var(--modal-shadow-color);
}
```

---

## Anti-Patterns

### ❌ Hardcoded Colors

```scss
/* BAD */
color: #FFFFFF;
background: rgb(0, 0, 0);
border-color: rgba(0, 0, 0, 0.12);
```

### ❌ Theme-Specific Overrides

```scss
/* BAD - use tokens instead */
[data-theme="dark"] .my-component {
  background: #1E1E1E;
}
```

### ❌ Duplicating Token Values

```scss
/* BAD - value exists in theme, not here */
--my-local-var: #0451a5;
```

### ❌ Mixing Legacy and Token Names Inconsistently

Prefer one style per file. New code: use token names (`--bg-primary`). Legacy code: can keep `--main-bg-color` until migration.

### ❌ Adding Colors to theme.scss Without Tokens

All theme-dependent colors must come from tokens. Add new tokens to `light-theme.ts` and `dark-theme.ts`, then reference in theme.scss.

---

## Adding a New Token

1. Add to `THEME_TOKENS` in `constants.ts` (for core tokens):

```typescript
export const THEME_TOKENS = {
  // ...
  MY_NEW_TOKEN: 'my-new-token',
} as const;
```

2. Add values to both themes:

```typescript
// light-theme.ts
[THEME_TOKENS.MY_NEW_TOKEN, '#value'],

// dark-theme.ts
[THEME_TOKENS.MY_NEW_TOKEN, '#value'],
```

3. Use in components: `var(--my-new-token)` or add to `tailwindsetup.css` if needed for Tailwind.

---

## Testing Theme-Aware Components

- Toggle theme in Settings → Appearance and verify colors update.
- Run `npm run test -- frontend/app/theme` to ensure theme tests pass.
- For new tokens, add to theme validator if you introduce validation rules.

---

## Quick Reference

| Scenario | Use |
|----------|-----|
| Background | `var(--bg-primary)` or `bg-background` |
| Text | `var(--text-primary)` or `text-foreground` |
| Muted text | `var(--text-muted)` or `text-muted-foreground` |
| Border | `var(--border-default)` or `border-border` |
| Accent | `var(--accent-primary)` or `bg-accent` |
| Error | `var(--error)` or `text-error` |
| Hover bg | `var(--bg-hover)` or `bg-hover` |

