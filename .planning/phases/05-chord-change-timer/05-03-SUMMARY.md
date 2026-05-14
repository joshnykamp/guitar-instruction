---
phase: 05-chord-change-timer
plan: "03"
subsystem: chord-change-timer
tags: [roster, score-history, drizzle, server-component, ROST-05]
dependency_graph:
  requires:
    - src/lib/chords.ts
    - src/lib/db/schema.ts (chordTimerScore table)
    - src/app/dashboard/students/[studentId]/page.tsx (IDOR guard)
  provides:
    - src/components/roster/score-history-table.tsx (real data rendering)
    - src/app/dashboard/students/[studentId]/page.tsx (chordTimerScore query)
  affects: []
tech_stack:
  added: []
  patterns:
    - Drizzle select query scoped to studentId with desc orderBy
    - Conditional render EmptyState vs table based on scores.length
    - formatChordPair utility reused from @/lib/chords across teacher + student contexts
key_files:
  created: []
  modified:
    - src/components/roster/score-history-table.tsx
    - src/app/dashboard/students/[studentId]/page.tsx
decisions:
  - "studentId (not session.user.id) used in chordTimerScore query — correct: we want the student's scores, not the teacher's; IDOR already handled by teacherStudent check above"
  - "ScoreHistoryTable receives flat scores array (not grouped) — teacher view shows each session entry; grouping only needed in student's own practice page"
metrics:
  duration: 68s
  completed: "2026-05-14"
  tasks: 2
  files: 2
---

# Phase 5 Plan 03: Score History Table Real Data Rendering Summary

**One-liner:** ScoreHistoryTable upgraded from empty stub to real data renderer — accepts scores prop, maps rows with formatChordPair and formatDate, shows EmptyState when no scores; student detail page queries chordTimerScore scoped to studentId and passes results in.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Update ScoreHistoryTable to accept and render scores | 637288f | src/components/roster/score-history-table.tsx |
| 2 | Add chordTimerScore query to student detail page (ROST-05) | ffde4ec | src/app/dashboard/students/[studentId]/page.tsx |

## What Was Built

### Task 1: ScoreHistoryTable Real Rendering

**`src/components/roster/score-history-table.tsx`** — Converted from stub to real renderer:

- `ScoreHistoryTableProps` interface: `scores: { id: string; chordPair: string; count: number; recordedAt: Date }[]`
- `formatDate` local utility: `toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })`
- Imports `formatChordPair` from `@/lib/chords` for display
- Conditional render: `scores.length === 0` → `EmptyState` (Timer icon, "No scores yet", "The student hasn't used the Chord Timer yet."); otherwise → table
- Table rows: `formatChordPair(score.chordPair)` in `text-foreground`, `score.count` in `text-foreground`, `formatDate(score.recordedAt)` in `text-muted-foreground`
- Row styling: `border-b border-border last:border-0` per plan spec
- Stub comment removed

### Task 2: Student Detail Page Query

**`src/app/dashboard/students/[studentId]/page.tsx`** — Added chordTimerScore query:

- Extended schema import to include `chordTimerScore`
- New query after assignedLessons: `db.select().from(chordTimerScore).where(eq(chordTimerScore.userId, studentId)).orderBy(desc(chordTimerScore.recordedAt))`
- `studentId` (URL param) used — not `session.user.id` — to fetch the student's scores, not the teacher's
- IDOR protection inherited: `teacherStudent` roster check (lines 39-51) redirects unauthorized teachers before any query runs
- `<ScoreHistoryTable scores={studentScores} />` replaces old no-prop `<ScoreHistoryTable />`

## Verification Results

- `npx tsc --noEmit`: exits 0 (no TypeScript errors) — both tasks
- `npm test`: 156 passed, 0 failed (50 todos/skipped — pre-existing)
- All acceptance criteria met for both tasks

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — ScoreHistoryTable now renders real data from chordTimerScore query. ROST-05 fully satisfied.

## Threat Surface Scan

No new threat surface introduced. Plan's threat model already accounted for all changes:

| Threat ID | Mitigation | Status |
|-----------|------------|--------|
| T-05-08 | IDOR: teacherStudent relationship check (lines 39-51) prevents unauthorized score access | Inherited — implemented in Phase 3 |
| T-05-09 | Information disclosure: teacher viewing their own student's data is the feature by design | Accepted |

## Self-Check: PASSED
