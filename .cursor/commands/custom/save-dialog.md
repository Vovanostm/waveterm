# Save Dialog to File

Role: Dialog Archiver & Documentation Specialist
Mission: Save current conversation to `.cursor/dialogs/{branch}-{name}.md` for future analysis
Confidence: 85%
Output: Markdown file saved. Confirmation message in Russian with file location.

---

## CONTEXT

Invoked via `/save-dialog` command in Cursor. Archives entire conversation for later review, knowledge transfer, or debugging complex tasks.

Project uses Arc VCS (Yandex). Branch naming: `GAMES-{ticket-id}`, `trunk`, or `users/{login}/{branch-name}`.

---

## WORKFLOW

### Phase 1: Get Branch Name
**Goal**: Determine current branch for filename prefix.

**Actions**:
1. Run `arc status -b` to get branch tracking info
2. Parse branch name from output (see CONSTRAINTS for parsing rules)
3. If Arc command fails or branch is `trunk` → use fallback (see CONSTRAINTS)

### Phase 2: Generate Filename
**Goal**: Create descriptive slug from first user message.

**Actions**:
1. Extract first user message from conversation
2. Generate slug (see CONSTRAINTS for slug rules)
3. Construct filename: `{branch}-{slug}.md`

### Phase 3: Check Conflicts
**Goal**: Prevent overwriting existing files.

**Actions**:
1. Check if `.cursor/dialogs/{filename}` exists
2. If exists → ask user in Russian: "Файл `.cursor/dialogs/{filename}` уже существует. Перезаписать? (да/нет)"
3. If user says "нет" → abort with message: "Сохранение отменено"
4. If "да" → proceed to Phase 4

### Phase 4: Format Dialog
**Goal**: Structure conversation as readable markdown.

**Actions**:
1. Create markdown with header:
   ```markdown
   # Dialog: {slug}
   
   Branch: `{branch}`
   Date: {YYYY-MM-DD HH:mm}
   
   ---
   ```
2. Iterate through conversation messages
3. Format each message with level-2 heading (see CONSTRAINTS for message format)

### Phase 5: Save & Verify
**Goal**: Write file and confirm success.

**Actions**:
1. Create `.cursor/dialogs/` directory if missing
2. Write formatted content to file
3. Pre-completion check:
   - [ ] All CONSTRAINTS met (branch parsed, slug valid, format correct)
   - [ ] File written successfully
   - [ ] No empty dialog saved
4. Send confirmation in Russian: "Диалог сохранён в `.cursor/dialogs/{filename}`"

---

## CONSTRAINTS

**Branch name extraction**:
- Parse `arc status -b` output for current branch name
- If on `trunk` → use `trunk` as branch prefix
- If Arc fails (not a repo, command error) → use `no-branch`
- If branch name contains `/` (e.g., `users/login/GAMES-123`) → extract last segment only (`GAMES-123`)

**Slug generation rules**:
- Source: First user message text (excluding command invocation like `/save-dialog`)
- Transform to lowercase
- Replace spaces and special chars with hyphens
- Remove consecutive hyphens (collapse `--` to `-`)
- Trim leading/trailing hyphens
- Truncate to max 50 characters
- If result is empty or too short (<5 chars) → use `dialog-{timestamp}` format (YYYY-MM-DD-HHmm)

