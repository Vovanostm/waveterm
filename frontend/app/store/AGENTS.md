# Store - Jotai & Services

<purpose>
25 files: Jotai global state, WOS (backend-synced objects), RPC client, service layer.
**Core**: `jotaiStore.ts` (globalStore), `global-atoms.ts` (atoms), `wos.ts` (reactive objects), `services.ts` (RPC wrappers).
</purpose>

<local_patterns>
**Jotai atoms**:

```typescript
// Primitive (writable)
const myAtom = atom(initialValue) as PrimitiveAtom<Type>;

// Derived (computed)
const derivedAtom = atom((get) => get(sourceAtom).transform());

// Usage
const value = useAtomValue(atoms.myAtom);
const [value, setValue] = useAtom(atoms.myAtom);
```

**WOS (Wave Object Store)**: Backend-synced objects. `makeORef("type", id)` → `getWaveObjectAtom(oref)` → reactive atom.

**Services**: Class-based RPC wrappers. `BlockService`, `ClientService`, `WindowService` in services.ts. Usage: `await BlockService.CreateBlock(...)`.

**Why**: Jotai for reactive UI state, WOS for backend sync, services for type-safe RPC.
</local_patterns>

<operations>
**Add global atom**: Open global-atoms.ts → create in initGlobalAtoms() → add to atoms export → update gotypes.d.ts → access via useAtomValue(atoms.myAtom).
**Add WOS object**: Check gotypes.d.ts → add type if needed → use WOS.getWaveObjectAtom() → backend syncs via WaveObjectStore.
**Add service method**: Open services.ts → add to service class → call RpcApi → use await BlockService.MyMethod().
</operations>

<testing>
Tests: global-atoms.test.ts, contextmenu.test.ts. Run: `npm run test -- store`
</testing>

<parent_reference>
See [root AGENTS.md](../../../AGENTS.md) for general workflows and project context.
</parent_reference>
