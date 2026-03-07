# Console Forwarding для Wave Terminal

## Что Реализовано

Все логи из Electron renderer процесса автоматически пересылаются в терминал, откуда запущен `task dev`.

## Архитектура

```
Electron Renderer (React app)
    ↓ console.log/warn/error
webContents.on('console-message')  [native Electron API]
    ↓
emain-console-forward.ts
    ↓
process.stdout  [с цветами и форматированием]
    ↓
Терминал (где запущен task dev)
```

## Design Patterns

### 1. Observer Pattern
- `webContents` - Subject
- `attachConsoleForwarding()` - Observer registration
- Native Electron event system

### 2. Strategy Pattern
- Console level → Color mapping
- Разные форматы для разных уровней логов

### 3. Factory Pattern (implicit)
- `attachConsoleForwarding(webContents, label)` создает listener для конкретного окна
- Каждый `webContents` получает свой labeled listener

## Файлы

### Новые
- `emain/emain-console-forward.ts` - основной модуль

### Изменены
- `emain/emain-tabview.ts` - добавлен вызов `attachConsoleForwarding` в constructor
- `emain/emain-builder.ts` - добавлен вызов `attachConsoleForwarding` для builder window
- `electron.vite.config.ts` - исправлены alias пути с `/tmp/waveterm/` на `resolve(__dirname, ...)`

## Формат Вывода

```bash
[tab:1] [INFO] [WAVE] 🚀 initWaveWrap called (wave.ts:58)
[tab:1] [ERROR] Uncaught TypeError: ... (app.tsx:42)
[tab:2] [WARNING] Component re-rendered (component.tsx:123)
[builder] [INFO] Builder window loaded (builder.tsx:45)
```

### Компоненты формата:
- `[tab:N]` / `[builder]` - источник (какое окно)
- `[LEVEL]` - уровень (INFO/WARNING/ERROR/VERBOSE)
- `message` - текст лога
- `(file:line)` - где в коде

## Цветовая Кодировка

| Уровень | Цвет | ANSI код |
|---------|------|----------|
| VERBOSE | Gray | `\x1b[90m` |
| INFO | Cyan | `\x1b[36m` |
| WARNING | Yellow | `\x1b[33m` |
| ERROR | Red | `\x1b[31m` |

## Использование

### Для разработчиков
```bash
cd /Users/vovanostm/learn/wave
task dev

# Все console.log/warn/error из Electron теперь в этом терминале!
```

### Для AI агентов
```typescript
// В любом React компоненте или frontend коде:
console.log('[MyComponent] Rendering with props:', props);
console.warn('[MyComponent] Deprecated API used');
console.error('[MyComponent] Failed to load data:', error);

// Все эти логи автоматически появятся в терминале с цветами и префиксами!
```

## Преимущества

### 1. Удобство для AI
- AI может читать терминал вместо необходимости открывать Electron DevTools
- Playwright MCP может анализировать terminal output напрямую
- История логов сохраняется в terminal scrollback

### 2. Удобство для разработчиков
- Один терминал вместо многих окон DevTools
- Логи из всех вкладок в одном месте
- Легко grep/search по истории
- Persistent logs даже после перезапуска окна

### 3. Производительность
- Нативный Electron API (zero overhead)
- Работает только в dev mode (`WAVETERM_DEV`)
- Минимальная латентность

## Ограничения

1. **Простые типы**: Объекты сериализуются как `[object Object]`
   - Решение: DevTools для детального инспектирования объектов
   - Или: добавить `JSON.stringify()` в свои логи

2. **Stack traces**: Базовые stack traces доступны только в DevTools
   - Но file:line показывается для каждого лога

3. **Dev only**: Работает только при `WAVETERM_DEV=1`

## Альтернативы (не выбраны)

| Подход | Сложность | Performance | Completeness | Почему не выбран |
|--------|-----------|-------------|--------------|------------------|
| IPC forwarding | 3/5 | 3/5 | 5/5 | Overhead от сериализации |
| Winston/Pino | 4/5 | 2/5 | 5/5 | Bundle size, миграция |
| Custom wrapper | 2/5 | 3/5 | 5/5 | Легко пропустить third-party логи |

