import { ThemeAdapterBase } from './theme-adapter-base';

export class MermaidThemeAdapter extends ThemeAdapterBase<'mermaid'> {
  constructor() {
    super('mermaid');
  }

  protected applyLibraryTheme(themeName: string): void {
    window.dispatchEvent(
      new CustomEvent('wave:theme:mermaid', { detail: { theme: themeName } })
    );
  }
}
