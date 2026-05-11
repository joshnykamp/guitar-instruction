---
phase: 02-lesson-content-and-delivery-slice
plan: "05"
subsystem: lesson-crud-nav
tags: [lesson-edit, lesson-delete, server-actions, drizzle, shadcn-dialog, sidebar, usePathname, next-navigation]
dependency_graph:
  requires:
    - phase: 02-02-SUMMARY
      provides: createLessonAction, LessonBuilder, lesson-detail-page
    - phase: 02-04-SUMMARY
      provides: student-lesson-detail, mark-complete, assignment history
  provides:
    - updateLessonAction
    - deleteLessonAction
    - edit-lesson-page
    - delete-lesson-button
    - sidebar-pathname-active-state
    - assignments-nav-item
  affects: [03-PLAN]
tech_stack:
  added: []
  patterns:
    - delete-then-reinsert-sections-for-edit
    - dialog-confirmation-for-destructive-action
    - usePathname-active-nav-detection
    - ownership-in-WHERE-clause-for-delete
key_files:
  created:
    - src/app/dashboard/lessons/[id]/edit/page.tsx
    - src/components/lessons/delete-lesson-button.tsx
  modified:
    - src/app/dashboard/lessons/actions.ts
    - src/components/lessons/lesson-builder.tsx
    - src/app/dashboard/lessons/[id]/page.tsx
    - src/components/dashboard/sidebar.tsx
    - src/components/dashboard/mobile-nav.tsx
key_decisions:
  - "updateLessonAction uses delete-then-reinsert strategy for sections: wipes existing lessonSection rows and re-inserts in list order — eliminates Pitfall 3 (order drift) and avoids complex diff logic"
  - "deleteLessonAction encodes ownership in WHERE clause (and(eq(lesson.id,id), eq(lesson.teacherId,userId))) — no extra ownership query, no row deleted if not owned (T-02-17)"
  - "Sidebar active state: exact match for /dashboard, startsWith for all other routes — prevents /dashboard matching /dashboard/lessons"
  - "Student nav: Resources placeholder replaced with Practice Tools (/dashboard/practice) — Resources was never a real route"
requirements-completed: [LESS-06, LESS-08]
duration: 174s
completed: "2026-05-11"
---

# Phase 02 Plan 05: Edit/Delete Lesson and Sidebar Nav Fix Summary

**Lesson CRUD completed with updateLessonAction (delete-and-reinsert sections), deleteLessonAction with ownership-in-WHERE, shadcn Dialog confirmation, and sidebar active state fixed via usePathname — completing LESS-06 (edit/delete) and the Phase 2 sidebar stub.**

## Performance

- **Duration:** ~3 minutes
- **Started:** 2026-05-11T17:49:49Z
- **Completed:** 2026-05-11T17:52:43Z
- **Tasks:** 2
- **Files modified:** 7 (2 created, 5 modified)

## Accomplishments

- Full lesson CRUD now available: teachers can create, view, edit, and delete lessons
- Edit page pre-populates LessonBuilder with existing title and sections via Server Component ownership query
- Delete confirmation dialog follows UI-SPEC section 3 exactly (title, body, "Keep lesson" / "Delete lesson")
- Sidebar and mobile nav both use usePathname for active state — no more hardcoded `/dashboard` stub
- Assignments nav item replaces Resources in teacher nav

## Task Commits

1. **Task 1: Edit and delete lesson Server Actions + edit page** - `7a01263` (feat)
2. **Task 2: Sidebar navigation fix — Assignments link and pathname-based active state** - `5609d06` (feat)

## Files Created/Modified

- `src/app/dashboard/lessons/actions.ts` — Added updateLessonAction (ownership check + delete-reinsert) and deleteLessonAction (ownership in WHERE)
- `src/app/dashboard/lessons/[id]/edit/page.tsx` — New Server Component: ownership query, section fetch, LessonBuilder in edit mode (T-02-19)
- `src/components/lessons/lesson-builder.tsx` — Added mode/initialTitle/initialSections/lessonId props; switches between create and edit behavior
- `src/components/lessons/delete-lesson-button.tsx` — New client component with Dialog confirmation and deleteLessonAction call
- `src/app/dashboard/lessons/[id]/page.tsx` — Replaced disabled Delete button with DeleteLessonButton component
- `src/components/dashboard/sidebar.tsx` — usePathname active state, ClipboardList/Assignments nav, Practice Tools student nav
- `src/components/dashboard/mobile-nav.tsx` — Matching changes to desktop sidebar

## Decisions Made

- **Delete-then-reinsert strategy for edit:** When updating a lesson, all existing `lessonSection` rows are deleted and re-inserted with fresh sequential `order` values. This handles Pitfall 3 (section order drift) without a diff algorithm, and is correct because D-05 specifies order is fixed at creation — the edit flow re-creates sections in current list order.
- **Ownership in WHERE clause for delete:** `deleteLessonAction` uses `and(eq(lesson.id, lessonId), eq(lesson.teacherId, session.user.id))` — the DB engine enforces ownership atomically. No separate ownership query needed (T-02-17 pattern from RESEARCH).
- **Sidebar exact match vs. startsWith:** `/dashboard` uses exact match to prevent it from matching `/dashboard/lessons`. All other routes use `startsWith(href + "/")` — this correctly highlights "Lessons" on `/dashboard/lessons/[id]` and "Assignments" on `/dashboard/assignments/[anything]`.
- **Student nav: Practice Tools replaces Resources:** Resources was a Phase 1 stub that never had a real route. Practice Tools with `/dashboard/practice` is the accurate placeholder for Phases 5-6 (chord timer + fretboard tool).

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## Known Stubs

None — all features are fully implemented:
- `updateLessonAction` is fully wired: role guard, Zod validation, ownership check, delete-reinsert, revalidation
- `deleteLessonAction` is fully wired: role guard, ownership in WHERE, revalidation
- Edit page queries lesson with ownership (T-02-19), maps sections to SectionDraft format
- Delete dialog shows correct copy, handles error state, redirects on success
- Sidebar and mobile nav both use usePathname with correct exact/startsWith logic

## Threat Flags

No new threat surface introduced beyond the plan's threat model.

All plan threats mitigated:

| Threat ID | Mitigation | Location |
|-----------|-----------|---------|
| T-02-16 | Ownership check via Drizzle WHERE clause before update | `actions.ts` updateLessonAction |
| T-02-17 | Ownership in DELETE WHERE clause — no row deleted if not owned | `actions.ts` deleteLessonAction |
| T-02-18 | Full Zod schema validation + fresh sequential order values on re-insert | `actions.ts` updateLessonAction |
| T-02-19 | Edit page queries with `and(eq(lesson.id,id), eq(lesson.teacherId,userId))` + `notFound()` | `[id]/edit/page.tsx` |

## Verification Results

- `npx tsc --noEmit` — exits 0
- `npx vitest run` — 33 passed, 16 todo, 0 failed
- All 2 task acceptance criteria: PASS
- Full lesson CRUD operational: teacher creates → edits → deletes; sidebar active state works across all routes

## Self-Check: PASSED
