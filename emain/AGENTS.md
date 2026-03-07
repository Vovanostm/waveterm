# Emain - Electron Main Process

<purpose>
Electron main process: application lifecycle, window management, IPC bridge, wavesrv (Go backend) lifecycle, native menus, auto-updater.
**Verified**: 19 TypeScript files, Node.js environment, native API access.
**Entry point**: `emain.ts`
</purpose>

<local_patterns>
**Files**: emain.ts (entry), preload.ts (main window bridge), preload-webview.ts (webview), menu.ts, updater.ts, platform.ts.

**IPC bridge** (preload.ts): `contextBridge.exposeInMainWorld("api", {...})` creates window.api. Methods: `ipcRenderer.invoke()` for requests, `ipcRenderer.on()` for events.

**Patterns**:
- Renderer → Main: `ipcRenderer.invoke("method", args)`
- Main → Renderer: `webContents.send("event", data)`
- Renderer usage: `getApi().myMethod()` or `getApi().onEvent(callback)`

**Security**: contextIsolation + nodeIntegration:false. Preload exposes controlled API, prevents direct Node.js access from renderer.
</local_patterns>

<operations>
**Add IPC method**: Define in preload.ts (ipcRenderer.invoke) → handle in emain.ts (ipcMain.handle) → add type to gotypes.d.ts (ElectronApi) → use getApi().myMethod().
**Add event**: Set up in emain.ts (webContents.send) → add listener in preload.ts (ipcRenderer.on) → add type → use getApi().onEvent(callback).
**Common tasks**: Window ops, native menus, file dialogs, shell integration, auto-updater.
</operations>

<parent_reference>
See [root AGENTS.md](../../AGENTS.md) for general workflows and project context.
</parent_reference>
