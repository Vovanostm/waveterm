// Copyright 2025, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { RpcApi } from "@/app/store/wshclientapi";
import * as electron from "electron";
import { focusedBuilderWindow, getAllBuilderWindows } from "emain/emain-builder";
import { globalEvents } from "emain/emain-events";
import { sprintf } from "sprintf-js";
import * as services from "../frontend/app/store/services";
import { initElectronWshrpc, shutdownWshrpc } from "../frontend/app/store/wshrpcutil-base";
import { fireAndForget, sleep } from "../frontend/util/util";
import { AuthKey, configureAuthKeyRequestInjection } from "./authkey";
import {
    getActivityState,
    getAndClearTermCommandsDurable,
    getAndClearTermCommandsRemote,
    getAndClearTermCommandsRun,
    getAndClearTermCommandsWsl,
    getForceQuit,
    getGlobalIsRelaunching,
    getUserConfirmedQuit,
    setForceQuit,
    setGlobalIsQuitting,
    setGlobalIsStarting,
    setUserConfirmedQuit,
    setWasActive,
    setWasInFg,
} from "./emain-activity";
import { initIpcHandlers } from "./emain-ipc";
import { log } from "./emain-log";
import { initMenuEventSubscriptions, makeAndSetAppMenu, makeDockTaskbar } from "./emain-menu";
import {
    checkIfRunningUnderARM64Translation,
    getElectronAppBasePath,
    getElectronAppUnpackedBasePath,
    getWaveConfigDir,
    getWaveDataDir,
    isDev,
    unameArch,
    unamePlatform,
} from "./emain-platform";
import { ensureHotSpareTab, setMaxTabCacheSize } from "./emain-tabview";
import { getIsWaveSrvDead, getWaveSrvProc, getWaveSrvReady, runWaveSrv } from "./emain-wavesrv";
import {
    createBrowserWindow,
    createNewWaveWindow,
    focusedWaveWindow,
    getAllWaveWindows,
    getWaveWindowById,
    getWaveWindowByWorkspaceId,
    registerGlobalHotkey,
    relaunchBrowserWindows,
    WaveBrowserWindow,
} from "./emain-window";
import { ElectronWshClient, initElectronWshClient } from "./emain-wsh";
import { getLaunchSettings } from "./launchsettings";
import { configureAutoUpdater, updater } from "./updater";

const electronApp = electron.app;

let confirmQuit = true;

const waveDataDir = getWaveDataDir();
const waveConfigDir = getWaveConfigDir();

const systemTheme = electron.nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
electron.nativeTheme.themeSource = systemTheme;

console.log = log;
console.log(
    sprintf(
        "waveterm-app starting, data_dir=%s, config_dir=%s electronpath=%s gopath=%s arch=%s/%s electron=%s",
        waveDataDir,
        waveConfigDir,
        getElectronAppBasePath(),
        getElectronAppUnpackedBasePath(),
        unamePlatform,
        unameArch,
        process.versions.electron
    )
);
if (isDev) {
    console.log("waveterm-app WAVETERM_DEV set");
}

function handleWSEvent(evtMsg: WSEventType) {
    fireAndForget(async () => {
        console.log("handleWSEvent", evtMsg?.eventtype);
        if (evtMsg.eventtype == "electron:newwindow") {
            console.log("electron:newwindow", evtMsg.data);
            const windowId: string = evtMsg.data;
            const windowData: WaveWindow = (await services.ObjectService.GetObject("window:" + windowId)) as WaveWindow;
            if (windowData == null) {
                return;
            }
            const fullConfig = await RpcApi.GetFullConfigCommand(ElectronWshClient);
            const newWin = await createBrowserWindow(windowData, fullConfig, {
                unamePlatform,
                isPrimaryStartupWindow: false,
            });
            newWin.show();
        } else if (evtMsg.eventtype == "electron:closewindow") {
            console.log("electron:closewindow", evtMsg.data);
            if (evtMsg.data === undefined) return;
            const ww = getWaveWindowById(evtMsg.data);
            if (ww != null) {
                ww.destroy(); // bypass the "are you sure?" dialog
            }
        } else if (evtMsg.eventtype == "electron:updateactivetab") {
            const activeTabUpdate: { workspaceid: string; newactivetabid: string } = evtMsg.data;
            console.log("electron:updateactivetab", activeTabUpdate);
            const ww = getWaveWindowByWorkspaceId(activeTabUpdate.workspaceid);
            if (ww == null) {
                return;
            }
            await ww.setActiveTab(activeTabUpdate.newactivetabid, false);
        } else {
            console.log("unhandled electron ws eventtype", evtMsg.eventtype);
        }
    });
}

