import { ThemeSwitcher } from './theme-switcher';
import { useTheme } from '../hooks/use-theme';
import { memo } from 'react';

export const ThemeDemo = memo(function ThemeDemo() {
  const { mode, effectiveThemeId } = useTheme();

  return (
    <div className="flex flex-col gap-6 p-8 min-h-screen bg-[var(--bg-primary)] transition-colors">
      <div className="max-w-2xl mx-auto w-full space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">
            Wave Terminal Theme System
          </h1>
          <p className="text-[var(--text-secondary)]">
            Current: <span className="font-semibold">{effectiveThemeId}</span>
            {mode === 'system' && ' (auto)'}
          </p>
        </div>

        <div className="p-6 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-default)]">
          <ThemeSwitcher />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-default)]">
            <h3 className="font-semibold text-[var(--text-primary)] mb-2">Colors</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-[var(--accent-primary)]" />
                <span className="text-[var(--text-secondary)]">Accent</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-[var(--error)]" />
                <span className="text-[var(--text-secondary)]">Error</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-[var(--warning)]" />
                <span className="text-[var(--text-secondary)]">Warning</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-[var(--success)]" />
                <span className="text-[var(--text-secondary)]">Success</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-default)]">
            <h3 className="font-semibold text-[var(--text-primary)] mb-2">Interactive</h3>
            <div className="space-y-2">
              <button className="w-full px-3 py-2 rounded bg-[var(--accent-primary)] text-white hover:opacity-90 transition-opacity">
                Primary Button
              </button>
              <button className="w-full px-3 py-2 rounded bg-[var(--bg-hover)] text-[var(--text-primary)] hover:bg-[var(--bg-active)] transition-colors">
                Secondary Button
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[var(--ai-user-msg-bg)] border border-[var(--border-default)]">
          <p className="text-sm text-[var(--text-secondary)]">
            💬 <strong className="text-[var(--text-primary)]">AI Chat User Message</strong> - 
            This is how user messages appear in the AI chat interface
          </p>
        </div>

        <div className="p-4 rounded-lg bg-[var(--ai-assistant-msg-bg)] border border-[var(--border-default)]">
          <p className="text-sm text-[var(--text-secondary)]">
            🤖 <strong className="text-[var(--text-primary)]">AI Assistant Response</strong> - 
            This is how assistant messages appear in the AI chat interface
          </p>
        </div>
      </div>
    </div>
  );
});
