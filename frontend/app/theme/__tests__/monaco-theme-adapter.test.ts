import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MonacoThemeAdapter } from '../adapters/monaco-theme-adapter';

describe('MonacoThemeAdapter', () => {
  let adapter: MonacoThemeAdapter;
  let mockMonaco: { editor: { setTheme: ReturnType<typeof vi.fn> } };

  beforeEach(() => {
    mockMonaco = {
      editor: {
        setTheme: vi.fn(),
      },
    };
    (window as any).monaco = mockMonaco;
    adapter = new MonacoThemeAdapter();
  });

  it('should have correct name', () => {
    expect(adapter.name).toBe('monaco');
  });

  it('should apply light theme to monaco', () => {
    adapter.apply('light');
    
    expect(mockMonaco.editor.setTheme).toHaveBeenCalledWith('wave-theme-light');
  });

  it('should apply dark theme to monaco', () => {
    adapter.apply('dark');
    
    expect(mockMonaco.editor.setTheme).toHaveBeenCalledWith('wave-theme-dark');
  });

  it('should not throw when monaco is not available', () => {
    delete (window as any).monaco;
    
    expect(() => adapter.apply('light')).not.toThrow();
  });
});