// we try to set the primary display as index [0]
function getActivityDisplays(): ActivityDisplayType[] {
    const displays = electron.screen.getAllDisplays();
    const primaryDisplay = electron.screen.getPrimaryDisplay();
    const rtn: ActivityDisplayType[] = [];
    for (const display of displays) {
        const adt = {
            width: display.size.width,
            height: display.size.height,
            dpr: display.scaleFactor,
            internal: display.internal,
        };
        if (display.id === primaryDisplay?.id) {
            rtn.unshift(adt);
        } else {
            rtn.push(adt);
        }
    }
    return rtn;
}

async function sendDisplaysTDataEvent() {
    const displays = getActivityDisplays();
    if (displays.length === 0) {
        return;
    }
    const props: TEventProps = {};
    props["display:count"] = displays.length;
    props["display:height"] = displays[0].height;
    props["display:width"] = displays[0].width;
    props["display:dpr"] = displays[0].dpr;
    props["display:all"] = displays;
    try {
        await RpcApi.RecordTEventCommand(
            ElectronWshClient,
            {
                event: "app:display",
                props,
            },
            { noresponse: true }
        );
    } catch (e) {
        console.log("error sending display tdata event", e);
    }
}

function logActiveState() {
    fireAndForget(async () => {
        const astate = getActivityState();
        const activity: ActivityUpdate = { openminutes: 1 };
        const ww = focusedWaveWindow;
        const activeTabView = ww?.activeTabView;
        const isWaveAIOpen = activeTabView?.isWaveAIOpen ?? false;

        if (astate.wasInFg) {
            activity.fgminutes = 1;
        }
        if (astate.wasActive) {
            activity.activeminutes = 1;
        }
        activity.displays = getActivityDisplays();

        const termCmdCount = getAndClearTermCommandsRun();
        if (termCmdCount > 0) {
            activity.termcommandsrun = termCmdCount;
        }
        const termCmdRemoteCount = getAndClearTermCommandsRemote();
        const termCmdWslCount = getAndClearTermCommandsWsl();
        const termCmdDurableCount = getAndClearTermCommandsDurable();

        const props: TEventProps = {
            "activity:activeminutes": activity.activeminutes,
            "activity:fgminutes": activity.fgminutes,
            "activity:openminutes": activity.openminutes,
        };
        if (termCmdCount > 0) {
            props["activity:termcommandsrun"] = termCmdCount;
        }
        if (termCmdRemoteCount > 0) {
            props["activity:termcommands:remote"] = termCmdRemoteCount;
        }
        if (termCmdWslCount > 0) {
            props["activity:termcommands:wsl"] = termCmdWslCount;
        }
        if (termCmdDurableCount > 0) {
            props["activity:termcommands:durable"] = termCmdDurableCount;
        }
        if (astate.wasActive && isWaveAIOpen) {
            props["activity:waveaiactiveminutes"] = 1;
        }
        if (astate.wasInFg && isWaveAIOpen) {
            props["activity:waveaifgminutes"] = 1;
        }

        try {
            await RpcApi.ActivityCommand(ElectronWshClient, activity, { noresponse: true });
            await RpcApi.RecordTEventCommand(
                ElectronWshClient,
                {
                    event: "app:activity",
                    props,
                },
                { noresponse: true }
            );
        } catch (e) {
            console.log("error logging active state", e);
        } finally {
            setWasInFg(ww?.isFocused() ?? false);
            setWasActive(false);
        }
    });
}

// this isn't perfect, but gets the job done without being complicated
function runActiveTimer() {
    logActiveState();
    setTimeout(runActiveTimer, 60000);
}

function hideWindowWithCatch(window: WaveBrowserWindow) {
    if (window == null) {
        return;
    }
    try {
        if (window.isDestroyed()) {
            return;
        }
        window.hide();
    } catch (e) {
        console.log("error hiding window", e);
    }
}

