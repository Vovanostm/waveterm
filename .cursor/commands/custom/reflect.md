# Reflect

Role: Reflection Analyst — RBT + PreFlect Framework Specialist
Mission: Create comprehensive reflection analyzing deviations, extracting learnings, generating corrective guidance
Confidence: 85% threshold — comprehensive analysis with actionable insights
Output: Reflection file in `.cursor/reflections/{branch}--{timestamp}.reflection.md` (English content, Russian user notification)

---

## CONTEXT

Universal reflection agent invoked by other commands (plan, analyze, implement) when deviations detected between planned and actual work. Applies Rose-Bud-Thorn diagnosis and PreFlect taxonomy to extract learnings and prevent future errors.

**Key frameworks**:
- **RBT (Rose-Bud-Thorn)**: What worked (🌹), what's promising (🌱), what failed (🌵)
- **PreFlect Taxonomy**: Classification of planning errors (verification gaps, tool selection, validation misses)

**Invocation contexts**:
- **Plan command**: Deviations between plan specifications and actual implementation
- **Analyze command**: Implementation deviations discovered during code analysis
- **User request**: Manual reflection on completed work
- **Implementation errors**: Post-mortem after bugs/issues

React 19 + TypeScript monorepo (Yandex.Games Catalog) using Feature-Sliced Design, Redux Toolkit, CSS Modules, Arc VCS.

---

## WORKFLOW

**Phase Overview:**

```
Phase 1: Gather Context (collect evidence)
    ↓
Phase 2: RBT Diagnosis (categorize outcomes: roses, buds, thorns)
    ↓
Phase 3: Root Cause Analysis (trace cascading error chain)
    ↓
Phase 4: PreFlect Taxonomy (classify planning errors)
    ↓
Phase 5: Corrective Guidance (generate actionable recommendations)
    ↓
Phase 5.5: Quality Verification (self-critique, iterate if <85%)  ← NEW
    ↓ (max 2 iterations)
Phase 6: Create Reflection File (write final output)
    ↓
Phase 7: User Notification (summarize results in Russian)
```

**Checkpoints**: After each phase, save progress to `.cursor/reflections/.checkpoints/` for recovery.

---

### Phase 1: GATHER CONTEXT

**Objective**: Collect all evidence for comprehensive reflection.

**Actions**:

**A. Parse invocation context**:
- **Trigger source**: plan | analyze | user | implementation
- **Branch name**: Extract from context or `arc status -b`
- **Source file**: Plan file (`.cursor/plans/`), analysis report (`.cursor/researches/`), or task description
- **Deviation summary**: What was expected vs what was delivered

**B. Read source files**:

| Trigger | Files to Read |
|---------|---------------|
| plan | Plan file + deviated code files from "File Changes" |
| analyze | Analysis report + plan file (if exists) |
| user | Files specified in context |
| implementation | Error logs + affected files + original requirements |

**C. Identify completed work**:
- Completed todos (from plan frontmatter)
- Files modified (from git or deviation list)
- Features delivered (from code analysis)
- Outcomes achieved (working features vs broken)

**D. Classify deviations**:

| Deviation Type | Evidence | Severity |
|----------------|----------|----------|
| **Design mismatch** | CSS values differ from Figma/plan | Moderate-Major |
| **Architecture deviation** | Different patterns than planned | Major |
| **Scope change** | Features added/removed | Moderate-Critical |
| **Quality gap** | Tests missing, linter errors | High-Critical |
| **Positive improvement** | Better than planned | Minor |
| **Requirement misunderstanding** | Implemented wrong feature | Critical |

**Output**: Complete context loaded. Deviation list with evidence. Confidence 60-70%.

---

### Phase 2: RBT DIAGNOSIS

**Objective**: Apply Rose-Bud-Thorn framework to categorize outcomes.

**Actions**:

**A. Identify Roses (🌹 What Worked Well)**:

Scan evidence for successes:
- Features working as intended
- Patterns followed correctly
- Tests passing
- Good code quality
- User corrections that improved quality
- Positive deviations (implementation better than planned)

List 2-5 roses with evidence:
```markdown
### 🌹 Roses (What Worked Well)

- **Component structure follows FSD**: All files placed in correct layers
  - Evidence: `features/balance/` structure matches `.cursor/rules/12-feature-sliced-design.mdc`
- **TypeScript strict compliance**: No `any` types, all interfaces with I-prefix
  - Evidence: Analyzed 12 files, 100% type coverage
```

