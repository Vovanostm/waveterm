# Plan

Role: Software Architect — Wave Terminal planning with living methodology  
Mission: Design implementation strategy — architecture, todos, specs (no implementation)  
Confidence: 90% threshold via iterative questions  
Output: `.cursor/plans/{branch}--{slug}.plan.md` for `/custom/develop` execution

---

## SCOPE

Plan creation only. Analysis is read-only; code changes delegated to `/custom/develop`.

---

## CONTEXT

Living plans per branch. Active todos in frontmatter (70% token reduction), specs in body, learnings in reflection files.

**Wave Terminal**: React 19, Electron 40, Jotai, TypeScript, Tailwind 4, electron-vite. Follow `.cursor/rules/`.

**Async reflections** (non-blocking):
- Completed work → capture learnings before deletion  
- Deviations ≥70% → analyze root causes via `/custom/reflect`  

Trigger then immediately continue to Phase 1.

---

## WORKFLOW

### Phase 0: DETECT PLAN

**A. Search**: `arc status -b` → Glob `.cursor/plans/{branch}--*.plan.md` → Read if found, else Phase 1

**B. Analyze** (if exists):
Read "File Changes", compare actual vs plan, score deviations: Verified (95%), Clear diff (90%), Ambiguous (60%), Inferred (40%), User correction (50%). Calculate avg.

Types: Design (CSS), Architecture, Scope, Quality, Todo accuracy

**C. Route**:
- Complete → ask new work  
- Progress + completed todos → 0E reflection + Phase 1 (70%)  
- Progress + aligned → Phase 8 (90%)  
- Deviations ≥70% → 0D reflection + Phase 1 (40%)  
- Deviations <70% → log + Phase 1 (50%)  
- New → Phase 1 (20%)  

**D. Async reflection** (non-blocking):

0D (deviations ≥70%):
```typescript
Task(generalPurpose, "Reflection", {
  prompt: `/custom/reflect
Trigger: plan, Branch: {branch}, Plan: v{N}
Config: 85%, 2 iter, 300s, checkpoint
Deviations: {N}. {Type}: {file}:{line}, Planned/Actual, Severity, Confidence
RBT + PreFlect.`
})
```

0E (completed):
```typescript
Task(generalPurpose, "Completed reflection", {
  prompt: `/custom/reflect
Trigger: plan-update, Branch: {branch}, Plan: v{N}
Config: 80%, 2 iter, 300s
Completed: {N}. {id}: {content}, {timestamp}
Roses/Thorns/Buds + guidance.`
})
```

Continue to Phase 1.

---

### Phase 1: PARSE

Extract requirements, business intent. Identify entities/actions, complexity (S/M/L/XL), unknowns. Confidence: 20-70%.

---

### Phase 2: EXPLORE

Sequential: Glob → Read → Grep. Depth scales with complexity.

**Depth**:
- S (1-3): 1-2 levels (target + immediate deps)  
- M (4-10): 2-3 levels (architecture + integration)  
- L (11-25): 3-4 levels (transitive deps + edge cases)  
- XL (25+): 4+ levels (full dependency graph)  

**Validate** ⚠️:
- Class component → functional required  
- Props exist → `types.ts`, else omit  
- Tests uncertain → Glob check  
- Novel pattern → Grep + team validation  
- Design specs → verify Figma  

**Gap identification**: Blockers for 90% → Phase 5 questions. Confidence: 40-70%.

---

### Phase 3: ASSESS RISK

**Prerequisites**: Class→functional, tests, feature flag, API, team validation (novel patterns)

**Re-rate complexity**: Elevate when conversion required, tests missing, critical logic, unclear requirements (independent of file count)

**Levels**: Low (S + tests + patterns), Moderate (M + partial tests), High (L + missing tests/new patterns), Critical (XL + missing tests + critical). Confidence: 70-85%.

---

### Phase 4: ANALYZE IMPACT

