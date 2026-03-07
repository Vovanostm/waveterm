# Architectural Design Patterns Analysis

**Plan:** [no-git--fix-light-theme-agent-terminal.plan.md](./no-git--fix-light-theme-agent-terminal.plan.md)

This document analyzes four design patterns to improve transparency and maintainability of the theme resolution system for terminal and Shiki code blocks.

---

## Current State Summary

| Component | Theme Source | Resolution Logic | Location |
|-----------|--------------|------------------|----------|
| **Terminal** | `term:theme` config → `DefaultTermTheme` | Inline in `termThemeNameAtom` | `term-model.ts:238-241` |
| **Shiki** | `useState` init → `wave:theme:shiki` event | DOM read + event listener | `streamdown.tsx:36-51` |
| **Mermaid** | `useState("dark")` → `wave:theme:mermaid` event | Same pattern as Shiki | `streamdown.tsx:232-244` |

**Problems:**
- Terminal and Shiki read theme from different sources (config vs DOM)
- Resolution logic duplicated across ViewModels and components
- No single abstraction for "effective theme for library X"
- Plan introduces `atoms.themeNameAtom` but it doesn't exist in `global-atoms.ts` (theme uses `effectiveThemeIdAtom` from `jotai-theme-state.ts`)

---

## 1. Dependency Inversion

### Goal
Decouple terminal/Shiki from specific theme sources (DOM, atoms, config). High-level modules should depend on abstractions, not concrete implementations.

### Current Coupling

```typescript
// term-model.ts - coupled to getOverrideConfigAtom + DefaultTermTheme
return get(getOverrideConfigAtom(this.blockId, "term:theme")) ?? DefaultTermTheme;

// streamdown.tsx - coupled to document.documentElement.dataset.theme
const currentTheme = document.documentElement.dataset.theme || 'light';
```

### Proposed: Theme Source Abstraction

**New interface** in `frontend/app/theme/types/theme-source.ts`:

```typescript
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

/**
 * Abstraction for reading app theme. Consumers depend on this interface,
 * not on DOM, Jotai, or config directly.
 */
export interface IAppThemeSource {
  /** Returns current effective app theme: 'light' | 'dark' */
  getAppTheme(): 'light' | 'dark';
  /** Subscribe to theme changes. Returns unsubscribe fn. */
  subscribe(listener: (theme: 'light' | 'dark') => void): () => void;
}
```

**Concrete implementation** in `frontend/app/theme/state/jotai-theme-source.ts`:

```typescript
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { IAppThemeSource } from '../types/theme-source';
import { effectiveThemeIdAtom } from './jotai-theme-state';

export function createJotaiAppThemeSource(
  store: ReturnType<typeof import('jotai').createStore>
): IAppThemeSource {
  return {
    getAppTheme(): 'light' | 'dark' {
      const id = store.get(effectiveThemeIdAtom);
      return id === 'dark' ? 'dark' : 'light';
    },
    subscribe(listener) {
      return store.sub(effectiveThemeIdAtom, () => {
        listener(store.get(effectiveThemeIdAtom) === 'dark' ? 'dark' : 'light');
      });
    },
  };
}
```

**Usage in term-model** (injected via constructor or module):

```typescript
// term-model.ts - depends on abstraction
this.termThemeNameAtom = useBlockAtom(blockId, "termthemeatom", () => {
  const appThemeSource = getAppThemeSource(); // from theme module
  return jotai.atom<string>((get) => {
    const explicitTheme = get(getOverrideConfigAtom(this.blockId, "term:theme"));
    if (explicitTheme) return explicitTheme;
    return appThemeSource.getAppTheme() === 'light' ? 'default-light' : 'default-dark';
  });
});
```

**Problem:** Jotai atoms can't call `getAppThemeSource().getAppTheme()` inside `get` because it's synchronous and the source might need store access. The atom needs to `get(effectiveThemeIdAtom)` directly. So the abstraction would be used at the **resolution layer** (see Strategy), not inside the atom.

**Revised approach:** The `IAppThemeSource` is useful for **non-React/non-Jotai** consumers (e.g., imperative code). For Jotai, the atom should depend on `effectiveThemeIdAtom` as an abstract dependency—injected or imported from a single module. The key is: **term-model and streamdown should not read `document.documentElement.dataset.theme`**; they should use the canonical theme atom.

### Pros
- Terminal and Shiki no longer depend on DOM structure
- Easy to test: mock `IAppThemeSource` with fixed theme
- Single source of truth: theme state lives in one place
- Future: could swap to system preference, URL param, etc. without changing consumers

