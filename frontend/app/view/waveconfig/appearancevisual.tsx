import { ThemeSwitcher, ThemeSelect } from '@/app/theme';
import { memo } from 'react';

export const AppearanceVisualSettings = memo(function AppearanceVisualSettings() {
  return (
    <div className="flex flex-col gap-6 p-6 max-w-2xl">
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-primary">Appearance Settings</h2>
        <p className="text-sm text-secondary">
          Customize the look and feel of Wave Terminal
        </p>
      </div>

      {/* Theme Selection Section */}
      <div className="p-4 rounded-lg bg-secondary/30 border border-border">
        <div className="flex flex-col gap-4">
          <div>
            <h3 className="text-md font-semibold text-primary mb-1">Theme Selection</h3>
            <p className="text-xs text-secondary">
              Choose your preferred color theme. System mode follows your OS settings.
            </p>
          </div>
          
          {/* Select Dropdown */}
          <ThemeSelect />
          
          {/* Quick Switch Buttons */}
          <div className="border-t border-border pt-4">
            <div className="text-sm font-medium text-secondary mb-3">Quick Switch</div>
            <ThemeSwitcher />
          </div>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <div className="text-xs text-muted">
          <p className="mb-2">
            💡 <strong>Tip:</strong> You can use either the dropdown or buttons to switch themes
          </p>
          <p className="mb-2">
            <strong>Light:</strong> Clean and bright, ideal for daytime
          </p>
          <p className="mb-2">
            <strong>Dark:</strong> Easy on the eyes, perfect for night
          </p>
          <p>
            <strong>System:</strong> Syncs with macOS/Windows theme
          </p>
        </div>
      </div>
    </div>
  );
});
