// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export const RETRY_CONFIG = {
    MAX_ATTEMPTS: 5,
    INITIAL_DELAY_MS: 500,
    MAX_DELAY_MS: 5000,
    BACKOFF_FACTOR: 2,
} as const;

export const ANIMATION = {
    TOGGLE_DURATION_MS: 300,
    FADE_DURATION_MS: 200,
    SLIDE_DURATION_MS: 250,
} as const;

export const THEME = {
    SWITCH_DEBOUNCE_MS: 100,
    APPLY_TIMEOUT_MS: 1000,
} as const;

export const AI_CONFIG = {
    REFRESH_RETRY_ATTEMPTS: 5,
    MODEL_FETCH_TIMEOUT_MS: 10000,
} as const;