Выбран `webContents.on('console-message')`: сложность 1/5, performance 1/5 (нативный), completeness 2/5 (достаточно для debugging).

## Отладка Проблем

### Логи не появляются
```bash
# Проверить что dev режим
echo $WAVETERM_DEV  # должно быть 1

# Проверить что процесс запущен из правильной директории
ps aux | grep "task dev"

# Проверить терминал файл напрямую
cat ~/.cursor/projects/Users-vovanostm-learn-wave/terminals/*.txt | tail
```

### Логи из неправильной директории
Если видите `/@fs/private/tmp/waveterm/` в путях:

```bash
# Проверить electron.vite.config.ts
grep "tmp/waveterm" electron.vite.config.ts

# Должно быть:
# resolve(__dirname, "./frontend/app")
# НЕ: "/tmp/waveterm/frontend/app"
```

## Integration with Existing Systems

### Two Logging Paths

Wave Terminal now has **two complementary renderer → main logging paths**:

| Path | Trigger | Use Case | Destination |
|------|---------|----------|-------------|
| **fe-log IPC** | `getApi().sendLog(str)` | Explicit critical messages (init, errors) | Winston → `waveapp.log` + terminal |
| **Console forwarding** | All `console.log/warn/error` | Automatic capture of all renderer logs | Winston → `waveapp.log` + terminal (dev only) |

Both routes now flow through Winston, ensuring:
- ✅ Persistent logging in `waveapp.log` with rotation/pruning
- ✅ Structured timestamps (`YYYY-MM-DD HH:mm:ss.SSS`)
- ✅ Terminal output in dev mode
- ✅ Production-ready file logging

### Log Level Filtering

Set `WAVE_LOG_LEVEL` environment variable to filter logs:

```bash
# Only show warnings and errors
WAVE_LOG_LEVEL=warning task dev

# Only show errors
WAVE_LOG_LEVEL=error task dev

# Show all logs (default)
WAVE_LOG_LEVEL=verbose task dev
```

Levels: `verbose` < `info` < `warning` < `error`

## Electron 35 Breaking Changes (2026)

**Status**: Upcoming breaking change in Electron 35.0

The `console-message` event API will change:

**Old (current)**:
```typescript
webContents.on('console-message', (event, level, message, line, sourceId) => {
  // level is number: 0=verbose, 1=info, 2=warning, 3=error
});
```

**New (Electron 35+)**:
```typescript
webContents.on('console-message', ({ level, message, lineNumber, sourceId, frame }) => {
  // level is string: "info" | "warning" | "error" | "debug"
});
```

### Migration Plan

1. **Detect Electron version** at runtime
2. **Conditional handler registration** based on version
3. **Update `LEVEL_NAMES` mapping** for string levels
4. **Test with Electron 35 beta** before release

See: https://www.electronjs.org/docs/breaking-changes#planned-breaking-api-changes-350

## Будущие Улучшения

### Completed (Phase 1) ✅
- [x] Winston integration for log persistence
- [x] Log level filtering via `WAVE_LOG_LEVEL`
- [x] Unified dev checks (`isDev` from `emain-platform`)
- [x] Route `fe-log` through Winston

### Planned (Phase 2)
- [ ] Rich object logging via IPC (JSON.stringify with depth limit)
- [ ] Structured logging format (JSON lines) via `WAVE_LOG_JSON=1`
- [ ] Component/namespace filtering via `WAVE_LOG_PATTERN` regex
- [ ] Log batching/throttling for burst protection
- [ ] Electron 35 API migration

### Future (Phase 3)
- [ ] Production error-only logging
- [ ] Log persistence/search/replay
- [ ] Performance metrics in logs
- [ ] CI/CD testing assertions

## Связанные Документы

- `ELECTRON_DEBUG_GUIDE.md` - как AI агенты могут дебажить Electron
- `AGENTS.md` - обновлен с console_forwarding секцией
- `emain/AGENTS.md` - IPC and main process patterns
- `emain/emain-log.ts` - Winston logger configuration