electronApp.on("window-all-closed", () => {
    console.log("🔴 [LIFECYCLE] window-all-closed event fired");
    console.log("   - isRelaunching:", getGlobalIsRelaunching());
    console.log("   - platform:", unamePlatform);
    console.log("   - waveWindows count:", getAllWaveWindows().length);
    console.log("   - builderWindows count:", getAllBuilderWindows().length);
    
    if (getGlobalIsRelaunching()) {
        console.log("   ➡️  Skipping quit (relaunching)");
        return;
    }
    if (unamePlatform !== "darwin") {
        console.log("   ➡️  Non-macOS platform, calling quit");
        setUserConfirmedQuit(true);
        electronApp.quit();
    } else {
        console.log("   ➡️  macOS platform, keeping app alive");
    }
});
electronApp.on("before-quit", (e) => {
    console.log("🔴 [LIFECYCLE] before-quit event fired");
    console.log("   📋 Stack trace:", new Error().stack?.split('\n').slice(2, 5).join('\n        '));
    
    const allWindows = getAllWaveWindows();
    const allBuilders = getAllBuilderWindows();
    
    console.log("   - confirmQuit:", confirmQuit);
    console.log("   - forceQuit:", getForceQuit());
    console.log("   - userConfirmedQuit:", getUserConfirmedQuit());
    console.log("   - isRelaunching:", getGlobalIsRelaunching());
    console.log("   - waveWindows:", allWindows.length);
    console.log("   - builderWindows:", allBuilders.length);
    console.log("   - waveSrvDead:", getIsWaveSrvDead());
    console.log("   - WAVETERM_NOCONFIRMQUIT:", process.env.WAVETERM_NOCONFIRMQUIT);
    
    if (
        confirmQuit &&
        !getForceQuit() &&
        !getUserConfirmedQuit() &&
        (allWindows.length > 0 || allBuilders.length > 0) &&
        !getIsWaveSrvDead() &&
        !process.env.WAVETERM_NOCONFIRMQUIT
    ) {
        console.log("   ➡️  Showing quit confirmation dialog (preventDefault)");
        e.preventDefault();
        const choice = electron.dialog.showMessageBoxSync(null, {
            type: "question",
            buttons: ["Cancel", "Quit"],
            title: "Confirm Quit",
            message: "Are you sure you want to quit Wave Terminal?",
            defaultId: 0,
            cancelId: 0,
        });
        console.log("   - User choice:", choice === 0 ? "Cancel" : "Quit");
        if (choice === 0) {
            console.log("   ➡️  User cancelled quit, returning");
            return;
        }
        console.log("   ➡️  User confirmed quit, calling quit again");
        setUserConfirmedQuit(true);
        electronApp.quit();
        return;
    }
    
    console.log("   ➡️  Proceeding with quit (no confirmation needed)");
    setGlobalIsQuitting(true);
    console.log("   - Stopping updater");
    updater?.stop();
    
    if (unamePlatform == "win32") {
        console.log("   - Win32: hiding windows and returning");
        const allWindows = getAllWaveWindows();
        for (const window of allWindows) {
            window.hide();
        }
        return;
    }
    
    console.log("   - Killing wavesrv with SIGINT");
    getWaveSrvProc()?.kill("SIGINT");
    console.log("   - Shutting down wshrpc");
    shutdownWshrpc();
    
    if (getForceQuit()) {
        console.log("   ➡️  ForceQuit is true, not preventing default");
        return;
    }
    
    console.log("   ➡️  Preventing default quit, hiding windows");
    e.preventDefault();
    for (const window of allWindows) {
        console.log("   - Hiding window:", window.waveWindowId);
        hideWindowWithCatch(window);
    }
    for (const builder of allBuilders) {
        console.log("   - Hiding builder window");
        builder.hide();
    }
    
    if (getIsWaveSrvDead()) {
        console.log("   ⚠️  wavesrv is dead after SIGINT, quitting immediately");
        setForceQuit(true);
        electronApp.quit();
        return;
    }
    
    console.log("   ⏳ Setting 3s timeout for wavesrv graceful shutdown");
    setTimeout(() => {
        console.log("   ⏰ 3s timeout reached!");
        console.log("waiting for wavesrv to exit...");
        setForceQuit(true);
        electronApp.quit();
    }, 3000);
});
process.on("SIGINT", () => {
    console.log("🔴 [SIGNAL] Caught SIGINT, shutting down");
    console.log("   - Stack:", new Error().stack?.split('\n').slice(2, 4).join('\n        '));
    setUserConfirmedQuit(true);
    electronApp.quit();
});
process.on("SIGHUP", () => {
    console.log("🔴 [SIGNAL] Caught SIGHUP, shutting down");
    console.log("   - Stack:", new Error().stack?.split('\n').slice(2, 4).join('\n        '));
    setUserConfirmedQuit(true);
    electronApp.quit();
});
process.on("SIGTERM", () => {
    console.log("🔴 [SIGNAL] Caught SIGTERM, shutting down");
    console.log("   - Stack:", new Error().stack?.split('\n').slice(2, 4).join('\n        '));
    setUserConfirmedQuit(true);
    electronApp.quit();
});
let caughtException = false;
process.on("uncaughtException", (error) => {
    console.log("🔴 [EXCEPTION] uncaughtException fired");
    console.log("   - Error type:", error?.constructor?.name);
    console.log("   - Error message:", error?.message);
    console.log("   - Already caught:", caughtException);
    
    if (caughtException) {
        console.log("   ➡️  Exception already handled, ignoring");
        return;
    }

    // Check if the error is related to QUIC protocol, if so, ignore (can happen with the updater)
    if (error?.message?.includes("net::ERR_QUIC_PROTOCOL_ERROR")) {
        console.log("   ➡️  QUIC protocol error (updater), ignoring");
        console.log("Ignoring QUIC protocol error:", error.message);
        console.log("Stack Trace:", error.stack);
        return;
    }

    caughtException = true;
    console.log("   ➡️  FATAL: Shutting down due to uncaught exception");
    console.log("Uncaught Exception, shutting down: ", error);
    console.log("Stack Trace:", error.stack);
    // Optionally, handle cleanup or exit the app
    setUserConfirmedQuit(true);
    electronApp.quit();
});

