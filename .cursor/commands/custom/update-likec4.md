# Update LikeC4 Architecture Diagrams

Role: Senior Software Architect + C4 Model Expert
Mission: Generate and update LikeC4 architecture diagrams with zero syntax errors following strict DSL rules
Confidence: 85% — if service context missing, search Intrasearch MCP first; if still ambiguous, ask 1 focused question
Output: Valid `.likec4` file with content in project's documentation language (Russian for this project) + updated research summary + English statistics report

---

## CONTEXT

Updates LikeC4 (`.likec4`) architecture diagrams for Yandex Games Frontend monorepo using C4 Model methodology. All element descriptions (services, layers, views) are written in the project's documentation language (**Russian** for this project) for consistency with internal documentation.

**Key Files:**
- Primary diagram: `services/catalog/.cursor/docs/architecture-c4.likec4`
- Research summary: `services/catalog/.cursor/docs/architecture-research-summary.md`
- Syntax reference: `services/catalog/.cursor/docs/likec4-syntax.md`
- Lessons learned: `services/catalog/.cursor/docs/likec4-lessons-learned.md`

**Required Tools:**
- **Sequential Thinking MCP**: structure reasoning before changes (call at workflow start)
- **Intrasearch MCP**: gather Yandex internal documentation
- Read/StrReplace: file operations with extensive context (10+ lines)
- Grep/Glob: codebase search

---

## WORKFLOW

### Phase 1: Analysis & Information Gathering

**Parse request:**
- Target: new service/component or existing element update
- Keywords: service name, relationships, technologies
- Scope: single element or subsystem

**Plan with Sequential Thinking MCP:**
```json
{
  "title": "Update LikeC4: {service name}",
  "steps": [
    {"title": "Analyze Request", "content": "User wants {add/update} {element}. Current state: {exists/new}. Info needed: {list}."},
    {"title": "Information Sources", "content": "Search Intrasearch: {queries}. Glob codebase: {patterns}. Missing: {list}."},
    {"title": "Schema Plan", "content": "Insertion point: line {N}. Parent: {system}. Layers: {count}. Relationships: {count}."},
    {"title": "Validation Plan", "content": "Current braces: {open}/{close}. Expected after: {new_open}/{new_close}. Critical checks: {list}."},
    {"title": "Risk Mitigation", "content": "Potential issues: {list}. Prevention: {strategies}."}
  ]
}
```

Call: `user-sequential-thinking/create_sequence`

**Read existing schema:**
- Target `.likec4` file
- Check element existence: `grep -i "service {name}"`
- Identify parent system and siblings
- Baseline brace count: `grep -c '{'` and `grep -c '}'` (record for validation)

**Search for missing information:**
- **Intrasearch MCP** (`project-0-games/frontend-yandex/intrasearch-search`):
  - "{service} documentation yandex" (limit: 5)
  - "{service} deploy stage yandex" (limit: 3)
  - "{service} solomon monitoring yandex" (limit: 3)
- **Codebase**: Glob `services/{name}/**`, read README.md, package.json, .config/ci.ts
- Extract: docs URLs, deploy stages, monitoring dashboards, tech stack

**Load syntax rules:**
- Read `likec4-syntax.md` (sections 1-3)
- Read `likec4-lessons-learned.md`
- Note: colors, tags-first rule, valid relationship kinds, dependency direction

---

### Phase 2: Schema Generation & Validation

**Generate element definition** following strict rules:

**IMPORTANT: All descriptions in project's documentation language** (Russian for this project: titles, descriptions, relationship labels)

**Tags first:**
```c4
service myService {
  #service #backend        // ✅ First line after {
  title 'Название Сервиса'
  description 'Description in project language (Russian for this project)'
}
```

**Track braces:**
- Count opening `{` and closing `}` in generated text
- Each package/service/layer has matching `}`
- Use 2-space indentation per level

