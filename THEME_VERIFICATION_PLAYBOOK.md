# Theme Verification Playbook

## Quick Health Check (5 minutes)

This is a rapid verification that the theme system is working correctly.

### Steps

1. **Start development server**
   ```bash
   task dev
   ```

2. **Check initialization logs**
   Look for these console messages:
   ```
   [ThemeInitializer] Initializing theme manager
   [ThemeFactory] Creating theme manager with globalStore
   [ThemeFactory] Themes registered: light dark
   [ThemeFactory] Theme adapters registered: 4 adapters
   [ThemeInitializer] Theme manager initialized successfully
   ```

3. **Open settings**
   - Press `Cmd+,` (macOS) or `Ctrl+,` (Linux/Windows)
   - Navigate to "Appearance" section

4. **Test each theme mode**
   For each mode (Light, Dark, System):
   - Click theme select dropdown
   - Select the mode
   - Verify:
     - Background color changes immediately
     - Text color changes
     - UI elements update
     - Console shows adapter logs (e.g., `[Streamdown] Shiki theme changed: github-light`)

5. **Check CSS variables**
   Open DevTools Console and run:
   ```javascript
   const root = document.documentElement;
   const styles = getComputedStyle(root);
   console.log({
     bgPrimary: styles.getPropertyValue('--bg-primary'),
     textPrimary: styles.getPropertyValue('--text-primary'),
     dataTheme: root.getAttribute('data-theme')
   });
   ```
   Should return actual color values, not empty strings.

## Full Verification (30 minutes)

### CSS Variables Verification

1. **Check all theme tokens are applied**
   ```javascript
   const root = document.documentElement;
   const styles = getComputedStyle(root);
   const tokens = [
     'bg-primary', 'bg-secondary', 'bg-tertiary',
     'text-primary', 'text-secondary', 'text-muted',
     'border-default', 'accent-primary',
     'error', 'error-bg', 'warning', 'warning-bg',
     'success', 'success-bg'
   ];
   tokens.forEach(token => {
     const value = styles.getPropertyValue(`--${token}`);
     console.log(`--${token}: ${value}`);
   });
   ```

2. **Verify data-theme attribute**
   ```javascript
   document.documentElement.getAttribute('data-theme'); // Should be 'light' or 'dark'
   ```

### Adapter Verification

#### Monaco Editor
1. Open a code editor block
2. Switch themes (Light → Dark → Light)
3. Verify syntax highlighting colors change
4. Console should show Monaco theme updates

**Expected behavior**: Syntax colors should match the app theme immediately.

#### Shiki (Code Blocks in Markdown)
1. Open a markdown file or AI chat with code blocks
2. Switch themes
3. Verify code highlighting updates

**Expected behavior**: Code blocks re-render with new theme colors.

**Console logs**:
```
[Streamdown] Shiki theme changed: github-light
[Streamdown] Shiki theme changed: github-dark-high-contrast
```

#### Mermaid (Diagrams)
1. View a markdown file with Mermaid diagram
2. Switch themes
3. Verify diagram colors update

**Expected behavior**: Mermaid diagram re-renders with new theme.

**Console logs**:
```
[Markdown] Mermaid theme changed: default
[Markdown] Mermaid theme changed: dark
```

#### OverlayScrollbars
1. View any scrollable area
2. Switch themes
3. Verify scrollbar styling updates

**Expected behavior**: Scrollbar theme class changes (`os-theme-light` ↔ `os-theme-dark`).

### Persistence Verification

1. **Set dark theme**
   - Open settings
   - Switch to dark theme
   - Verify `data-theme="dark"` on `<html>`

2. **Restart application**
   - Quit Wave Terminal (Cmd+Q)
   - Relaunch

3. **Verify theme persisted**
   - Check `data-theme` attribute is still "dark"
   - UI should render in dark colors immediately

4. **Check localStorage**
   ```javascript
   localStorage.getItem('wave:theme:mode'); // Should be '"dark"'
   ```

### System Theme Mode

1. **Enable system mode**
   - Open settings → Appearance
   - Select "System" theme mode

2. **Check effective theme**
   ```javascript
   const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
   const dataTheme = document.documentElement.getAttribute('data-theme');
   console.log(`OS prefers: ${isDark ? 'dark' : 'light'}, App theme: ${dataTheme}`);
   ```

3. **Change OS theme preference**
   - macOS: System Settings → Appearance → Light/Dark
   - Verify app theme updates automatically

**Expected behavior**: App theme follows OS preference when in system mode.

### Performance Verification

1. **Measure switch time**
   ```javascript
   const manager = (window as any).__WAVE_THEME__;
   const times = [];
   for (let i = 0; i < 10; i++) {
     const start = performance.now();
     manager.setMode(i % 2 === 0 ? 'dark' : 'light');
     const end = performance.now();
     times.push(end - start);
   }
   const avg = times.reduce((a, b) => a + b, 0) / times.length;
   console.log(`Average: ${avg.toFixed(2)}ms`);
   ```
   **Target**: <50ms average, <100ms max

