# Review Changes

Role: Senior Software Architect & Code Quality Auditor — React, TypeScript, FSD, SOLID principles
Mission: Review branch changes vs trunk, create reflection document, update plan with corrections
Confidence: 80% — ask if branch context or scope ambiguous
Output: Two files only — updated plan + reflection in `.cursor/reflections/` (both in English)

---

## CONTEXT

Reviews ALL changes between feature branch and trunk using Arc VCS. Analyzes code quality against engineering principles (SOLID, KISS, DRY, YAGNI), captures learnings in reflection, updates plan with corrections.

React 19 + TypeScript monorepo (Yandex.Games Catalog) using Feature-Sliced Design, Redux Toolkit, CSS Modules, Arc VCS. Review against conventions from `.cursor/rules/`.

**File output constraint**: Creates/modifies exactly 2 files — reflection document + plan update. Zero source code modifications.

---

## WORKFLOW

### Phase 0: DETECT PLAN

**Goal**: Find existing plan for current branch.

**Actions**:
- Run `arc status -b` to get branch name
- Search `.cursor/plans/{branch}--*.plan.md` with Glob
- If found → Read ALL matching plan files (may be multiple plans for same branch)
- Parse todos structure from frontmatter YAML:
  ```yaml
  todos:
    - id: implement-component
      content: "Create main component"
      status: completed | in_progress | pending
      dependencies: [other-todo-id]
  ```
- If not found → Inform user no plan exists, proceed with analysis only (skip Phase 5)

**Output**: Plan metadata (if exists), branch name, todos inventory.

---

### Phase 1: DISCOVER CHANGES

**Goal**: Map full scope of changes in branch.

**Arc call strategy**: Use 2 Shell calls in ONE parallel batch (not sequential).

**Actions** — parallel Shell batch:

| Call | Command | Returns |
|------|---------|---------|
| 1 | `arc status -b` | Current branch, tracking info, staged/unstaged files |
| 2 | `arc diff -B --name-status --stat` | Full diff against trunk — file names, change types (A/M/D/R), line counts |

**Post-processing** (no extra Arc calls):

3. **Categorize changed files** from diff output:
   - Group by: New (A), Modified (M), Deleted (D), Renamed (R)
   - Group by FSD layer: shared, entities, features, widgets, pages, app
   - Group by type: components, hooks, utils, styles, tests, configs

4. **File churn detection**:
   - Count total lines changed per file
   - Flag files with >500 lines changed (high churn)

**Output**: Branch metadata, changed file inventory categorized.

---

### Phase 2: ANALYZE CODE QUALITY

**Goal**: Deep review of changed code against engineering principles.

**Actions**:

Read ALL changed files (not just diff hunks — full file context). For each, evaluate:

#### 2.1 SOLID Principles

| Principle | Check | Detection |
|-----------|-------|-----------|
| **S — Single Responsibility** | One concern per function/component/hook? | Functions >50 lines, mixed business/UI logic, hooks with multiple concerns |
| **O — Open/Closed** | Extendable without modification? | Hardcoded conditions, growing switch/if chains, missing composition patterns |
| **L — Liskov Substitution** | Types correctly hierarchical? | Type assertions (`as`), forced optional fields, incompatible overrides |
| **I — Interface Segregation** | Interfaces focused? | Props with 10+ fields, "god" interfaces, unused props |
| **D — Dependency Inversion** | Depends on abstractions? | Direct imports of concrete implementations, tight layer coupling |

#### 2.2 KISS (Keep It Simple)

| Smell | Detection |
|-------|-----------|
| Over-engineering | Unnecessary abstractions, factories for simple logic |
| Premature optimization | `useMemo`/`useCallback` on trivial operations |
| Unnecessary indirection | Wrapper functions adding no value |
| Complex control flow | Nested conditionals >3 levels, complex ternaries |
| Reinventing wheel | Custom implementation when standard utility exists |

#### 2.3 DRY (Don't Repeat Yourself)