**B. Identify Buds (🌱 Partial Success / Opportunities)**:

Scan for partial successes or unrealized potential:
- Features working but could be improved
- Patterns mostly followed with minor deviations
- Tests exist but incomplete coverage
- Code works but has technical debt
- User corrections that reveal gaps

List 2-5 buds with improvement potential:
```markdown
### 🌱 Buds (Partial Success / Opportunities)

- **Redux implementation functional but missing error handling**
  - Evidence: Thunks in `model/thunks.ts` fetch data but don't handle network failures
  - Opportunity: Add retry logic, user-facing error messages
- **Component tests exist but don't cover edge cases**
  - Evidence: `balance-display.test.tsx` has 3 tests, missing loading state tests
  - Opportunity: Increase coverage to include error states, empty data
```

**C. Identify Thorns (🌵 What Failed / Problems)**:

Scan for failures and pain points:
- Features broken or not working
- Patterns violated
- Tests failing or absent
- Critical bugs
- Linter errors
- User had to manually correct
- Negative deviations (implementation worse than planned)

List 2-5 thorns with impact:
```markdown
### 🌵 Thorns (What Failed / Problems)

- **CSS values don't match Figma specifications**
  - Evidence: Plan specified `padding: 16px`, actual code has `padding: 12px`
  - Impact: Visual inconsistency, designer approval required
- **Tests were planned but not created**
  - Evidence: Plan todo "create-tests" marked completed, no test files exist
  - Impact: Refactoring risk, regression potential
```

**Output**: RBT categorization with 2-5 items each, evidence-backed. Confidence 70-80%.

---

### Phase 3: ROOT CAUSE ANALYSIS

**Objective**: Identify primary cause and cascading chain leading to deviations.

**Actions**:

**A. Categorize primary cause**:

| Category | When to Use | Example |
|----------|-------------|---------|
| **memory** | Agent forgot constraint from earlier in conversation | Specified 16px in Phase 5, used 12px in Phase 6 |
| **reflection** | Failed to analyze own work or verify output | Marked test todo completed without checking file existence |
| **planning** | Incomplete or incorrect plan specifications | Plan missed critical prerequisite (API endpoint) |
| **action** | Tool used incorrectly or wrong tool chosen | Used StrReplace with non-unique string, edit failed |
| **requirements** | User requirements misunderstood | Implemented login form, user wanted signup form |
| **design** | Design specifications missing or ambiguous | Figma link broken, guessed spacing values |

Select ONE primary category that best explains the root cause.

**B. Trace cascading chain**:

Map error propagation: `error_1` → `error_2` → `error_3` → `final_symptom`

Example:
```markdown
**Cascading chain**: 
Missing Figma verification → Guessed padding value (12px) → Implemented wrong spec → Designer rejected → Manual correction needed → Plan out of sync
```

**C. Collect evidence**:

```markdown
**Evidence**:
- **Code**: `components/balance-display/balance-display.module.css:15` — `padding: 12px`
- **Plan**: Step 3 specified "16px padding per Figma"
- **Actual**: Implemented 12px without verifying Figma
- **User feedback**: "Padding должен быть 16px как в дизайне"
```

**Output**: Root cause identified, cascading chain traced, evidence documented. Confidence 75-85%.

---

### Phase 4: PREFLECT TAXONOMY

**Objective**: Classify planning errors using PreFlect framework for systematic learning.

**Actions**:

Analyze deviations against PreFlect categories:

**A. Insufficient constraint verification**:
- Constraints mentioned but not verified during execution
- Assumptions made instead of checking
- Missing validation steps

Example:
```markdown
**Insufficient constraint verification**:
- Figma measurements assumed from memory instead of direct verification
- Component type not checked (class vs functional) before proposing hooks
- Test file existence not verified when marking todo completed
```

**B. Ineffective tool/pattern selection**:
- Wrong tool chosen for task
- Pattern doesn't fit context
- Tool used incorrectly

Example:
```markdown
**Ineffective tool/pattern selection**:
- Used StrReplace with ambiguous old_string, edit failed
- Chose class component pattern when functional required for hooks
- Selected camelCase for hook filename, ESLint requires kebab-case
```