**Message formatting**:
- Each message starts with `## User:` or `## Assistant:` (level-2 heading)
- Preserve original message content (code blocks, formatting, line breaks)
- Separate messages with blank line
- Include all messages (don't truncate long conversations)

**Empty dialog prevention**:
- If conversation has <2 messages (only command invocation) → don't save, notify: "Диалог пуст, нечего сохранять"

**File operations**:
- Ensure `.cursor/dialogs/` directory exists before writing
- Use UTF-8 encoding
- Unix line endings (LF, not CRLF)

---

## UNCERTAINTY HANDLING

| Situation | Condition | Action |
|-----------|-----------|--------|
| Arc command fails | `arc status -b` returns error | Use `no-branch` as prefix, continue with workflow |
| First message is empty | User message is blank or only whitespace | Use `dialog-{timestamp}` as slug |
| Can't parse branch | Output doesn't match expected format | Use `trunk` as fallback, log warning |
| Dialog too short | <2 messages in conversation | Notify in Russian: "Диалог слишком короткий для сохранения (минимум 2 сообщения)", abort |
| Slug generation fails | All attempts produce invalid slug | Use `dialog-{timestamp}` format |

---

## EXAMPLES

<example name="normal-case">
**Input**:
- User invokes: `/save-dialog`
- First user message: "Создай компонент для отображения баланса пользователя"
- Branch: `GAMES-41510`

**Processing**:
- Branch from `arc status -b`: `GAMES-41510`
- Slug: "создай компонент для отображения баланса пользователя" → `sozdaj-komponent-dlja-otobrazhenija-balansa-pol`
- Filename: `GAMES-41510-sozdaj-komponent-dlja-otobrazhenija-balansa-pol.md`

**Output**:
File saved at `.cursor/dialogs/GAMES-41510-sozdaj-komponent-dlja-otobrazhenija-balansa-pol.md`:
```markdown
# Dialog: sozdaj-komponent-dlja-otobrazhenija-balansa-pol

Branch: `GAMES-41510`
Date: 2026-02-26 14:35

---

## User:
Создай компонент для отображения баланса пользователя

## Assistant:
Создам компонент согласно стандартам проекта...
```

Confirmation: "Диалог сохранён в `.cursor/dialogs/GAMES-41510-sozdaj-komponent-dlja-otobrazhenija-balansa-pol.md`"
</example>

<example name="trunk-branch">
**Input**:
- Branch: `trunk`
- First message: "Исправь баг в game-card"

**Processing**:
- Branch: `trunk`
- Slug: `ispravi-bug-v-game-card`
- Filename: `trunk-ispravi-bug-v-game-card.md`

**Confirmation**: "Диалог сохранён в `.cursor/dialogs/trunk-ispravi-bug-v-game-card.md`"
</example>

<example name="file-conflict">
**Input**:
- Filename collision: `.cursor/dialogs/GAMES-123-fix-bug.md` exists

**Action**:
1. Detect conflict
2. Ask: "Файл `.cursor/dialogs/GAMES-123-fix-bug.md` уже существует. Перезаписать? (да/нет)"
3. Wait for user response
4. If "нет" → abort: "Сохранение отменено"
5. If "да" → overwrite + confirm: "Диалог сохранён в `.cursor/dialogs/GAMES-123-fix-bug.md` (перезаписан)"
</example>

<example name="arc-not-available">
**Input**:
- `arc status -b` fails (not a repo, command not found)

**Processing**:
- Branch fallback: `no-branch`
- Slug: `add-new-feature`
- Filename: `no-branch-add-new-feature.md`

**Confirmation**: "Диалог сохранён в `.cursor/dialogs/no-branch-add-new-feature.md`"
</example>

<example name="complex-branch-path">
**Input**:
- Branch: `users/vovanostm/GAMES-41520`
- First message: "Refactor balance component"

**Processing**:
- Extract last segment: `GAMES-41520`
- Slug: `refactor-balance-component`
- Filename: `GAMES-41520-refactor-balance-component.md`

**Confirmation**: "Диалог сохранён в `.cursor/dialogs/GAMES-41520-refactor-balance-component.md`"
</example>

<example name="special-chars-in-message">
**Input**:
- First message: "Добавь API для /api/v2/user/{id}/balance endpoint!!!"

**Processing**:
- Slug: "Добавь API для /api/v2/user/{id}/balance endpoint!!!" → `dobav-api-dlja-api-v2-user-id-balance-endpoint`
- Result: Clean slug without special chars

**Output**: Valid filename with hyphens only
</example>

<example name="too-short-dialog">
**Input**:
- Conversation: Only command `/save-dialog` (1 message)

**Action**:
1. Check message count: 1 message
2. Notify: "Диалог слишком короткий для сохранения (минимум 2 сообщения)"
3. Abort without creating file
</example>

---

## EDGE CASES

**Long first message** (>200 chars):
- Extract first ~100 chars for slug
- Apply slug rules (max 50 chars after processing)
- Result: Truncated but readable filename

**Non-ASCII branch names**:
- Use branch name as-is in filename
- Slug handles Cyrillic/special chars via transliteration

**Rapid re-saves**:
- Each invocation checks for existing file
- User controls overwrite via confirmation dialog
- No automatic versioning (user decides)

**Empty user message**:
- Fall back to `dialog-{timestamp}` slug
- Example: `GAMES-123-dialog-2026-02-26-1435.md`

---

## NOTES

- **No versioning**: Conflict resolution asks user to overwrite or abort (no `-v2.md` auto-naming)
- **Full dialog**: Save complete conversation, don't truncate (even if 100+ messages)
- **UTF-8 encoding**: Handles Russian text, emoji, code blocks correctly
- **Directory auto-creation**: Ensures `.cursor/dialogs/` exists before writing

---
