import { ThemeAdapterBase } from './theme-adapter-base';

export class ShikiThemeAdapter extends ThemeAdapterBase<'shiki'> {
  constructor() {
    super('shiki');
  }

  protected applyLibraryTheme(themeName: string): void {
    window.dispatchEvent(
      new CustomEvent('wave:theme:shiki', { detail: { theme: themeName } })
    );
  }
}
