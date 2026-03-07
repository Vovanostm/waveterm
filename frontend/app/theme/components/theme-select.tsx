import { Select, SelectOption } from '@/element/select';
import { useTheme } from '../hooks/use-theme';
import { TThemeMode } from '../types/theme';
import { memo } from 'react';

export const ThemeSelect = memo(function ThemeSelect() {
  const { mode, setMode, effectiveThemeId } = useTheme();

  const options: SelectOption<TThemeMode>[] = [
    { value: 'light', label: 'Light', icon: '☀️' },
    { value: 'dark', label: 'Dark', icon: '🌙' },
    { value: 'system', label: 'System', icon: '💻' },
  ];

  const handleChange = (value: TThemeMode) => {
    setMode(value);
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="theme-select" className="text-sm font-medium text-secondary">
        Theme Mode
      </label>
      <Select
        data-testid="theme-select"
        value={mode}
        options={options}
        onChange={handleChange}
        className="max-w-xs"
      />
      <div className="text-xs text-muted mt-1">
        {mode === 'system' && (
          <span>Following system theme: <strong>{effectiveThemeId}</strong></span>
        )}
        {mode === 'light' && 'Best for bright environments and daytime use'}
        {mode === 'dark' && 'Reduces eye strain in low-light conditions'}
      </div>
    </div>
  );
});
