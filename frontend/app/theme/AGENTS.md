# Theme - Clean Architecture System

<purpose>
30 files: light/dark themes, library adapters (Monaco, Mermaid, Shiki, OverlayScrollbars), system preference sync.
**Architecture**: types/core/adapters/state/hooks layers (SOLID). I/T prefixes for types. 7 unit + 2 integration tests.
**See**: [README.md](README.md) for full guide.
</purpose>

<local_patterns>
**Layers**: types/ (IThemeDefinition, TThemeMode) → core/ (registry, manager, applier, validator) → adapters/ (library integrations) → state/ (Jotai atoms) → hooks/ (useTheme) → components/ (kebab-case UI).

**Type naming** (I/T prefixes):

```typescript
interface IThemeDefinition { id, name, tokens }
type TThemeMode = "light" | "dark" | "system";
interface IThemeAdapter<LibraryId> { applyTheme, dispose }
interface IUseThemeResult { mode, effectiveThemeId, setMode }
```

**Adapter pattern**:

```typescript
export class MonacoThemeAdapter extends ThemeAdapterBase<"monaco"> {
  constructor() { super("monaco"); }
  protected applyLibraryTheme(effectiveThemeId: string): void {
    monaco.editor.setTheme(this.getLibraryThemeName(effectiveThemeId));
  }
}
```

**Why**: Open/Closed + Dependency Inversion — add themes/adapters without modifying existing code.

**Jotai**: `themeModeAtom`, `effectiveThemeIdAtom` in state/. Hook: `useTheme()` returns { mode, effectiveThemeId, setMode }.

**Components**: kebab-case (theme-select.tsx, theme-switcher.tsx), Tailwind classes.
</local_patterns>

<operations>
**Add theme**: Create `themes/my-theme.ts` → define IThemeDefinition → register in theme-factory.ts → test.
**Add adapter**: Create adapter extending ThemeAdapterBase → implement applyLibraryTheme → register → add to constants.ts → write tests.
**Reference**: [README.md](README.md) for complete guide.
</operations>

<testing>
7 unit + 2 integration tests: theme-manager, registry, applier, validator, adapters, switching, performance.
Run: `npm run test -- theme`
</testing>

<parent_reference>
See [root AGENTS.md](../../../AGENTS.md) for general workflows and project context.
</parent_reference>