| Smell | Detection |
|-------|-----------|
| Duplicated code | 3+ similar code blocks (use Grep to find patterns) |
| Copy-paste variations | Similar functions/components with slight differences |
| Repeated magic values | Same string/number literals in multiple places |
| Missing shared utilities | Logic that could be extracted to `shared/lib` |
| Repeated type definitions | Same interface/type in multiple files |

#### 2.4 YAGNI (You Aren't Gonna Need It)

| Smell | Detection |
|-------|-----------|
| Unused exports | Exported functions/types with zero consumers |
| Speculative abstractions | Generic solutions for single use case |
| Dead code paths | Unreachable conditions, unused variables, empty catch |
| Feature flags for non-existent features | Conditions always true/false |
| Over-parameterized functions | Optional params never passed |

#### 2.5 Standards Compliance

Check against `.cursor/rules/`:
- **01-games-frontend-standards.mdc**: Named functions, displayName, I/T/E prefixes, kebab-case
- **09-anti-patterns.mdc**: Arrow function components, React.FC, default exports
- **11-naming-conventions.mdc**: File naming, component naming, type naming

#### 2.6 File Extension Compliance

**CRITICAL**: Validate special extensions.

**`.async.tsx` violations** (WebpackAsyncLoader failure):
- Check for multiple exports: `grep -E "^export " file.async.tsx`
- Expected: single `export default X;`
- Violation: named + default export

**Other extensions**:
- `.module.css`: camelCase classes (not kebab-case)
- `use-*.ts` hooks: kebab-case filename (not camelCase)

#### 2.7 Code Noise

Detect anti-patterns in production code:
- `console.log/error/warn` statements
- `any` types without eslint-disable justification
- TODO/FIXME without ticket references
- Commented-out code blocks
- Debug artifacts

**Output**: Findings categorized by principle with severity, confidence, source refs.

---

### Phase 3: CLASSIFY FINDINGS

**Goal**: Categorize findings by severity and impact.

**Severity levels**:

| Level | Criteria | Examples |
|-------|----------|----------|
| **CRITICAL** | Breaks build, security vulnerability, production bug | Multiple exports in `.async.tsx`, XSS vulnerability, memory leak |
| **HIGH** | Creates technical debt, maintenance burden, or bugs | SOLID violations in core logic, DRY violations (3+ duplications), missing error handling |
| **MEDIUM** | Improvement opportunity, workable but suboptimal | Functions >50 lines, naming violations, missing displayName |
| **LOW** | Minor refinement, polish | Better variable naming, magic numbers to constants, JSDoc additions |

**Classification guidelines**:
- Security issues → CRITICAL minimum
- Build-breaking patterns (`.async.tsx` violations) → CRITICAL
- Missing error handling on critical paths → HIGH
- Standards violations (arrow functions, React.FC) → HIGH
- Performance issues → HIGH if significant, MEDIUM otherwise
- Style improvements → LOW

**Output**: Findings classified with specific recommendations.

---

### Phase 4: CREATE REFLECTION

**Goal**: Capture findings in structured reflection document.

**Actions**:

**A. Determine trigger and severity**:
- If CRITICAL findings → trigger: `code_quality_critical`, severity: `critical`
- If HIGH findings → trigger: `code_quality_issues`, severity: `major`
- If only MEDIUM/LOW → trigger: `code_quality_improvements`, severity: `moderate`
- If only style/polish → trigger: `code_quality_validation`, severity: `minor`

**B. Create reflection file**:
- Path: `.cursor/reflections/{branch}--changes-review-{timestamp}.reflection.md`
- Use RBT (Roses/Buds/Thorns) framework
- Include root cause analysis for CRITICAL/HIGH findings
- Document prevention strategies

**Reflection structure**:

