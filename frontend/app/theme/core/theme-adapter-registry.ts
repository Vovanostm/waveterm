import { IThemeAdapter } from '../types/theme-adapter';
import { TTheme } from '../types/theme';

export class ThemeAdapterRegistry {
  private adapters = new Map<string, IThemeAdapter>();

  register(adapter: IThemeAdapter): void {
    this.adapters.set(adapter.name, adapter);
  }

  unregister(name: string): void {
    const adapter = this.adapters.get(name);
    if (adapter?.destroy) {
      adapter.destroy();
    }
    this.adapters.delete(name);
  }

  applyAll(themeId: TTheme): void {
    this.adapters.forEach((adapter) => {
      try {
        adapter.apply(themeId);
      } catch (error) {
        console.error(`Failed to apply theme to ${adapter.name}:`, error);
      }
    });
  }

  destroy(): void {
    this.adapters.forEach((adapter) => {
      if (adapter.destroy) {
        adapter.destroy();
      }
    });
    this.adapters.clear();
  }
}
