// Copyright 2025, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { App } from "@/app/app";
import { loadMonaco } from "@/app/monaco/monaco-env";
import { GlobalModel } from "@/app/store/global-model";
import {
    globalRefocus,
    registerBuilderGlobalKeys,
    registerControlShiftStateUpdateHandler,
    registerElectronReinjectKeyHandler,
    registerGlobalKeys,
} from "@/app/store/keymodel";
import { modalsModel } from "@/app/store/modalmodel";
import { RpcApi } from "@/app/store/wshclientapi";
import { makeBuilderRouteId, makeTabRouteId } from "@/app/store/wshrouter";
import { initWshrpc, TabRpcClient } from "@/app/store/wshrpcutil";
import { BuilderApp } from "@/builder/builder-app";
import { getLayoutModelForStaticTab } from "@/layout/index";
import { countersClear, countersPrint } from "@/store/counters";
import {
    atoms,
    getApi,
    globalStore,
    initGlobal,
    initGlobalWaveEventSubs,
    loadConnStatus,
    loadTabIndicators,
    subscribeToConnEvents,
} from "@/store/global";
import { activeTabIdAtom } from "@/store/tab-model";
import * as WOS from "@/store/wos";
import { loadFonts } from "@/util/fontutil";
import { setKeyUtilPlatform } from "@/util/keyutil";
import { createLogger } from "@/util/logger-factory";
import { retryWithBackoff } from "@/util/util";
import { createElement } from "react";
import { createRoot } from "react-dom/client";

const log = createLogger("WAVE");
const logConfig = createLogger("WAVE:Config");
const logBuilder = createLogger("Builder");
const logBuilderConfig = createLogger("Builder:Config");

const platform = getApi().getPlatform();
document.title = `Wave Terminal`;
let savedInitOpts: WaveInitOpts = null;

(window as any).WOS = WOS;
(window as any).globalStore = globalStore;
(window as any).globalAtoms = atoms;
(window as any).RpcApi = RpcApi;
(window as any).isFullScreen = false;
(window as any).countersPrint = countersPrint;
(window as any).countersClear = countersClear;
(window as any).getLayoutModelForStaticTab = getLayoutModelForStaticTab;
(window as any).modalsModel = modalsModel;

function updateZoomFactor(zoomFactor: number) {
    log.debug("Update zoom factor", { zoomFactor });
    document.documentElement.style.setProperty("--zoomfactor", String(zoomFactor));
    document.documentElement.style.setProperty("--zoomfactor-inv", String(1 / zoomFactor));
}

async function initBare() {
    getApi().sendLog("Init Bare");
    document.body.style.visibility = "hidden";
    document.body.style.opacity = "0";
    document.body.classList.add("is-transparent");
    getApi().onWaveInit(initWaveWrap);
    getApi().onBuilderInit(initBuilderWrap);
    setKeyUtilPlatform(platform);
    loadFonts();
    updateZoomFactor(getApi().getZoomFactor());
    getApi().onZoomFactorChange((zoomFactor) => {
        updateZoomFactor(zoomFactor);
    });
    document.fonts.ready.then(() => {
        log.info("Init Bare Done");
        getApi().setWindowInitStatus("ready");
    });
}

document.addEventListener("DOMContentLoaded", initBare);

async function initWaveWrap(initOpts: WaveInitOpts) {
    log.info("initWaveWrap called", { initOpts });
    try {
        if (savedInitOpts) {
            log.info("Reinitializing Wave");
            await reinitWave();
            return;
        }
        savedInitOpts = initOpts;
        log.info("Starting first-time Wave initialization");
        await initWave(initOpts);
        log.info("Wave initialization complete");
    } catch (e) {
        log.error("Error in initWave", e instanceof Error ? e : new Error(String(e)));
        getApi().sendLog("Error in initWave " + e.message + "\n" + e.stack);
    } finally {
        document.body.style.visibility = null;
        document.body.style.opacity = null;
        document.body.classList.remove("is-transparent");
        log.info("Body visibility restored");
    }
}

async function reinitWave() {
    log.info("Reinit Wave");
    getApi().sendLog("Reinit Wave");

    // We use this hack to prevent a flicker of the previously-hovered tab when this view was last active.
    document.body.classList.add("nohover");
    requestAnimationFrame(() =>
        setTimeout(() => {
            document.body.classList.remove("nohover");
        }, 100)
    );

    await WOS.reloadWaveObject<Client>(WOS.makeORef("client", savedInitOpts.clientId));
    const waveWindow = await WOS.reloadWaveObject<WaveWindow>(WOS.makeORef("window", savedInitOpts.windowId));
    const ws = await WOS.reloadWaveObject<Workspace>(WOS.makeORef("workspace", waveWindow.workspaceid));
    const initialTab = await WOS.reloadWaveObject<Tab>(WOS.makeORef("tab", savedInitOpts.tabId));
    await WOS.reloadWaveObject<LayoutState>(WOS.makeORef("layout", initialTab.layoutstate));
    reloadAllWorkspaceTabs(ws);
    document.title = `Wave Terminal - ${initialTab.name}`; // TODO update with tab name change
    getApi().setWindowInitStatus("wave-ready");
    globalStore.set(atoms.reinitVersion, globalStore.get(atoms.reinitVersion) + 1);
    globalStore.set(atoms.updaterStatusAtom, getApi().getUpdaterStatus());
    setTimeout(() => {
        globalRefocus();
    }, 50);
}

