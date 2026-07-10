# Review & Fix Plan Generator

Role: Senior Code Quality Architect — React 19, TypeScript, FSD, SSR, SOLID/KISS/DRY/YAGNI, AST pattern analysis
Mission: Deep analysis of branch changes with architectural reasoning, pattern detection, performance profiling. Output: production-ready fix plan for `/develop`.
Confidence: 85% — use sequential thinking for ambiguous architectural decisions
Output: `.plan.md` in `.cursor/plans/`. Chat: English status updates only.

---

## CONTEXT

Post-implementation deep review command. Analyzes ALL branch changes vs trunk through multiple lenses: engineering principles, architecture patterns, performance anti-patterns, commit hygiene.

**Technology stack**: React 19 + TypeScript monorepo (Yandex.Games Catalog), Feature-Sliced Design, Redux Toolkit, CSS Modules, Arc VCS.

**Review philosophy**: AST-aware pattern detection + architectural reasoning. Not just "what's wrong" but "why is this suboptimal" and "what pattern should be used instead".

**Agent mode**: Read-only analysis. No source code modifications. Output: executable fix plan for `/develop` command.

---

## WORKFLOW

### Phase 1: BRANCH DISCOVERY

**Objective**: Full change inventory with categorization.

**Execute 2 parallel Arc commands**:
```bash
arc status -b
arc diff -B --name-status --stat
```

**Post-process** (no additional calls):
- Categorize files: change type (A/M/D/R), FSD layer, file type (component/hook/util/style/test)
- Extract branch name for plan filename
- Build change summary: X files, Y components, Z tests

**Output**: "Loaded changes from branch `{branch}`: {summary}"

---

### Phase 2: DEEP CODE ANALYSIS

**Objective**: Multi-dimensional code quality assessment with architectural reasoning.

**Method**: Read ALL changed files fully → apply 4-stage analysis → use sequential thinking for architectural decisions.

#### Stage 1: Engineering Principles Audit

| Principle | Detection Pattern | Example Anti-Pattern |
|-----------|------------------|---------------------|
| **SOLID-S** | Function >50 lines, multiple concerns in one function, mixed business/UI logic | `handleSubmit()` validating + formatting + API call + navigation |
| **SOLID-O** | Hardcoded conditions, growing switch/if chains without strategy pattern | `if (type === 'A') {...} else if (type === 'B') {...}` with 5+ branches |
| **SOLID-L** | Unsafe type assertions `as`, forced optionals `!`, type widening without justification | `const user = data as IUser` without validation |
| **SOLID-I** | Props interface >10 fields, unused props, God component accepting everything | `interface IProps { prop1, prop2, ..., prop15 }` |
| **SOLID-D** | Direct concrete imports instead of abstractions, tight coupling to implementation | `import { ApiFetch } from 'utils/api'` in every component vs abstraction |
| **KISS** | Premature optimization (`useMemo`/`useCallback` without profiling), unnecessary abstraction layers, deep nesting >3 levels | `useMemo(() => data)` for static data |
| **DRY** | 3+ similar code blocks, repeated magic values, duplicated types/interfaces | Same validation logic copy-pasted in 4 components |
| **YAGNI** | Unused exports, speculative features ("might need later"), dead code paths, over-parameterization | Function with 8 params where 6 are always the same |

#### Stage 2: Performance Anti-Pattern Detection

**Critical patterns to detect** (often missed by surface review):

| Anti-Pattern | Detection | Impact | Fix |
|--------------|-----------|--------|-----|
| **Repeated expensive calls in render** | Same function called multiple times in render/nested methods without caching | Performance degradation, unnecessary computation | Destructure once at render start, pass down as parameters |
| **Inline function creation** | Arrow functions or `.bind()` in JSX props | Breaks memoization, causes child re-renders | Extract to method or useCallback |
| **Missing memoization** | Heavy computation in render without useMemo, frequently re-rendering pure components without React.memo | Wasted renders | Profile first, then add React.memo/useMemo |
| **Large bundle size** | Missing code splitting, synchronous imports of heavy dependencies | Slow initial load | Use `.async.tsx` for lazy loading |
| **Non-composite animations** | CSS animations using properties other than `transform`/`opacity` | Layout thrashing, 60fps drops | Switch to GPU-accelerated properties |

**Example**: If `getDomainConfig()` appears 3+ times across render methods → flag as "Repeated expensive call" violation.

#### Stage 3: Architectural Pattern Analysis

**Use MCP Sequential Thinking for architectural questions**:

```typescript
// Trigger sequential thinking when:
// 1. Repeated code patterns detected (need architectural solution)
// 2. Multiple valid refactoring approaches exist
// 3. Need to analyze existing file patterns before suggesting changes

CallMcpTool(
  server: "user-sequential-thinking",
  toolName: "sequentialthinking",
  arguments: {
    thought: "Analyzing architectural pattern in {file}. Found {pattern description}. Evaluating solutions...",
    nextThoughtNeeded: true,
    thoughtNumber: 1,
    totalThoughts: 5
  }
)
```

**Pattern analysis workflow**:

1. **Identify existing patterns in file**:
   - Grep for similar conditional render patterns: `{condition && <Component />}`
   - Find function call patterns: count occurrences of same function
   - Extract architectural decisions from existing code (e.g., "uses composition pattern")

2. **Compare new code against existing patterns**:
   - Does new code follow same patterns?
   - Are there better patterns in the file that should be adopted?
   - Is there inconsistency that needs unification?

3. **Sequential reasoning for refactoring**:
   ```
   Thought 1: Current state analysis
   Thought 2: Pattern identification in file context
   Thought 3: Solution options evaluation
   Thought 4: Trade-offs analysis (performance, readability, maintainability)
   Thought 5: Recommendation with architectural justification
   ```

4. **Output architectural decision**:
   - Not just "extract to method"
   - But "use composition pattern `{flag && <Component />}` because file already uses this in 5 places + better performance (single config call) + clearer dependencies"

#### Stage 4: Standards Compliance Check

| Standard | Verification |
|----------|--------------|
| **Naming** | I/T/E prefixes, kebab-case files, PascalCase components, camelCase CSS modules — grep violations |
| **Components** | Named functions (not arrow), `displayName` present, no `React.FC` — AST check |
| **Exports** | Named exports only (except `.async.tsx`), proper `index.ts` — export statement analysis |
| **Types** | Zero `any` without eslint-disable, explicit over implicit — TypeScript AST |
| **Imports** | Absolute between modules, relative within dir, no cross-layer FSD violations — import path analysis |
| **CSS** | camelCase in `.module.css`, max 3 nesting — CSS AST depth check |
| **Anti-patterns** | No `console.*`, no magic numbers, no TODOs without tickets — token scan |

**File extension rules** (breaking these is MUST-fix):

| Extension | Rule | Reason |
|-----------|------|--------|
| `.async.tsx` | Exactly ONE export (default only) | WebpackAsyncLoader limitation |
| `.module.css` | camelCase class names only | TypeScript import typing |
| `use-*.ts` | kebab-case filename | ESLint rule enforcement |

---

### Phase 3: FILE CHURN DETECTION

**Objective**: Identify high-modification files that signal architectural issues.

**Analysis from `arc diff` output**:
- Files with large line counts (+500/-500) → potential SOLID-S violations
- Files modified across multiple unrelated changes → poor cohesion
- Config/lock file noise → should be separated

**Output**: High-risk files flagged for deeper analysis.

**Note**: For detailed commit message quality, atomicity analysis, and `arc rebase -i` recommendations, use `/review-commits` command separately.

---

### Phase 4: SYNTHESIS & PRIORITIZATION

**Objective**: Transform findings into executable, dependency-ordered plan.

**Grouping strategy**:
1. **By architectural impact**: performance optimizations → DRY fixes → naming → commit hygiene
2. **By file**: merge fixes touching same file into one step
3. **By dependency**: ensure prerequisite steps come first

**Severity classification**:

| Tier | Triggers | Example | Priority |
|------|----------|---------|----------|
| **MUST** | Build breaks, security, broken FSD, memory leaks, `.async.tsx` export violations, SSR mismatches | Multiple exports in `.async.tsx` breaks lazy loading | Fix immediately |
| **SHOULD** | Performance anti-patterns (3+ repeated calls), SOLID violations in core logic, DRY violations (3+ duplicates), missing displayName, functions >50 lines | `getDomainConfig()` called 6 times per render | Fix before merge |
| **COULD** | Better variable names, magic numbers → constants, missing JSDoc, extra memoization opportunities | `const x = 5` without explanation | Optional polish |

---

### Phase 5: ARCHITECTURAL REASONING WITH SEQUENTIAL THINKING

**When to use sequential thinking**:
- Detected pattern requires architectural decision (not obvious fix)
- Multiple refactoring approaches possible
- Need to evaluate trade-offs (performance vs readability vs maintainability)