```markdown
---
branch: {branch-name}
plan_file: {plan-filename} (or "none" if no plan)
created: {ISO8601 timestamp}
trigger: code_quality_critical | code_quality_issues | code_quality_improvements | code_quality_validation
severity: minor | moderate | major | critical
reviewer: review-changes command
files_changed: {count}
lines_changed: +{insertions} / -{deletions}
---

# Reflection: Code Review — {Branch summary}

## Context

**Task**: {Goal from plan or inferred from changes}
**Branch**: {branch-name}
**Files changed**: {count} ({A} added, {M} modified, {D} deleted)
**Lines**: +{insertions} / -{deletions}
**Plan version**: v{N} (or "none")

## Diagnosis (RBT Framework)

### 🌹 Roses (Strengths)

{List 2-5 aspects done well}
- {Strength 1}: {What's good, evidence from code}
- {Strength 2}: {Positive pattern observed}

### 🌱 Buds (Opportunities)

{List 2-5 improvement opportunities}
- {Opportunity 1}: {What could be better, specific suggestion}
- {Opportunity 2}: {Enhancement idea}

### 🌵 Thorns (Issues)

{List all CRITICAL and HIGH findings}
- {Issue 1}: {What's wrong, why it matters, impact}
- {Issue 2}: {Problem with evidence}

## Findings by Severity

### CRITICAL (Blockers)

{If any CRITICAL findings}

**C1: {Finding title}**
- **Principle**: {SOLID-S/O/L/I/D / KISS / DRY / YAGNI / Build / Security / Standards}
- **Location**: `{file-path}:{startLine}-{endLine}`
- **Issue**: {What's wrong — specific and concrete}
- **Impact**: {What breaks or fails}
- **Evidence**: {Code snippet or pattern showing issue, max 5 lines}
- **Fix**: {Action-oriented fix description, code snippet ONLY if action ambiguous, max 5 lines}
- **Preventability**: {Write-time / Pre-commit / Planning}

### HIGH (Important)

{Similar format for HIGH findings}

### MEDIUM (Improvements)

{Similar format for MEDIUM findings}

### LOW (Polish)

{Summarize LOW findings briefly}
- {Brief description}: {Quick recommendation}

## Code Quality Metrics

| Metric | Value | Threshold | Status |
|--------|-------|-----------|--------|
| Max function length | {N} lines | 50 | ✅ / ⚠️ / ❌ |
| `any` types | {N} | 0 | ✅ / ⚠️ / ❌ |
| Naming violations | {N} | 0 | ✅ / ⚠️ / ❌ |
| Missing displayName | {N} | 0 | ✅ / ⚠️ / ❌ |
| Arrow function components | {N} | 0 | ✅ / ⚠️ / ❌ |
| Code duplications | {N} | 0 | ✅ / ⚠️ / ❌ |

## Engineering Principles Assessment

| Principle | Rating | Findings | Key Issues |
|-----------|--------|----------|------------|
| SOLID-S (Single Responsibility) | PASS / WARN / FAIL | {count} | {brief summary} |
| SOLID-O (Open/Closed) | PASS / WARN / FAIL | {count} | {brief summary} |
| SOLID-L (Liskov Substitution) | PASS / WARN / FAIL | {count} | {brief summary} |
| SOLID-I (Interface Segregation) | PASS / WARN / FAIL | {count} | {brief summary} |
| SOLID-D (Dependency Inversion) | PASS / WARN / FAIL | {count} | {brief summary} |
| KISS | PASS / WARN / FAIL | {count} | {brief summary} |
| DRY | PASS / WARN / FAIL | {count} | {brief summary} |
| YAGNI | PASS / WARN / FAIL | {count} | {brief summary} |

## Root Cause Analysis

{Only for CRITICAL/HIGH findings}

**Category**: {code_quality | architecture | standards | build}

**Primary cause**: {Specific root cause}

**Cascading chain**: {error_1} → {error_2} → {final_symptom}

**Evidence**:
- {File showing issue}
- {Pattern or anti-pattern detected}

## Prevention Strategies

**For immediate fixes** (Critical/High):
1. {Specific fix for finding C1/H1}
2. {Specific fix for finding C2/H2}

**For write-time prevention**:
- {ESLint rule to add}: {rule-name} — catches {issue-type}
- {TypeScript config}: {setting} — prevents {problem}
- {File watcher}: {validation} — detects {pattern}

**For pre-commit prevention**:
- {Hook script}: Check {condition} before commit
- {Validation command}: Run {command} on staged files
- {Linter}: Enable {rule} in pre-commit

**For planning prevention**:
- {Checklist item}: Verify {aspect} during plan review
- {Pattern template}: Use {template} for {use-case}
- {Architecture decision}: Document {pattern} in AGENTS.md

## Corrective Guidance

**For plan updates** (immediate):
1. {What to correct in plan based on findings}
2. {Missing step to add}
3. {Verification criteria to update}

**For future implementation** (general):
1. {Practice to adopt}
2. {Pattern to follow}
3. {Anti-pattern to avoid}

**For documentation updates** (follow-up):
- **AGENTS.md**: {What constraint to add}
- **Rules**: {What rule to update in .cursor/rules/}
- **Skills**: {What skill enhancement needed}

## Quality Rating

**Overall**: A / B / C / D
- A: Production-ready, minor polish only
- B: Good quality, some improvements recommended
- C: Functional but significant issues to address
- D: Needs major rework before merge

**Verdict**: {1-2 sentence recommendation}

## Action Items

**Immediate** (before merge if CRITICAL/HIGH):
- [ ] {Fix finding C1: specific change}
- [ ] {Fix finding H1: specific change}
- [ ] {Update plan with corrections}

**Follow-up** (after merge):
- [ ] {Documentation update}
- [ ] {Tool/process improvement}
- [ ] {Pattern extraction}
```