function reloadAllWorkspaceTabs(ws: Workspace) {
    if (ws == null || !ws.tabids?.length) {
        return;
    }
    ws.tabids?.forEach((tabid) => {
        WOS.reloadWaveObject<Tab>(WOS.makeORef("tab", tabid));
    });
}

function loadAllWorkspaceTabs(ws: Workspace) {
    if (ws == null || !ws.tabids?.length) {
        return;
    }
    ws.tabids?.forEach((tabid) => {
        WOS.getObjectValue<Tab>(WOS.makeORef("tab", tabid));
    });
}

async function initWave(initOpts: WaveInitOpts) {
    log.time("init-wave");
    log.debug("Step 1: Preparing initialization options");
    getApi().sendLog("Init Wave " + JSON.stringify(initOpts));
    const globalInitOpts: GlobalInitOptions = {
        tabId: initOpts.tabId,
        clientId: initOpts.clientId,
        windowId: initOpts.windowId,
        platform,
        environment: "renderer",
        primaryTabStartup: initOpts.primaryTabStartup,
    };
    log.debug("Global init options", { globalInitOpts });
    
    log.debug("Step 2: Setting active tab");
    globalStore.set(activeTabIdAtom, initOpts.tabId);
    
    log.debug("Step 3: Initializing GlobalModel");
    await GlobalModel.getInstance().initialize(globalInitOpts);
    log.info("GlobalModel initialized");
    
    log.debug("Step 4: Initializing global state");
    initGlobal(globalInitOpts);
    (window as any).globalAtoms = atoms;
    log.info("Global state initialized");

    log.debug("Step 5: Initializing WebSocket RPC");
    const globalWS = initWshrpc(makeTabRouteId(initOpts.tabId));
    (window as any).globalWS = globalWS;
    (window as any).TabRpcClient = TabRpcClient;
    log.info("WebSocket RPC initialized");
    
    log.debug("Step 6: Loading connection status");
    await loadConnStatus();
    await loadTabIndicators();
    initGlobalWaveEventSubs(initOpts);
    subscribeToConnEvents();
    log.info("Connection status and events initialized");

    log.debug("Step 7: Loading workspace objects from backend");
    try {
        const [client, waveWindow, initialTab] = await Promise.all([
            WOS.loadAndPinWaveObject<Client>(WOS.makeORef("client", initOpts.clientId)),
            WOS.loadAndPinWaveObject<WaveWindow>(WOS.makeORef("window", initOpts.windowId)),
            WOS.loadAndPinWaveObject<Tab>(WOS.makeORef("tab", initOpts.tabId)),
        ]);
        log.info("Loaded client, window, tab");
        
        const [ws, layoutState] = await Promise.all([
            WOS.loadAndPinWaveObject<Workspace>(WOS.makeORef("workspace", waveWindow.workspaceid)),
            WOS.reloadWaveObject<LayoutState>(WOS.makeORef("layout", initialTab.layoutstate)),
        ]);
        log.info("Loaded workspace and layout");
        
        loadAllWorkspaceTabs(ws);
        WOS.wpsSubscribeToObject(WOS.makeORef("workspace", waveWindow.workspaceid));
        document.title = `Wave Terminal - ${initialTab.name}`;
        log.info("Workspace fully loaded", { title: document.title });
    } catch (e) {
        log.error("Failed to load workspace objects", e instanceof Error ? e : new Error(String(e)));
        getApi().sendLog("Error in initialization (wave.ts, loading required objects) " + e.message + "\n" + e.stack);
    }
    
    log.debug("Step 8: Registering keyboard handlers");
    registerGlobalKeys();
    registerElectronReinjectKeyHandler();
    registerControlShiftStateUpdateHandler();
    log.info("Keyboard handlers registered");
    
    log.debug("Step 9: Loading Monaco editor");
    await loadMonaco();
    log.info("Monaco loaded");
    
    log.debug("Step 10: Loading configuration");
    const fullConfig = await RpcApi.GetFullConfigCommand(TabRpcClient);
    log.info("Full config loaded", { keyCount: Object.keys(fullConfig).length });
    globalStore.set(atoms.fullConfigAtom, fullConfig);
    
    log.debug("Step 10.5: Loading AI mode config with retry");
    const waveaiModeConfig = await retryWithBackoff(
        async () => {
            const config = await RpcApi.GetWaveAIModeConfigCommand(TabRpcClient);
            const modelCount = Object.keys(config.configs || {}).length;
            
            if (modelCount === 0) {
                logConfig.warn("Empty config received, will retry");
                throw new Error("Empty AI mode config");
            }
            
            logConfig.info("Received config", { modelCount });
            return config;
        },
        {
            maxAttempts: 5,
            initialDelay: 500,
            backoffFactor: 2,
            onRetry: (attempt, error) => {
                logConfig.debug("Retry attempt after empty config", { attempt, maxAttempts: 5 });
            }
        }
    );
    globalStore.set(atoms.waveaiModeConfigAtom, waveaiModeConfig.configs);
    log.info("AI mode config loaded", { modelCount: Object.keys(waveaiModeConfig.configs).length });
    
    log.debug("Step 11: Creating React root and rendering");
    let firstRenderResolveFn: () => void = null;
    let firstRenderPromise = new Promise<void>((resolve) => {
        firstRenderResolveFn = resolve;
    });
    const reactElem = createElement(App, { onFirstRender: firstRenderResolveFn }, null);
    const elem = document.getElementById("main");
    log.debug("Target element #main", { elem });
    
    const root = createRoot(elem);
    log.debug("React root created, rendering App component");
    root.render(reactElem);
    
    await firstRenderPromise;
    log.timeEnd("init-wave");
    log.info("React First Render Complete - UI is now visible and interactive");
    getApi().setWindowInitStatus("wave-ready");
}

