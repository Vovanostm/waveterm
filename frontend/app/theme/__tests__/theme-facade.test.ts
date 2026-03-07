// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, beforeEach } from 'vitest';
import { createStore } from 'jotai';
import { themeModeAtom } from '../state/jotai-theme-state';
import { shikiThemeAtom, mermaidThemeAtom, getTerminalThemeForAppTheme } from '../theme-facade';
import { LIBRARY_THEMES } from '../constants';

describe('ThemeFacade', () => {
    let store: ReturnType<typeof createStore>;

    beforeEach(() => {
        store = createStore();
    });

    describe('shikiThemeAtom', () => {
        it('should return light theme when app theme is light', () => {
            store.set(themeModeAtom, 'light');
            const theme = store.get(shikiThemeAtom);
            expect(theme).toBe(LIBRARY_THEMES.shiki.light);
        });

        it('should return dark theme when app theme is dark', () => {
            store.set(themeModeAtom, 'dark');
            const theme = store.get(shikiThemeAtom);
            expect(theme).toBe(LIBRARY_THEMES.shiki.dark);
        });

        it('should fallback to dark if theme id is invalid', () => {
            store.set(themeModeAtom, 'invalid' as any);
            const theme = store.get(shikiThemeAtom);
            expect(theme).toBe(LIBRARY_THEMES.shiki.dark);
        });
    });

    describe('mermaidThemeAtom', () => {
        it('should return light theme when app theme is light', () => {
            store.set(themeModeAtom, 'light');
            const theme = store.get(mermaidThemeAtom);
            expect(theme).toBe(LIBRARY_THEMES.mermaid.light);
        });

        it('should return dark theme when app theme is dark', () => {
            store.set(themeModeAtom, 'dark');
            const theme = store.get(mermaidThemeAtom);
            expect(theme).toBe(LIBRARY_THEMES.mermaid.dark);
        });
    });

    describe('getTerminalThemeForAppTheme', () => {
        it('should return explicit config when provided', () => {
            const result = getTerminalThemeForAppTheme('light', 'dracula');
            expect(result).toBe('dracula');
        });

        it('should return default-light when app theme is light and no config', () => {
            const result = getTerminalThemeForAppTheme('light');
            expect(result).toBe('default-light');
        });

        it('should return default-dark when app theme is dark and no config', () => {
            const result = getTerminalThemeForAppTheme('dark');
            expect(result).toBe('default-dark');
        });

        it('should respect explicit config over app theme', () => {
            const result = getTerminalThemeForAppTheme('light', 'monokai');
            expect(result).toBe('monokai');
        });
    });
});