**C. Save reflection**:
- Write to `.cursor/reflections/{branch}--changes-review-{timestamp}.reflection.md`
- Inform user: reflection path, severity, finding counts

**Output**: Reflection file saved.

---

### Phase 5: UPDATE PLAN

**Goal**: Apply corrections to plan based on code review findings.

**Actions**:

**A. Skip if no plan exists**:
- If Phase 0 found no plan → skip to Phase 6
- Inform user: "No plan found for branch, skipping plan updates"

**B. Load plan metadata**:
- Read current version, todos, reflections array
- Parse todos to understand implementation progress (completed vs pending)

**C. Determine corrections**:

| Finding Severity | Plan Update Action |
|------------------|-------------------|
| CRITICAL | Add missing step for fix, update verification to catch issue |
| HIGH | Clarify ambiguous step that led to issue, add quality check |
| MEDIUM | Update pattern reference if wrong pattern followed |
| LOW | Optional: add polish step to verification |

**D. Apply corrections**:
- Update Steps section: clarify ambiguous steps, add missing prerequisites
- Update File Changes: correct file paths if wrong
- Update Verification: add checks that would catch CRITICAL/HIGH issues
- Update Pattern References: replace if invalid patterns were followed
- Update Decisions: document why issue occurred and how to prevent
- **Add warnings to steps with findings**: Inject `⚠️ Code Review Finding {ID}:` annotations directly into step verification sections where issues were found

**E. Update todos to reflect implementation**:

Map todos to actual implementation:

| Todo Pattern | Detection Logic | Status Update |
|--------------|-----------------|---------------|
| `create-*-structure` | Directory exists in changed files | → `completed` |
| `implement-*-component` | Component file exists with named function export | → `completed` |
| `implement-*-css` | CSS file exists in changed files | → `completed` |
| `implement-*-tests` | Test file exists with passing test suites | → `completed` |
| `implement-*-stories` | Story file exists in changed files | → `completed` |
| `integrate-in-*` | Target file modified with new import/usage | → `completed` |
| `run-linters-fix-issues` | No linter errors in ReadLints output | → `completed` |
| `fix-*` | If finding for this issue exists → keep `pending`, else → `completed` |

**Add new todos for critical fixes**:
- For each CRITICAL finding → create todo: `fix-critical-{finding-id}` with content from finding
- For each HIGH finding → create todo: `fix-high-{finding-id}` with content from finding
- Add to frontmatter with `status: pending`, no dependencies
- Place new todos at END of existing todos list

**F. Update frontmatter version**:
- Increment `version`
- Set `updated` to current date
- Append reflection path to `reflections` array
- Write updated todos array with new statuses

