import { ThemeAdapterBase } from './theme-adapter-base';

declare global {
  interface Window {
    monaco?: {
      editor: {
        setTheme(themeName: string): void;
      };
    };
  }
}

export class MonacoThemeAdapter extends ThemeAdapterBase<'monaco'> {
  constructor() {
    super('monaco');
  }

  protected applyLibraryTheme(themeName: string): void {
    if (!window.monaco) return;
    
    window.monaco.editor.setTheme(themeName);
  }
}
