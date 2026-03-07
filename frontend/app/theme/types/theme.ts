export type TTheme = string;
export type TThemeMode = 'light' | 'dark' | 'system';

export interface IThemeDefinition {
  readonly id: TTheme;
  readonly name: string;
  readonly tokens: ReadonlyMap<string, string>;
}

export type TResult<T, E = Error> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };
