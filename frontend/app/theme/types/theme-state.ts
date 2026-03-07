import { TTheme, TThemeMode } from './theme';

export interface IThemeState {
  getMode(): TThemeMode;
  setMode(mode: TThemeMode): void;
  getEffectiveThemeId(): TTheme;
  subscribe(listener: (themeId: TTheme) => void): () => void;
}
