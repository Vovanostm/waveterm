import { describe, it, expect, beforeEach } from 'vitest';
import { ThemeApplier } from '../core/theme-applier';
import { IThemeDefinition } from '../types/theme';

describe('ThemeApplier', () => {
  let applier: ThemeApplier;
  let root: HTMLElement;
  let theme: IThemeDefinition;

  beforeEach(() => {
    root = document.createElement('div');
    applier = new ThemeApplier(root);
    theme = {
      id: 'test',
      name: 'Test',
      tokens: new Map([
        ['bg-primary', '#FFFFFF'],
        ['text-primary', '#000000'],
      ]),
    };
  });

  it('should apply theme tokens to root element', () => {
    applier.apply(theme);
    
    expect(root.style.getPropertyValue('--bg-primary')).toBe('#FFFFFF');
    expect(root.style.getPropertyValue('--text-primary')).toBe('#000000');
  });

  it('should set data-theme attribute', () => {
    applier.apply(theme);
    
    expect(root.getAttribute('data-theme')).toBe('test');
  });

  it('should clear previous theme attribute', () => {
    root.setAttribute('data-theme', 'old-theme');
    applier.apply(theme);
    
    expect(root.getAttribute('data-theme')).toBe('test');
  });
});
