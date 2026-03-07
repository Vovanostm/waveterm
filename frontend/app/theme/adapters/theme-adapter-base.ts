import { IThemeAdapter } from '../types/theme-adapter';
import { TTheme } from '../types/theme';
import { LIBRARY_THEMES } from '../constants';

export abstract class ThemeAdapterBase<T extends keyof typeof LIBRARY_THEMES>
  implements IThemeAdapter
{
  constructor(protected readonly libraryName: T) {}

  get name(): string {
    return this.libraryName;
  }

  apply(themeId: TTheme): void {
    const themeMap = LIBRARY_THEMES[this.libraryName];
    const libraryThemeName = themeMap[themeId as keyof typeof themeMap] as string | undefined;
    
    if (!libraryThemeName) return;
    
    this.applyLibraryTheme(libraryThemeName);
  }

  protected abstract applyLibraryTheme(themeName: string): void;

  destroy?(): void {}
}
