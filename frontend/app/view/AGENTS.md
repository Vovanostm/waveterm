# View - Block View Models and UI

<purpose>
46 view implementations for block types: terminal, file preview, webview, waveai, vdom, sysinfo, helpview, csvview, codeeditor.
**Patterns**: ViewModel classes + Jotai atoms, mixed camelCase/kebab-case naming, registered in `blocktypes.ts`.
**Reference**: `preview/` (complete example)
</purpose>

<local_patterns>
**ViewModel pattern**: Class with Jotai atoms for view state, implements `ViewModel` interface (getSettingsMenuItems, giveFocus, dispose). Registered via `BlockRegistry.register()`.

```typescript
export class PreviewModel implements ViewModel {
  blockId: string;
  statFile: Atom<FileInfo>;
  fileContent: Atom<string>;

  constructor(blockId: string) {
    this.blockId = blockId;
    this.blockAtom = WOS.getWaveObjectAtom(WOS.makeORef("block", blockId));
  }

  getSettingsMenuItems(): MenuItem[] { ... }
  dispose() { ... }
}
```

**View component**: Accepts `model` prop, uses `useAtomValue(model.atom)`.

```typescript
function PreviewView({ model, blockRef, contentRef }) {
  const fileInfo = useAtomValue(model.statFile);
  return <div ref={contentRef}>...</div>;
}
```

**Why**: Separation of state (ViewModel) and presentation (component). ViewModel persists across unmount/remount.

**Naming**: Main files camelCase (waveai.tsx, csvview.tsx), models kebab-case (preview-model.tsx), utils kebab-case (term-wsh.tsx).
</local_patterns>

<operations>
**Add view**: Create dir → ViewModel class → view component → register in blocktypes.ts → add to gotypes.d.ts → test.
**Extend**: Read ViewModel → add atoms → update component → update settings menu.
**Common features**: Connection status, error overlays, file suggestions, full-screen toggle.
</operations>

<parent_reference>
**View types**: term (xterm.js), preview (PreviewModel, 10 files), webview, waveai, vdom, codeeditor (Monaco), csv, sysinfo, helpview, quicktips, waveconfig (WaveConfigModel).

See [root AGENTS.md](../../../AGENTS.md) for workflows and project context.
</parent_reference>