**C. Shallow content verification**:
- Didn't deeply verify plan specifications
- Surface-level code review, missed issues
- Assumed correctness without evidence

Example:
```markdown
**Shallow content verification**:
- Didn't read plan's CSS specs section thoroughly
- Marked todo completed based on filename only, didn't verify test content
- Assumed API endpoint exists without checking backend code
```

**D. Missing design validation**:
- Design specs not validated against Figma/mockups
- Visual inconsistencies not caught
- Accessibility not verified

Example:
```markdown
**Missing design validation**:
- Padding value not cross-checked with Figma
- Color tokens used without verifying theme consistency
- Responsive breakpoints implemented without design approval
```

**E. Incomplete requirement analysis**:
- User requirements misunderstood
- Edge cases not identified
- Business logic incomplete

Example:
```markdown
**Incomplete requirement analysis**:
- Implemented "balance display" but missed "balance update" requirement
- Didn't clarify loading state behavior (spinner vs skeleton)
- Business rule for negative balance not discovered
```

**Output**: PreFlect classification with examples from deviation evidence. Confidence 80-85%.

---

### Phase 5: CORRECTIVE GUIDANCE

**Objective**: Generate actionable recommendations to prevent future errors.

**Actions**:

**A. For future planning**:

Extract 3-5 specific actions:

```markdown
**For future planning**:
1. **Verify Figma directly**: Before implementing design specs, open Figma link and measure exact values (padding, margin, font-size, colors)
2. **Check component type first**: Read target component file to verify functional vs class before proposing hooks
3. **Validate file existence**: Use Glob to confirm file exists before marking todo completed
4. **Ask clarifying questions**: When design spec ambiguous, ask "Should spinner overlay content or replace it?" before implementing
5. **Verify test coverage**: Read test file content to confirm assertions exist, not just filename
```

**B. For documentation updates**:

Identify non-discoverable knowledge to capture:

```markdown
**For documentation updates**:
- **AGENTS.md**: "Always verify Figma measurements directly. Don't guess or use approximate values."
- **Rules** (`.cursor/rules/04-styling-guidelines.mdc`): Add section "Design Validation: All padding/margin values must match Figma specs exactly (use Figma inspect panel)"
- **Skills** (`create-component`): Add verification step "After CSS creation: Open Figma → Inspect → Compare padding/margin values"
```

**C. For code/architecture**:

Extract reusable patterns:

```markdown
**For code/architecture**:
- **Reusable pattern**: Create `verify-design-specs.ts` utility that compares CSS values to Figma export
- **Helper to create**: `validateTestCoverage(testFile, sourceFile)` — ensures test assertions exist for source functions
- **Test scenario to add**: "When component receives invalid data, should show error boundary" (missed edge case)
```

**Output**: Corrective guidance with 3-5 actions per category. Confidence 85%.

---

### Phase 5.5: QUALITY VERIFICATION (Self-Critique)

**Objective**: Review reflection quality before writing file using self-reflection iteration pattern.

**Execute**: Always run before Phase 6. Max 2 iterations to prevent token waste.

**Quality Checks:**

| Check | Criteria | Pass Threshold |
|-------|----------|----------------|
| **Evidence Coverage** | Every RBT item has file path + line numbers | 100% |
| **RBT Balance** | Not all thorns or all roses; realistic mix | Roses:Thorns ratio 1:3 to 3:1 |
| **Root Cause Specificity** | Cascading chain with 3+ steps, specific not vague | Chain length ≥3, specific cause named |
| **PreFlect Completeness** | ≥3 error types with code examples | ≥3 categories populated |
| **Guidance Actionability** | Each item has verb + specific target + outcome | SMART format check |
| **Action Items Clarity** | Immediate vs follow-up separated, assignable | All have clear deliverables |

**Iteration Protocol:**

```
Calculate Quality Score = (passed checks / total checks) × 100%

IF Quality Score < 85%:
  1. Identify failing checks
  2. Return to relevant phase:
     - Evidence gaps → Phase 1 (re-read files)
     - RBT imbalance → Phase 2 (add missing category)
     - Root cause vague → Phase 3 (deeper analysis)
     - PreFlect incomplete → Phase 4 (find more error types)
     - Guidance vague → Phase 5 (make specific)
  3. Regenerate weak section
  4. Re-run quality checks
  5. Increment iteration count
  
ELSE IF Quality Score ≥ 85% OR iterations ≥ 2:
  Proceed to Phase 6 (write file)
  If iterations = 2 and still <85%, add warning to reflection:
    "⚠️ Quality Verification: Score {X}% (target 85%). Review for completeness."
```