async function initBuilderWrap(initOpts: BuilderInitOpts) {
    try {
        await initBuilder(initOpts);
    } catch (e) {
        getApi().sendLog("Error in initBuilder " + e.message + "\n" + e.stack);
        logBuilder.error("Error in initBuilder", e instanceof Error ? e : new Error(String(e)));
    } finally {
        document.body.style.visibility = null;
        document.body.style.opacity = null;
        document.body.classList.remove("is-transparent");
    }
}

async function initBuilder(initOpts: BuilderInitOpts) {
    logBuilder.time("init-builder");
    getApi().sendLog("Init Builder " + JSON.stringify(initOpts));
    const globalInitOpts: GlobalInitOptions = {
        clientId: initOpts.clientId,
        windowId: initOpts.windowId,
        platform,
        environment: "renderer",
        builderId: initOpts.builderId,
    };
    logBuilder.info("Builder init", { globalInitOpts });
    await GlobalModel.getInstance().initialize(globalInitOpts);
    initGlobal(globalInitOpts);
    (window as any).globalAtoms = atoms;

    const globalWS = initWshrpc(makeBuilderRouteId(initOpts.builderId));
    (window as any).globalWS = globalWS;
    (window as any).TabRpcClient = TabRpcClient;
    await loadConnStatus();

    let appIdToUse: string = null;
    try {
        const oref = WOS.makeORef("builder", initOpts.builderId);
        const rtInfo = await RpcApi.GetRTInfoCommand(TabRpcClient, { oref });
        if (rtInfo && rtInfo["builder:appid"]) {
            appIdToUse = rtInfo["builder:appid"];
        }
    } catch (e) {
        logBuilder.debug("Could not load saved builder appId from rtinfo", { error: e });
    }

    document.title = appIdToUse ? `WaveApp Builder (${appIdToUse})` : "WaveApp Builder";

    globalStore.set(atoms.builderAppId, appIdToUse);

    const client = await WOS.loadAndPinWaveObject<Client>(WOS.makeORef("client", initOpts.clientId));

    registerBuilderGlobalKeys();
    registerElectronReinjectKeyHandler();
    await loadMonaco();
    const fullConfig = await RpcApi.GetFullConfigCommand(TabRpcClient);
    logBuilder.debug("Full config loaded", { keyCount: Object.keys(fullConfig).length });
    globalStore.set(atoms.fullConfigAtom, fullConfig);
    
    logBuilder.debug("Loading AI mode config with retry");
    const waveaiModeConfig = await retryWithBackoff(
        async () => {
            const config = await RpcApi.GetWaveAIModeConfigCommand(TabRpcClient);
            const modelCount = Object.keys(config.configs || {}).length;
            
            if (modelCount === 0) {
                logBuilderConfig.warn("Empty config received, will retry");
                throw new Error("Empty AI mode config");
            }
            
            logBuilderConfig.info("Received config", { modelCount });
            return config;
        },
        {
            maxAttempts: 5,
            initialDelay: 500,
            backoffFactor: 2,
            onRetry: (attempt, error) => {
                logBuilderConfig.debug("Retry attempt after empty config", { attempt, maxAttempts: 5 });
            }
        }
    );
    globalStore.set(atoms.waveaiModeConfigAtom, waveaiModeConfig.configs);
    logBuilder.info("AI mode config loaded", { modelCount: Object.keys(waveaiModeConfig.configs).length });

    logBuilder.debug("First render starting");
    let firstRenderResolveFn: () => void = null;
    let firstRenderPromise = new Promise<void>((resolve) => {
        firstRenderResolveFn = resolve;
    });
    const reactElem = createElement(BuilderApp, { initOpts, onFirstRender: firstRenderResolveFn }, null);
    const elem = document.getElementById("main");
    const root = createRoot(elem);
    root.render(reactElem);
    await firstRenderPromise;
    logBuilder.timeEnd("init-builder");
    logBuilder.info("First render complete");
}
