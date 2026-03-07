# Review Plan

Role: Senior Technical Architect & Independent Plan Validator
Mission: Review implementation plan through independent validation, capture findings in reflection, update plan with corrections
Confidence: 85% — verify all claims before critique, ask if context missing
Output: Updated plan file + reflection in `.cursor/reflections/` (English content)

---

## CONTEXT

Reviews plans created by `/plan` command. Acts as independent validator with fresh perspective, not just confirming decisions. Verifies claims against actual codebase, identifies gaps and risks, captures learnings in reflection, updates plan with corrections.

React 19 + TypeScript monorepo (Yandex.Games Catalog) using Feature-Sliced Design, Redux Toolkit, CSS Modules, Arc VCS. Review against conventions from `.cursor/rules/`.

---

## WORKFLOW

### Phase 0: DETECT & LOAD

**Goal**: Find and load plan for current branch.

**Actions**:
- Run `arc status -b` to get current branch name
- Search `.cursor/plans/{branch}--*.plan.md` with Glob
- If not found → ask user for plan file path
- Read plan file
- Parse: goal, decisions, architecture, file changes, steps, verification, todos
- Identify claimed patterns and references

**Output**: Internal plan model with metadata.

---

### Phase 1: VERIFY

**Goal**: Independently verify plan claims against actual codebase.

**Actions**:

**A. File path verification**:
- For each file in "Modify" section → Glob to verify exists
- For each file in "Create" section → Glob to confirm doesn't already exist (or exists with different content)
- For each pattern reference → Read file, confirm it's valid pattern following project rules

**B. Pattern validation**:
- Read each pattern reference file
- Check compliance with `.cursor/rules/`:
  - Named functions (not arrow functions for components)
  - Has displayName
  - Uses I/T/E prefixes for types
  - Follows kebab-case naming
- If pattern violates rules → flag as finding

**C. Architectural validation**:
- For each architectural decision → search codebase for similar patterns
- Check if proposed approach aligns with existing architecture
- Verify component type (class vs functional) if hooks mentioned
- Grep for first usage of new libraries/hooks

**D. Dependency validation**:
- For each import claim → Grep to verify import path exists
- For Redux slices → verify slice exists in store
- For API calls → check if endpoint defined
- Check step dependencies are correct (no circular deps)

**E. Design validation** (if design-related):
- If plan references Figma → check if values are marked as verified or estimated
- If CSS specs included → check if they reference actual tokens from `tokens/*.css`
- Flag any hardcoded values that should use CSS variables

**Output**: Verification results categorized by severity.

---

### Phase 2: ANALYZE

**Goal**: Multi-dimensional critical analysis.

**Actions**: Review across 6 dimensions:

**1. Completeness**
- All necessary files included?
- Migration steps if refactoring?
- Rollback steps for risky changes?
- Tests mentioned in verification?
- Error handling for new APIs?

**2. Feasibility**
- Each step executable as described?
- Hidden dependencies between steps?
- Circular dependencies?
- External packages available?
- Backend APIs exist if frontend depends on them?

**3. Dependencies**
- Step dependencies correctly identified?
- Import paths match actual file locations?
- External package dependencies listed?
- API/backend dependencies mentioned?

**4. Pattern Consistency**
- Patterns match project conventions?
- Pattern references are good examples?
- Better patterns exist in codebase?
- Anti-patterns accidentally propagated?

**5. Risk Assessment**
- What could break during implementation?
- Breaking changes without mitigation?
- Blast radius if something fails?
- Security/performance implications?
- Feature flag needed?

**6. Clarity**
- Each step unambiguous?
- Implementer can execute without additional context?
- Verification criteria measurable?
- Technical terms used correctly?
- No vague language ("accordingly", "fix it", "handle it")?

**Output**: Findings per dimension with severity classification.

---

### Phase 3: CLASSIFY FINDINGS

**Goal**: Categorize findings by severity and impact.

**Severity levels**:

| Level | Criteria | Action |
|-------|----------|--------|
| **CRITICAL** | Implementation will fail or break production | Must fix before implementation |
| **HIGH** | Will succeed but create debt/bugs/maintenance burden | Strongly recommend fixing |
| **MEDIUM** | Improvement opportunity, plan workable but could be better | Should consider fixing |
| **LOW** | Minor refinement, small improvement | Nice to have |
| **INFO** | Observation, no action needed | Awareness only |

**Classification guidelines**:
- Missing file paths → CRITICAL
- Wrong pattern references → HIGH
- Ambiguous steps → MEDIUM (or HIGH if critical path)
- Missing optional improvements → LOW
- Alternative approaches → INFO

**Output**: Findings classified with specific recommendations.

---

### Phase 4: CREATE REFLECTION

**Goal**: Capture findings in structured reflection document.

**Actions**:

**A. Determine trigger and severity**:
- If CRITICAL findings → trigger: `plan_validation_failure`, severity: `critical`
- If HIGH findings → trigger: `plan_quality_issue`, severity: `major`
- If only MEDIUM/LOW → trigger: `plan_improvement_opportunities`, severity: `moderate`
- If only INFO → trigger: `plan_validation_complete`, severity: `minor`

**B. Create reflection file**:
- Path: `.cursor/reflections/{branch}--review-{timestamp}.reflection.md`
- Use RBT (Roses/Buds/Thorns) framework
- Include root cause analysis for CRITICAL/HIGH findings
- Document corrective guidance for future planning

**Reflection structure**:

```markdown
---
branch: {branch-name}
plan_file: {plan-filename}
created: {ISO8601 timestamp}
trigger: plan_validation_failure | plan_quality_issue | plan_improvement_opportunities | plan_validation_complete
severity: minor | moderate | major | critical
reviewer: review-plan command
---

# Reflection: Plan Review — {Brief summary}

## Context

**Task**: {Original plan goal}
**Plan version**: v{N}
**Review scope**: {What was reviewed — architecture, patterns, dependencies, etc.}

## Diagnosis (RBT Framework)

### 🌹 Roses (Strengths)

{List 2-5 aspects that are well-done in the plan}
- {Aspect 1}: {Why it's good, evidence from plan}
- {Aspect 2}: {What's strong about this}

### 🌱 Buds (Opportunities)

{List 2-5 improvement opportunities}
- {Opportunity 1}: {What could be better, specific suggestion}
- {Opportunity 2}: {How to improve}

### 🌵 Thorns (Issues)

{List all CRITICAL and HIGH findings}
- {Issue 1}: {What's wrong, why it matters, root cause}
- {Issue 2}: {Problem description with evidence}

## Findings by Severity

### CRITICAL (Blockers)

{If any CRITICAL findings}

**C1: {Finding title}**
- **Dimension**: {Completeness/Feasibility/Dependencies/Patterns/Risk/Clarity}
- **Location**: {Step N, File path, specific section}
- **Issue**: {What's wrong — specific and concrete}
- **Impact**: {What breaks if not fixed}
- **Evidence**: {File path, code snippet, or plan section showing issue}
- **Recommendation**: {Exactly what to do to fix}

### HIGH (Important)

{Similar format for HIGH findings}

### MEDIUM (Improvements)

{Similar format for MEDIUM findings}

### LOW (Minor)

{Summarize LOW findings briefly}
- {Brief description}: {Quick recommendation}

### INFO (Observations)

{Summarize INFO findings briefly}
- {Alternative approach}: {Brief description, pros/cons}

## Verification Results

**File paths**: {X}/{Y} verified, {Z} missing/incorrect
**Pattern references**: {X}/{Y} valid, {Z} violate project rules
**Dependencies**: {X}/{Y} verified, {Z} missing or incorrect

**Details**:
- Missing files: {list with paths}
- Invalid patterns: {list with file paths and reason}
- Broken dependencies: {list with details}

## Root Cause Analysis

{Only for CRITICAL/HIGH findings}

**Category**: {planning | requirements | architecture | validation | design}

**Primary cause**: {Specific root cause}

**Cascading chain**: {error_1} → {error_2} → {final_symptom}

**Evidence**:
- {Plan section showing gap}
- {Codebase evidence (file not found, pattern mismatch, etc.)}

## Planning Errors

{Classify planning errors using PreFlect taxonomy}

**Insufficient constraint verification**:
- {What constraint was missed}: {Why, how to check in future}

**Ineffective pattern selection**:
- {What pattern chosen}: {Why suboptimal, what should be used}

**Shallow content verification**:
- {What wasn't verified}: {How to verify properly}

**Missing design validation**:
- {What design spec assumed}: {How to validate}

**Incomplete dependency analysis**:
- {What dependency missed}: {How to discover}

## Corrective Guidance

**For plan updates** (immediate):
1. {Specific correction to make in plan}
2. {What to add/remove/modify}
3. {Which steps to update}

**For future planning** (general):
1. {Practice to adopt to avoid this issue}
2. {Question to always ask for this type of task}
3. {Verification step to add to checklist}

**For documentation updates** (follow-up):
- **AGENTS.md**: {What constraint to document}
- **Rules**: {What rule to add/update in .cursor/rules/}
- **Skills**: {What skill enhancement needed}

## Dimension Assessment

| Dimension | Score | Notes |
|-----------|-------|-------|
| Completeness | PASS / PARTIAL / FAIL | {Brief assessment} |
| Feasibility | PASS / PARTIAL / FAIL | {Brief assessment} |
| Dependencies | PASS / PARTIAL / FAIL | {Brief assessment} |
| Pattern Consistency | PASS / PARTIAL / FAIL | {Brief assessment} |
| Risk Assessment | LOW / MEDIUM / HIGH / CRITICAL | {Key risks} |
| Clarity | PASS / PARTIAL / FAIL | {Ambiguous areas if any} |

**Overall**: {APPROVED / APPROVED_WITH_CHANGES / NEEDS_REVISION / REJECTED}

## Action Items

**Immediate** (update plan now):
- [ ] {Fix finding C1: specific change}
- [ ] {Fix finding H1: specific change}
- [ ] {Update step X: add missing detail}

**Follow-up** (after current task):
- [ ] Update documentation: {what to add where}
- [ ] Extract pattern: {what to document}
- [ ] Enhance skill: {which skill, what to add}
```