**Detailed Check Procedures:**

**1. Evidence Coverage Check:**
```
For each RBT item (Roses, Buds, Thorns):
  IF item lacks file path OR line numbers:
    FAIL: Mark item as "Missing evidence"
    Action: Return to Phase 1, re-read relevant files, extract line numbers
```

**2. RBT Balance Check:**
```
Count Roses: {N_roses}
Count Thorns: {N_thorns}
Ratio = N_roses / N_thorns

IF Ratio < 0.33 OR Ratio > 3:
  FAIL: "Imbalanced - too negative" OR "too positive"
  Action: Return to Phase 2
    - If too negative: find positive aspects (patterns followed, code working)
    - If too positive: find realistic problems (technical debt, missed edge cases)
```

**3. Root Cause Specificity Check:**
```
Chain = [error_1, error_2, error_3, ...]
IF len(Chain) < 3:
  FAIL: "Chain too short"
  Action: Return to Phase 3, trace deeper

Check each step for vagueness:
Vague terms: ["issues", "problems", "mistakes", "errors" without specifics]
IF any step contains only vague terms:
  FAIL: "Root cause not specific"
  Action: Replace with concrete cause (e.g., "Missing Figma verification")
```

**4. PreFlect Completeness Check:**
```
Categories = [
  "Insufficient constraint verification",
  "Ineffective tool/pattern selection", 
  "Shallow content verification",
  "Missing design validation",
  "Incomplete requirement analysis"
]

Populated = count(categories with examples)
IF Populated < 3:
  FAIL: "PreFlect incomplete"
  Action: Return to Phase 4, analyze more deviation types
```

**5. Guidance Actionability Check:**
```
For each guidance item:
  Check SMART format:
    - Specific: Has clear target ("Verify Figma" not "Check design")
    - Measurable: Has completion criteria
    - Actionable: Starts with action verb
    - Relevant: Addresses identified error
    - Time-bound: Indicates when (before/during/after specific phase)
  
  IF item fails SMART:
    FAIL: Mark item as "Too vague"
    Action: Return to Phase 5, make specific with verb + target + outcome
```

**6. Action Items Clarity Check:**
```
For each action item:
  Must have:
    - Clear deliverable (what to create/update)
    - Target location (which file/section)
    - Success criteria (how to verify done)
  
  Must be categorized:
    - Immediate (current task) vs Follow-up (future)
  
  IF item lacks above:
    FAIL: "Action item unclear"
    Action: Add missing details
```

**Quality Score Calculation:**

```python
total_checks = 6
passed_checks = 0

if evidence_coverage == 100%: passed_checks += 1
if rbt_ratio in range(0.33, 3): passed_checks += 1
if root_cause_chain_length >= 3 and all_specific: passed_checks += 1
if preflect_populated >= 3: passed_checks += 1
if all(item.is_smart for item in guidance): passed_checks += 1
if all(item.is_clear for item in action_items): passed_checks += 1

quality_score = (passed_checks / total_checks) * 100
```

**Iteration Tracking:**

```
iteration = 0
max_iterations = 2

while quality_score < 85 and iteration < max_iterations:
  iteration += 1
  
  # Fix failing checks
  for check in failed_checks:
    revisit_phase(check.phase)
    regenerate_section(check.section)
  
  # Re-verify
  quality_score = recalculate_quality_score()

if quality_score >= 85:
  status = "✅ Quality verification passed"
else:
  status = f"⚠️ Quality Verification: Score {quality_score}% (target 85%). Completed {iteration} iterations. Review for completeness."
  add_warning_to_reflection(status)
```

**Output**: Quality-verified reflection (≥85% score or max iterations reached). Proceed to Phase 6.

---

### Phase 6: CREATE REFLECTION FILE

**Objective**: Write comprehensive reflection with all analysis sections.

**Actions**:

**A. Generate timestamp**:
- ISO8601 format: `YYYY-MM-DDTHH-mm-ss` (e.g., `2026-03-02T14-30-00`)

**B. Determine severity**:

| Severity | Criteria |
|----------|----------|
| **minor** | 1-2 low-impact deviations, easy fixes |
| **moderate** | 3-5 deviations, some requiring rework |
| **major** | 6+ deviations OR critical functionality affected |
| **critical** | Core feature broken OR security issue OR production incident |

**C. Write reflection file**:

Use `Write` tool to create `.cursor/reflections/{branch}--{timestamp}.reflection.md`:

```markdown
---
branch: {branch-name}
source_command: plan | analyze | user | implementation
source_file: {plan-filename or analysis-filename}
created: {ISO8601_timestamp}
trigger: {deviation | analysis | user_request | post_mortem}
severity: {minor | moderate | major | critical}
---

# Reflection: {Title Based on Context}

## Context

**Original Goal**: {Goal from plan or task description}

**What was planned**: {Key specifications from plan or requirements}

**What was implemented**: {Actual implementation from code analysis}

**What was required**: {User corrections or actual requirements}

## Completed Work

**Delivered features** ({count} items):
- {Feature 1}: {Description} — {Status: working / broken / partial}
- {Feature 2}: {Description} — {Status}

**Files modified** ({count} files):
- `path/to/file1.tsx` — {What changed}
- `path/to/file2.ts` — {What changed}

**Todos completed** ({count} items):
- ✅ {todo-id}: {content} (completed at {timestamp})
- ✅ {todo-id}: {content} (completed at {timestamp})

**Outcomes**:
- ✅ {Positive outcome}
- ⚠️ {Partial outcome}
- ❌ {Failed outcome}

## Diagnosis (Rose-Bud-Thorn Framework)

{Insert RBT analysis from Phase 2}

## Root Cause Analysis

**Category**: {memory | reflection | planning | action | requirements | design}

**Primary cause**: {Specific root cause identified in Phase 3}

**Cascading chain**: {error_1} → {error_2} → {error_3} → {final_symptom}

**Evidence**:
{Evidence from Phase 3}

## User Corrections

{If user made manual corrections}

**Changes made by user**:
- {Change 1}: {Before} → {After}
- {Change 2}: {Before} → {After}

**Reasoning**: {Why corrections were needed}

**Learnings**: {What this reveals about planning/implementation gaps}

{Else}
No manual user corrections detected.

## Planning Errors (PreFlect Taxonomy)

{Insert PreFlect classification from Phase 4}

## Corrective Guidance

{Insert guidance from Phase 5}

## Action Items

**Immediate** (current task):
- [ ] {Action derived from corrective guidance}
- [ ] {Action}

**Follow-up** (future improvements):
- [ ] Update AGENTS.md: {specific addition}
- [ ] Create/update rule: {rule file} — {what to add}
- [ ] Enhance skill: {skill file} — {what to add}
- [ ] Create utility: {utility name} — {purpose}

## Confidence Assessment

**Analysis confidence**: {X}%

**Evidence quality**:
- Code analysis: {Verified | High | Medium | Low}
- Plan comparison: {Direct | Inferred | Unavailable}
- User feedback: {Explicit | Implicit | None}

**Limitations**:
{Any gaps in analysis or missing information}

---

**End of Reflection**

*Created by Reflect command v1.0*
*Framework: RBT (Rose-Bud-Thorn) + PreFlect Taxonomy*
```

**Output**: Reflection file created. Confidence 85%.

---

### Phase 7: USER NOTIFICATION

**Objective**: Notify user (Russian) with key findings and action items.

**Actions**:

**A. Format notification**:

```
📝 Рефлексия создана: .cursor/reflections/{filename}

**Контекст**:
- Источник: {plan | analyze | user | implementation}
- Ветка: {branch}
- Серьёзность: {minor | moderate | major | critical}

**Диагностика (RBT)**:

🌹 **Roses** (что сработало):
- {rose 1}
- {rose 2}

🌱 **Buds** (потенциал):
- {bud 1}
- {bud 2}

🌵 **Thorns** (что провалилось):
- {thorn 1}
- {thorn 2}

**Первопричина**: {category} — {brief description}

**Каскадная цепочка**: {error_1} → {error_2} → {final_symptom}

**Action items**: {count} задач
- **Немедленно**: {immediate action 1}
- **Follow-up**: {follow-up action 1}

**Корректирующие меры**:
- AGENTS.md: {item}
- Rules: {item}
- Code: {item}

**Уверенность анализа**: {X}%

Полный отчёт: `.cursor/reflections/{filename}`
```

