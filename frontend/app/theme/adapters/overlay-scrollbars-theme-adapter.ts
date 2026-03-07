import { ThemeAdapterBase } from './theme-adapter-base';

interface IOverlayScrollbarsInstance {
  options(options: { scrollbars: { theme: string } }): void;
}

declare global {
  interface HTMLElement {
    osInstance?: () => IOverlayScrollbarsInstance;
  }
}

export class OverlayScrollbarsThemeAdapter extends ThemeAdapterBase<'overlayScrollbars'> {
  private instancesCache = new Map<HTMLElement, IOverlayScrollbarsInstance>();
  private observer: MutationObserver;

  constructor() {
    super('overlayScrollbars');
    this.observer = this.createObserver();
    this.initializeExisting();
  }

  private createObserver(): MutationObserver {
    return new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement && node.hasAttribute('data-overlayscrollbars')) {
            this.cacheInstance(node);
          }
        });
      });
    });
  }

  private initializeExisting(): void {
    document.querySelectorAll<HTMLElement>('[data-overlayscrollbars]').forEach((el) => {
      this.cacheInstance(el);
    });
    
    this.observer.observe(document.body, { childList: true, subtree: true });
  }

  private cacheInstance(el: HTMLElement): void {
    const instance = el.osInstance?.();
    if (instance) {
      this.instancesCache.set(el, instance);
    }
  }

  protected applyLibraryTheme(themeName: string): void {
    this.instancesCache.forEach((instance) => {
      instance.options({ scrollbars: { theme: themeName } });
    });
  }

  destroy(): void {
    this.observer.disconnect();
    this.instancesCache.clear();
  }
}
