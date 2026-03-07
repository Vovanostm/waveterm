import Ajv from 'ajv';

interface IThemeDefinitionJSON {
  id: string;
  name: string;
  tokens: Record<string, string>;
}

const THEME_SCHEMA = {
  type: 'object',
  required: ['id', 'name', 'tokens'],
  properties: {
    id: {
      type: 'string',
      pattern: '^[a-z][a-z0-9-]*$',
      minLength: 1,
      maxLength: 50,
    },
    name: {
      type: 'string',
      minLength: 1,
      maxLength: 100,
    },
    tokens: {
      type: 'object',
      additionalProperties: {
        type: 'string',
        pattern: '^(#[0-9a-fA-F]{3,8}|rgba?\\([^)]+\\)|transparent)$',
      },
    },
  },
  additionalProperties: false,
};

export class ThemeValidator {
  private ajv = new Ajv();
  private validate = this.ajv.compile(THEME_SCHEMA);

  isValid(data: unknown): data is IThemeDefinitionJSON {
    return this.validate(data) === true;
  }

  getErrors(): string[] {
    if (!this.validate.errors) return [];
    
    return this.validate.errors.map(
      (error) => `${error.instancePath}: ${error.message}`
    );
  }
}