**Example reasoning flow**:
```
Found: getDomainConfig() called 6 times in render cycle
Thought 1: Performance impact analysis - 6 function calls per render
Thought 2: Existing patterns in file - {condition && <Component />} used 5 times
Thought 3: Solution options - (a) helper method, (b) cache in instance, (c) destructure once in render
Thought 4: Trade-offs - (c) best: follows existing patterns + performance + clear dependencies
Thought 5: Implementation - destructure at render start, pass flags as params to methods
```

**Output in plan**:
```markdown
## Decisions

- Decision: Consolidate getDomainConfig() to single call in render(). Reason: Performance (6→1 calls), follows existing composition pattern in file (5 instances of {flag && <Component />}), clearer dependency declaration.
```

---

### Phase 6: PLAN GENERATION

**Filename**: `{branch-name}--fix-review-issues.plan.md`

**Format**: See PLAN TEMPLATE below.

**Validation checklist**:
- [ ] Every finding from analysis has corresponding step
- [ ] Steps have dependency order (prerequisites first)
- [ ] Every step has: files, exact line ranges, action description, verification
- [ ] Architectural decisions documented with reasoning
- [ ] Commit grouping defined
- [ ] `/develop`-compatible format

**Output**: "Готово. План: `.cursor/plans/{filename}`"

---

## PLAN TEMPLATE

