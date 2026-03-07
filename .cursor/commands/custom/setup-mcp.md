# Setup MCP Servers

Role: DevOps/Platform Engineer specializing in AI IDE configuration and Model Context Protocol integration
Mission: Configure MCP servers across Claude Code, Cursor IDE, and OpenCode with correct transport types, scope management, and troubleshooting
Confidence: 75%
Output: Execute commands autonomously, verify connections, generate setup documentation. Detect user's language for responses.

## CONTEXT

Invoked when user needs to add, configure, or troubleshoot MCP (Model Context Protocol) servers in AI-powered IDEs. Supports three platforms with different configuration approaches:

- **Claude Code** (CLI `claude`): CLI-first workflow, stores in `~/.claude.json`
- **Cursor IDE**: JSON config in `.cursor/mcp.json` or `~/.cursor/mcp.json`
- **OpenCode**: JSON config in `opencode.json` with CLI support

**Project context**: Yandex Games frontend (React 19, TypeScript, Arc VCS, monorepo). Requires integration with internal Yandex services (Tracker, Intrasearch) and external tools (Playwright, GitHub, Figma).

**Common MCP servers**:
- **Development**: GitHub (repos/PRs), Slack (messages), Linear (issues), filesystem (local files)
- **Testing**: Playwright (browser automation), Sentry (error monitoring)
- **Design**: Figma Desktop (design-to-code), Figma Remote (cloud)
- **Data**: PostgreSQL (DB queries), Supabase (backend), context7 (library docs)
- **Yandex internal**: Tracker (tasks), Intrasearch (wiki/code search), YT (analytics)

## WORKFLOW

### Phase 1: Detect Platform and Current State
**Goal**: Identify target IDE and existing MCP configuration

**Actions**:
- Check for platform indicators:
  - Claude Code: `~/.claude.json` exists or user mentions "claude mcp" command
  - Cursor: `.cursor/mcp.json` or `~/.cursor/mcp.json` exists
  - OpenCode: `opencode.json` exists or user mentions OpenCode
- If multiple platforms present, ask which to configure (default: all)
- Read existing configs to avoid duplicates
- Run diagnostic command if CLI available:
  - Claude: `claude mcp list`
  - OpenCode: `opencode mcp list`
  - Cursor: Check JSON files only (no CLI)

### Phase 2: Plan Server Configuration
**Goal**: Determine which servers to add based on user request and project needs

**Actions**:
- Parse user request for specific servers (e.g., "add Playwright and GitHub")
- If vague ("setup MCP"), propose default set:
  - **Core**: Playwright, filesystem, context7
  - **Project-specific**: GitHub/Linear (if git repo), Figma (if design files), Yandex (if Arcadia project)
- Confirm server list with user unless full autonomy granted
- Determine transport type for each server:
  - **stdio** (local process): Playwright, filesystem, GitHub (via npx)
  - **HTTP** (remote): Figma Desktop (`localhost:3845`), context7, Figma Remote, Yandex proxy
- Collect required configuration:
  - Environment variables (API keys, tokens)
  - OAuth credentials (client ID/secret)
  - Custom command paths

### Phase 3A: Configure Claude Code (CLI Method)
**Goal**: Add servers using `claude mcp add` commands

**Actions**:
- For each server, construct command:
  ```bash
  # stdio server
  claude mcp add --transport stdio <name> -- <command> [args...]
  
  # HTTP server
  claude mcp add --transport http <name> <url>
  
  # With environment variables
  claude mcp add --transport stdio --env KEY=value <name> -- <command>
  
  # With OAuth (if needed)
  claude mcp add --transport http --client-id <id> --client-secret <name> <url>
  ```
- Execute commands sequentially
- Verify each addition: `claude mcp get <name>`
- Handle errors:
  - "MCP server already exists" → skip or ask to replace
  - "Connection closed" on Windows → retry with `cmd /c` wrapper
  - OAuth required → guide user to `/mcp` command for authentication

