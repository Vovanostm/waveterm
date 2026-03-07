import { createLogger } from '@/util/logger-factory';
import { IThemeAdapter } from '../types/theme-adapter';
import { TTheme } from '../types/theme';

const log = createLogger('Theme:AdapterRegistry');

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
        log.error('Failed to apply theme to adapter', error instanceof Error ? error : new Error(String(error)), { 
          adapter: adapter.name,
          themeId 
        });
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
