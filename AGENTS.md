# Wave Terminal

<project_context>
**Tech stack**: React 19, Electron 40, Jotai state, TypeScript, Tailwind CSS 4 + SCSS, Vitest, Playwright
**Architecture**: Electron multi-process (main + renderer + preload), view-model pattern, block-based UI
**Domain**: AI-native terminal application — terminal emulator with SSH, file preview, AI assistant, graphical editor
**Build system**: Task (Taskfile.yml), electron-vite, npm workspaces
**VCS**: Git
</project_context>

<architecture>
**Process structure**: Main (emain/emain.ts: IPC, windows, wavesrv) → Preload (bridge, window.api) → Renderer (wave.ts → app.tsx: React + Jotai)

**Frontend layers** (250+ files):
- view/ (46): ViewModels + UI — term, preview, webview, waveai, csv, codeeditor
- element/ (47): UI primitives — button, modal, input, tooltip, markdown
- store/ (25): Jotai atoms, WOS, services, RPC
- theme/ (30): Clean architecture, library adapters
- block/ (10): Block frame, connection UI
- tab/ (12): Tab bar, workspace switcher
- aipanel/ (18): AI chat
- onboarding/ (20): Flows, upgrade modals
- builder/ (15): Separate Electron window
- layout/ (15): Tile layout
- workspace/, util/

**Key patterns**: ViewModel classes (registered in blocktypes.ts), WOS (makeORef, getWaveObjectAtom) for backend sync, Services for RPC (BlockService, WindowService).

**Entry**: emain/emain.ts (main) → index.html → frontend/wave.ts → frontend/app/app.tsx (Jotai Provider)
</architecture>

<workflows>
| Command | Purpose | Context |
|---------|---------|---------|
| `task dev` | Run dev server (HMR enabled) | Development with hot reload |
| `task start` | Run standalone (no HMR) | Testing without dev server |
| `task package` | Build production package | Create distributable (.dmg, .exe, .AppImage) |
| `task preview` | Run component preview | Isolated component development (no Electron) |
| `npm run test` | Run Vitest unit tests | Test *.test.ts files |
| `npm run coverage` | Generate coverage report | Istanbul coverage → ./coverage |
| `npx playwright test` | Run E2E tests | Tests in tests/ directory |
| `npm run build:dev` | Build frontend (dev mode) | electron-vite build (development) |
| `npm run build:prod` | Build frontend (prod mode) | electron-vite build (production) |

**VCS workflow**: Git
- Branch: Feature branches from main
- Commit: Conventional commits preferred (see existing commits)
- PR: GitHub pull requests (see CONTRIBUTING.md for guidelines)
</workflows>

<agent_capabilities>
**Autonomous** (proceed without approval):
- Read/analyze codebase
- Run tests and linters
- Make code changes to implement features
- Create new files when necessary
- Install npm dependencies

**Requires user approval**:
- **Starting/stopping dev server** (`task dev`, `pkill` Electron/wavesrv) - interrupts user's workflow, ask first
- Destructive Git operations (force push, hard reset)
- Package publishing
- Large architectural changes (discuss first)

**Dev server guidelines**:
- ❌ NEVER automatically restart/stop dev server without asking
- ✅ Ask user: "Should I restart dev server to apply changes?"
- ✅ Explain why restart is needed (backend changes, cache issues, etc.)
- ✅ Wait for user confirmation before `pkill` or `task dev`
- Exception: Initial setup when no dev server is running

**Confidence thresholds**:
- High (>80%): Proceed with implementation, run verification after
- Medium (50-80%): Explain approach briefly, implement, verify
- Low (<50%): Ask clarifying questions or propose alternatives
</agent_capabilities>

<code_quality>
## Zero Tolerance for Warnings

**Philosophy**: Warnings are deferred errors. Every warning must be investigated and fixed, never suppressed or ignored.

### Build/Runtime Warnings

**When you encounter warnings**:
1. **Investigate**: Understand the root cause
2. **Fix**: Resolve the underlying issue
3. **Verify**: Confirm the warning is gone
4. **Document**: If unfixable, document why in code comments