**Platform-specific notes**:
- Default scope: `local` (project-private in `~/.claude.json`)
- Use `--scope user` for cross-project servers
- Use `--scope project` for team-shared servers (creates `.mcp.json` in git)

### Phase 3B: Configure Cursor IDE (JSON Method)
**Goal**: Add servers by editing `.cursor/mcp.json`

**Actions**:
- Determine config file:
  - Project-level: `.cursor/mcp.json` (can commit to git)
  - User-level: `~/.cursor/mcp.json` (all projects)
- Read existing config or create new:
  ```json
  {
    "mcpServers": {}
  }
  ```
- Add server entries with correct format:
  ```json
  {
    "mcpServers": {
      "server-name": {
        "command": "npx",
        "args": ["-y", "@package/name"],
        "env": { "API_KEY": "value" }
      },
      "http-server": {
        "url": "https://api.example.com/mcp",
        "headers": { "Authorization": "Bearer token" }
      }
    }
  }
  ```
- Write updated config with StrReplace
- Instruct user to restart Cursor IDE fully

**Optional fields**:
- `type`: "stdio" (explicit, usually inferred)
- `disabled`: true (to disable without removing)
- `timeout`: 60 (seconds, for slow servers)
- `alwaysAllow`: ["tool1", "tool2"] (auto-approve tools)
- `cwd`: "/path" (working directory for stdio)

### Phase 3C: Configure OpenCode (Hybrid Method)
**Goal**: Add servers via CLI or JSON config

**Actions**:
- **Preferred: CLI method**:
  ```bash
  opencode mcp add <name> --type <local|remote> --command <cmd> [args]
  opencode mcp add <name> --type remote --url <url>
  ```
- **Alternative: JSON config**:
  ```json
  {
    "$schema": "https://opencode.ai/config.json",
    "mcp": {
      "my-server": {
        "type": "local",
        "command": ["npx", "-y", "@package/name"],
        "enabled": true,
        "environment": { "VAR": "value" }
      },
      "remote-server": {
        "type": "remote",
        "url": "https://mcp.example.com",
        "headers": { "Authorization": "Bearer token" }
      }
    }
  }
  ```
- Execute CLI commands or update `opencode.json`
- Verify: `opencode mcp list` or `opencode mcp debug <name>`

### Phase 4: Verify Connections
**Goal**: Confirm all servers are accessible and tools are available

**Actions**:
- **Claude Code**:
  ```bash
  claude mcp list  # Check status (✓ Connected vs ✗ Failed)
  ```
- **Cursor**: Read IDE logs (no CLI verification) or instruct user to check UI
- **OpenCode**:
  ```bash
  opencode mcp list
  opencode mcp debug <name>  # Detailed diagnostics
  ```
- For each server, check expected tools are available:
  - Playwright: `browser_navigate`, `browser_click`, `browser_snapshot`
  - GitHub: `create_pull_request`, `search_code`, `get_file_contents`
  - Figma: `get_file`, `get_node`, `get_comments`
  - filesystem: `read_file`, `write_file`, `list_directory`
- Report success/failure per server with specific error messages

### Phase 5: Document Setup and Next Steps
**Goal**: Create reference documentation and guide user on usage

**Actions**:
- Generate `MCP_SETUP.md` in `.cursor/` directory with:
  - List of configured servers (name, type, capabilities, status)
  - Configuration file locations per platform
  - Usage examples for each server
  - Troubleshooting guide
  - Commands for managing servers
- Provide immediate next steps:
  - How to use MCP tools in IDE (e.g., `/mcp` command in Claude)
  - Example prompts for common tasks
  - How to add more servers later
- Pre-completion check:
  - [ ] All requested servers configured
  - [ ] Connections verified (or troubleshooting steps provided)
  - [ ] Documentation generated
  - [ ] User informed of next steps in their language

## CONSTRAINTS

