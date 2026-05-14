---
phase: 04-progress-tracking
plan: "01"
subsystem: student-detail-page
tags:
  - progress-tracking
  - server-component
  - drizzle-query
  - tdd
dependency_graph:
  requires:
    - src/lib/db/schema.ts (assignment, lesson, lessonCompletion tables)
    - src/components/dashboard/empty-state.tsx
    - src/components/ui/badge.tsx
    - src/components/ui/separator.tsx
  provides:
    - "Assigned Lessons section on student detail page with server-queried table"
  affects:
    - src/app/dashboard/students/[studentId]/page.tsx
tech_stack:
  added: []
  patterns:
    - "leftJoin for optional lessonCompletion on assignment.id"
    - "Server Component data fetch scoped to teacher+student"
    - "Emerald/secondary badge pattern for completion status"
key_files:
  created:
    - src/__tests__/lessons/assigned-lessons-section.test.ts
  modified:
    - src/app/dashboard/students/[studentId]/page.tsx
decisions:
  - "No new components or schema — reused existing Badge, EmptyState, Separator, plain table HTML"
  - "leftJoin on lessonCompletion matches existing assignments page pattern"
  - "Query scoped by both session.user.id (teacherId) and params.studentId for T-04-02 compliance"
metrics:
  duration: "128s"
  completed_date: "2026-05-14"
  tasks_total: 2
  tasks_completed: 1
  tasks_at_checkpoint: 1
---

# Phase 04 Plan 01: Assigned Lessons Section on Student Detail Page — Summary

**One-liner:** Server-queried Assigned Lessons table (innerJoin lesson + leftJoin lessonCompletion) added to student detail page with emerald/secondary badges and EmptyState fallback.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Add Assigned Lessons query and table section to student detail page | 521628a | src/app/dashboard/students/[studentId]/page.tsx |

## Checkpoint Reached

**Task 2 (checkpoint:human-verify):** Visual verification of Assigned Lessons section. Requires teacher to navigate to student detail page, confirm table renders with correct badge styling, empty state, and lesson links.

## What Was Built

The student detail page at `/dashboard/students/[studentId]` now includes an **Assigned Lessons** section positioned between the student header separator and the existing Chord Timer Score History section.

### Query (server-side)
```
SELECT assignment.id, assignment.createdAt, lesson.id, lesson.title, lessonCompletion.completedAt
FROM assignment
INNER JOIN lesson ON assignment.lessonId = lesson.id
LEFT JOIN lessonCompletion ON lessonCompletion.assignmentId = assignment.id
WHERE assignment.teacherId = session.user.id
  AND assignment.studentId = params.studentId
ORDER BY assignment.createdAt DESC
```

### UI
- **Table** with columns: Lesson (linked), Assigned (date), Status (badge)
- Completed: `Badge className="bg-emerald-400/10 text-emerald-400 border-0"` — "Completed [date]"
- In-progress: `Badge variant="secondary"` — "In progress"
- Empty: `EmptyState icon={BookOpen} heading="No lessons assigned yet."`
- New `<Separator className="my-6" />` between Assigned Lessons and Chord Timer sections

### Security
- T-04-01: Existing IDOR guard (teacherStudent check) still in place from Phase 3
- T-04-02: Query WHERE clause filters by `session.user.id` as teacherId — teacher sees only their own assignments

## TDD Cycle

| Phase | Commit | Status |
|-------|--------|--------|
| RED | 4bd8deb | 9 tests failing (before implementation) |
| GREEN | 521628a | 10 tests passing (after implementation) |
| REFACTOR | — | No refactor needed |

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — all data is wired from real DB queries.

## Threat Flags

No new threat surface beyond what was declared in the plan's threat model. The query is scoped to the authenticated teacher's own data (T-04-02 mitigated).

## Self-Check: PASSED

- [x] src/app/dashboard/students/[studentId]/page.tsx — modified and contains "Assigned Lessons" heading
- [x] src/__tests__/lessons/assigned-lessons-section.test.ts — created, 10 tests passing
- [x] Commits 4bd8deb (RED) and 521628a (GREEN) exist in git log
- [x] TypeScript compiles: `npx tsc --noEmit` exits 0
- [x] All 100 tests passing (0 failures)
