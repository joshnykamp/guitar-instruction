---
phase: 03-roster-and-student-onboarding
plan: 04
subsystem: ui
tags: [next-js, drizzle, shadcn, tailwind, idor, authorization, student-detail]

requires:
  - phase: 03-02
    provides: teacherStudent join table, user table queries, StudentCard linking to /dashboard/students/{studentId}
  - phase: 03-03
    provides: redeemJoinCodeAction, teacherStudent row insertion

provides:
  - /dashboard/students/[studentId] Server Component page: auth guard + IDOR roster membership check
  - ScoreHistoryTable stub component: EmptyState + 3-column table structure matching chordTimerScore schema

affects: [03-05, 05-chord-timer]

tech-stack:
  added: []
  patterns:
    - "IDOR protection via dual-column WHERE teacherId+studentId query before rendering student data"
    - "Async params pattern per Next.js 15: await params before destructuring studentId"

key-files:
  created:
    - src/app/dashboard/students/[studentId]/page.tsx
    - src/components/roster/score-history-table.tsx
  modified: []

key-decisions:
  - "ScoreHistoryTable renders EmptyState AND the table shell together — empty tbody with Phase 5 comment keeps column structure visible in dev tools for Phase 5 integration"
  - "IDOR check uses .limit(1) on teacherStudent to short-circuit on first match — no count() needed"

patterns-established:
  - "Student detail pages always verify roster membership before exposing any student PII"

requirements-completed: [ROST-05]

duration: ~2min
completed: 2026-05-12
---

# Phase 03 Plan 04: Student Detail Page with Score History Stub

**Teacher-only student detail page at /dashboard/students/[studentId] with IDOR protection and ScoreHistoryTable stub matching chordTimerScore column structure for Phase 5 integration**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-05-12
- **Completed:** 2026-05-12
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- Created `/dashboard/students/[studentId]` Server Component with async params (Next.js 15 pattern), auth guard redirecting non-teachers to `/login`, and IDOR protection (T-03-11) querying `teacherStudent WHERE teacherId=session.user.id AND studentId=params.studentId` — redirects to `/dashboard/students` if no row found
- Student info fetch queries `user` table for name, email, image — redirects if student record not found (edge case: deleted user)
- Page renders per UI-SPEC: ArrowLeft back link to `/dashboard/students`, 48px Avatar with fallback initial, student name (`text-xl font-semibold`) + email (`text-sm text-muted-foreground`), Separator, "Chord Timer Score History" section heading, ScoreHistoryTable
- Created `ScoreHistoryTable` server component (no "use client"): EmptyState with Timer icon + D-15 copy ("No scores yet" / "The student hasn't used the Chord Timer yet."), table shell with 3 column headers matching `chordTimerScore` schema fields (Chord Combination → chordPair, Count → count, Date → recordedAt), empty tbody with Phase 5 comment

## Task Commits

1. **Task 1: Student detail page with IDOR roster authorization check** - `eb15a00` (feat)
2. **Task 2: Score history table stub with empty state and column structure** - `07c0d40` (feat)

## Files Created/Modified

- `src/app/dashboard/students/[studentId]/page.tsx` - New: teacher-only student detail page with auth guard and IDOR check
- `src/components/roster/score-history-table.tsx` - New: EmptyState + table shell stub for Phase 5 data

## Decisions Made

- `ScoreHistoryTable` renders both EmptyState and the table skeleton simultaneously — this keeps the column structure visible for Phase 5 integration rather than hiding it behind a conditional. When Phase 5 populates rows, EmptyState is removed and tbody gets filled.
- IDOR check uses `.limit(1)` on `teacherStudent` query — sufficient to verify membership, more efficient than counting all matching rows.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## Known Stubs

| Stub | File | Reason |
|------|------|--------|
| Empty `<tbody>` in ScoreHistoryTable | `src/components/roster/score-history-table.tsx` | Intentional per plan: Phase 5 (chord-timer) populates rows from `chordTimerScore` query. Plan goal is column structure only in Phase 3. EmptyState correctly represents Phase 3 data state. |

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Teacher can click student cards (from 03-02) and navigate to detail page via `/dashboard/students/{studentId}`
- IDOR protection in place — teacher cannot view students outside their roster
- `ScoreHistoryTable` stub at correct path with matching column names — Phase 5 adds `scores` prop and populates tbody without restructuring
- TypeScript passes, all roster tests still pass (12 passing, 9 todo)

---
*Phase: 03-roster-and-student-onboarding*
*Completed: 2026-05-12*

## Self-Check: PASSED

All created files exist. All task commits verified (eb15a00, 07c0d40). TypeScript passes. All roster tests pass (12 passing, 9 todo).