2. **Check for memory leaks**
   - Open DevTools → Memory tab
   - Take heap snapshot
   - Switch themes 100 times
   - Take another heap snapshot
   - Compare retained size

   **Target**: <5MB increase

3. **Profile theme switch**
   - Open DevTools → Performance tab
   - Start recording
   - Switch themes 5 times
   - Stop recording
   - Check flamegraph for slow operations

   **Target**: No single operation >50ms

## Common Issues

### Issue: Theme manager not initialized

**Symptoms**:
- No console logs from ThemeInitializer
- CSS variables are empty
- Themes don't switch

**Diagnosis**:
```javascript
console.log('ThemeInitializer mounted:', !!document.querySelector('[data-theme-initializer]'));
console.log('Theme manager exists:', !!(window as any).__WAVE_THEME__);
```

**Fix**:
- Verify `ThemeInitializer` is imported in `app.tsx`
- Verify `<ThemeInitializer />` is mounted in `AppInner`
- Check for React errors in console

### Issue: CSS variables are empty

**Symptoms**:
- `getPropertyValue('--bg-primary')` returns `""`
- UI uses fallback colors
- `data-theme` attribute is set correctly

**Diagnosis**:
```javascript
const root = document.documentElement;
console.log('data-theme:', root.getAttribute('data-theme'));
console.log('--bg-primary:', getComputedStyle(root).getPropertyValue('--bg-primary'));
```

**Fix**:
- Check `ThemeApplier.apply()` is called during initialization
- Verify theme definitions in `light-theme.ts` and `dark-theme.ts`
- Check for CSS specificity conflicts

### Issue: Adapters not updating

**Symptoms**:
- Monaco editor stays same color when switching themes
- Shiki/Mermaid don't update
- Scrollbars don't change theme

**Diagnosis**:
```javascript
// Check adapter registration
const manager = (window as any).__WAVE_THEME__;
console.log('Adapters registered:', manager?._adapterRegistry?._adapters?.size);

// Check event dispatch
window.addEventListener('wave:theme:shiki', (e) => {
  console.log('Shiki event received:', e.detail);
});
```

**Fix**:
- Monaco: Verify `window.monaco.editor.setTheme` is called
- Shiki: Check event listeners in `streamdown.tsx`
- Mermaid: Check event listeners in `markdown.tsx` and `streamdown.tsx`
- OverlayScrollbars: Verify MutationObserver is running

### Issue: Theme doesn't persist

**Symptoms**:
- App always starts in light theme
- Selected theme not remembered after restart

**Diagnosis**:
```javascript
console.log('Stored theme:', localStorage.getItem('wave:theme:mode'));
```

**Fix**:
- Verify Jotai `atomWithStorage` is working
- Check localStorage is not disabled in Electron
- Verify `JotaiThemeState` is correctly reading from storage

### Issue: System mode not working

**Symptoms**:
- System mode doesn't follow OS preference
- Theme doesn't update when OS theme changes

**Diagnosis**:
```javascript
const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
const effectiveTheme = document.documentElement.getAttribute('data-theme');
console.log(`OS dark mode: ${isDark}, App theme: ${effectiveTheme}`);
```

**Fix**:
- Verify `effectiveThemeIdAtom` is computing correctly
- Check `matchMedia` listener is attached
- Test on different platforms (macOS, Linux, Windows)

### Issue: Performance degradation

**Symptoms**:
- Theme switching feels sluggish
- UI freezes during switch
- Memory usage grows over time

**Diagnosis**:
- Run performance tests: `npm run test -- theme-switch-performance`
- Profile in DevTools Performance tab
- Check memory snapshots

**Fix**:
- Batch CSS variable updates
- Debounce adapter apply calls
- Verify cleanup in destroy methods
- Check for event listener leaks

## Automated Tests

### Unit Tests
```bash
# All theme tests
npm run test -- theme

# Specific adapter
npm run test -- shiki-theme-adapter
npm run test -- mermaid-theme-adapter
npm run test -- overlay-scrollbars-theme-adapter

# Integration
npm run test -- theme-persistence
npm run test -- system-theme

# Performance
npm run test -- theme-switch-performance
```

### E2E Tests
```bash
# All E2E theme tests
npx playwright test theme

# Specific suites
npx playwright test theme-verification-ai
npx playwright test theme-visual-regression
npx playwright test theme-select-electron
```

### Visual Regression
```bash
# Run with comparison
npx playwright test theme-visual-regression

# Update baselines
npx playwright test theme-visual-regression --update-snapshots

# Generate HTML report
npx playwright show-report
```

## Manual Visual Checklist

