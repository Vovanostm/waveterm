# Wave Terminal Theme System

## Architecture

Clean architecture with SOLID principles:

- **Types Layer:** Interfaces and type definitions
- **Core Layer:** Business logic (Registry, Applier, Manager)
- **Adapters Layer:** External library integrations
- **State Layer:** State management abstraction

## Adding a New Theme

```typescript
// themes/my-theme.ts
export const myTheme: IThemeDefinition = {
  id: 'my-theme',
  name: 'My Theme',
  tokens: new Map([
    ['bg-primary', '#...'],
    ['text-primary', '#...'],
  ]),
};

// In theme-factory.ts
import { myTheme } from './themes/my-theme';
themeRegistry.register(myTheme);
```

## Adding a Library Adapter

```typescript
// adapters/new-library-adapter.ts
export class NewLibraryAdapter extends ThemeAdapterBase<'newLibrary'> {
  constructor() {
    super('newLibrary');
  }

  protected applyLibraryTheme(themeName: string): void {
    // Integration code
  }
}

// In theme-factory.ts
adapterRegistry.register(new NewLibraryAdapter());

// In constants.ts
export const LIBRARY_THEMES = {
  // ...
  newLibrary: {
    light: 'light-theme-name',
    dark: 'dark-theme-name',
  },
} as const;
```

## Testing

```bash
npm run test:theme              # Unit tests
npm run test:theme:integration  # Integration tests
npm run test:theme:visual       # Visual regression tests
```

## Using the Theme System

```typescript
// In your React component
import { useTheme } from './theme';

function MyComponent() {
  const { mode, effectiveThemeId, setMode } = useTheme();

  return (
    <div>
      <p>Current theme: {effectiveThemeId}</p>
      <button onClick={() => setMode('dark')}>Dark Mode</button>
      <button onClick={() => setMode('light')}>Light Mode</button>
      <button onClick={() => setMode('system')}>System Mode</button>
    </div>
  );
}
```

## Design Patterns Used

1. **Registry Pattern** - Theme and adapter registration
2. **Strategy Pattern** - Pluggable library adapters
3. **Adapter Pattern** - External library integration
4. **Factory Pattern** - Theme creation from JSON
5. **Observer Pattern** - State change notifications
6. **Result Pattern** - Error handling without exceptions

## SOLID Principles

- **Single Responsibility:** Each class has one clear purpose
- **Open/Closed:** Add themes/adapters without modifying existing code
- **Liskov Substitution:** All adapters follow the same interface
- **Interface Segregation:** Small, focused interfaces
- **Dependency Inversion:** Depend on abstractions (IThemeAdapter)