**Never**:
- ❌ Suppress warnings with flags (`--no-warnings`, `loglevel=silent`)
- ❌ Hide warnings with output redirection (`2>/dev/null`, `| grep -v`)
- ❌ Increase thresholds to bypass warnings (`chunkSizeWarningLimit: 999999`)
- ❌ Use environment variables to disable checks (`NODE_NO_WARNINGS=1`)

**Instead**:
- ✅ Update vulnerable dependencies (`npm audit fix`, package overrides)
- ✅ Implement code splitting for large bundles (manualChunks)
- ✅ Fix TypeScript errors (`tsc --noEmit`)
- ✅ Resolve linter issues (`npm run lint`)
- ✅ Update deprecated APIs to current versions

### Common Warning Categories

#### Security Vulnerabilities
```bash
# Check vulnerabilities
npm audit --production

# Fix automatically
npm audit fix

# Override transitive dependencies
# Add to package.json:
"overrides": {
  "vulnerable-package": "^fixed-version"
}
```

#### Environment Variables
```bash
# NODE_TLS_REJECT_UNAUTHORIZED=0 warning
# Fix: Remove from shell environment
unset NODE_TLS_REJECT_UNAUTHORIZED

# Check current value
echo $NODE_TLS_REJECT_UNAUTHORIZED

# Permanently fix in ~/.zshrc or ~/.bashrc:
# Remove any lines setting NODE_TLS_REJECT_UNAUTHORIZED
```

#### Build Size Warnings
```typescript
// Vite: "chunk larger than 500 kB" warning
// Fix: Implement code splitting
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          charts: ['recharts'],
        },
      },
    },
  },
});
```

#### Deprecated Packages
```bash
# npm warns about deprecated packages
# Fix: Update to maintained alternatives
npm list <deprecated-package>  # Find which package uses it
npm update                     # Try automatic update
# If transitive: use overrides or contact maintainer
```

### Verification Checklist

After any code change, verify zero warnings:
- [ ] `npm install` — no audit warnings (except docs workspace)
- [ ] `npm run build` — no build warnings
- [ ] `npm run test` — no test warnings
- [ ] `task dev` — clean console output
- [ ] Browser DevTools — no console warnings/errors
- [ ] `tsc --noEmit` — no TypeScript errors

### Acceptable Warnings

Only these warnings are acceptable if properly documented:

1. **Docs workspace vulnerabilities** (Docusaurus transitive deps, not in production)
2. **Deprecated transitive dependencies** (from Electron/electron-builder, awaiting upstream fix)

**Document** these in comments:
```typescript
// KNOWN ISSUE: serialize-javascript vulnerability in Docusaurus
// Scope: docs workspace only (not in production build)
// Tracking: https://github.com/facebook/docusaurus/issues/XXXXX
// Status: Awaiting Docusaurus v4 which upgrades webpack
```

### Investigation Template

When encountering a warning:
```markdown
## Warning Investigation: [WARNING_NAME]

**Source**: [command/file that shows warning]
**Message**: [exact warning text]
**Root cause**: [why this warning appears]
**Impact**: [security/performance/none]
**Fix attempted**: [what you tried]
**Resolution**: [how it was fixed / why unfixable]
**Verification**: [commands showing it's fixed]
```

### References
- Security: SECURITY.md
- Build config: vite.config.ts, Taskfile.yml
- Environment: .envrc.example
</code_quality>

<file_organization>
| Directory | Files | AGENTS.md | Patterns |
|-----------|-------|-----------|----------|
| `frontend/app/view/` | 46 | [Yes](frontend/app/view/AGENTS.md) | ViewModels, Jotai atoms, mixed naming |
| `frontend/app/element/` | 47 | [Yes](frontend/app/element/AGENTS.md) | camelCase, SCSS, memo+forwardRef |
| `frontend/app/store/` | 25 | [Yes](frontend/app/store/AGENTS.md) | Atoms, WOS, services |
| `frontend/app/theme/` | 30 | [Yes](frontend/app/theme/AGENTS.md) | Clean arch, adapters, I/T prefixes |
| `emain/` | 19 | [Yes](emain/AGENTS.md) | IPC, preload |
| `frontend/app/aipanel/` | 18 | No | AI chat, Tailwind |
| `frontend/app/block/` | 10 | No | Block frame |
| `frontend/app/tab/` | 12 | No | Tab bar |
| `frontend/builder/` | 15 | No | Builder window |
| `frontend/layout/` | 15 | No | Tile layout |