### Light Theme
- [ ] Workspace background is light gray
- [ ] Text is dark gray/black
- [ ] Tab bar has light background
- [ ] Borders are subtle gray
- [ ] Buttons have proper contrast
- [ ] Modals have light background
- [ ] Terminal text is readable
- [ ] Code syntax highlighting is light theme
- [ ] Mermaid diagrams use light colors
- [ ] Scrollbars use light theme

### Dark Theme
- [ ] Workspace background is dark gray
- [ ] Text is light gray/white
- [ ] Tab bar has dark background
- [ ] Borders are visible but not harsh
- [ ] Buttons have proper contrast
- [ ] Modals have dark background
- [ ] Terminal text is readable
- [ ] Code syntax highlighting is dark theme
- [ ] Mermaid diagrams use dark colors
- [ ] Scrollbars use dark theme

### System Theme
- [ ] Follows OS preference on startup
- [ ] Updates when OS theme changes
- [ ] Transitions smoothly

## Screenshot Documentation

### Capture Screenshots
```bash
# Using AI Control API in DevTools
const api = (window as any).api;
const result = await api.aiControl({
  command: 'screenshot',
  context: 'theme_light_workspace'
});
console.log('Screenshot saved:', result.screenshotPath);
```

### Screenshot Location
Screenshots are saved in: `~/.wave/screenshots/`

Format: `YYYY-MM-DDTHH-mm-ss_[context].png`

### Screenshot Comparison
```bash
# List recent screenshots
ls -lt ~/.wave/screenshots/ | head -20

# Compare visually
open ~/.wave/screenshots/2026-03-06T*theme*.png
```

## CI Integration

### GitHub Actions Workflow
```yaml
name: Theme Tests

on: [push, pull_request]

jobs:
  theme-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      
      - name: Install dependencies
        run: npm install
      
      - name: Run unit tests
        run: npm run test -- theme
      
      - name: Build app
        run: npm run build:dev
      
      - name: Install Playwright
        run: npx playwright install --with-deps
      
      - name: Run E2E tests
        run: npx playwright test theme
      
      - name: Upload screenshots
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: theme-screenshots
          path: /tmp/waveterm/screenshots/
      
      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: test-results
          path: test-results/
```

## Performance Benchmarks

### Targets
- **Theme switch time**: <50ms (target: <16ms for 60fps)
- **Memory overhead**: <5MB for 100 switches
- **CSS variable updates**: <10ms
- **Adapter apply time**: <5ms per adapter
- **Layout thrashing**: <100 layout operations

### Monitoring
```javascript
// Add to app if performance issues suspected
const perfObserver = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.duration > 50) {
      console.warn(`Slow operation: ${entry.name} took ${entry.duration.toFixed(2)}ms`);
    }
  }
});
perfObserver.observe({ entryTypes: ['measure'] });

// Wrap theme switch
performance.mark('theme-switch-start');
manager.setMode('dark');
performance.mark('theme-switch-end');
performance.measure('theme-switch', 'theme-switch-start', 'theme-switch-end');
```

## Troubleshooting Guide

### Debug Mode

Enable verbose theme logging:
```javascript
// In browser console
localStorage.setItem('debug', 'wave:theme:*');
location.reload();
```

### Check Adapter Registration
```javascript
const manager = (window as any).__WAVE_THEME__;
console.log('Registered adapters:', {
  count: manager._adapterRegistry._adapters.size,
  names: Array.from(manager._adapterRegistry._adapters.keys())
});
```

### Inspect Theme State
```javascript
const manager = (window as any).__WAVE_THEME__;
console.log({
  mode: manager.getMode(),
  effectiveThemeId: manager.getCurrentThemeId(),
  systemPreference: window.matchMedia('(prefers-color-scheme: dark)').matches
});
```

### Force Theme Reset
```javascript
// Clear stored theme
localStorage.removeItem('wave:theme:mode');
location.reload();
```

## Known Issues

### Docusaurus Build Warnings
**Status**: Acceptable (documented in AGENTS.md)
**Scope**: Docs workspace only, not in production
**Reason**: Transitive dependencies from Docusaurus
**Tracking**: Awaiting Docusaurus v4

### Initial Theme Flash
**Symptom**: Brief flash of wrong theme on startup
**Cause**: CSS variables applied after first render
**Mitigation**: Inline critical theme variables in HTML head
**Priority**: Low (cosmetic only)

## References

- **Theme Architecture**: `frontend/app/theme/README.md`
- **Adapter Pattern**: `frontend/app/theme/adapters/theme-adapter-base.ts`
- **Constants**: `frontend/app/theme/constants.ts`
- **AI Control API**: `AI_CONTROL_API.md`
- **Agent Guidelines**: `AGENTS.md` (see `<theme>` section)
- **Code Quality**: `AGENTS.md` (see `<code_quality>` section)
