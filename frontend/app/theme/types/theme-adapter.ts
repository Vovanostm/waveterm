import { TTheme } from './theme';

export interface IThemeAdapter {
  readonly name: string;
  apply(themeId: TTheme): void;
  destroy?(): void;
}
