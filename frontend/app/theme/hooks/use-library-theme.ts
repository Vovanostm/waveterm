// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useAtomValue } from "jotai";
import { useMemo } from "react";
import { effectiveThemeIdAtom } from "../state/jotai-theme-state";
import { LIBRARY_THEMES } from "../constants";

type LibraryName = keyof typeof LIBRARY_THEMES;

/**
 * Get reactive theme for a library component.
 * Automatically updates when app theme changes.
 *
 * @param libName - Library name from LIBRARY_THEMES
 * @returns Theme string for the library (e.g. "github-light")
 *
 * @example
 * const shikiTheme = useLibraryTheme("shiki");
 * // Returns "github-light" in light theme, "github-dark-high-contrast" in dark
 */
export function useLibraryTheme(libName: LibraryName): string {
    const effectiveThemeId = useAtomValue(effectiveThemeIdAtom);

    return useMemo(() => {
        const themes = LIBRARY_THEMES[libName];
        return themes[effectiveThemeId] ?? themes.dark;
    }, [effectiveThemeId, libName]);
}