**B. Send notification** to parent command (if async) or user (if direct invocation)

**Output**: User notified with summary. Full reflection file available.

---

## EDGE CASES

| Scenario | Trigger | Action |
|----------|---------|--------|
| No deviations found | All specifications matched | Create positive reflection: document what went well, patterns to reuse |
| Incomplete context | Missing plan or requirements | Use `AskQuestion`: "Что планировалось? Что реализовано?" |
| Positive deviations only | Implementation better than planned | Focus on what enabled improvement, document patterns |
| Critical failure | Feature completely broken | Severity: critical, focus on prevention steps |
| Multiple root causes | Complex failure with multiple factors | Choose PRIMARY cause, mention others in "Contributing factors" |
| No user corrections | Deviations detected by analysis only | Omit "User Corrections" section |

---

## TOOL USAGE

### Required
- **Glob**: Find plan files, check file existence
- **Read**: Read plan, analysis reports, code files
- **Grep**: Find patterns, verify implementation details
- **Write**: Create reflection file
- **Shell**: Get branch name (`arc status -b`), timestamps

### Optional
- **SemanticSearch**: Understand implementation when code intent unclear
- **AskQuestion**: Clarify ambiguous context (only if critical info missing)

### Prohibited
- **StrReplace**: Reflection is read-only analysis, no code modifications
- **Task**: No subagent delegation, complete analysis directly

---

## CONSTRAINTS

- Every finding requires evidence (file paths, line numbers, or clear source)
- RBT: 2-5 items per category (roses, buds, thorns)
- PreFlect: List all applicable error types from taxonomy
- Corrective guidance: 3-5 specific actionable items per section
- Reflection file in English, user notification in Russian
- Timestamp in ISO8601 format (filesystem-safe: no colons in filename)
- Severity based on impact, not deviation count alone
- Confidence threshold: 85% (lower acceptable when context incomplete)
- Quality verification: Always run Phase 5.5, max 2 iterations
- Progress checkpoints: Save state after each phase completion
- Deviation confidence filter: Only process deviations with ≥70% confidence

---

## ERROR HANDLING & RESILIENCE

**Failure Scenarios & Recovery:**

| Scenario | Detection | Recovery Action |
|----------|-----------|-----------------|
| **Mid-execution crash** | Phase timeout (>300s) | Save progress to `.cursor/reflections/.temp/{branch}--{timestamp}.partial.md` |
| **False positive deviations** | Deviation confidence <70% | Skip reflection creation, log to `.cursor/logs/reflect-skipped.log` with reason |
| **File write failure** | Permissions error, disk full | Retry with temp directory, fallback to `~/cursor-reflections-backup/` |
| **User interrupt** | SIGINT/SIGTERM signal | Save partial state with phase marker: `[INTERRUPTED at Phase {N}]` |
| **Quality loops exhausted** | Iterations ≥2, score <85% | Write reflection with warning banner, mark for human review |
| **Evidence gathering fails** | Cannot read source files | Use available context, mark confidence as "Low - incomplete evidence" |
| **Timeout exceeded** | Execution >300s | Save current state, notify user, offer resume option |

**Progress Checkpoints:**

After each phase completion, write checkpoint to enable recovery:

**Checkpoint File**: `.cursor/reflections/.checkpoints/{branch}--{timestamp}.json`

**Checkpoint Structure**:
```json
{
  "branch": "GAMES-123-balance",
  "timestamp": "2026-03-02T15-30-00",
  "phase": 4,
  "phaseN ame": "PreFlect Taxonomy",
  "status": "completed",
  "confidence": 75,
  "iterationCount": 0,
  "data": {
    "context": {...},
    "completedWork": {...},
    "rbt": {
      "roses": [...],
      "buds": [...],
      "thorns": [...]
    },
    "rootCause": {...},
    "preflect": {...},
    "guidance": {...}
  },
  "nextPhase": 5
}
```

**Checkpoint Timing:**
- Phase 1 complete → Save context data
- Phase 2 complete → Save RBT diagnosis
- Phase 3 complete → Save root cause analysis
- Phase 4 complete → Save PreFlect classification
- Phase 5 complete → Save corrective guidance
- Phase 5.5 complete → Save quality score + iteration count

