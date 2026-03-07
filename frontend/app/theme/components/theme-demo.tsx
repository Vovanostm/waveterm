import { useTheme } from '../hooks/use-theme';
import './theme-demo.css';

export function ThemeDemo() {
  const { mode, effectiveThemeId, setMode } = useTheme();

  const tokens = [
    { name: '--bg-primary', label: 'Primary Background' },
    { name: '--bg-secondary', label: 'Secondary Background' },
    { name: '--bg-tertiary', label: 'Tertiary Background' },
    { name: '--text-primary', label: 'Primary Text' },
    { name: '--text-secondary', label: 'Secondary Text' },
    { name: '--text-muted', label: 'Muted Text' },
    { name: '--border-default', label: 'Default Border' },
    { name: '--accent-primary', label: 'Primary Accent' },
    { name: '--error', label: 'Error' },
    { name: '--warning', label: 'Warning' },
    { name: '--success', label: 'Success' },
    { name: '--bg-hover', label: 'Hover Background' },
    { name: '--bg-active', label: 'Active Background' },
    { name: '--modal-backdrop', label: 'Modal Backdrop' },
  ];

  return (
    <div className="theme-demo">
      <div className="theme-demo-header">
        <h1>🎨 Wave Terminal Theme System Demo</h1>
        <div className="theme-demo-info">
          <p>Current Mode: <strong>{mode}</strong></p>
          <p>Effective Theme: <strong>{effectiveThemeId}</strong></p>
        </div>
      </div>

      <div className="theme-demo-controls">
        <h2>Theme Controls</h2>
        <div className="button-group">
          <button 
            onClick={() => setMode('light')}
            className={mode === 'light' ? 'active' : ''}
          >
            ☀️ Light
          </button>
          <button 
            onClick={() => setMode('dark')}
            className={mode === 'dark' ? 'active' : ''}
          >
            🌙 Dark
          </button>
          <button 
            onClick={() => setMode('system')}
            className={mode === 'system' ? 'active' : ''}
          >
            💻 System
          </button>
        </div>
      </div>

      <div className="theme-demo-tokens">
        <h2>Theme Tokens Preview</h2>
        <div className="tokens-grid">
          {tokens.map((token) => (
            <div key={token.name} className="token-card">
              <div 
                className="token-preview"
                style={{ 
                  backgroundColor: `var(${token.name})`,
                  border: token.name.includes('border') ? '2px solid var(--border-default)' : undefined
                }}
              />
              <div className="token-info">
                <div className="token-name">{token.name}</div>
                <div className="token-label">{token.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="theme-demo-examples">
        <h2>UI Examples</h2>
        
        <div className="example-card">
          <h3>Card with hover effect</h3>
          <p className="muted">This card uses theme tokens for colors</p>
          <button className="example-button">Primary Action</button>
        </div>

        <div className="example-states">
          <div className="state-box error-state">
            <strong>Error State</strong>
            <p>Something went wrong!</p>
          </div>
          <div className="state-box warning-state">
            <strong>Warning State</strong>
            <p>Please be careful</p>
          </div>
          <div className="state-box success-state">
            <strong>Success State</strong>
            <p>Everything is good!</p>
          </div>
        </div>
      </div>

      <div className="theme-demo-footer">
        <p>✅ Theme system is working correctly!</p>
        <p className="muted">All colors update automatically when switching themes</p>
      </div>
    </div>
  );
}