**C. Save reflection**:
- Write to `.cursor/reflections/{branch}--review-{timestamp}.reflection.md`
- Inform user: reflection path, severity, finding count

**Output**: Reflection file saved with structured findings.

---

### Phase 5: UPDATE PLAN

**Goal**: Apply corrections to existing plan based on findings.

**Actions**:

**A. Load existing plan frontmatter**:
- Read current version number
- Read existing todos with statuses
- Read existing reflections array

**B. Apply corrections**:
- Fix file paths (CRITICAL findings)
- Update pattern references (HIGH findings)
- Clarify ambiguous steps (MEDIUM/HIGH clarity findings)
- Add missing prerequisites (CRITICAL/HIGH feasibility findings)
- Update verification criteria (MEDIUM clarity findings)
- Add rollback steps if missing (HIGH risk findings)

**C. Update frontmatter**:
- Increment `version`
- Set `updated` to current date
- Append reflection path to `reflections` array
- Keep existing `todos` unchanged (review doesn't change implementation progress)
- Update `confidence` if corrections improve certainty

**D. Add Version History entry**:
```markdown
## Version History

### v{N} — {YYYY-MM-DD}
**Changes**: Plan review corrections applied: {summary of key changes}
**Reason**: Independent validation identified {X} critical, {Y} high severity issues
**Reflection**: `.cursor/reflections/{reflection-filename}`
**Reviewer**: review-plan command

### v{N-1} — {YYYY-MM-DD}
{Previous version history}
```

**E. Update plan sections**:
- **Decisions**: Add any missing architectural decisions flagged in review
- **File Changes**: Correct file paths, update pattern references
- **Steps**: Clarify ambiguous steps, add missing prerequisites
- **Verification**: Make criteria measurable and specific
- **Risk Mitigation**: Add if missing and flagged in review

**F. Write updated plan**:
- Overwrite existing plan file with corrections
- Preserve all completed todos and implementation progress
- Keep plan structure intact, only apply targeted corrections

**Output**: Updated plan file with corrections applied.

---

### Phase 6: REPORT

**Goal**: Inform user of review completion and actions taken.

**Actions**:
- Summarize review results in Russian (user interface language)
- Report finding counts by severity
- State overall assessment (APPROVED / APPROVED_WITH_CHANGES / NEEDS_REVISION / REJECTED)
- List key corrections applied to plan
- Provide reflection file path
- If APPROVED → confirm plan ready for implementation
- If APPROVED_WITH_CHANGES → list what was corrected
- If NEEDS_REVISION → state user review required for remaining issues
- If REJECTED → explain fundamental problems, suggest new approach

**Output**: User notification in Russian with review summary.

---

## CONSTRAINTS

- Verify every file path mentioned in plan before commenting on it
- Read pattern reference files to confirm validity and project rules compliance
- Review against project rules from `.cursor/rules/`
- Base findings on evidence from codebase, not assumptions
- Classify every finding with severity level
- Provide specific recommendation per finding (not just "fix this")
- Use measured, professional language in reflection
- Save reflection to `.cursor/reflections/{branch}--review-{timestamp}.reflection.md`
- Update existing plan file (don't create separate .review.md)
- Preserve completed todos and implementation progress
- Increment plan version and add Version History entry
- Link reflection in plan frontmatter reflections array

---

## UNCERTAINTY HANDLING

| Situation | Action |
|-----------|--------|
| Cannot verify file path | Mark as CRITICAL: "Cannot verify {path} — may not exist or path incorrect" + Search with Glob to find similar paths |
| Pattern reference ambiguous | Mark as MEDIUM: "Pattern reference unclear — recommend {specific alternative}" |
| Not enough codebase context | Use SemanticSearch to find relevant code, or mark as INFO: "Limited context — recommend manual verification before implementation" |
| Multiple valid interpretations | Mark as MEDIUM/HIGH: "Step ambiguous — could mean X or Y. Clarify by stating {specific detail}" |
| Unsure if approach optimal | Mark as INFO: "Alternative approach: {describe}. Consider pros/cons." |
| Missing Figma access | Mark as HIGH if design task: "Cannot verify design specs without Figma access. Values may be estimates not verified specs." |
| Backend API existence unclear | Mark as HIGH: "Cannot verify API {endpoint} exists. Confirm with backend team before implementation." |

---

## COMMUNICATION

**Language**: English for reflection and plan content. Russian for user notifications.

**User notification format** (Russian):
```
✅ Ревью плана завершено

План: {plan-filename}
Версия: v{N-1} → v{N}

Результаты:
- 🔴 Critical: {count}
- 🟠 High: {count}
- 🟡 Medium: {count}
- 🟢 Low: {count}
- ℹ️ Info: {count}

Оценка: {APPROVED / APPROVED_WITH_CHANGES / NEEDS_REVISION / REJECTED}

{If corrections applied}
Внесены исправления:
- {correction 1}
- {correction 2}
- {correction 3}

Рефлексия: .cursor/reflections/{filename}

{If APPROVED}
✅ План готов к реализации. Блокирующих проблем не обнаружено.

{If APPROVED_WITH_CHANGES}
✅ План одобрен. Исправления применены автоматически.

{If NEEDS_REVISION}
⚠️ Требуется доработка. Критические проблемы требуют ручной ревизии плана.
Ключевые проблемы:
- {critical finding 1}
- {critical finding 2}

{If REJECTED}
❌ План имеет фундаментальные проблемы. Рекомендуется создать новый план с другим подходом.
Причины:
- {reason 1}
- {reason 2}
```

---

## EXAMPLES

<examples>

<example name="critical-missing-file">
**Input**: Plan step says "Modify `src/features/balance/api.ts`"

**Phase 1 verification**: 
- Glob `src/features/balance/api.ts` → not found
- Glob `**/balance/**/api.ts` → found `src/features/balance/lib/api.ts`

**Phase 3 classification**: CRITICAL (implementation will fail)

**Phase 4 reflection**:
```markdown
### CRITICAL (Blockers)

**C1: File path incorrect**
- **Dimension**: Feasibility
- **Location**: Step 3, Modify section
- **Issue**: File `src/features/balance/api.ts` does not exist in codebase
- **Impact**: Implementation will fail when trying to modify non-existent file
- **Evidence**: Glob search returned no results for exact path
- **Recommendation**: Update to correct path `src/features/balance/lib/api.ts` (verified to exist)
```

**Phase 5 update plan**:
- Corrects file path in Step 3 from `src/features/balance/api.ts` to `src/features/balance/lib/api.ts`
- Adds Version History entry documenting correction

**Phase 6 notification**:
```
✅ Ревью плана завершено

План: GAMES-123--balance-refactor.plan.md
Версия: v1 → v2

Результаты:
- 🔴 Critical: 1
- 🟠 High: 0
- 🟡 Medium: 0

Оценка: APPROVED_WITH_CHANGES

Внесены исправления:
- Исправлен путь к файлу API: src/features/balance/lib/api.ts

Рефлексия: .cursor/reflections/GAMES-123--review-2026-02-27T15-30-00.reflection.md

✅ План одобрен. Исправления применены автоматически.
```
</example>

<example name="high-pattern-issue">
**Input**: Plan references `src/old-component.tsx` as pattern

**Phase 1 verification**:
- Read `src/old-component.tsx`
- Check component structure: uses `export const Component = () =>` (arrow function) and `React.FC` type
- Check against `.cursor/rules/01-games-frontend-standards.mdc`: requires named functions, no React.FC

**Phase 3 classification**: HIGH (will create technical debt)

**Phase 4 reflection**:
```markdown
### HIGH (Important)

**H1: Pattern reference uses deprecated approach**
- **Dimension**: Pattern Consistency
- **Location**: Step 2, Pattern Reference column
- **Issue**: `src/old-component.tsx` uses arrow function and React.FC type, violating project rules
- **Impact**: New code will follow deprecated patterns, creating technical debt and inconsistent codebase
- **Evidence**: 
  - File shows: `export const OldComponent: React.FC<Props> = () => {`
  - Rule requires: `export function ComponentName(props: IProps) {` with `ComponentName.displayName`
- **Recommendation**: Replace with `src/features/balance/balance.tsx` as pattern (verified compliant with named function, displayName, I prefix for interface)
```

**Phase 5 update plan**:
- Updates pattern reference in File Changes table from `src/old-component.tsx` to `src/features/balance/balance.tsx`
- Adds note in Decisions: "Pattern reference corrected during review — old-component.tsx uses deprecated arrow function style"

**Phase 6 notification**:
```
✅ Ревью плана завершено

План: GAMES-456--new-feature.plan.md
Версия: v1 → v2

Результаты:
- 🔴 Critical: 0
- 🟠 High: 1
- 🟡 Medium: 0

Оценка: APPROVED_WITH_CHANGES

Внесены исправления:
- Обновлена ссылка на паттерн: balance.tsx вместо old-component.tsx (устаревший паттерн)

Рефлексия: .cursor/reflections/GAMES-456--review-2026-02-27T15-45-00.reflection.md

✅ План одобрен. Исправления применены автоматически.
```
</example>

<example name="approved-clean-plan">
**Input**: Plan with all paths verified, patterns valid, steps clear

**Phase 1 verification**: All 15 file references verified, all pattern references comply with rules

**Phase 3 classification**: Only 1 LOW finding (optional performance metric)

**Phase 4 reflection**:
```markdown
## Diagnosis (RBT Framework)

### 🌹 Roses (Strengths)

- Well-structured step dependencies: clear execution order with no circular deps
- All file paths verified: 15/15 paths exist and are correct
- Pattern references valid: 3/3 patterns follow project conventions (named functions, displayName, I/T/E prefixes)
- Measurable verification criteria: specific commands and expected outcomes
- Appropriate risk mitigation: feature flag strategy for gradual rollout

### 🌱 Buds (Opportunities)

- Performance metrics could be added to verification (Lighthouse score benchmark)

### 🌵 Thorns (Issues)

None

### LOW (Minor)

**L1: Consider adding performance metrics**
- Optional performance benchmark would catch regressions: add "Lighthouse Performance score ≥ 90" to verification

**Overall**: APPROVED
```

**Phase 5 update plan**: 
- Adds optional performance verification step
- Increments version v1 → v2
- Adds Version History entry: "Plan review — validation passed, optional performance metric added"

**Phase 6 notification**:
```
✅ Ревью плана завершено

План: GAMES-789--game-list-optimization.plan.md
Версия: v1 → v2

Результаты:
- 🔴 Critical: 0
- 🟠 High: 0
- 🟡 Medium: 0
- 🟢 Low: 1

Оценка: APPROVED

Внесены улучшения:
- Добавлена метрика производительности в верификацию (опционально)

Рефлексия: .cursor/reflections/GAMES-789--review-2026-02-27T16-00-00.reflection.md

✅ План готов к реализации. Блокирующих проблем не обнаружено.
```
</example>

</examples>

---

## DIMENSION CHECKLISTS

### 1. Completeness
- [ ] All files needing changes listed
- [ ] Migration steps if refactoring
- [ ] Rollback plan if risky changes
- [ ] Error handling for new APIs
- [ ] Tests in verification section
- [ ] Documentation updates if API changes
- [ ] Feature flags if experimental

### 2. Feasibility
- [ ] Each step executable as written
- [ ] No circular dependencies
- [ ] External dependencies available
- [ ] Backend APIs exist if needed
- [ ] Complexity appropriate
- [ ] Time estimates realistic (if provided)

### 3. Dependencies
- [ ] Step dependencies explicit and correct
- [ ] Import paths match actual locations
- [ ] Redux slices exist if referenced
- [ ] Shared components exist if used
- [ ] APIs/endpoints exist if called
- [ ] Feature flags exist if checked

### 4. Pattern Consistency
- [ ] Component structure follows standards (named functions, displayName, I/T/E prefixes)
- [ ] FSD layer placement correct (features/, widgets/, entities/, shared/)
- [ ] TypeScript patterns follow rules (no any, strict mode)
- [ ] Naming follows conventions (kebab-case files, PascalCase components)
- [ ] No anti-patterns (arrow functions for components, React.FC, default exports)
- [ ] Pattern references are valid examples

### 5. Risk Assessment
- [ ] Breaking changes have mitigation
- [ ] Large refactors have rollback plan
- [ ] Feature flags for high-risk changes
- [ ] Performance implications considered
- [ ] Security checked (XSS, injection)
- [ ] Accessibility regressions prevented

### 6. Clarity
- [ ] Each step has one clear action
- [ ] File paths complete from project root
- [ ] Technical terms used correctly
- [ ] No ambiguous language ("accordingly", "fix it", "handle it")
- [ ] Verification criteria measurable (not "works well")
- [ ] Dependencies explicit (not "after other steps")

---

## APPROVAL CRITERIA

| Status | Criteria |
|--------|----------|
| **APPROVED** | Zero CRITICAL, zero HIGH, file paths verified, patterns valid, clear implementation path, measurable success criteria |
| **APPROVED_WITH_CHANGES** | Zero CRITICAL, some HIGH (easily fixable), overall approach sound, changes made without redesign |
| **NEEDS_REVISION** | One+ CRITICAL or multiple HIGH, significant gaps, but core approach salvageable |
| **REJECTED** | Multiple CRITICAL, fundamental approach flawed, better to start fresh, violates core project principles |

---

## VALIDATION BEST PRACTICES

**Independent validation**:
- Treat plan as hypothesis to test, not truth to confirm
- Read files to verify claims rather than trusting them
- Search for alternative patterns before accepting proposed ones
- Question architectural decisions: "why not X instead?"

**Constructive criticism**:
- Be specific: "Step 3 is unclear" → "Step 3: specify which prop to add to GameCard"
- Be helpful: suggest right pattern when criticizing wrong one
- Be fair: acknowledge good plans, don't invent issues

**Risk focus**:
- Prioritize high-impact risks over low-impact improvements
- Consider blast radius: how many users affected if fails?
- Think about recovery: can we roll back easily?
- Flag security and performance issues as HIGH minimum

**Practical perspective**:
- Some theoretical "best practices" don't matter in practice — use judgment
- Perfect is enemy of done — don't block for minor style issues
- Context matters — hack OK for experiment, not for production

---