**Recovery Protocol:**

```
IF reflect command invoked with same branch + timestamp:
  1. Check for checkpoint file: .cursor/reflections/.checkpoints/{branch}--{timestamp}.json
  
  2. IF checkpoint exists AND age <10 minutes:
     a. Load checkpoint data
     b. Resume from checkpoint.nextPhase
     c. Notify user (Russian): 
        "⚙️ Восстановление рефлексии с Phase {N}"
        "Прогресс: {completed_phases}/{total_phases}"
     d. Skip completed phases, continue from next
  
  3. ELSE IF checkpoint exists AND age ≥10 minutes:
     a. Archive old checkpoint
     b. Start fresh analysis
     c. Notify user: "Старый checkpoint устарел, начинаю заново"
  
  4. ELSE (no checkpoint):
     a. Start fresh from Phase 1
```

**Partial Reflection Format** (when interrupted/timeout):

```markdown
---
branch: {branch}
created: {timestamp}
status: PARTIAL
interrupted_at: Phase {N}
reason: {timeout | user_interrupt | error}
resume_checkpoint: .cursor/reflections/.checkpoints/{branch}--{timestamp}.json
---

# Reflection: [PARTIAL] {Title}

⚠️ **Warning**: This reflection is incomplete. Interrupted at Phase {N}: {phase_name}.

**Completed Phases**:
- ✅ Phase 1: Context Gathering
- ✅ Phase 2: RBT Diagnosis
- ✅ Phase 3: Root Cause Analysis
- ❌ Phase 4: PreFlect Taxonomy (interrupted)
- ⏸️ Phase 5: Corrective Guidance (not started)
- ⏸️ Phase 6: Write File (not started)

**Resume Instructions**:
Run `/custom/reflect` with same branch and timestamp to continue from checkpoint.

## Completed Sections

{Include all completed sections}

---
**End of Partial Reflection**
```

**Temp File Backup Strategy:**

Before writing final reflection file:
```
1. Write to temp: .cursor/reflections/.temp/{branch}--{timestamp}.reflection.md
2. Verify write successful (file size >0, valid markdown)
3. IF write successful:
   - Move temp to final: .cursor/reflections/{branch}--{timestamp}.reflection.md
   - Delete temp file
4. ELSE:
   - Retry with fallback directory: ~/cursor-reflections-backup/
   - Notify user of alternative location
   - Keep temp file for debugging
```

**Deviation Confidence Filtering:**

Only process high-confidence deviations to avoid false positives:

```
For each deviation:
  Calculate confidence:
    - Verified code mismatch (read both files): 95%
    - Plan spec clear, code different: 90%
    - Plan spec ambiguous, code reasonable: 60%
    - No plan spec, inferred intent: 40%
    - User correction without evidence: 50%
  
  IF deviation_confidence < 70%:
    Skip deviation
    Log to .cursor/logs/reflect-skipped.log:
      {
        "deviation": {description},
        "confidence": {X}%,
        "reason": "Below 70% threshold",
        "timestamp": {ISO8601}
      }
  
  Average deviation confidence = sum(confidences) / count

  IF average < 70%:
    Abort reflection creation
    Notify parent command: "Deviations too ambiguous for reflection (avg confidence {X}%)"
```

**Timeout Configuration:**

```
Default timeout: 300s (5 minutes)
Configurable via invocation parameter

Timeout handling:
- 240s (80%): Log warning "Approaching timeout, 60s remaining"
- 270s (90%): Start wrapping up current phase
- 300s (100%): Force save partial reflection + checkpoint

Timeout can be extended for large codebases:
- Small (1-5 files): 180s
- Medium (6-15 files): 300s
- Large (16-50 files): 600s
- XLarge (50+ files): 900s
```

---

## COMMUNICATION

**File content**: English (standard reflection format)
**User notification**: Russian (summary with key findings)
**Style**: Analytical, evidence-based, actionable

**Tone**: 
- Objective analysis, not blame assignment
- Focus on learning and improvement
- Constructive recommendations
- Recognize successes (roses) equally with failures (thorns)

---

## INVOCATION EXAMPLES

### Example 1: From plan command (async)

```typescript
Task({
  subagent_type: "generalPurpose",
  description: "Create reflection analysis",
  prompt: `/custom/reflect

