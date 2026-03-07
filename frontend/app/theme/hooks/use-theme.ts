import { useAtomValue, useSetAtom } from 'jotai';
import { themeModeAtom, effectiveThemeIdAtom } from '../state/jotai-theme-state';
import { TThemeMode, TTheme } from '../types/theme';

export interface IUseThemeResult {
  mode: TThemeMode;
  effectiveThemeId: TTheme;
  setMode: (mode: TThemeMode) => void;
}

export function useTheme(): IUseThemeResult {
  const mode = useAtomValue(themeModeAtom);
  const effectiveThemeId = useAtomValue(effectiveThemeIdAtom);
  const setMode = useSetAtom(themeModeAtom);

  return { mode, effectiveThemeId, setMode };
}