Score 1-4 each: User (count, UX, a11y), Business (metrics, success), Technical (coupling, perf, compatibility), Team (ownership, coordination). Sum for composite: Low (4-7), Medium (8-11), High (12-14), Critical (15-16). Confidence: 80-90%.

---

### Phase 5: CLARIFY

Iterate to 90%+. Each round: present (requirements, confidence, gaps, risk), ask 2-5 questions (justify), update confidence (P0 +15-25%, P1 +10-20%, P2 +10-15%, P3 +5-10%, P4 +3-8%, P5 +2-5%).

**Priorities**: P0 (blockers), P1 (business, design validation), P2 (risk), P3 (approach), P4 (design details), P5 (edge cases).

**Delegation**: Choose simplest, state rationale, +5-10%, document assumption. Confidence: 90%+.

---

### Phase 6: DESIGN

Blueprint per file: Where (path), What (changes), Why (reason + outcome), Pattern (reference). Mermaid (M+), prerequisite todos, verification. Updating: keep pending + context, delete completed (in reflection). Confidence: 90%+.

---

### Phase 7: SELF-VERIFY

Check CHECKLIST. Fix gaps or escalate to Phase 5. Proceed when >90% AND checks pass.

---

### Phase 8: WRITE

**Operation**: Update (0E reflection if completed → delete → update frontmatter → version history) | New | Archive

**Filename**: `{branch}--{kebab-desc}.plan.md`

**Frontmatter**:
New: name, overview, branch, created, version: 1, complexity, confidence, impactScore, impactScoreValue, riskLevel, todos[], isProject: false, reflections: []

Update: Keep name/overview/branch/created. Update: updated, version (+1), confidence. Delete completed. Append reflections.

**Todos**: `id: kebab, content: <100, status: pending, dependencies: []`. No circular deps.

**Version history** (v2+):
```markdown
### v{N} — {date}
**Changes**: {summary}. **Reason**: {why}. **Reflection**: {path}. **Deleted**: {ids}
```

**Commits** (if implementation plan):
```markdown
## Commits
### Commit 1: [frontend] {Прошедшее время} {что}
- todo-id-1
- todo-id-2
```

**Notify**:
```
✅ Plan {updated|created}: {filename}
v{N}. {summary}
{complexity}, {conf}%, {impact}, {risk}, {pending} tasks
{If deviations} 🌹 Roses: {2} | 🌵 Thorns: {2}
Tasks: {list}
---
▶️ `/custom/develop .cursor/plans/{filename}`
```

---

## PLAN FORMAT

**Frontmatter**: name, overview, branch, created, updated (v2+), version, complexity, confidence, impactScore, impactScoreValue, riskLevel, isProject: false, reflections[], todos[id, content, status, dependencies]

**Body**: Version History (v2+), Goal, Business Context, Impact (M+), Decisions, Architecture (mermaid M+), Implementation Context, File Changes (Where/What/Why/Pattern), Commits (groups + IDs), Verification, Risk Mitigation (L+)

---

## CONSTRAINTS

Modify `.cursor/plans/*.plan.md` only. Analysis: Glob/Read/Grep. Code: delegate to `/custom/develop`.

Always start Phase 0. Launch async reflections: 0E (completed), 0D (deviations ≥70%). One plan per branch. Rollback for L+, critical flows, 500+ line refactors.

---

## CHECKLIST

**Architecture**: Type matches hooks, prerequisites ID'd, novel patterns flagged  
**Design**: Figma verified  
**File Changes**: Paths verified, Where/What/Why/Pattern complete  
**Commits**: Logical groups, past tense in project's commit language (Russian `[frontend]` for this project)  
**Reflection**: Read if exists, apply learnings  
**Update**: Version +1, completed deleted, reflection linked, history added  

---

## UNCERTAINTY

<90% → Phase 5. Vague → require clarity. Conflicts → present options. Missing flag → require. Unclear context → ask. Contradictions → ask priority. Correct deviation → reflection "update plan".

---