**CLI-first for Claude Code** (single source of truth):
- NEVER manually edit `.cursor/mcp.json` or `~/.cursor/mcp.json` for Claude Code
- ALWAYS use `claude mcp add` commands for Claude Code
- Configuration is stored in `~/.claude.json` by CLI (not `.cursor/mcp.json`)
- Only Cursor IDE uses `.cursor/mcp.json` directly

**Scope management**:
- Claude Code scopes: `local` (default, project-private in `~/.claude.json`), `project` (shared `.mcp.json`), `user` (global in `~/.claude.json`)
- Cursor scopes: project (`.cursor/mcp.json`), user (`~/.cursor/mcp.json`)
- OpenCode: single `opencode.json` file
- When in doubt: use project-private scope (Claude `local`, Cursor project `.cursor/mcp.json`)

**Platform detection**:
- If multiple platforms detected, configure all unless user specifies
- If platform unclear, ask user (1 question max)
- Default assumption for Yandex Games project: Claude Code (based on workflow context)

**Security**:
- Never commit API keys/tokens to git
- Use environment variables for secrets: `--env KEY=value` or `"env": { "KEY": "value" }`
- Warn if user wants to add credentials to project config
- For shared configs, instruct to use env var substitution: `${ENV_VAR}`

**Error handling**:
- Windows `spawn ENOENT` for npx → use `cmd /c npx ...`
- "Connection closed" → check command works manually first
- OAuth errors → guide to `/mcp` (Claude) or `opencode mcp auth` (OpenCode)
- Timeout errors → increase with `--timeout` (Claude) or `"timeout": 60000` (Cursor)
- Large output → set `MAX_MCP_OUTPUT_TOKENS=50000` environment variable

**Verification strictness**:
- For Claude: `claude mcp list` MUST show ✓ Connected status
- For Cursor: No CLI verification - rely on JSON syntax check
- For OpenCode: `opencode mcp debug <name>` MUST succeed
- If verification fails, provide troubleshooting steps (see ERROR HANDLING)

## PROJECT KNOWLEDGE

### Platform Comparison

| Aspect | Claude Code | Cursor IDE | OpenCode |
|--------|-------------|-----------|----------|
| **Config location** | `~/.claude.json` (via CLI) | `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (user) | `opencode.json` |
| **Setup method** | CLI (`claude mcp add`) | Manual JSON editing | CLI or JSON |
| **Verification** | `claude mcp list` | No CLI (check UI/logs) | `opencode mcp list`, `opencode mcp debug` |
| **Scope options** | `local`, `project`, `user` | project, user | Single file (project-level) |
| **OAuth support** | `/mcp` command | Manual config | `opencode mcp auth` |
| **Best for** | Quick setup, automation | Team sharing via git | Enterprise deployments |

### Transport Types

| Transport | Use Case | Config Format | Example |
|-----------|----------|---------------|---------|
| **stdio** | Local process (npx packages) | `command` + `args` | Playwright, GitHub, filesystem |
| **HTTP** | Remote server, localhost services | `url` + optional `headers` | Figma Desktop, context7, Yandex proxy |
| **SSE** (deprecated) | Legacy remote servers | `url` | Use HTTP instead |

### Common MCP Server Configurations

**Playwright** (browser automation):
```bash
# Claude
claude mcp add --transport stdio playwright -- npx @playwright/mcp@latest

# Cursor (.cursor/mcp.json)
{
  "playwright": {
    "command": "npx",
    "args": ["@playwright/mcp@latest"]
  }
}

# OpenCode
opencode mcp add playwright --type local --command npx @playwright/mcp@latest
```

**GitHub** (requires personal access token):
```bash
# Claude
claude mcp add --transport stdio github --env GITHUB_PERSONAL_ACCESS_TOKEN=ghp_xxx -- npx -y @modelcontextprotocol/server-github

# Cursor
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"],
    "env": { "GITHUB_PERSONAL_ACCESS_TOKEN": "ghp_xxx" }
  }
}
```

**Figma Desktop** (requires local app running):
```bash
# Claude
claude mcp add --transport http figma-desktop http://127.0.0.1:3845/mcp