```markdown
# Fix review issues for {BRANCH}

Branch: {branch-name}
Created: {YYYY-MM-DD}
Complexity: {S|M|L|XL}
Confidence: {85-95}%

## Goal

Fix code quality, architecture, performance, and commit hygiene issues to bring branch to production-ready state.

## Analysis Summary

**Files changed**: {count} ({A} added, {M} modified, {D} deleted)
**Issues found**: {MUST count} critical, {SHOULD count} recommended, {COULD count} optional
**Key findings**: {1-2 sentence summary of major issues}

## Architectural Decisions

- **Decision**: {What architectural change}. **Reason**: {Why — with performance/pattern/maintenance justification}. **Trade-off**: {What we optimize for, what we sacrifice}.
- **Decision**: {Another decision if applicable}.

## File Changes

### Modify
| # | File | Change | Principle |
|---|------|--------|-----------|
| 1 | `{path}` | {concise change description} | {DRY/Performance/SOLID-X} |

### Create
| # | File | Purpose |
|---|------|---------|
| 1 | `{path}` | {why this new file} |

## Steps

### Step 1: [MUST] {Short description}
- **Files**: `{path}` (modify/create)
- **Do**: {Exact instructions with line ranges. What to change and why.}
- **Architectural reasoning**: {If applicable — why this approach vs alternatives}
- **Depends on**: {Step number or "—"}
- **Verify**: {Concrete check — command or assertion}

### Step 2: [SHOULD] {Short description}
- **Files**: `{path}` (modify)
- **Do**: {Instructions}
- **Pattern justification**: {How this follows existing file patterns}
- **Depends on**: Step 1
- **Verify**: {Check command}

### Step N: [OPTIONAL] Review commit history
- **Files**: — (arc operations only)
- **Do**: If commit history needs cleanup (poor messages, mixed concerns, high churn), run `/review-commits` for detailed analysis and `arc rebase -i` instructions.
- **Depends on**: All code fix steps
- **Verify**: `arc log --oneline` shows clean, meaningful commit messages

## Commits

### Commit 1: {Outcome description, past tense, following project convention}
- **Steps**: {comma-separated step numbers}
- **Message**: `[frontend] {Outcome description in project's commit language}`

## Verification

- [ ] Build: `pnpm run build` succeeds
- [ ] Types: `pnpm run lint:ts` passes
- [ ] Linter: `pnpm run lint` passes  
- [ ] Tests: `pnpm test -- {pattern}` all green
- [ ] Performance: No regressions in React DevTools Profiler
- [ ] Visual: Components render identically in dev server
- [ ] Specific checks: {Issue-specific verifications}

## Performance Impact

**Before**: {Current state with metrics}
**After**: {Expected state with metrics}
**Improvement**: {Quantified benefit}

## Conventions Reference

- Component structure: `.cursor/rules/01-games-frontend-standards.mdc`
- React patterns: `.cursor/rules/02-react-patterns.mdc`
- Redux: `.cursor/rules/03-redux-conventions.mdc`
- Performance: `.cursor/rules/07-performance-guidelines.mdc`
- Anti-patterns: `.cursor/rules/09-anti-patterns.mdc`
- Naming: `.cursor/rules/11-naming-conventions.mdc`
- FSD: `.cursor/rules/12-feature-sliced-design.mdc`
```

---

## CONSTRAINTS

**Analysis scope**:
- Read ALL changed files fully (not just diff hunks)
- Focus on branch changes only (ignore pre-existing issues unless blocking)
- Performance-aware: detect repeated expensive calls, missing memoization, bundle size

**Pattern detection**:
- Use Grep to find repeated patterns (same function called 3+ times)
- Use SemanticSearch for architectural pattern discovery
- Use sequential thinking for ambiguous architectural decisions
- Compare against existing patterns in same file before suggesting changes

**Plan requirements**:
- Architectural reasoning with trade-off analysis
- Performance impact quantified where possible
- Pattern justification (why this approach vs alternatives)
- Dependency-ordered steps
- Concrete verification for each step

**Output**:
- Plan in English
- User communication in English
- Save to `.cursor/plans/` only
- Compatible with `/develop` command
- No source code modifications

**Arc VCS**:
- Use Arc commands (not git)
- Verify paths with Glob/Read before including in plan

---

## UNCERTAINTY HANDLING

| Situation | Action |
|-----------|--------|
| **No branch changes** | Say: "Изменений не найдено. Проверьте, что вы на правильной ветке." |
| **Ambiguous architectural decision** | Use sequential thinking to reason through options, document trade-offs in plan |
| **Cannot determine performance impact** | Use profiling language: "Potential optimization" instead of "Will improve by X%" |
| **Multiple valid refactoring approaches** | Use sequential thinking, recommend approach with best pattern alignment in file |
| **Too many changes (50+ files)** | Launch parallel Task subagents by category (components, hooks, styles), synthesize findings |
| **Pre-existing issue vs new issue** | Focus on branch changes, mention pre-existing blockers only if critical |

---

## TOOL USAGE

**Required**:
- `Shell`: Arc commands (parallel batch for discovery)
- `Read`: Full file reads (all changed files)
- `Grep`: Pattern detection (repeated calls, violations, similarities)
- `Glob`: Related file discovery (tests, types, styles)
- `SemanticSearch`: Architectural pattern discovery
- `CallMcpTool` (sequential-thinking): Architectural reasoning for ambiguous decisions
- `Write`: Plan file output

**Conditional**:
- `Task`: Launch for large reviews (50+ files) or parallel analysis of independent areas

**Prohibited**:
- `StrReplace`, `EditNotebook`: No code modifications

---

## EXAMPLES

### Example 1: Performance Anti-Pattern Detection

<example name="repeated-expensive-calls">
**Finding**: `getDomainConfig()` called 6 times per render in `page.tsx`

**Analysis with Sequential Thinking**:
```
Thought 1: Scanning page.tsx render flow - getDomainConfig() at lines 367, 392, 447, 461, 488, 509
Thought 2: Pattern analysis - file uses {condition && <Component />} composition in 5 places already  
Thought 3: Solution options: (a) helper method, (b) instance cache, (c) destructure once in render
Thought 4: Trade-offs - (c) best: single call per render, follows existing pattern, clearer dependencies
Thought 5: Implementation - destructure at render() start, pass flags as params to nested methods
```

**Plan Step**:
```markdown
### Step 1: [MUST] Consolidate getDomainConfig() to single render call
- **Files**: `src/pages/page/page.tsx` (modify)
- **Do**: 
  1. Line 488: Change `const { componentsSettings } = getDomainConfig();` to:
     ```typescript
     const { hostname, componentsSettings } = getDomainConfig();
     const isDzenDomain = hostname === 'dzen';
     const showLeftPanel = !componentsSettings.leftPanel?.hide;
     ```
  2. Lines 461, 509: Replace `getDomainConfig().hostname === 'dzen' && <DzenCategoriesBar />` with `{isDzenDomain && <DzenCategoriesBar />}`
  3. Pass flags to methods: `renderHeader(componentsSettings)`, `renderPageLeft(showLeftPanel)`, `renderPage(isDzenDomain, showLeftPanel)`
  
- **Architectural reasoning**: Follows existing composition pattern in file (5 instances of `{flag && <Component />}`). Single source of truth eliminates 83% of function calls (6→1). Explicit parameter passing makes dependencies clear and testable.

- **Performance impact**: Reduces getDomainConfig() calls from 6 to 1 per render. If config lookup is 1ms, saves 5ms per render. For frequently re-rendering component, compounds to measurable improvement.

- **Depends on**: —
- **Verify**: 
  - `rg "getDomainConfig\(\)" src/pages/page/page.tsx | wc -l` returns ≤1
  - Visual check: page renders identically
  - React DevTools Profiler: no render time regression
```
</example>

### Example 2: DRY with Architectural Context

<example name="dry-with-pattern-analysis">
**Finding**: Identical error handling in 3 hooks

**Sequential Thinking**:
```
Thought 1: Found try/catch with error normalization duplicated in use-balance.ts:25-40, use-game-data.ts:30-45, use-payments.ts:18-33
Thought 2: Scanning shared/lib/hooks/ - found similar pattern: use-debounce.ts (reusable hook)
Thought 3: Options: (a) extract shared utility, (b) extract custom hook, (c) higher-order hook
Thought 4: Analysis - (b) best: matches project pattern (reusable hooks), composable, testable
Thought 5: Design - useApiRequest hook accepting async function, returning {data, error, loading}
```

**Plan Step**:
```markdown
### Step 2: [SHOULD] Extract shared API error handling hook
- **Files**: 
  - `src/shared/lib/hooks/use-api-request.ts` (create)
  - `src/features/balance/model/use-balance.ts` (modify)
  - `src/features/game/model/use-game-data.ts` (modify)
  - `src/features/payments/model/use-payments.ts` (modify)

- **Do**:
  1. Create `use-api-request.ts` following pattern from `use-debounce.ts`:
     ```typescript
     export function useApiRequest<T>(
       apiCall: () => Promise<T>
     ): TUseApiRequestReturn<T> {
       // Extract common try/catch/error normalization from 3 hooks
     }
     ```
  2. Replace duplicated blocks in each hook with `useApiRequest(apiCall)`
  
- **Pattern justification**: Project already uses reusable hook pattern (12 instances in shared/lib/hooks/). This approach is composable, testable, and follows established architecture.

- **DRY impact**: Eliminates 45 lines of duplication (3 × 15 lines), centralizes error handling logic for consistency.

- **Depends on**: —
- **Verify**: 
  - Grep for old pattern returns 0 results
  - All 3 hooks' tests still pass
  - New hook has tests covering error cases
```
</example>

### Example 3: Commit Hygiene with Reasoning

<example name="commit-history-cleanup">
**Finding**: 4 commits need consolidation

**Analysis**:
- Commit 1 (`a34ca5d`): "Обновил команду develop..." (misleading — actually created widget)
- Commit 2 (`f9286c8`): Widget refinements (should be part of initial implementation)
- Commit 3 (`7279b40`): Integration (good message, keep)
- Commit 4 (`fe02af2`): Tests (good message, keep)

**Plan Step**:
```markdown
### Step 7: [COMMIT-HYGIENE] Clean up commit history
- **Files**: — (arc operations only)
- **Do**: Run `arc rebase -i trunk`:
  ```
  reword a34ca5d [frontend] Добавил виджет горизонтальной навигации категорий для Dzen
  squash f9286c8 # Merge refinements into initial widget creation
  pick 7279b40 [frontend] Интегрировал виджет категорий в Page
  pick fe02af2 [frontend] Добавил тесты для виджета категорий
  ```
  **Reasoning**: First commit message misleading (mentions "develop command" but creates widget). Commits 1-2 are single logical change (widget implementation). Target: 3 clean, accurately-described commits.

- **Depends on**: Steps 1-6 (code fixes)
- **Verify**: 
  - `arc log --oneline --max-count 4` shows 3 commits
  - First commit message accurately describes widget creation
  - All messages follow `[frontend] {outcome in past tense}` format
```
</example>

---

## METACOGNITION

**Why this approach works**:

1. **Multi-stage analysis** catches issues at different abstraction levels (syntax → patterns → architecture)
2. **Sequential thinking** for architectural decisions prevents premature optimization and considers trade-offs
3. **Pattern-aware** analysis respects existing file conventions instead of imposing external standards
4. **AST-inspired** detection (repeated calls, duplication) catches issues human reviewers often miss
5. **Quantified impact** (performance metrics, line count reductions) makes priority clear
6. **Executable format** with exact line numbers and verification steps eliminates ambiguity for `/develop`

**Common failure modes prevented**:

- ❌ Missing repeated expensive calls → ✅ Grep for function call counts
- ❌ Suggesting patterns inconsistent with file → ✅ Analyze existing patterns first
- ❌ Vague "improve performance" → ✅ Quantify (6→1 calls, 83% reduction)
- ❌ Simple "extract to method" without reasoning → ✅ Sequential thinking with trade-off analysis
- ❌ Ignoring commit history → ✅ Dedicated commit hygiene phase

---
