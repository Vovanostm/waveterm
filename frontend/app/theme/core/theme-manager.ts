import { createLogger } from '@/util/logger-factory';
import { IThemeState } from '../types/theme-state';
import { TTheme, TThemeMode } from '../types/theme';
import { ThemeRegistry } from './theme-registry';
import { ThemeApplier } from './theme-applier';
import { ThemeAdapterRegistry } from './theme-adapter-registry';

const log = createLogger('Theme:Manager');

declare global {
  interface Window {
    electron?: {
      ipcRenderer: {
        send(channel: string, ...args: any[]): void;
      };
    };
  }
}

export class ThemeManager {
  private unsubscribe?: () => void;

  constructor(
    private readonly registry: ThemeRegistry,
    private readonly applier: ThemeApplier,
    private readonly adapterRegistry: ThemeAdapterRegistry,
    private readonly state: IThemeState
  ) {}

  initialize(): void {
    this.applyCurrentTheme();
    this.subscribeToChanges();
    this.syncWithElectronNativeChrome();
  }

  private applyCurrentTheme(): void {
    const themeId = this.state.getEffectiveThemeId();
    this.applyTheme(themeId);
  }

  private subscribeToChanges(): void {
    this.unsubscribe = this.state.subscribe((themeId) => {
      this.applyTheme(themeId);
      this.syncWithElectronNativeChrome();
    });
  }

  private applyTheme(themeId: TTheme): void {
    const theme = this.registry.get(themeId);
    
    if (!theme) {
      log.error('Theme not found', undefined, { themeId });
      return;
    }

    try {
      this.applier.apply(theme);
      this.adapterRegistry.applyAll(themeId);
    } catch (error) {
      log.error('Failed to apply theme', error instanceof Error ? error : new Error(String(error)), { themeId });
    }
  }

  private syncWithElectronNativeChrome(): void {
    const themeId = this.state.getEffectiveThemeId();
    
    if (window.electron?.ipcRenderer) {
      window.electron.ipcRenderer.send('set-native-theme', themeId);
    }
  }

  setMode(mode: TThemeMode): void {
    this.state.setMode(mode);
  }

  getMode(): TThemeMode {
    return this.state.getMode();
  }

  getCurrentThemeId(): TTheme {
    return this.state.getEffectiveThemeId();
  }

  destroy(): void {
    this.unsubscribe?.();
    this.adapterRegistry.destroy();
  }
}