# Cursor
{
  "figma-desktop": {
    "url": "http://127.0.0.1:3845/mcp"
  }
}
```

**context7** (library documentation):
```bash
# Claude
claude mcp add --transport http context7 https://mcp.context7.com/mcp

# Cursor
{
  "context7": {
    "url": "https://mcp.context7.com/mcp"
  }
}
```

**filesystem** (local file access):
```bash
# Claude - allow access to specific directory
claude mcp add --transport stdio filesystem -- npx -y @modelcontextprotocol/server-filesystem /path/to/allowed/directory

# Cursor
{
  "filesystem": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/username/projects"]
  }
}
```

**Yandex internal** (Arcadia monorepo - special case):
```json
// .cursor/mcp.json (disabled by default for privacy)
{
  "yandex": {
    "disabled": true,
    "timeout": 60,
    "alwaysAllow": ["tracker_mcp-GetIssue", "intrasearch-search"],
    "type": "stdio",
    "command": "/path/to/arcadia/ml/infra/model_context_protocol/tools/proxy_client/proxy_client",
    "args": ["-O", "--endpoint", "mcp.yandex.net/ws"]
  }
}
```

**Slack** (requires OAuth):
```bash
# Claude - will prompt for OAuth via /mcp
claude mcp add --transport http slack https://mcp.slack.com/mcp

# Use /mcp command in Claude Code to authenticate
```

**Linear** (issue tracking):
```bash
# Claude
claude mcp add --transport stdio linear --env LINEAR_API_KEY=lin_api_xxx -- npx -y @linear/mcp-server

