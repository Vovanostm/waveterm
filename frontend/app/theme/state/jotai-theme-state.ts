import { atom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';
import { IThemeState } from '../types/theme-state';
import { TTheme, TThemeMode } from '../types/theme';
import { STORAGE_KEYS, DEFAULT_THEME_ID } from '../constants';

const themeModeAtom = atomWithStorage<TThemeMode>(
  STORAGE_KEYS.THEME_MODE,
  DEFAULT_THEME_ID as TThemeMode
);

const effectiveThemeIdAtom = atom<TTheme>((get) => {
  const mode = get(themeModeAtom);
  
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  
  return mode;
});

export class JotaiThemeState implements IThemeState {
  constructor(
    private store: ReturnType<typeof import('jotai').createStore>
  ) {}

  getMode(): TThemeMode {
    return this.store.get(themeModeAtom);
  }

  setMode(mode: TThemeMode): void {
    this.store.set(themeModeAtom, mode);
  }

  getEffectiveThemeId(): TTheme {
    return this.store.get(effectiveThemeIdAtom);
  }

  subscribe(listener: (themeId: TTheme) => void): () => void {
    return this.store.sub(effectiveThemeIdAtom, () => {
      listener(this.getEffectiveThemeId());
    });
  }
}

export { themeModeAtom, effectiveThemeIdAtom };