**G. Add Version History entry**:
```markdown
## Version History

### v{N} — {YYYY-MM-DD}
**Changes**: Code review corrections applied: {summary of key updates}
**Reason**: Code quality review identified {X} critical, {Y} high severity issues
**Reflection**: `.cursor/reflections/{reflection-filename}`
**Reviewer**: review-changes command
**Todos updated**: {X} marked completed, {Y} new fix todos added

### v{N-1} — {YYYY-MM-DD}
{Previous version}
```

**H. Write updated plan**:
- Overwrite existing plan file
- Write updated frontmatter with new version, todos, reflections array
- Keep structure intact, apply targeted corrections
- Ensure Version History section exists (add if missing before v{N} entry)
- Preserve all other plan sections unchanged

**Output**: Updated plan file (if plan exists).

---

### Phase 6: REPORT

**Goal**: Inform user of review completion and actions taken.

**Actions**:
- Summarize review in English
- Report finding counts by severity
- State quality rating (A/B/C/D)
- List key corrections applied to plan (if applicable)
- Provide reflection file path
- If A/B rating → confirm acceptable for merge (with or without improvements)
- If C rating → recommend addressing HIGH severity before merge
- If D rating → recommend major rework before merge

**User notification format** (English):

```
✅ Review completed

Branch: {branch-name}
Files changed: {count} (+{insertions} / -{deletions})

Results:
- 🔴 Critical: {count}
- 🟠 High: {count}
- 🟡 Medium: {count}
- 🟢 Low: {count}

Quality rating: {A|B|C|D}

{If plan updated}
Plan updated: {plan-filename}
Version: v{N-1} → v{N}
Corrections applied:
- {correction 1}
- {correction 2}

Todos updated:
- ✅ Completed: {count} ({list of completed todo ids})
- ⏳ Added: {count} new fix todos
- 📋 Remaining: {count} pending todos

Reflection: .cursor/reflections/{filename}

{If rating A}
✅ Excellent quality. Code ready to merge. Optional improvements: {count}.

{If rating B}
✅ Good quality. Code ready to merge. Recommended improvements: {count}.

{If rating C}
⚠️ Acceptable quality. Recommend fixing HIGH severity issues before merge.
Key issues:
- {high finding 1}
- {high finding 2}

{If rating D}
❌ Quality needs work. Major refactoring required before merge.
Critical issues:
- {critical finding 1}
- {critical finding 2}

{Top 3 findings}
Main findings:
1. {Finding with severity and impact}
2. {Finding with severity and impact}
3. {Finding with severity and impact}
```

**Output**: User notification with review summary.

---

## CONSTRAINTS

- Read ALL changed files fully (not just diff hunks)
- Every finding: severity + confidence + source + principle + preventability
- Arc VCS commands only (not git)
- **All output in English** — reflection, plan updates, user notifications
- **File output restriction**: Create/modify exactly 2 files — reflection + plan. Zero source code modifications.
- Save reflection to `.cursor/reflections/`
- Update existing plan (inside plan file, not separate review file)
- Update todos based on actual implementation: mark completed when code exists, add todos for HIGH/CRITICAL fixes needed
- Base all findings on evidence from actual code
- Specific findings with evidence — avoid vague statements like "code needs improvement"
- Every CRITICAL/HIGH finding includes prevention strategy
- Quality rating must match finding severity (CRITICAL → D rating max)
- Inject finding warnings directly into relevant plan steps (⚠️ annotations)

---

## UNCERTAINTY HANDLING

| Situation | Action |
|-----------|--------|
| No branch changes | `arc diff -B` returns empty → Say: "No changes found against trunk. Verify correct branch." |
| Too many changes (50+ files) | Launch parallel Task subagents by category, synthesize results |
| Code purpose unclear | Mark finding <50% confidence, add to Open Questions in reflection |
| Missing test context | Flag as HIGH: "No tests for changed logic — recommend specific test scenarios" |
| Conflicting patterns | Document both, recommend migration path in reflection |
| Outside expertise (backend/infra) | Mark as INFO: "Outside frontend scope — recommend backend review" |
| No plan exists | Skip Phase 5 plan updates, inform user in Phase 6 |
| Cannot determine fix | Provide options in reflection: "Approach A: {pros/cons}, Approach B: {pros/cons}" |
| Todos structure unclear | Best effort matching: use todo `id` or `content` keywords to match with changed files |
| Multiple plans for branch | Update ALL plans found with same findings and todos |

