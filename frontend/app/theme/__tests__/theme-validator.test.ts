import { describe, it, expect, beforeEach } from 'vitest';
import { ThemeValidator } from '../core/theme-validator';

describe('ThemeValidator', () => {
  let validator: ThemeValidator;

  beforeEach(() => {
    validator = new ThemeValidator();
  });

  it('should validate correct theme definition', () => {
    const theme = {
      id: 'test-theme',
      name: 'Test Theme',
      tokens: {
        'bg-primary': '#FFFFFF',
        'text-primary': 'rgba(0, 0, 0, 0.87)',
      },
    };
    
    expect(validator.isValid(theme)).toBe(true);
  });

  it('should reject theme with invalid id format', () => {
    const theme = {
      id: 'Test Theme!',
      name: 'Test',
      tokens: {},
    };
    
    expect(validator.isValid(theme)).toBe(false);
  });

  it('should reject theme with invalid color format', () => {
    const theme = {
      id: 'test',
      name: 'Test',
      tokens: {
        'bg-primary': 'not-a-color',
      },
    };
    
    expect(validator.isValid(theme)).toBe(false);
  });

  it('should return validation errors', () => {
    const theme = { id: 'test' };
    
    validator.isValid(theme);
    const errors = validator.getErrors();
    
    expect(errors.length).toBeGreaterThan(0);
  });
});
