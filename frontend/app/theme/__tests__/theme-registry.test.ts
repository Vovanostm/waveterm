import { describe, it, expect, beforeEach } from 'vitest';
import { ThemeRegistry } from '../core/theme-registry';
import { IThemeDefinition } from '../types/theme';

describe('ThemeRegistry', () => {
  let registry: ThemeRegistry;
  let mockTheme: IThemeDefinition;

  beforeEach(() => {
    registry = new ThemeRegistry();
    mockTheme = {
      id: 'test',
      name: 'Test Theme',
      tokens: new Map([['bg-primary', '#FFFFFF']]),
    };
  });

  it('should register a theme', () => {
    registry.register(mockTheme);
    
    expect(registry.has('test')).toBe(true);
  });

  it('should retrieve registered theme', () => {
    registry.register(mockTheme);
    const theme = registry.get('test');
    
    expect(theme).toEqual(mockTheme);
  });

  it('should return undefined for non-existent theme', () => {
    const theme = registry.get('non-existent');
    
    expect(theme).toBeUndefined();
  });

  it('should return all registered themes', () => {
    const theme2: IThemeDefinition = {
      id: 'test2',
      name: 'Test Theme 2',
      tokens: new Map([['bg-primary', '#000000']]),
    };
    
    registry.register(mockTheme);
    registry.register(theme2);
    
    expect(registry.getAll()).toHaveLength(2);
  });
});