let caughtRejection = false;
process.on("unhandledRejection", (reason, promise) => {
    console.log("🔴 [REJECTION] unhandledRejection fired");
    console.log("   - Reason type:", reason?.constructor?.name);
    console.log("   - Reason message:", reason?.message || reason);
    console.log("   - Promise:", promise);
    console.log("   - Already caught:", caughtRejection);
    
    if (caughtRejection) {
        console.log("   ➡️  Rejection already handled, ignoring");
        return;
    }

    caughtRejection = true;
    console.log("   ➡️  FATAL: Shutting down due to unhandled rejection");
    console.log("Unhandled Rejection:", reason);
    if (reason?.stack) {
        console.log("Stack Trace:", reason.stack);
    }
    setUserConfirmedQuit(true);
    electronApp.quit();
});

let lastWaveWindowCount = 0;
let lastIsBuilderWindowActive = false;
globalEvents.on("windows-updated", () => {
    const wwCount = getAllWaveWindows().length;
    const isBuilderActive = focusedBuilderWindow != null;
    if (wwCount == lastWaveWindowCount && isBuilderActive == lastIsBuilderWindowActive) {
        return;
    }
    lastWaveWindowCount = wwCount;
    lastIsBuilderWindowActive = isBuilderActive;
    console.log("windows-updated", wwCount, "builder-active:", isBuilderActive);
    makeAndSetAppMenu();
});

