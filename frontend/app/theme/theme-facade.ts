// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { atom } from "jotai";
import { effectiveThemeIdAtom } from "./state/jotai-theme-state";
import { LIBRARY_THEMES } from "./constants";

export { effectiveThemeIdAtom as appThemeAtom };

export function createLibraryThemeAtom(libName: keyof typeof LIBRARY_THEMES) {
    return atom((get) => {
        const themeId = get(effectiveThemeIdAtom);
        return LIBRARY_THEMES[libName][themeId] ?? LIBRARY_THEMES[libName].dark;
    });
}

export const shikiThemeAtom = createLibraryThemeAtom("shiki");
export const mermaidThemeAtom = createLibraryThemeAtom("mermaid");

export function getTerminalThemeForAppTheme(appTheme: string, explicitConfig?: string): string {
    if (explicitConfig) return explicitConfig;
    return appTheme === "light" ? "default-light" : "default-dark";
}