### Cons
- Need to wire `effectiveThemeIdAtom` into global store or ensure theme module's store is the same as `globalStore`
- Slight indirection for simple reads

### File Locations
| Change | File |
|-------|------|
| New interface | `frontend/app/theme/types/theme-source.ts` |
| Jotai implementation | `frontend/app/theme/state/jotai-theme-source.ts` |
| Export | `frontend/app/theme/index.ts` |
| Term-model | Import `effectiveThemeIdAtom` from theme (not `atoms.themeNameAtom`) |

---

## 2. Strategy Pattern

### Goal
Formalize the resolution chain: **config override → smart default (app theme) → fallback constant**.

### Current (implicit chain)
- Terminal: `config ?? DefaultTermTheme` (no app-theme step in current code)
- Shiki: `useState(dark)` then event (no config, no formal chain)

### Proposed: Theme Resolution Strategies

**New module** `frontend/app/theme/resolution/theme-resolution-strategies.ts`:

```typescript
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

/**
 * Strategy for resolving effective theme for a library/component.
 * Chain: explicit override → smart default (from app theme) → fallback.
 */
export interface IThemeResolutionStrategy<T> {
  resolve(context: ThemeResolutionContext): T;
}

export interface ThemeResolutionContext {
  /** User/config override (e.g. term:theme). Null = use smart default */
  explicitOverride: string | null;
  /** Current app theme for smart default */
  appTheme: 'light' | 'dark';
  /** Fallback when app theme unknown */
  fallback: T;
}

/** Terminal theme: explicit → app-based default → default-dark */
export const terminalThemeStrategy: IThemeResolutionStrategy<string> = {
  resolve(ctx) {
    if (ctx.explicitOverride) return ctx.explicitOverride;
    return ctx.appTheme === 'light' ? 'default-light' : 'default-dark';
  },
};

/** Shiki theme: no override, always follow app theme with fallback */
export const shikiThemeStrategy: IThemeResolutionStrategy<string> = {
  resolve(ctx) {
    return ctx.appTheme === 'light' ? 'github-light' : 'github-dark-high-contrast';
  },
};
```

**Usage in term-model** (conceptual—atoms need sync access):

```typescript
// term-model.ts
this.termThemeNameAtom = useBlockAtom(blockId, "termthemeatom", () => {
  return jotai.atom<string>((get) => {
    const explicitTheme = get(getOverrideConfigAtom(this.blockId, "term:theme"));
    const appTheme = get(effectiveThemeIdAtom) === 'dark' ? 'dark' : 'light';
    return terminalThemeStrategy.resolve({
      explicitOverride: explicitTheme ?? null,
      appTheme,
      fallback: DefaultTermTheme,
    });
  });
});
```

**Usage in streamdown** (initial state + event):

```typescript
// streamdown.tsx - use strategy for initial state
const [shikiTheme, setShikiTheme] = useState<string>(() => {
  const appTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  return shikiThemeStrategy.resolve({
    explicitOverride: null,
    appTheme,
    fallback: LIBRARY_THEMES.shiki.dark,
  });
});
```

Better: use `effectiveThemeIdAtom` via `useAtomValue` in a wrapper, or a custom hook `useResolvedShikiTheme()` that returns the resolved theme.

### Pros
- Explicit, testable resolution logic
- Easy to add new strategies (e.g., Mermaid, Monaco)
- Clear chain: override → smart default → fallback
- Strategies can be unit tested in isolation

### Cons
- Slightly more code for simple cases
- Need to ensure `ThemeResolutionContext` is easy to construct from atoms

### File Locations
| Change | File |
|-------|------|
| Strategies | `frontend/app/theme/resolution/theme-resolution-strategies.ts` |
| Constants | Use `LIBRARY_THEMES` from `constants.ts` in strategies |
| term-model | `frontend/app/view/term/term-model.ts` |
| streamdown | `frontend/app/element/streamdown.tsx` |

---

## 3. Single Responsibility

### Goal
Extract theme resolution from ViewModels. TermViewModel should orchestrate terminal behavior, not implement theme resolution logic.

### Current
- `TermViewModel` owns `termThemeNameAtom` and embeds resolution logic (config + default)
- `CodeHighlight` in streamdown owns Shiki theme state and DOM/event handling

### Proposed: Dedicated Theme Resolver Service

**New module** `frontend/app/theme/resolution/terminal-theme-resolver.ts`:

```typescript
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { Getter } from 'jotai';
import { DefaultTermTheme } from '@/app/view/term/termutil';

export type TerminalThemeResolverInput = {
  getOverrideConfig: (key: string) => string | null;
  getAppTheme: () => 'light' | 'dark';
};

/**
 * Single responsibility: resolve effective terminal theme.
 * Used by TermViewModel; ViewModel no longer contains resolution logic.
 */
export function resolveTerminalTheme(input: TerminalThemeResolverInput): string {
  const explicit = input.getOverrideConfig('term:theme');
  if (explicit) return explicit;
  return input.getAppTheme() === 'light' ? 'default-light' : 'default-dark';
}

/** Creates a getter-friendly resolver for use in Jotai atoms */
export function createTerminalThemeAtomResolver(
  blockId: string,
  getOverrideConfigAtom: (blockId: string, key: string) => import('jotai').Atom<string | null>,
  effectiveThemeIdAtom: import('jotai').Atom<'light' | 'dark'>
) {
  return (get: Getter) =>
    resolveTerminalTheme({
      getOverrideConfig: (key) => get(getOverrideConfigAtom(blockId, key)),
      getAppTheme: () => get(effectiveThemeIdAtom) as 'light' | 'dark',
    });
}
```

**TermViewModel** becomes a thin consumer:

```typescript
// term-model.ts
import { createTerminalThemeAtomResolver } from '@/app/theme/resolution/terminal-theme-resolver';
import { effectiveThemeIdAtom } from '@/app/theme/state/jotai-theme-state';

// ...
this.termThemeNameAtom = useBlockAtom(blockId, "termthemeatom", () => {
  return jotai.atom<string>((get) =>
    createTerminalThemeAtomResolver(this.blockId, getOverrideConfigAtom, effectiveThemeIdAtom)(get)
  );
});
```

**Shiki:** Extract to `frontend/app/theme/resolution/shiki-theme-resolver.ts` or a hook `useShikiTheme()`:

```typescript
// frontend/app/theme/hooks/use-shiki-theme.ts
export function useShikiTheme(): string {
  const appTheme = useAtomValue(effectiveThemeIdAtom);
  const [theme, setTheme] = useState(() =>
    appTheme === 'dark' ? LIBRARY_THEMES.shiki.dark : LIBRARY_THEMES.shiki.light
  );
  useEffect(() => {
    const handler = (e: CustomEvent) => e.detail?.theme && setTheme(e.detail.theme);
    window.addEventListener('wave:theme:shiki', handler as EventListener);
    return () => window.removeEventListener('wave:theme:shiki', handler as EventListener);
  }, []);
  return theme;
}
```

Then `CodeHighlight` just calls `useShikiTheme()`.

### Pros
- ViewModels focus on their domain (terminal, blocks)
- Theme resolution is centralized and reusable
- Easier to test resolution in isolation
- Clear ownership: theme module owns all resolution

### Cons
- More files and imports
- Need to align theme store with app's Jotai store (theme-factory uses `globalStore`)

### File Locations
| Change | File |
|-------|------|
| Terminal resolver | `frontend/app/theme/resolution/terminal-theme-resolver.ts` |
| Shiki hook | `frontend/app/theme/hooks/use-shiki-theme.ts` |
| term-model | `frontend/app/view/term/term-model.ts` |
| streamdown | `frontend/app/element/streamdown.tsx` |

---

## 4. Facade Pattern

### Goal
Create a unified theme access API so consumers (terminal, Shiki, Mermaid, etc.) use one entry point instead of scattered atoms, DOM, and events.

### Proposed: Theme Facade

**New module** `frontend/app/theme/facade/theme-facade.ts`:

```typescript
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { Atom } from 'jotai';
import { effectiveThemeIdAtom } from '../state/jotai-theme-state';
import { LIBRARY_THEMES } from '../constants';
import { DefaultTermTheme } from '@/app/view/term/termutil';

/**
 * Unified API for theme-dependent components.
 * Hides atoms, DOM, events, and resolution strategies behind a simple interface.
 */
export interface IThemeFacade {
  /** App theme: 'light' | 'dark' */
  appThemeAtom: Atom<'light' | 'dark'>;

  /** Resolved Shiki theme name (for syntax highlighting) */
  getShikiThemeForAppTheme(appTheme: 'light' | 'dark'): string;

  /** Resolved terminal theme (for xterm.js) */
  getTerminalThemeForAppTheme(appTheme: 'light' | 'dark'): string;

  /** Resolved Mermaid theme */
  getMermaidThemeForAppTheme(appTheme: 'light' | 'dark'): 'default' | 'dark';
}

export const themeFacade: IThemeFacade = {
  appThemeAtom: effectiveThemeIdAtom,

  getShikiThemeForAppTheme(appTheme) {
    return appTheme === 'light' ? LIBRARY_THEMES.shiki.light : LIBRARY_THEMES.shiki.dark;
  },

  getTerminalThemeForAppTheme(appTheme) {
    return appTheme === 'light' ? 'default-light' : 'default-dark';
  },

  getMermaidThemeForAppTheme(appTheme) {
    return appTheme === 'light' ? 'default' : 'dark';
  },
};
```

