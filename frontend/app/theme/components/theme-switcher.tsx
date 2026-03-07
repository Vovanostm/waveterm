import { useTheme } from '../hooks/use-theme';
import { TThemeMode } from '../types/theme';
import { memo } from 'react';

const THEME_OPTIONS: Array<{ mode: TThemeMode; label: string; icon: string }> = [
  { mode: 'light', label: 'Light', icon: '☀️' },
  { mode: 'dark', label: 'Dark', icon: '🌙' },
  { mode: 'system', label: 'System', icon: '💻' },
];

export const ThemeSwitcher = memo(function ThemeSwitcher() {
  const { mode, setMode } = useTheme();

  return (
    <div className="flex flex-col gap-2">
      <div className="text-sm font-medium text-secondary">Appearance</div>
      <div className="flex gap-2">
        {THEME_OPTIONS.map((option) => (
          <button
            key={option.mode}
            onClick={() => setMode(option.mode)}
            className={`flex-1 flex flex-col items-center gap-1.5 px-3 py-2.5 rounded-lg transition-all ${
              mode === option.mode
                ? 'bg-accent text-primary shadow-sm'
                : 'bg-secondary/30 text-secondary hover:bg-secondary/50'
            }`}
          >
            <span className="text-2xl">{option.icon}</span>
            <span className="text-xs font-medium">{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
});