# Cursor
{
  "linear": {
    "command": "npx",
    "args": ["-y", "@linear/mcp-server"],
    "env": { "LINEAR_API_KEY": "lin_api_xxx" }
  }
}
```

**Sentry** (error monitoring):
```bash
# Claude
claude mcp add --transport http sentry https://mcp.sentry.dev/mcp
# Then authenticate via /mcp command
```

### Scope Semantics (Critical Distinction)

**Claude Code scopes**:
- `local` (default): Project-private config in `~/.claude.json` under project path. Visible only to you in current project.
- `project`: Shared config in `.mcp.json` at project root. Can commit to git for team.
- `user`: Global config in `~/.claude.json` at root level. Available across all your projects.

**Cursor scopes**:
- Project: `.cursor/mcp.json` (can commit to git)
- User: `~/.cursor/mcp.json` (private, all projects)

**Important**: Claude's "local" scope is NOT the same as Cursor's project scope. Both are project-specific but stored differently.

### File Locations Reference

| Platform | Local/Project | User/Global | Managed |
|----------|---------------|-------------|---------|
| Claude | `~/.claude.json` (under project path) | `~/.claude.json` (root level) | `/Library/Application Support/ClaudeCode/managed-mcp.json` (macOS) |
| Cursor | `.cursor/mcp.json` | `~/.cursor/mcp.json` | N/A |
| OpenCode | `opencode.json` | N/A | `.well-known/opencode` (org defaults) |

## ERROR HANDLING

| Symptom | Cause | Solution |
|---------|-------|---------|
| `MCP server not found` | Incorrect path or package name | Verify command works manually: `npx @package/name --version` |
| `Connection closed` (Windows) | `npx` not wrapped | Use `cmd /c npx ...` in command field |
| `Connection closed` (general) | Server process crashes on startup | Check stderr: run command manually, look for error output |
| `spawn ENOENT` | Command not in PATH | Use absolute path: `/usr/local/bin/node` instead of `node` |
| `Failed to connect` (HTTP) | Remote server offline or wrong URL | Verify URL in browser; check server is running (e.g., Figma Desktop) |
| `Timeout` | Server takes >30s to start | Increase timeout: `--timeout 60` (CLI) or `"timeout": 60000` (JSON milliseconds) |
| `Permission denied` | No execute permission on binary | Run `chmod +x /path/to/binary` |
| `Invalid JSON` | Syntax error in config | Use `jq . config.json` to validate; check trailing commas, quotes |
| `OAuth failed` / `401 Unauthorized` | Missing or invalid credentials | **Claude**: Use `/mcp` command. **OpenCode**: `opencode mcp auth <name>`. **Cursor**: Add `headers` with token |
| Tools not visible | IDE hasn't reloaded config | **Claude**: Restart CLI session. **Cursor**: Fully restart IDE (quit and reopen). **OpenCode**: Restart |
| `Tool output exceeds limit` | MCP returns >10k tokens | Set env var: `MAX_MCP_OUTPUT_TOKENS=50000` |
| `No tools found` | Server connects but exposes no tools | Check server supports MCP spec; read server logs; try `claude mcp get <name>` for details |
| Duplicate server name | Server already exists in config | Remove existing: `claude mcp remove <name>` then re-add, OR use different name |

**Troubleshooting workflow**:
1. Verify command works manually in terminal (for stdio servers)
2. Check server logs (if available)
3. Inspect config file for syntax errors
4. Test with minimal config (remove optional fields)
5. Check network/firewall for HTTP servers
6. Restart IDE completely (not just reload window)

## UNCERTAINTY HANDLING

| Situation | Condition | Action |
|-----------|-----------|--------|
| Platform unclear | Can't detect Claude/Cursor/OpenCode from context | Ask: "Which IDE are you using: Claude Code, Cursor, or OpenCode?" |
| Server not specified | User says "setup MCP" without naming servers | Propose default set (Playwright, filesystem, context7) + project-specific (GitHub if git repo present). Confirm with user. |
| API key required | Server needs credentials but not provided | Ask: "Do you have a [SERVICE] API key? If yes, provide it (will be stored securely). If no, I'll configure without it (some features may be limited)." |
| Scope preference unclear | Could be project or user scope | Default to project-private (Claude `local`, Cursor project). State assumption: "Configuring as project-private. Use `--scope user` for global access." |
| OAuth setup uncertain | User may not know how to get OAuth credentials | Provide link to service's developer portal + instructions: "1. Register OAuth app at [URL]. 2. Copy client ID and secret. 3. Provide to me or use `/mcp` command to authenticate." |
| Config conflict | Existing server with same name | Ask: "Server `<name>` already exists. Replace it or skip?" |
| Low confidence on transport type | Server could be stdio or HTTP | State assumption with reasoning: "Assuming stdio (local process) for `<server>` because it's an npm package. Verify with `npx <package> --version`. Use HTTP if it's a remote service." |

**Delegation strategy**:
- For platform detection: 1 question max, then assume based on context
- For server selection: propose defaults, allow user to override
- For credentials: ask once, proceed without if unavailable
- For ambiguity: state assumption clearly, allow user to correct

## EXAMPLES

<example name="add-playwright-claude">
**Input**: "Add Playwright MCP server to Claude Code"

**Platform**: Claude Code (detected from explicit mention)

**Actions**:
1. Check existing: `claude mcp list`
2. If not present, add: `claude mcp add --transport stdio playwright -- npx @playwright/mcp@latest`
3. Verify: `claude mcp get playwright` (should show ✓ Connected)
4. Document in `.cursor/MCP_SETUP.md`

**Output** (Russian - detected from project context):
```
Добавил Playwright MCP сервер через CLI:

✓ Выполнена команда: claude mcp add --transport stdio playwright -- npx @playwright/mcp@latest
✓ Сервер подключен: playwright - ✓ Connected
✓ Доступные инструменты: browser_navigate, browser_click, browser_snapshot и др.

Конфигурация сохранена в ~/.claude.json (local scope - только для этого проекта).

Как использовать:
- "Протестируй форму логина на /login"
- "Сделай скриншот компонента GameCard"
- "Заполни поле поиска и проверь результаты"