**Naming**: Mixed by dir — element/ camelCase, theme/ kebab-case. Props: `ComponentNameProps` (no I except theme/ which uses I/T). See .cursor/rules/04-naming-conventions.mdc.

**Evidence**: 318 files
</file_organization>

<console_forwarding>
**Dev mode**: All renderer console logs automatically forward to terminal where `task dev` runs.

**Implementation**: 
- `emain/emain-console-forward.ts` - native Electron `webContents.on('console-message')` listener
- `attachConsoleForwarding()` called in `emain-tabview.ts` (tabs) and `emain-builder.ts` (builder)
- Integrated with Winston logger (`emain-log.ts`) for persistent file logging

**Three logging paths**:
1. **Structured logger**: `createLogger()` → logger system → Winston + remote (recommended)
2. **fe-log IPC**: Explicit messages via `getApi().sendLog()` → Winston (legacy)
3. **Console forwarding**: All `console.*` → Winston + terminal (dev only, deprecated)

**Output format**:
```
[tab:1] [INFO] message (file.ts:line)
[builder] [ERROR] error message (file.ts:line)
```

**Color coding**: INFO (cyan), WARNING (yellow), ERROR (red), VERBOSE (gray)

**Log level filtering**:
```bash
WAVE_LOG_LEVEL=error task dev  # Only errors
WAVE_LOG_LEVEL=warning task dev  # Warnings + errors
WAVE_LOG_LEVEL=verbose task dev  # All logs (default)
```

**Benefits**:
- No need to open Electron DevTools for basic debugging
- See all tabs' logs in one place
- Persistent logging in `waveapp.log` with rotation
- Easy to grep/search terminal output
- Works from first render through full lifecycle
- Log level filtering for noise reduction

**Usage**: Just run `task dev` and watch terminal output. Logs also persist to `waveapp.log` in Wave data directory.

**Auto-screenshots**: ERROR logs automatically trigger screenshots (throttled: max 1 per 10 seconds). Stored in `~/.wave/screenshots/` with 20-item rotation. Disable with `WAVE_AUTO_SCREENSHOT=false`.

**Future**: Electron 35 will change API (level becomes string instead of number). Migration planned.
</console_forwarding>

<ai_control>
**Dev-only AI Control API**: Allows AI agents to interact with Wave Terminal programmatically.

**Implementation**:
- `emain-ai-control.ts` - Command handlers (click, type, evaluate, waitFor, screenshot, getState)
- `emain-screenshot.ts` - Screenshot storage with rotation (max 20 files, 7 days retention)
- IPC channel: `ai-control`
- Security: dev-only (`isDev` check), selector validation, rate limiting (30 commands/min, 5 screenshots/min)

**Commands**:
```typescript
// Click element
await getApi().aiControl({
    command: "click",
    selector: '[data-testid="button"]'
});

// Type text
await getApi().aiControl({
    command: "type",
    selector: '#input',
    text: "Hello"
});

// Execute script
await getApi().aiControl({
    command: "evaluate",
    script: "document.querySelectorAll('.block').length"
});

// Wait for element
await getApi().aiControl({
    command: "waitFor",
    selector: '.loading-spinner',
    timeout: 10000
});

// Get state
await getApi().aiControl({
    command: "getState"
});

// Capture screenshot
await getApi().aiControl({
    command: "screenshot",
    context: "test_scenario"
});
```

**Screenshots**:
- Location: `~/.wave/screenshots/`
- Format: `YYYY-MM-DDTHH-mm-ss_[context].png`
- Metadata: JSON files with timestamp, source, size
- Auto-prune: Max 20 files, delete 7+ days old
- Auto-capture: On ERROR logs (throttled)

