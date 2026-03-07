import { IThemeDefinition } from '../types/theme';

export class ThemeApplier {
  private root: HTMLElement;

  constructor(root: HTMLElement = document.documentElement) {
    this.root = root;
  }

  apply(theme: IThemeDefinition): void {
    this.clearPreviousTheme();
    this.applyTokens(theme);
    this.setThemeAttribute(theme.id);
  }

  private clearPreviousTheme(): void {
    const currentTheme = this.root.getAttribute('data-theme');
    if (currentTheme) {
      this.root.removeAttribute('data-theme');
    }
  }

  private applyTokens(theme: IThemeDefinition): void {
    theme.tokens.forEach((value, key) => {
      this.root.style.setProperty(`--${key}`, value);
    });
  }

  private setThemeAttribute(themeId: string): void {
    this.root.setAttribute('data-theme', themeId);
  }
}