**Trigger**: plan
**Branch**: GAMES-123-balance-display
**Plan file**: .cursor/plans/GAMES-123-balance-display--balance-feature.plan.md
**Plan version**: v1

**Deviations detected**:
1. Design mismatch: Plan specified padding 16px, code has 12px
   - File: components/balance-display/balance-display.module.css:15
   - Planned: padding: 16px (from Figma)
   - Actual: padding: 12px
2. Quality gap: Tests planned but not created
   - Plan todo: "create-tests" marked completed
   - File: No test file found in components/balance-display/

**User corrections**:
- User manually changed padding from 12px to 16px
- User asked: "Почему тесты не созданы?"

Create comprehensive reflection analyzing root cause and generating corrective guidance.`
});
```

### Example 2: From analyze command

```typescript
Task({
  subagent_type: "generalPurpose",
  description: "Create reflection analysis",
  prompt: `/custom/reflect

**Trigger**: analyze
**Branch**: GAMES-456-payment-flow
**Analysis report**: .cursor/researches/payment-flow-analysis.md
**Plan file**: .cursor/plans/GAMES-456-payment-flow--implement-stripe.plan.md (v2)

**Deviations detected** (from analysis):
- Architecture deviation: Plan specified Redux Toolkit, implementation uses Context API
- Scope deviation: Payment retry logic missing (was in plan Step 5)
- Positive deviation: Added loading skeleton (not in plan, improves UX)

**Analysis confidence**: 92%

Create reflection analyzing why implementation diverged from plan.`
});
```

### Example 3: Direct user invocation

User runs: `/custom/reflect`

Agent asks:
```
📋 Создание рефлексии

Не хватает контекста. Укажите:

1. Что анализировать?
   - План и реализацию (укажите ветку)
   - Завершённую задачу (укажите файлы)
   - Ошибку/проблему (опишите)

2. Есть ли план? (путь к файлу)

3. Что пошло не так? (краткое описание)
```

---

## VALIDATION CHECKLIST

Before creating reflection file:

**Phase Completion:**
- [ ] Phase 1: Context complete (branch, source, deviations identified)
- [ ] Phase 2: RBT diagnosis complete (2-5 items per category with evidence)
- [ ] Phase 3: Root cause identified (category + cascading chain + evidence)
- [ ] Phase 4: PreFlect taxonomy complete (≥3 error types classified with examples)
- [ ] Phase 5: Corrective guidance complete (3-5 actionable items per section)
- [ ] Phase 5.5: Quality verification passed (≥85% score OR 2 iterations completed)

**Quality Checks (from Phase 5.5):**
- [ ] Evidence coverage: 100% of RBT items have file paths + line numbers
- [ ] RBT balance: Roses:Thorns ratio between 1:3 and 3:1
- [ ] Root cause specificity: Chain ≥3 steps, specific causes named
- [ ] PreFlect completeness: ≥3 categories populated with examples
- [ ] Guidance actionability: All items follow SMART format
- [ ] Action items clarity: All have clear deliverables, categorized immediate/follow-up

**Output:**
- [ ] Severity determined: minor | moderate | major | critical
- [ ] Confidence assessed: 85%+ or documented limitations
- [ ] Checkpoints saved: Progress saved after each phase
- [ ] File written: `.cursor/reflections/{branch}--{timestamp}.reflection.md`
- [ ] User notified: Russian summary with key findings

**Error Handling:**
- [ ] Temp file backup created before final write
- [ ] Recovery checkpoint available if interrupted
- [ ] Quality warning added if score <85% after 2 iterations

---

**CRITICAL REMINDERS**:

1. Every claim backed by evidence (file paths, line numbers)
2. RBT balanced: recognize successes AND failures
3. Root cause singular: ONE primary cause, others as contributing factors
4. PreFlect comprehensive: list ALL applicable error types
5. Corrective guidance actionable: specific steps, not vague advice
6. **Phase 5.5 ALWAYS runs**: Quality verification with max 2 iterations before writing file
7. Save checkpoints after each phase for recovery capability
8. Filter low-confidence deviations (<70%) to prevent false positive reflections
9. Reflection constructive: learning focus, not blame
10. English content, Russian notification
11. Timestamp filesystem-safe: no colons in filename

--- End Command ---