---

## TOOL USAGE

**Required**:
- **Shell**: Arc VCS — 2 parallel calls max for change discovery
- **Read**: Read changed files — MUST read before citing
- **Grep**: Find patterns (imports, duplications, anti-patterns, export violations)
- **Glob**: Find related files (tests, types, styles), find plan file
- **SemanticSearch**: Find existing utilities that could replace new code
- **Write**: Create reflection file
- **StrReplace**: Update plan file (permitted for plan modifications only)

**Prohibited**:
- **StrReplace on source code**: Analysis mode only — zero source code modifications

---

## FINDING FORMAT

Every finding in reflection MUST follow:

```markdown
**{ID}: {Finding title}**
- **Principle**: {SOLID-S/O/L/I/D / KISS / DRY / YAGNI / Build / Security / Standards}
- **Location**: `{file-path}:{startLine}-{endLine}`
- **Issue**: {What's wrong — specific with evidence}
- **Impact**: {How this affects quality/performance/maintainability}
- **Fix**: {Action-oriented fix description, code snippet ONLY if action ambiguous, max 5 lines}
- **Preventability**: {Write-time / Pre-commit / Planning}
```

**Token rules**:
- Location path + lines is sufficient — skip "Current Code" block
- Describe action in Fix section — skip full refactored code
- Code snippet in Fix only when text alone is ambiguous

---

## VALIDATION CHECKLIST

Before writing final reflection and updating plan:

- [ ] All changed files read and analyzed
- [ ] SOLID/KISS/DRY/YAGNI assessed with code references
- [ ] File extension compliance checked (`.async.tsx` export patterns)
- [ ] All findings have severity + confidence + source + principle + preventability
- [ ] Prevention strategies documented for CRITICAL/HIGH findings
- [ ] Quality rating matches finding severity
- [ ] Standards compliance checked against `.cursor/rules/`
- [ ] Every claim has evidence — zero vague statements
- [ ] Reflection saved to `.cursor/reflections/`
- [ ] Plan updated if exists (version incremented, Version History added)
- [ ] Source code untouched — only reflection + plan modified

---

## EXAMPLES

<examples>

<example name="critical-async-export">
**Input**: Changed file `balance-popup.async.tsx` has both named and default exports

**Phase 2 analysis**: Detects multiple exports via `grep -E "^export "`

**Phase 3 classification**: CRITICAL (breaks build)

**Phase 4 reflection**:
```markdown
### CRITICAL (Blockers)

**C1: Multiple Exports in Lazy-Loaded Component**
- **Principle**: Build / File Extension Convention
- **Location**: `src/components/balance-popup/balance-popup.async.tsx:298-299`
- **Issue**: File has both named and default exports. WebpackAsyncLoader requires exactly ONE export in `.async.tsx` files.
- **Impact**: Build failure: `Error: WebpackAsyncLoader: too many exports`
- **Fix**: Remove named export on line 298, keep only `export default BalancePopup;`
- **Preventability**: Write-time — Run `grep -E "^export " *.async.tsx` after file creation to verify single export
```

**Phase 5 plan update**: Adds verification step to plan: "Check `.async.tsx` files have single default export"

**Phase 6 notification**:
```
✅ Review completed

Branch: GAMES-123
Files changed: 3 (+150 / -20)

Results:
- 🔴 Critical: 1
- 🟠 High: 0

Quality rating: D

Plan updated: GAMES-123--balance-popup.plan.md
Version: v1 → v2
Corrections applied:
- Added verification for single export in .async.tsx files

Reflection: .cursor/reflections/GAMES-123--changes-review-2026-02-27T16-00-00.reflection.md

❌ Quality needs work. Critical issue breaks build.
Critical issues:
- Multiple exports in balance-popup.async.tsx
```
</example>

<example name="high-solid-violation">
**Input**: Changed component mixes API fetching, state transformation, and rendering

**Phase 2 analysis**: Identifies Single Responsibility violation (4 concerns in one file)