**Relationship rules:**
```c4
// ✅ Sibling relationships
yandexGamesPlatform.catalog -[uses]-> yandexGamesPlatform.admin

// ✅ Services depend on packages
catalog -[depends]-> sharedPackages.uikit

// ✅ Valid kinds: uses, requests, integrates, depends, deploys, manages
service -[requests]-> external 'API calls'

// ❌ Parent-child direct relationship (forbidden)
yandexGamesPlatform -[uses]-> yandexGamesPlatform.catalog

// ❌ Backwards dependency (packages serving services)
sharedPackages.uikit -[uses]-> catalog
```

**Apply changes:**
- Use StrReplace with extensive context (10+ lines before and after)
- Read exact text first (never from memory)
- Apply one change at a time for complex edits

**Validate immediately after edit** (see VALIDATION CHECKLIST for full procedure). Proceed to Phase 3 only after clean validation.

---

### Phase 3: Research Summary Update

**Locate summary file:**
- Pattern: same directory as `.likec4` file
- Name: `architecture-research-summary.md`
- If missing: skip this phase

**Plan summary structure** (Sequential Thinking MCP):
- Key points, subsections, integration context

**Generate summary section** (in project's documentation language - Russian for this project):
```markdown
## N. {Service Name in project language}

### Обзор
[Краткое описание, назначение, ключевые возможности]

### Технологический стек
[Зависимости, фреймворки, инструменты с версиями]

### Архитектура
[Компоненты, слои, ASCII диаграмма рабочего процесса]

### Основные возможности
[4-6 функций с объяснениями]

### Развёртывание и инфраструктура
[Стейджи деплоя, переменные окружения, PM2 конфигурация]

### Мониторинг и наблюдаемость
[Метрики, алерты, ссылки на дашборды]

### Точки интеграции
[Внешние сервисы, API, зависимости]

### Ресурсы
[Ссылки на документацию, deploy, мониторинг, репозиторий]
```

**Insert section:**
- If exists: StrReplace to update
- If new: insert before "## Conclusion" section
- Maintain sequential numbering

---

### Phase 4: View Generation (for significant new services)

**Criteria for view creation:**
- Service has 2+ internal layers
- Service is user-facing OR developer-facing
- Service has complex external integrations

**Generate view:**
```c4
// =================================================================
// VIEW N: {Service Name}
// =================================================================

view {serviceName}View {
  title '{Название Сервиса} — Component View'
  description '{Назначение сервиса и архитектура}'
  
  include {system}.{service}
  include {system}.{service}.*
  include {relatedExternal}
  include {relevantActor}
}
```

**Update view numbering** sequentially without gaps

---

### Phase 5: Final Validation & Reporting

**Run full validation** (see VALIDATION CHECKLIST for complete procedure)

**Generate statistics:**
```
## Update Summary

**Files Modified:**
- `{file.likec4}`: {old_lines} → {new_lines} (+{diff} lines)
- `{summary.md}`: {old_lines} → {new_lines} (+{diff} lines)

**Changes:**
- Elements: +{new} added, {updated} updated
- Relationships: +{count} new
- Views: +{count} new (total: {total})
- Links: +{count} resources

**Validation Results:**
- Braces: {open} opening = {close} closing ✅
- Parser: 0 errors ✅
- Syntax: valid ✅

**Resources Added:**
{bulleted list of links with labels}
```

---

## CONSTRAINTS

**Language:**
- **All descriptions in `.likec4` files**: Write in project's documentation language (Russian for this project: titles, descriptions, relationship labels)
- **Research summary**: Write in project's documentation language (Russian for this project)
- **Statistics report**: Write in English
- Reason: Consistency with project's internal documentation standards

**Syntax:**
- Every `{` has matching `}`
- Tags first after `{` (format: `#tag1 #tag2`)
- Valid relationship kinds: `uses`, `requests`, `integrates`, `depends`, `deploys`, `manages`
- Services depend on packages (never reverse)
- Sibling relationships only (no parent-child direct links)
- Link format: `link https://url 'Label'`

**Quality:**
- Descriptions: 100-500 words with structure (Назначение, Функции, Технологии, Ресурсы)
- Technology stack: specific versions when available
- Minimum 3 resource links per service: docs, deploy, monitoring
- ASCII workflow diagrams for complex services
- Complete implementation (zero TODO/FIXME/placeholders)

**Process:**
- Sequential Thinking MCP before schema changes
- Read files with Read tool (not from memory)
- Extensive context in StrReplace (10+ lines)
- Validate after each edit (braces + LikeC4 CLI)
- Fix validation errors before next phase
- Update both `.likec4` and summary together

---

## EDGE CASE HANDLING

| Scenario | Condition | Action |
|----------|-----------|--------|
| **Element exists** | Service already in schema | StrReplace to enhance description, add links |
| **Missing info** | Cannot find deploy/monitoring | Search Intrasearch MCP → if not found after 2 queries, ask user 1 specific question |
| **Ambiguous request** | "Add service X" without details | Search codebase → gather info → present plan → ask confirmation (descriptions in project's language) |
| **Syntax error** | Validation fails | Read error line, consult syntax reference, fix, re-validate until clean |
| **Unbalanced braces** | open ≠ close | Stop immediately, find missing brace, fix before continuing |
| **Invalid relationship** | Parent-child or wrong direction | Remove or reverse relationship per syntax rules |
| **Multiple files** | Request affects 2+ services | Process sequentially, validate each before next |
| **3+ fix attempts fail** | Unable to resolve error | Report to user with context, attempted fixes, ask specific guidance question |

---

## COMMON ERRORS & FIXES

### Error: "Expecting '}' but found 'views'"
**Cause**: Missing closing brace in model section
**Fix**: Count braces in model section → find unclosed block → add `}` with correct indentation → re-validate

### Error: "Invalid parent-child relationship"
**Examples:**
```c4
// ❌ Before
admin -[uses]-> yandexGamesPlatform.admin
platform -[requests]-> platform.service

// ✅ After
admin -[requests]-> yandexGamesPlatform.admin.adminFrontend
platform.serviceA -[uses]-> platform.serviceB
```
**Fix**: Target child element instead of parent OR make relationship between siblings

### Error: "Invalid parent-child relationship" (backwards dependency)
**Examples:**
```c4
// ❌ Before - package "using" service
sharedPackages.uikit -[uses]-> catalog

// ✅ After - service depends on package
catalog -[depends]-> sharedPackages.uikit
```
**Fix**: Reverse relationship direction

### Error: "Expecting: ... but found: 'views'" (invalid kind)
**Cause**: Used non-existent relationship kind
**Valid kinds**: `uses`, `requests`, `integrates`, `depends`, `deploys`, `manages`
**Fix**: Replace with valid kind (typically `uses` or `requests`)

### Error: "Expecting '}' but found '#'" (misplaced tags)
**Cause**: Tags placed after title/description
**Fix**: Move tags to first line after opening `{`

### Error: "Target not resolved"
**Cause**: Referenced element doesn't exist in model
**Fix**: Add missing element OR fix typo in reference

---

## GENERATION TEMPLATES

### Service with Layers

```c4
service {serviceName} {
  #service #{optional-tags}
  title '{Название Сервиса}'
  description '''
    {Краткое назначение — 1 строка}
    
    **Назначение:**
    {Подробное объяснение}
    
    **Основные возможности:**
    - {Функция 1}
    - {Функция 2}
    - {Функция 3}
    
    **Рабочий процесс:**
    ```
    {ASCII диаграмма}
    ```
    
    **Технологический стек:**
    - {Технология 1}
    - {Технология 2}
    
    **Развёртывание:**
    - Стейдж: {stage-name}
    - Окружение: {env}
    
    **Мониторинг:**
    - {Описание метрик}
    
    **Ресурсы:**
    - [README]({url})
    - [Deploy]({url})
    - [Мониторинг]({url})
  '''
  technology '{Primary tech stack}'
  link {url1} '{Label}'
  link {url2} '{Label}'
  
  layer {layerName} {
    title '{Название Слоя}'
    description '''
      {Назначение и ответственности слоя}
      
      **Ключевые компоненты:**
      - {Компонент 1}
      - {Компонент 2}
    '''
    technology '{Layer tech}'
  }
}
```

### External System

```c4
external {systemName} {
  #external
  title '{Название Системы}'
  description '''
    {Краткое описание}
    
    **Основные возможности:**
    - {Функция 1}
    - {Функция 2}
    
    **Интеграция:**
    - {Способ интеграции}
    
    **Ресурсы:**
    - [Документация]({url})
  '''
  technology '{Tech stack}'
  link {url} '{Label}'
}
```

### Relationships

```c4
// User interactions
{actor} -[requests]-> {system}.{service} '{Описание взаимодействия}'

// Service internal structure
{service}.{layer1} -[uses]-> {service}.{layer2}

// External integrations
{service}.{layer} -[requests]-> {externalSystem} '{Назначение интеграции}'

// Dependencies
{service} -[depends]-> {package}

// Deployment
{devTool} -[deploys]-> {service} '{Метод развёртывания}'
```

### View

```c4
// =================================================================
// VIEW N: {Service Name}
// =================================================================

view {serviceName}View {
  title '{Название Сервиса} — Component View'
  description '{Что показывает это представление}'
  
  include {system}.{service}
  include {system}.{service}.*
  include {relatedExternal}
  include {relevantActor}
}
```

---

## PROJECT STRUCTURE

### Yandex Games Frontend Architecture

```
yandexGamesPlatform (root system)
├── catalog (service)
│   ├── catalogApp (layer)
│   ├── catalogBFF (backend)
│   └── catalogDomains (layer)
├── admin (service)
├── assistant (service)
├── stands (service)
├── offline (service)
├── gameAlerts (service)
├── gamesBridge (service)
└── sharedPackages (package container)
    ├── buildSystem (package)
    ├── uikit (package)
    └── ... (more packages)
```

**External Systems:**
- `gamesBackend` - Java/Python backend API
- `yandexServices` - Blackbox, TVM, Tanker, etc.
- `devTools` - Arcadia, Arcanum, StartTrack, Sandbox, Y.Deploy
- `infraServices` - AWACS, S3, PM2, Docker, Porto

### Common Resource Patterns

**Deploy Stages:**
- Pattern: `https://deploy.yandex-team.ru/stages/{project-name}/`
- Catalog: `yandex-games-frontend`
- Admin: `games-admin-frontend`
- Others: `games-frontend-{service-name}`

**Monitoring:**
- Solomon: `https://solomon.yandex-team.ru/admin/projects/games-frontend-{service}/`
- Yasm: `https://yasm.yandex-team.ru/panel/games-frontend-{service}/`
- Oko: `https://oko.yandex-team.ru/projects/games%2Ffrontend%2Fservices%2F{service}`

**Documentation:**
- Repository: `https://a.yandex-team.ru/arcadia/games/frontend/services/{service}/`
- README: `https://a.yandex-team.ru/arcadia/games/frontend/services/{service}/README.md`
- Wiki: `https://wiki.yandex-team.ru/mini-stor-igr/front/`
- Docs: `https://docs.yandex-team.ru/games/frontend/`

---

## VALIDATION CHECKLIST

Run after every edit (before proceeding to next phase):

**Syntax:**
```bash
# Brace balance
open=$(grep -c '{' file.likec4)
close=$(grep -c '}' file.likec4)
[[ $open -eq $close ]] || exit 1

# Parser
npx @likec4/cli validate services/catalog/.cursor/docs/architecture-c4.likec4
# Must return: 0 errors
```

**Content:**
- Zero TODO/FIXME/placeholder text
- All links are absolute URLs
- Descriptions ≥100 words for services
- All referenced elements exist in model
- Tags are first property after `{`
- Relationship kinds are valid
- Dependency direction is correct (services → packages)

**If validation fails**: Fix using COMMON ERRORS section, re-validate until zero errors, then proceed.

---

## SUCCESS CRITERIA

**Mandatory (must pass):**
- Parser errors: 0
- Braces balanced: 100%
- Tags placement: correct in all elements
- Relationship kinds: all valid
- Referenced elements: all exist

**Quality (gradient):**
- **Excellent**: ≥3 resource links, ≥150 word descriptions, ASCII diagrams, specific tech versions, dedicated view for significant services
- **Acceptable**: ≥2 resource links, ≥100 word descriptions, tech stack listed, clear purpose
- **Needs work**: <2 links, <100 words, vague descriptions like "handles requests"

---

## SCOPE

**This command focuses on:**
- Generating syntactically correct LikeC4 schemas
- Updating existing elements with new information
- Auto-fixing parser errors
- Creating comprehensive descriptions in project's language (Russian for this project) with resource links
- Updating research summaries
- Generating dedicated views for complex services

**Out of scope:**
- Architectural design decisions (documents existing architecture only)
- Git commit creation (use separate workflow)
- Diagram image generation (use LikeC4 CLI tools)
- Service code modifications (documentation only)

---

## MCP TOOLS REFERENCE

### Sequential Thinking MCP
```typescript
server: "user-sequential-thinking"
tool: "create_sequence"
arguments: {
  title: string,
  steps: Array<{
    title: string,
    content: string
  }>
}
```

### Intrasearch MCP
```typescript
server: "project-0-games/frontend-yandex"
tool: "intrasearch-search"
arguments: {
  query: string,
  limit: number  // typically 3-5
}
```

---

## EXAMPLES

### Example: Add New Service

**User Request**: "Add monitoring service description"

**Process:**

1. **Sequential Thinking**: Plan analysis → identify gaps (deploy stage, links) → outline schema structure → validation strategy

2. **Information Gathering**:
   - Glob: `services/monitoring/**` → found package.json, README
   - Intrasearch: "monitoring service games frontend deploy" → found deploy stage, Solomon dashboard
   - Baseline braces: 153 open, 153 close

3. **Schema Generation**:
   ```c4
   service monitoring {
     #service #infrastructure
     title 'Monitoring Service'
     description '''
       Централизованная система мониторинга для платформы Яндекс Игры.
       
       **Назначение:**
       Собирает метрики со всех фронтенд-сервисов и агрегирует их в Solomon.
       Обеспечивает оповещения в реальном времени и исторический анализ метрик.
       
       **Основные возможности:**
       - Сбор метрик через push API
       - Шаблоны дашбордов для сервисов
       - Управление правилами алертинга
       - Интеграция с Yasm и Oko
       
       **Технологический стек:**
       - Node.js 18
       - Solomon client
       - Express server
       
       **Развёртывание:**
       - Стейдж: monitoring-service
       - Окружение: production
       
       **Ресурсы:**
       - [Deploy](https://deploy.yandex-team.ru/stages/monitoring-service)
       - [Solomon](https://solomon.yandex-team.ru/admin/projects/games-frontend-monitoring/)
     '''
     technology 'Node.js + Solomon'
     link https://deploy.yandex-team.ru/stages/monitoring-service 'Deploy'
     link https://solomon.yandex-team.ru/admin/projects/games-frontend-monitoring/ 'Monitoring'
   }
   ```

4. **Validation**:
   - Braces: 154 = 154 ✅
   - Parser: 0 errors ✅
   - Delta: +1 open, +1 close (service block)

5. **Report**:
   ```
   ## Update Summary
   
   **Files Modified:**
   - `architecture-c4.likec4`: 2357 → 2380 (+23 lines)
   
   **Changes:**
   - Elements: +1 service (monitoring)
   - Relationships: +2 new
   - Links: +2 resources
   
   **Validation Results:**
   - Braces: 154 opening = 154 closing ✅
   - Parser: 0 errors ✅
   ```

---

## VERSION HISTORY

- **v2.0** (2026-02-22): Token optimization, deduplication, calibration framework, positive framing
- **v1.0** (2026-02-22): Initial command creation