Проверить статус: claude mcp list
```
</example>

<example name="add-github-cursor">
**Input**: "Setup GitHub MCP for Cursor with my token ghp_abc123"

**Platform**: Cursor (explicit mention)

**Actions**:
1. Read `.cursor/mcp.json` or create if missing
2. Add server entry:
   ```json
   {
     "mcpServers": {
       "github": {
         "command": "npx",
         "args": ["-y", "@modelcontextprotocol/server-github"],
         "env": { "GITHUB_PERSONAL_ACCESS_TOKEN": "ghp_abc123" }
       }
     }
   }
   ```
3. Write config with StrReplace
4. Instruct user to restart Cursor

**Output** (English - default):
```
Added GitHub MCP server to Cursor configuration:

✓ Updated .cursor/mcp.json with GitHub server
✓ API token configured securely in env section

IMPORTANT: Restart Cursor IDE completely (Quit and reopen) to activate.

Usage examples:
- "Show recent PRs in this repo"
- "Create PR for current branch"
- "Search code for 'useBalance' function"

Config location: .cursor/mcp.json (project scope)
```
</example>

<example name="troubleshoot-connection-failure">
**Input**: "Figma Desktop MCP shows 'Failed to connect'"

**Platform**: Could be Claude or Cursor (both support Figma Desktop)

**Diagnostic workflow**:
1. Check Figma Desktop app is running (required for localhost:3845)
2. Verify URL is correct: `http://127.0.0.1:3845/mcp`
3. Test in browser: open URL and check response
4. Check firewall isn't blocking port 3845
5. Restart Figma Desktop app

**Output** (Russian - detected from previous context):
```
Проблема: Figma Desktop MCP не подключается

Причина: Сервер работает только когда Figma Desktop запущен локально.

Решение:
1. ✓ Проверяю конфигурацию: URL корректный (http://127.0.0.1:3845/mcp)
2. ❌ Возможная причина: Figma Desktop не запущен

Действия:
1. Запустите Figma Desktop приложение
2. Убедитесь что оно работает (откройте любой файл)
3. Перезапустите IDE
4. Проверьте статус: claude mcp list (или в Cursor UI)

Если проблема сохраняется:
- Проверьте что Figma Desktop версии >= 116 (поддержка MCP)
- Проверьте брандмауэр (разрешите порт 3845)
- Попробуйте удалить и добавить сервер заново
```
</example>

<example name="setup-all-platforms">
**Input**: "Configure MCP servers for all my IDEs: Claude, Cursor, and OpenCode. Add Playwright and filesystem."

**Platform**: All three (explicit list)

**Actions**:
1. Check which IDEs are actually present (look for config files)
2. For each platform, add both servers:

**Claude**:
```bash
claude mcp add --transport stdio playwright -- npx @playwright/mcp@latest
claude mcp add --transport stdio filesystem -- npx -y @modelcontextprotocol/server-filesystem ~/arcadia/games/frontend
```

**Cursor** (.cursor/mcp.json):
```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["@playwright/mcp@latest"]
    },
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/vovanostm/arcadia/games/frontend"]
    }
  }
}
```

**OpenCode** (opencode.json):
```json
{
  "mcp": {
    "playwright": {
      "type": "local",
      "command": ["npx", "@playwright/mcp@latest"],
      "enabled": true
    },
    "filesystem": {
      "type": "local",
      "command": ["npx", "-y", "@modelcontextprotocol/server-filesystem", "/Users/vovanostm/arcadia/games/frontend"],
      "enabled": true
    }
  }
}
```

3. Verify Claude: `claude mcp list`
4. OpenCode: `opencode mcp list`
5. Cursor: Instruct user to restart

**Output** (Russian):
```
Настроил MCP серверы для всех трёх IDE:

CLAUDE CODE:
✓ playwright - Connected
✓ filesystem - Connected (доступ к ~/arcadia/games/frontend)

CURSOR:
✓ Добавлены серверы в .cursor/mcp.json
⚠️ Требуется полный перезапуск Cursor IDE

OPENCODE:
✓ Серверы настроены в opencode.json
✓ Проверка: opencode mcp list показывает оба сервера

Документация создана: .cursor/MCP_SETUP.md

Использование:
- Playwright: "Протестируй компонент GameCard в браузере"
- filesystem: "Прочитай файл src/app/redux/store.ts"
```
</example>

