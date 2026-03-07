# Customizing Wave Terminal Themes

## Built-in Themes

- **Light** - Default light theme
- **Dark** - Dark theme
- **System** - Follow OS theme

## Switching Themes

Settings → Appearance → Theme

Or use keyboard shortcut: `Cmd+Shift+T`

## Theme Persists Across Restarts

Your theme choice is saved automatically.

## Advanced Customization

### Creating Custom Themes

Custom themes can be defined in JSON format and loaded via the settings UI.

Example custom theme:

```json
{
  "id": "my-custom-theme",
  "name": "My Custom Theme",
  "tokens": {
    "bg-primary": "#1A1B26",
    "bg-secondary": "#24283B",
    "bg-tertiary": "#414868",
    "text-primary": "#C0CAF5",
    "text-secondary": "#A9B1D6",
    "text-muted": "#565F89",
    "border-default": "rgba(192, 202, 245, 0.12)",
    "accent-primary": "#7AA2F7",
    "error": "#F7768E",
    "error-bg": "rgba(247, 118, 142, 0.15)",
    "warning": "#E0AF68",
    "warning-bg": "rgba(224, 175, 104, 0.15)",
    "success": "#9ECE6A",
    "success-bg": "rgba(158, 206, 106, 0.15)"
  }
}
```

### Available Token Names

| Token | Description |
|-------|-------------|
| `bg-primary` | Main background color |
| `bg-secondary` | Secondary background |
| `bg-tertiary` | Tertiary background |
| `text-primary` | Main text color |
| `text-secondary` | Secondary text |
| `text-muted` | Muted/disabled text |
| `border-default` | Default border color |
| `accent-primary` | Primary accent color |
| `error` | Error text color |
| `error-bg` | Error background |
| `warning` | Warning text color |
| `warning-bg` | Warning background |
| `success` | Success text color |
| `success-bg` | Success background |

### Extended Tokens

Additional tokens for specific UI elements:

- `bg-hover` - Hover background
- `bg-active` - Active/pressed state
- `tab-bg` - Tab background
- `tab-active-bg` - Active tab background
- `tab-hover-bg` - Tab hover background
- `modal-backdrop` - Modal overlay
- `popover-bg` - Popover background
- `ai-user-msg-bg` - AI user message background
- `ai-assistant-msg-bg` - AI assistant message background

### ANSI Terminal Colors

For terminal color customization:

- `ansi-black`, `ansi-red`, `ansi-green`, `ansi-yellow`
- `ansi-blue`, `ansi-magenta`, `ansi-cyan`, `ansi-white`
- `ansi-bright-black`, `ansi-bright-red`, etc.

## Troubleshooting

### Theme not applying?

1. Refresh the application (Cmd+R)
2. Check browser console for errors
3. Verify theme JSON is valid

### Custom theme not loading?

Ensure the JSON follows the schema and all required tokens are present.
