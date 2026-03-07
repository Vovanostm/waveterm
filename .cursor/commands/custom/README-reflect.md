# Reflect Command — Universal Reflection Agent

Universal command for creating comprehensive reflections when deviations detected between planned and actual work.

## Overview

`/custom/reflect` analyzes why implementation diverged from plan, extracts learnings, and generates corrective guidance using:
- **RBT Framework** (Rose-Bud-Thorn): What worked, what's promising, what failed
- **PreFlect Taxonomy**: Classification of planning errors for systematic improvement

## Invocation

### From other commands (async, non-blocking)

```typescript
Task({
  subagent_type: "generalPurpose",
  description: "Create reflection analysis",
  prompt: `/custom/reflect

**Trigger**: {plan | analyze | user | implementation}
**Branch**: {branch-name}
**Plan file**: {path} (v{N})
**Source file**: {analysis-report-path or task-description}

**Deviations detected**:
1. {Type}: {Description}
   - File: {path}:{line}
   - Planned: {spec}
   - Actual: {implementation}
   - Severity: {minor|moderate|major|critical}

**User corrections** (optional):
- {Correction}: {Before} → {After}

Create comprehensive reflection analyzing root cause and generating corrective guidance.`
});
```

### Direct user invocation

```bash
/custom/reflect
```

Agent will ask for context (branch, deviations, source files).

## Invoking Commands

### Plan Command (`/custom/plan`)

**When**: Phase 0 detects deviations between plan specifications and actual code
**How**: Async Task (non-blocking) launched in Phase 0D
**Context**: Branch, plan file, deviation list with file paths and severity

### Analyze Command (`/custom/analyze`)

**When**: Phase 7 finds plan deviations during code analysis
**How**: Synchronous Task (offers plan update after reflection)
**Context**: Branch, analysis report, plan file, deviation findings with confidence

### Implementation Commands

**When**: Implementation errors, post-mortems, manual user request
**How**: Direct or Task invocation with error context
**Context**: Task description, error logs, affected files

## Output

**File**: `.cursor/reflections/{branch}--{ISO8601_timestamp}.reflection.md`

**Sections**:
1. **Context**: Goal, planned vs implemented vs required
2. **Completed Work**: Features delivered, files modified, todos completed
3. **RBT Diagnosis**: 🌹 Roses, 🌱 Buds, 🌵 Thorns (2-5 each)
4. **Root Cause Analysis**: Category, cascading chain, evidence
5. **User Corrections**: Manual fixes, reasoning, learnings
6. **PreFlect Taxonomy**: Planning error classification
7. **Corrective Guidance**: Future actions, doc updates, code patterns (3-5 each)
8. **Action Items**: Immediate + follow-up tasks

## Notification (Russian)

```
📝 Рефлексия создана: .cursor/reflections/{filename}

**Контекст**: {source} | Ветка: {branch} | Серьёзность: {severity}

**Диагностика (RBT)**:
🌹 Roses: {rose 1}, {rose 2}
🌱 Buds: {bud 1}, {bud 2}
🌵 Thorns: {thorn 1}, {thorn 2}

**Первопричина**: {category} — {description}
**Каскад**: {error_1} → {error_2} → {final_symptom}

**Action items**: {count} задач
**Уверенность анализа**: {X}%

Полный отчёт: {filepath}
```

## Frameworks

### RBT (Rose-Bud-Thorn)

- **🌹 Roses**: What worked well (successes, correct patterns, quality code)
- **🌱 Buds**: Partial success, opportunities (incomplete but promising)
- **🌵 Thorns**: Failures, problems (broken features, violations, bugs)

### PreFlect Taxonomy (Planning Errors)

- **Insufficient constraint verification**: Assumptions instead of checks
- **Ineffective tool/pattern selection**: Wrong tool or pattern for context
- **Shallow content verification**: Surface-level review, missed issues
- **Missing design validation**: Design specs not verified (Figma, mockups)
- **Incomplete requirement analysis**: Misunderstood requirements, missed edge cases

## Example Invocation from Plan Command

```typescript
// Phase 0D in /custom/plan when deviations found:
Task({
  subagent_type: "generalPurpose",
  description: "Create reflection analysis",
  prompt: `/custom/reflect

**Trigger**: plan
**Branch**: GAMES-123-balance-display
**Plan file**: .cursor/plans/GAMES-123--balance-feature.plan.md (v1)

**Deviations detected**:
1. Design mismatch: Padding value incorrect
   - File: components/balance-display/balance-display.module.css:15
   - Planned: padding: 16px (from Figma)
   - Actual: padding: 12px
   - Severity: moderate

2. Quality gap: Tests planned but not created
   - File: No test file in components/balance-display/
   - Planned: balance-display.test.tsx with RTL tests
   - Actual: Test file missing
   - Severity: high

**User corrections**:
- Changed padding from 12px to 16px manually
- Asked: "Почему тесты не созданы?"

Create comprehensive reflection analyzing root cause and generating corrective guidance.`
});
```

## Benefits

### Modularity
- Single universal reflection agent
- No duplication across commands (plan, analyze, implement)
- Update reflection logic in one place

### Consistency
- Same RBT + PreFlect framework across all reflections
- Standardized output format
- Predictable quality

### Maintainability
- Commands simply invoke `/custom/reflect` with context
- Less token usage in command prompts
- Easier to enhance reflection capabilities

### Learning System
- Captures all deviations systematically
- Generates corrective guidance
- Builds knowledge base in `.cursor/reflections/` directory
- Action items feed back into AGENTS.md, rules, skills

## File Naming Convention

```
.cursor/reflections/{branch}--{ISO8601_timestamp}.reflection.md
```

**Example**: `GAMES-123-balance-display--2026-03-02T14-30-00.reflection.md`

**Format**: `YYYY-MM-DDTHH-mm-ss` (filesystem-safe, no colons in time)

## Integration with Plans

When reflection detects plan issues:
1. Reflection file links to plan: `plan_file: .cursor/plans/{filename}`
2. Plan links back: `reflections: [".cursor/reflections/{filename}"]`
3. Action items guide plan updates (version increment, spec corrections)
4. Learnings available for future planning via reflection file review

## Confidence Threshold

**Target**: 85% (comprehensive analysis with actionable insights)

**Lower acceptable when**: Context incomplete, limited evidence, complex multi-cause failures

**Confidence based on**:
- Evidence quality (code analysis: verified | inferred | unavailable)
- Plan comparison (direct | inferred | N/A)
- User feedback (explicit | implicit | none)

## Use Cases

| Use Case | Trigger | Context Provided |
|----------|---------|------------------|
| Plan deviation | `/custom/plan` Phase 0D | Plan file, deviated code, user corrections |
| Analysis findings | `/custom/analyze` Phase 7 | Analysis report, plan file, findings |
| Implementation error | Post-mortem | Error logs, affected files, requirements |
| Manual review | User request | User-specified files and description |
| CI/CD failure | Automated | Build logs, test failures, branch context |

---

**Created**: 2026-03-02
**Version**: 1.0
**Location**: `.cursor/commands/custom/reflect.md`
**Dependencies**: None (universal standalone command)