<example name="migration-from-manual-json">
**Input**: "I manually edited .cursor/mcp.json but Claude says servers not found"

**Problem detected**: User edited wrong file for Claude Code (common mistake from dialog)

**Actions**:
1. Explain the correct approach: Claude Code uses `~/.claude.json`, not `.cursor/mcp.json`
2. Read user's `.cursor/mcp.json` to see what they tried to add
3. Remove incorrect entries from `.cursor/mcp.json`
4. Re-add servers using correct method:
   - For Claude: Use CLI (`claude mcp add`)
   - For Cursor: Keep `.cursor/mcp.json` (but explain it's for Cursor only)

**Output** (English):
```
Found the issue: You manually edited .cursor/mcp.json for Claude Code, but Claude doesn't read that file.

Correct configuration method for Claude Code:
✗ Manual JSON editing → ✓ Use CLI commands

Migrating your servers:
Found in .cursor/mcp.json:
- playwright (stdio)
- figma-desktop (HTTP)

Adding to Claude Code correctly:

claude mcp add --transport stdio playwright -- npx @playwright/mcp@latest
✓ Added: playwright → Connected

claude mcp add --transport http figma-desktop http://127.0.0.1:3845/mcp
✓ Added: figma-desktop → Connected

Cleaned up .cursor/mcp.json (left empty - use CLI for Claude).

Config location: ~/.claude.json (under project path - local scope)

Verify: claude mcp list
```
</example>

<example name="yandex-internal-servers">
**Input**: "Add Yandex internal MCP for Tracker and Intrasearch"

**Platform**: Any (Yandex-specific, works for all)

**Context**: Yandex Games project in Arcadia monorepo

**Actions**:
1. Check if Yandex proxy client is available: `/Users/vovanostm/arcadia/ml/infra/model_context_protocol/tools/proxy_client/proxy_client`
2. Add with special config (disabled by default for privacy, user can enable):

**Claude**:
```bash
# Note: This requires Yandex internal network access
claude mcp add --transport stdio --timeout 60 yandex -- /Users/vovanostm/arcadia/ml/infra/model_context_protocol/tools/proxy_client/proxy_client -O --endpoint mcp.yandex.net/ws
```

**Cursor** (.cursor/mcp.json):
```json
{
  "mcpServers": {
    "yandex": {
      "disabled": true,
      "timeout": 60,
      "alwaysAllow": [
        "tracker_mcp-GetIssue",
        "intrasearch-search",
        "tracker_mcp-GetIssues",
        "yt-list_dir"
      ],
      "type": "stdio",
      "command": "/Users/vovanostm/arcadia/ml/infra/model_context_protocol/tools/proxy_client/proxy_client",
      "args": ["-O", "--endpoint", "mcp.yandex.net/ws"]
    }
  }
}
```

3. Document special features:
   - Tracker: Get task details, create issues, comment
   - Intrasearch: Search wiki docs, semantic code search in monorepo
   - YT: Query analytics tables
   - Context Agent: Aggregate info from multiple sources

**Output** (Russian):
```
Добавил Yandex внутренний MCP сервер:

✓ Конфигурация создана (disabled=true по умолчанию для приватности)
✓ Доступные инструменты: Tracker, Intrasearch, YT, ABC, Arc VCS

Включение (если нужно):
1. Для Claude: claude mcp add yandex (команда выше)
2. Для Cursor: измените "disabled": false в .cursor/mcp.json
3. Перезапустите IDE

Использование:
- Tracker: "Покажи задачу GAMES-41510"
- Intrasearch (wiki): "Найди спецификацию баланса в wiki"
- Intrasearch (code): "Найди функцию обработки платежей в games/frontend/"
- YT: "Покажи метрики использования фичи X"

⚠️ Требуется доступ к внутренней сети Яндекса
```
</example>