**Usage:**

```typescript
// term-model.ts
import { themeFacade } from '@/app/theme/facade/theme-facade';

this.termThemeNameAtom = useBlockAtom(blockId, "termthemeatom", () => {
  return jotai.atom<string>((get) => {
    const explicit = get(getOverrideConfigAtom(this.blockId, "term:theme"));
    if (explicit) return explicit;
    const appTheme = get(themeFacade.appThemeAtom);
    return themeFacade.getTerminalThemeForAppTheme(appTheme);
  });
});

// streamdown.tsx - CodeHighlight
const appTheme = useAtomValue(themeFacade.appThemeAtom);
const [shikiTheme, setShikiTheme] = useState(() =>
  themeFacade.getShikiThemeForAppTheme(appTheme)
);
// + wave:theme:shiki listener for updates
```

### Pros
- Single import for all theme needs
- Consistent naming and behavior across libraries
- Easy to add new library mappings
- Hides implementation details (atoms, constants, strategies)

### Cons
- Facade can grow if many libraries need special handling
- May need to pass block-scoped config (e.g., `term:theme`) into facade for terminal—facade would need a `getTerminalTheme(explicitOverride, appTheme)` style API

### File Locations
| Change | File |
|-------|------|
| Facade | `frontend/app/theme/facade/theme-facade.ts` |
| Export | `frontend/app/theme/index.ts` |
| term-model | `frontend/app/view/term/term-model.ts` |
| streamdown | `frontend/app/element/streamdown.tsx` |

---

## Recommended Combination

A practical approach combines **Facade + Single Responsibility**:

1. **Facade** (`theme-facade.ts`): Single API for `getShikiThemeForAppTheme`, `getTerminalThemeForAppTheme`, and `appThemeAtom`.
2. **Single Responsibility**: Extract `useShikiTheme()` hook and `resolveTerminalTheme()` into theme module; ViewModels and streamdown consume them.
3. **Dependency Inversion**: Use `effectiveThemeIdAtom` (or `themeFacade.appThemeAtom`) everywhere instead of `document.documentElement.dataset.theme`.
4. **Strategy**: Optional—the facade methods already encode the resolution. A formal strategy is useful if you need pluggable resolution (e.g., per-workspace theme overrides).

### Minimal Implementation for the Plan

To implement the plan with minimal architectural change:

1. **Add `effectiveThemeIdAtom` to a shared location**  
   Either export it from `frontend/app/theme` and use it in term-model, or add `themeNameAtom` to `global-atoms` that mirrors it (avoid duplication).

2. **Term-model**  
   Use `effectiveThemeIdAtom` (from theme) for smart default when `term:theme` is unset.

3. **Streamdown**  
   Initialize Shiki theme from `effectiveThemeIdAtom` via `useAtomValue` in parent and pass down, or use a `useShikiTheme()` hook that reads the atom + listens to `wave:theme:shiki`.

4. **Avoid**  
   Reading `document.documentElement.dataset.theme` in components—use the atom as the source of truth.

---

## Plan Correction: themeNameAtom

The plan references `atoms.themeNameAtom`, which does not exist. The theme system uses:

- `effectiveThemeIdAtom` from `frontend/app/theme/state/jotai-theme-state.ts`
- Same Jotai store as the app (`globalStore` from `theme-factory.ts`)

**Fix:** Import `effectiveThemeIdAtom` from `@/app/theme/state/jotai-theme-state` (or `@/app/theme`) in term-model. No need to add `themeNameAtom` to `global-atoms.ts` unless you want a single global export for theme.

---

## Summary Table

| Pattern | Pros | Cons | Effort |
|---------|------|------|--------|
| **Dependency Inversion** | Decouples from DOM/atoms; testable | Need to wire theme store | Medium |
| **Strategy** | Explicit resolution chain; testable | More code for simple cases | Low |
| **Single Responsibility** | Clean ViewModels; centralized resolution | More files | Medium |
| **Facade** | Single API; consistent usage | Can grow; may need config params | Low |

**Suggested order:** Facade (quick win) → Single Responsibility (extract resolvers/hooks) → Dependency Inversion (if adding new theme sources) → Strategy (if resolution becomes complex).