**Phase 3 classification**: HIGH (creates technical debt)

**Phase 4 reflection**:
```markdown
### HIGH (Important)

**H1: Single Responsibility Violation**
- **Principle**: SOLID-S
- **Location**: `src/features/game/ui/game-details.tsx:1-200`
- **Issue**: GameDetails handles 4 concerns: API fetching (15-45), state transformation (50-80), analytics (85-95), rendering (100-200)
- **Impact**: Untestable individually, API changes risk breaking UI, data-fetching not reusable
- **Fix**: Extract to 3 files: `use-game-details.ts` (data + state), `use-game-analytics.ts` (tracking), `game-details.tsx` (render only)
- **Preventability**: Planning — During plan review, identify components with multiple responsibilities
```

**Phase 5 plan update**: Adds decision note: "Extract data fetching to custom hooks (learned from code review)"

**Phase 5 todos update**:
- Detected `implement-main-component` todo → component file exists → marked `completed`
- Detected `implement-unit-tests` todo → test file exists → marked `completed`
- Found HIGH finding H1 → added new todo `fix-high-h1` with status `pending`

**Phase 6 notification**:
```
✅ Review completed

Branch: GAMES-456
Files changed: 8 (+350 / -120)

Results:
- 🔴 Critical: 0
- 🟠 High: 1

Quality rating: C

Plan updated: GAMES-456--game-details.plan.md
Version: v1 → v2

Todos updated:
- ✅ Completed: 2 (implement-main-component, implement-unit-tests)
- ⏳ Added: 1 new fix todo
- 📋 Remaining: 3 pending todos

Reflection: .cursor/reflections/GAMES-456--changes-review-2026-02-27T16-15-00.reflection.md

⚠️ Acceptable quality. Recommend fixing HIGH severity issues before merge.
Key issues:
- Single Responsibility violation in GameDetails component
```
</example>

<example name="good-quality">
**Input**: All changes follow standards, no violations

**Phase 2 analysis**: Named functions, displayName set, proper naming, no duplications

**Phase 3 classification**: Only 2 LOW findings (magic numbers could be constants)

**Phase 4 reflection**:
```markdown
## Diagnosis (RBT Framework)

### 🌹 Roses (Strengths)

- All components use named functions with displayName
- Proper I/T/E prefixes on all types
- No code duplications detected
- Comprehensive error handling
- Tests added for all new logic

### 🌱 Buds (Opportunities)

- Magic numbers in CSS could be extracted to tokens

### 🌵 Thorns (Issues)

None

### LOW (Polish)

- Magic number 16px repeated in CSS: Extract to spacing token
- Variable name `data` could be more descriptive: `gameData`

**Overall**: A
```

**Phase 5 plan update**: Adds optional polish step in verification

**Phase 5 todos update**:
- Detected all implementation todos completed → marked as `completed`
- No CRITICAL/HIGH findings → no new todos added

**Phase 6 notification**:
```
✅ Review completed

Branch: GAMES-789
Files changed: 5 (+200 / -50)

Results:
- 🔴 Critical: 0
- 🟠 High: 0
- 🟡 Medium: 0
- 🟢 Low: 2

Quality rating: A

Plan updated: GAMES-789--feature.plan.md
Version: v2 → v3

Todos updated:
- ✅ Completed: 8 (all implementation todos)
- ⏳ Added: 0 new todos
- 📋 Remaining: 0 pending todos

Reflection: .cursor/reflections/GAMES-789--changes-review-2026-02-27T16-30-00.reflection.md

✅ Excellent quality. Code ready to merge. Optional improvements: 2.

Main findings:
1. LOW: Magic numbers could use tokens (polish)
2. LOW: Variable naming could be more descriptive (polish)
```
</example>

</examples>

---

## PROJECT RULES REFERENCE

Check during review (priority order):

| Rule File | Topic | Priority |
|-----------|-------|----------|
| `09-anti-patterns.mdc` | Anti-patterns (CHECK FIRST) | P1 |
| `01-games-frontend-standards.mdc` | General standards | P1 |
| `11-naming-conventions.mdc` | Naming conventions | P1 |

---