**Use cases**:
- Automated testing
- AI agent debugging with visual context
- Onboarding flow automation
- State verification

**Documentation**: See `AI_CONTROL_API.md` for complete reference.
</ai_control>

<debug_electron_mcp>
**External MCP Server for AI-Driven Testing**: Wave Terminal integrates with [debug-electron-mcp](https://github.com/TheDarkSkyXD/debug-electron-mcp) - an MCP server that provides Playwright-like capabilities for AI agents.

**Setup**: Pre-configured in `.cursor/mcp.json`, works automatically in dev mode via CDP (Chrome DevTools Protocol).

**CDP Endpoint**: `http://localhost:9222` (dev-only, enabled in `emain.ts`)

**Key Advantages over Wave AI Control**:
- ✅ **Semantic targeting**: `click_by_text("Save")` - no selectors needed
- ✅ **DOM inspection**: `get_page_structure()` returns full UI map for AI reasoning
- ✅ **Rich API**: 22+ commands (hover, drag, keyboard shortcuts, smart form filling)
- ✅ **Multi-window**: Target specific windows by title or ID
- ✅ **Universal**: Works from AI chat without code changes

**Architecture**: AI Agent (Cursor) → MCP → CDP (port 9222) → Electron App

**Main Tool**: `send_command_to_electron`

**Common Commands**:
```json
// Smart targeting (best for AI)
{"command": "click_by_text", "args": {"text": "Settings"}}
{"command": "fill_input", "args": {"placeholder": "Username", "value": "admin"}}
{"command": "select_option", "args": {"text": "Theme", "value": "dark"}}

// DOM inspection
{"command": "get_page_structure"}  // Full UI map
{"command": "find_elements"}       // All interactive elements
{"command": "debug_elements"}      // Detailed button/input analysis

// Advanced interactions
{"command": "hover", "args": {"selector": ".tooltip"}}
{"command": "drag", "args": {"startSelector": "#item", "endSelector": "#cart"}}
{"command": "send_keyboard_shortcut", "args": {"text": "Cmd+K"}}

// Observation
{"command": "get_title"}           // Document title
{"command": "get_url"}             // Current URL
{"command": "count", "args": {"selector": ".block"}}
{"command": "is_visible", "args": {"selector": "#modal"}}

// Wait & navigation
{"command": "wait", "args": {"text": "Loading"}}
{"command": "navigate_to_hash", "args": {"text": "settings"}}

// Custom JS
{"command": "eval", "args": {"code": "document.title"}}
```

**Other Tools**:
- `get_electron_window_info` - List all windows with IDs
- `list_electron_windows` - Get window targets
- `take_screenshot` - Capture window screenshot
- `read_electron_logs` - Stream console logs

**Use Cases**:
- AI-driven E2E testing from Cursor chat
- Visual verification with screenshots
- Exploring UI without knowing exact selectors
- Multi-window testing scenarios
- Debugging with real-time DOM inspection

**Wave AI Control vs debug-electron-mcp**:
| Feature | Wave AI Control | debug-electron-mcp |
|---------|----------------|-------------------|
| **Integration** | Internal IPC | External CDP |
| **Usage** | `getApi().aiControl()` | MCP tools in chat |
| **Smart targeting** | ❌ Selectors only | ✅ By text/placeholder |
| **DOM inspection** | ❌ Manual eval | ✅ `get_page_structure` |
| **Commands** | 6 basic | 22+ advanced |
| **State access** | ✅ Jotai/WOS | ❌ DOM only |
| **Best for** | Internal tests | AI agents |

**Verification**: 
```bash
# Check CDP enabled
curl http://localhost:9222/json | jq

# Should see Wave Terminal window in JSON response
```

**Security**: CDP enabled only in dev mode (`isDev === true`), localhost binding only, disabled in production builds.

**Documentation**: See `DEBUG_ELECTRON_MCP_GUIDE.md` for complete reference and workflows.
</debug_electron_mcp>

<common_tasks>
### Add UI Component
**Trigger**: "create component", "add button/modal"
**Steps**: Determine location (element/ vs view/) → match naming (camelCase/kebab-case) → create .tsx + .scss/Tailwind → memo(forwardRef) or memo(function) → named export → copyright header
**Reference**: `frontend/app/element/button.tsx`

### Modify Jotai State
**Trigger**: "add state", "create atom"
**Steps**: Identify type (global/tab/WOS) → add to `initGlobalAtoms()` or create derived atom → export → access via useAtomValue/useAtom/useSetAtom
**Reference**: `frontend/app/store/global-atoms.ts` (lines 15-144)

### Add View/Block Type
**Trigger**: "add block type", "create viewer"
**Steps**: Create ViewModel class → implement methods → register in `blocktypes.ts` → create view component → add to gotypes.d.ts
**Reference**: `frontend/app/view/preview/preview-model.tsx`

### Add Theme Adapter
**Trigger**: "theme X library"
**Steps**: Read `frontend/app/theme/README.md` → extend ThemeAdapterBase → register in theme-factory → add to constants.ts → write tests
**Reference**: `frontend/app/theme/adapters/monaco-theme-adapter.ts`

### Run Tests
**Commands**: `npm run test` (Vitest), `npm run coverage` (with Istanbul), `npx playwright test` (E2E)
**Patterns**: `*.test.ts` (unit), `*.spec.ts` (E2E)
</common_tasks>

<subagent_guidance>
| Task | Tool/Agent | Thoroughness | Reason |
|------|------------|--------------|--------|
| Find symbol (Button, Modal) | Grep | — | Fast exact text search |
| Find file by name | Glob | — | Pattern matching |
| Understand subsystem | Task(explore) | medium | Multi-file context building |
| Trace dependencies | Task(generalPurpose) | — | Multi-level analysis |
| Implement feature | Direct or Task(generalPurpose) | — | Autonomous preferred |
| Git operations | Shell | — | Simple commands |

**Parallel strategy**: Launch 3-4 subagents in one message when exploring independent areas. Use medium thoroughness for complex domains, quick for targeted search.

**Direct vs subagent**: Use direct tools (Grep/Read/Glob) for 1-3 files. Use Task(explore) for subsystems (3-5 areas). Use Task(generalPurpose) for reasoning-heavy tasks.
</subagent_guidance>

<state_management>
**Jotai**: Global store in `jotaiStore.ts`, atoms in `global-atoms.ts`. Primitive atoms (writable), derived atoms (computed). Component access: `useAtomValue`, `useAtom`, `useSetAtom`.

**WOS (Wave Object Store)**: Backend-synced reactive objects. `makeORef()` creates references, `getWaveObjectAtom()` creates reactive atom, `getObjectValue()` reads value.

**Services**: Class-based RPC wrappers in `services.ts` — `BlockService`, `ClientService`, `WindowService`, `WorkspaceService`, `ObjectService`, `UserInputService`.

**See**: `frontend/app/store/AGENTS.md` for detailed patterns and examples.
</state_management>

<testing>
**Unit**: Vitest, `*.test.ts`, run `npm run test` or `npm run coverage`. Mock with `vi.fn()`, `vi.mock()`. Examples: `frontend/app/theme/__tests__/`.

**E2E**: Playwright, `*.spec.ts` in `tests/`, run `npx playwright test`. Real Electron app via CDP.

**Philosophy**: Test critical paths, public APIs only, follow existing style.
</testing>

<external_knowledge>
**WebSearch when**: Electron 40 APIs, React 19 patterns, Jotai advanced usage, xterm.js 5.x addons.
**Preference**: Official docs > Community > Assumptions
</external_knowledge>

<common_pitfalls>
### UI Contrast Issues
**Problem**: Text color matches background (low contrast, unreadable text)
**Prevention**:
- ALWAYS use Tailwind design tokens: `text-foreground`, `bg-background`, `text-muted-foreground`
- Monaco Editor has theme-dependent contrast issues → use custom components for critical text
- Test with both light/dark themes before committing
- For plain text display: use `<textarea>` or `<pre>` with explicit `text-foreground` class
- Example: `promptcontent.tsx` uses `text-foreground` + `bg-background` for guaranteed contrast

```tsx
// ✅ Correct - explicit contrast-safe classes
<textarea
    className="bg-background text-foreground border-border"
/>

// ❌ Wrong - Monaco Editor with theme issues
<CodeEditor language="plaintext" /> // May have low contrast
```

### Import/Export Issues
**Problem**: `ReferenceError: Component is not defined`
**Prevention**:
- When adding component to config/registry, ALWAYS add import first
- Pattern: Add to imports BEFORE using in arrays/objects
- Example: `waveconfig-model.ts` line 82 needs `AppearanceVisualSettings` import

```typescript
// ✅ Correct order
import { AppearanceVisualSettings } from "@/app/view/waveconfig/appearancevisual";

const configs = [
  { visualComponent: AppearanceVisualSettings }, // Now defined
];

// ❌ Wrong - used before import
const configs = [
  { visualComponent: AppearanceVisualSettings }, // ReferenceError!
];
import { AppearanceVisualSettings } from "..."; // Too late
```

### Generic forwardRef Components
**Problem**: `forwardRef render functions accept exactly two parameters` warning
**Solution**: Use two-step pattern for generic components

```typescript
// ✅ Correct - two-step generic forwardRef
const SelectComponent = <T,>(props: Props<T>, ref: Ref<HTMLDivElement>) => {
  return <div ref={ref}>...</div>; // ref MUST be used
};

const SelectForwardRef = forwardRef(SelectComponent) as <T>(
  props: Props<T> & { ref?: Ref<HTMLDivElement> }
) => ReturnType<typeof SelectComponent>;

export const Select = memo(SelectForwardRef) as typeof SelectForwardRef;

// ❌ Wrong - causes type/runtime warnings
export const Select = memo(forwardRef(SelectComponent)) as <T>(...) => ...;
```

**Key rules**:
1. Ref parameter MUST be used in component body
2. Generic forwardRef: separate cast from memo
3. Always attach ref to root element or use useImperativeHandle

### Module Registration
**Checklist** when adding new component to model/registry:
- [ ] Component file exists and exports correctly
- [ ] Import added to model file
- [ ] Import comes BEFORE usage
- [ ] Run dev server to catch runtime errors early
- [ ] Check browser console for import errors

### Debugging Runtime Errors
**Workflow**:
1. Check browser DevTools console (Cmd+Option+I or F12)
2. Look for file:line references in error stack
3. Verify all imports exist at top of file
4. For "not defined" errors: search for missing import with Grep
5. Test immediately with `task dev` after adding imports

### Electron UI Not Showing
**Symptoms**: Dev server running but blank/black window or no visible window

**Diagnosis checklist**:
1. **Verify processes running**:
   ```bash
   ps aux | grep -E "electron|vite" | grep -v grep
   # Should see: Electron main, renderer, GPU helper, vite dev server
   ```

2. **Check dev server responding**:
   ```bash
   curl -s http://localhost:5173 | head -20
   # Should return HTML with vite client script
   ```

3. **Check backend server**:
   ```bash
   tail -50 ~/.config/waveterm-dev/wavesrv.log
   # Should see "Server ready and listening"
   ```

4. **Find Electron window**:
   - Look in Dock for Electron icon
   - Use Mission Control (F3) to see all windows/spaces
   - Window might be minimized or on different desktop

5. **Check terminal output** (all renderer console logs forward automatically in dev mode):
   - All `console.log/warn/error` from Electron appear in terminal
   - Format: `[tab:1] [INFO] message (file.ts:line)` with colors
   - Look for React errors, import errors, "Invalid hook call"
   - If terminal shows `/@fs/private/tmp/waveterm/` paths → **CONFIG ERROR**

6. **Open DevTools** (Cmd+Option+I) only if terminal logs insufficient:
   - Check Console for full error stack traces
   - Network tab for failed requests
   - React DevTools for component tree

**Common causes**:
- **CRITICAL**: `electron.vite.config.ts` has hardcoded paths to `/tmp/waveterm/` → must use `resolve(__dirname, "./frontend/...")`
- Missing import breaks module loading → check terminal for ReferenceError
- React hooks used outside Provider → "Invalid hook call" in terminal
- Vite dev server not responding → restart `task dev`
- Wrong port binding → check `lsof -nP -iTCP -sTCP:LISTEN`
- Build cache corruption → `rm -rf node_modules/.vite dist/` then rebuild

**Fix workflow**:
```bash
# 1. Stop everything
pkill -f "task dev"

# 2. Clean caches
cd /Users/vovanostm/learn/wave
rm -rf node_modules/.vite dist/main dist/preload dist/renderer

# 3. Rebuild and start
task dev

# 4. Wait for "electron app starting..." message (10-15 seconds)
# 5. Find window and open DevTools (Cmd+Option+I)
# 6. Check Console tab for errors
```

**Logging best practices**:
- Use the structured logging system (`createLogger`) instead of `console.log`
- Create namespaced loggers for each module (e.g., "WAVE:View:Term", "WAVE:Store:Atoms")
- Use appropriate log levels: `debug` (verbose), `info` (lifecycle), `warn` (recoverable), `error` (failures)
- Include structured data objects for better searchability
- Pass Error instances to error/warn methods for automatic stack traces
- Avoid logging sensitive data (passwords, tokens, API keys)

**Example logging pattern**:
```typescript
import { createLogger } from "@/util/logger-factory";

const log = createLogger("WAVE:Component:Name");

// Lifecycle events
log.info("Component initializing");

// Debug information with structured data
log.debug("Config loaded", { keys: config.keys.length, version: config.version });

// Warnings with context
log.warn("Deprecated API used", { api: "oldMethod", replacement: "newMethod" });

// Errors with Error instances
try {
    await connectToBackend();
} catch (error) {
    log.error("Connection failed", error instanceof Error ? error : new Error(String(error)));
}
```

**Logger namespace conventions**:
- Root: `WAVE` (main app lifecycle)
- Subsystems: `WAVE:Store`, `WAVE:View`, `WAVE:Layout`, `WAVE:Builder`, `WAVE:AIPanel`, `WAVE:Util`
- Components: `WAVE:View:Term`, `WAVE:Store:Atoms`, `WAVE:Layout:Model`
- Use hierarchical naming: parent:child for easy filtering

**Do NOT**:
- ❌ Use `console.log/warn/error/info` directly (use logger instead)
- ❌ Log entire objects without structured data (use `{ key: value }`)
- ❌ Log in tight loops (causes performance issues)
- ❌ Include emojis in logs (use semantic log levels instead)

**Logger features**:
- Auto stack traces on error/warn
- Performance traces: `log.perf("operation", () => expensiveOp())`
- Data-flow traces: `log.trace("Component rendering", { props, state })`
- Log level filtering: Set `localStorage.logLevel = "error"` to show only errors
- Remote logging: Logs automatically sent to backend via IPC (batched)

**For AI agents debugging Electron**: See `ELECTRON_DEBUG_GUIDE.md` for comprehensive guide on:
- Using Playwright MCP with Electron CDP
- Remote debugging via WebSocket
- Log file analysis
- IPC inspection
- Health check endpoints

### Build/Runtime Disconnect
**Problem**: Code changes not reflected in running app

**Solutions**:
1. **HMR not triggering**: Check Vite console for errors, restart dev server
2. **Electron cache**: Hard reload in window (Cmd+Shift+R)
3. **Module cache**: Delete `.vite` cache: `rm -rf node_modules/.vite`
4. **Service worker**: Clear in DevTools → Application → Service Workers
5. **Backend changes**: Restart entire `task dev` (backend doesn't HMR)
</common_pitfalls>

<references>
**Rules**: .cursor/rules/01-wave-standards.mdc, 02-react-jotai-patterns.mdc, 03-styling-patterns.mdc, 04-naming-conventions.mdc, 05-anti-patterns.mdc
**Docs**: BUILD.md, CONTRIBUTING.md, README.md, frontend/app/theme/README.md
**Key files**: global-atoms.ts, jotaiStore.ts, blocktypes.ts, wshclientapi.ts, services.ts, gotypes.d.ts
</references>
