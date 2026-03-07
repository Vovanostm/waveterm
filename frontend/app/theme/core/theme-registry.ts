import { IThemeDefinition, TTheme } from '../types/theme';

export class ThemeRegistry {
  private themes = new Map<TTheme, IThemeDefinition>();

  register(theme: IThemeDefinition): void {
    this.themes.set(theme.id, theme);
  }

  get(id: TTheme): IThemeDefinition | undefined {
    return this.themes.get(id);
  }

  getAll(): IThemeDefinition[] {
    return Array.from(this.themes.values());
  }

  has(id: TTheme): boolean {
    return this.themes.has(id);
  }
}
