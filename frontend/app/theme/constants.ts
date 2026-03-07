export const STORAGE_KEYS = {
  THEME_MODE: 'wave:theme:mode',
} as const;

export const DEFAULT_THEME_ID = 'light';

export const LIBRARY_THEMES = {
  monaco: {
    light: 'wave-theme-light',
    dark: 'wave-theme-dark',
  },
  shiki: {
    light: 'github-light',
    dark: 'github-dark-high-contrast',
  },
  mermaid: {
    light: 'default',
    dark: 'dark',
  },
  overlayScrollbars: {
    light: 'os-theme-light',
    dark: 'os-theme-dark',
  },
} as const;

export const THEME_TOKENS = {
  BG_PRIMARY: 'bg-primary',
  BG_SECONDARY: 'bg-secondary',
  BG_TERTIARY: 'bg-tertiary',
  TEXT_PRIMARY: 'text-primary',
  TEXT_SECONDARY: 'text-secondary',
  TEXT_MUTED: 'text-muted',
  BORDER_DEFAULT: 'border-default',
  ACCENT_PRIMARY: 'accent-primary',
  ERROR: 'error',
  ERROR_BG: 'error-bg',
  WARNING: 'warning',
  WARNING_BG: 'warning-bg',
  SUCCESS: 'success',
  SUCCESS_BG: 'success-bg',
} as const;