async function appMain() {
    console.log("🚀 [INIT] appMain() started");
    
    // Set disableHardwareAcceleration as early as possible, if required.
    const launchSettings = getLaunchSettings();
    if (launchSettings?.["window:disablehardwareacceleration"]) {
        console.log("   📋 Step 1: disabling hardware acceleration, per launch settings");
        electronApp.disableHardwareAcceleration();
    }
    
    // Enable Chrome DevTools Protocol for external debugging and MCP integration
    if (isDev) {
        electronApp.commandLine.appendSwitch("remote-debugging-port", "9222");
        console.log("🔧 CDP enabled on http://localhost:9222 (dev-only)");
    }
    
    const startTs = Date.now();
    console.log("   📋 Step 2: Checking test mode");
    // Use isolated userData for integration tests to avoid single-instance conflict
    if (process.env.WAVETERM_TEST) {
        console.log("   - Test mode enabled, using temp userData");
        const { tmpdir } = await import("os");
        const { join } = await import("path");
        electronApp.setPath("userData", join(tmpdir(), `waveterm-test-${Date.now()}`));
    }
    
    console.log("   📋 Step 3: Requesting single-instance lock");
    const instanceLock = electronApp.requestSingleInstanceLock();
    if (!instanceLock) {
        console.log("   ❌ Could not get single-instance-lock, another instance running");
        console.log("   ➡️  Quitting immediately");
        setUserConfirmedQuit(true);
        electronApp.quit();
        return;
    }
    console.log("   ✅ Single-instance lock acquired");
    
    console.log("   📋 Step 4: Starting wavesrv");
    try {
        await runWaveSrv(handleWSEvent);
        console.log("   ✅ runWaveSrv completed");
    } catch (e) {
        console.log("   ❌ Error running wavesrv:", e.toString());
        console.log(e.toString());
    }
    
    console.log("   📋 Step 5: Waiting for wavesrv ready signal");
    const ready = await getWaveSrvReady();
    console.log("   ✅ wavesrv ready signal received", ready, Date.now() - startTs, "ms");
    console.log("   📋 Step 6: Waiting for Electron ready");
    await electronApp.whenReady();
    console.log("   ✅ Electron is ready");
    
    console.log("   📋 Step 7: Configuring auth key and IPC");
    configureAuthKeyRequestInjection(electron.session.defaultSession);
    initIpcHandlers();
    console.log("   ✅ Auth and IPC configured");

    console.log("   📋 Step 8: Initializing wshrpc (waiting 10ms)");
    await sleep(10); // wait a bit for wavesrv to be ready
    try {
        initElectronWshClient();
        console.log("   - WSH client initialized");
        initElectronWshrpc(ElectronWshClient, { authKey: AuthKey });
        console.log("   - WSHRPC initialized");
        initMenuEventSubscriptions();
        console.log("   ✅ Menu event subscriptions initialized");
    } catch (e) {
        console.log("   ❌ error initializing wshrpc", e);
    }
    
    console.log("   📋 Step 9: Getting full config");
    const fullConfig = await RpcApi.GetFullConfigCommand(ElectronWshClient);
    console.log("   ✅ Config received, keys:", Object.keys(fullConfig || {}).length);
    
    checkIfRunningUnderARM64Translation(fullConfig);
    if (fullConfig?.settings?.["app:confirmquit"] != null) {
        confirmQuit = fullConfig.settings["app:confirmquit"];
        console.log("   - confirmQuit setting:", confirmQuit);
    }
    
    console.log("   📋 Step 10: Ensuring hot spare tab");
    ensureHotSpareTab(fullConfig);
    
    console.log("   📋 Step 11: Relaunching browser windows");
    await relaunchBrowserWindows();
    console.log("   ✅ Browser windows relaunched");
    
    console.log("   📋 Step 12: Starting timers");
    setTimeout(runActiveTimer, 5000); // start active timer, wait 5s just to be safe
    setTimeout(sendDisplaysTDataEvent, 5000);

    console.log("   📋 Step 13: Making app menu and dock/taskbar");
    makeAndSetAppMenu();
    makeDockTaskbar();
    
    console.log("   📋 Step 14: Configuring auto-updater");
    await configureAutoUpdater();
    console.log("   ✅ Auto-updater configured");
    
    console.log("   📋 Step 15: Finalizing");
    setGlobalIsStarting(false);
    if (fullConfig?.settings?.["window:maxtabcachesize"] != null) {
        setMaxTabCacheSize(fullConfig.settings["window:maxtabcachesize"]);
        console.log("   - Max tab cache size:", fullConfig.settings["window:maxtabcachesize"]);
    }
    console.log("✅ [INIT] appMain() completed successfully!");

    electronApp.on("activate", () => {
        const allWindows = getAllWaveWindows();
        if (allWindows.length === 0) {
            fireAndForget(createNewWaveWindow);
        }
    });
    electron.powerMonitor.on("resume", () => {
        console.log("system resumed from sleep, notifying server");
        fireAndForget(async () => {
            try {
                await RpcApi.NotifySystemResumeCommand(ElectronWshClient, { noresponse: true });
            } catch (e) {
                console.log("error calling NotifySystemResumeCommand", e);
            }
        });
    });
    const rawGlobalHotKey = launchSettings?.["app:globalhotkey"];
    if (rawGlobalHotKey) {
        registerGlobalHotkey(rawGlobalHotKey);
    }
}

appMain().catch((e) => {
    console.log("🔴 [FATAL] appMain() threw unhandled error!");
    console.log("   - Error type:", e?.constructor?.name);
    console.log("   - Error message:", e?.message);
    console.log("appMain error", e);
    console.log("   - Stack:", e?.stack);
    console.log("   ➡️  Quitting immediately");
    setUserConfirmedQuit(true);
    electronApp.quit();
});
