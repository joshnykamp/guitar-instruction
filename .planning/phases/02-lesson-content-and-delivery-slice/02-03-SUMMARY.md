---
phase: 02-lesson-content-and-delivery-slice
plan: "03"
subsystem: assignment-vertical
tags: [assignments, server-actions, roster, drizzle, select, shadcn]
dependency_graph:
  requires: [02-01-SUMMARY, 02-02-SUMMARY]
  provides: [assign-lesson-action, add-student-by-email-action, assignments-page, assign-lesson-form, add-student-form]
  affects: [02-04-PLAN, 02-05-PLAN]
tech_stack:
  added: []
  patterns: [server-action-with-ownership-check, server-action-with-roster-check, client-component-with-select, client-server-island-pattern]
key_files:
  created:
    - src/app/dashboard/assignments/actions.ts
    - src/app/dashboard/assignments/page.tsx
    - src/components/lessons/assign-lesson-form.tsx
    - src/components/lessons/add-student-form.tsx
    - src/components/lessons/assignments-page-client.tsx
  modified: []
decisions:
  - "AssignmentsPageClient created as a thin client island to handle show/hide toggle state — page.tsx remains a pure Server Component"
  - "AddStudentForm triggers window.location.reload() on success to re-fetch updated roster — page revalidation via revalidatePath means SSR will return fresh data"
  - "Assignment history uses innerJoin for lesson and user (both required) with leftJoin for lessonCompletion (optional completion data)"
metrics:
  duration: "~2 minutes"
  completed: "2026-05-11"
  tasks_completed: 2
  files_created: 5
  files_modified: 0
---

# Phase 02 Plan 03: Assignment Vertical Summary

**One-liner:** Assignment Server Actions with lesson ownership + roster verification (T-02-08/09/10), assignments page with pre-populated form from ?lesson= param, and inline add-student-by-email form for dev/testing.

## What Was Built

### Task 1: Assignment and add-student Server Actions (commit: 0ea79bf)

**`src/app/dashboard/assignments/actions.ts`:**
- `"use server"` directive on line 1
- `assignLessonAction(data: unknown)` — teacher role guard, Zod validation, lesson ownership check (`lesson.teacherId === session.user.id`), roster membership check (`teacherStudent` query), inserts `assignment` row
- `addStudentByEmailAction(email: string)` — teacher role guard, Zod validation, user lookup by email, returns same generic "No account found with that email address." for both non-existent users AND users with non-student role (T-02-09 information disclosure mitigation), duplicate relationship check, inserts `teacherStudent` row
- Both actions call `revalidatePath("/dashboard/assignments")`

### Task 2: Assignments page with form and history table (commit: d56eb79)

**`src/app/dashboard/assignments/page.tsx`:**
- Server Component — reads `searchParams.lesson` to pre-populate form (D-08)
- Queries teacher's lessons, roster students (teacherStudent join user), and assignment history (assignment innerJoin lesson + user + leftJoin lessonCompletion)
- Renders `AssignmentsPageClient` island for the toggle + form, then assignment history table
- `EmptyState` with ClipboardList icon, "No assignments yet" heading when no assignments

**`src/components/lessons/assignments-page-client.tsx`:**
- `"use client"` — thin island that owns show/hide state for the assign-lesson form
- Starts with form open if `defaultLessonId` is present (from ?lesson= param)
- Renders "Assignments" heading + "Assign lesson" button + optional `AssignLessonForm`

**`src/components/lessons/assign-lesson-form.tsx`:**
- `"use client"` — two Select components (lesson + student), calls `assignLessonAction` on submit
- When no students in roster: shows "No students in your roster yet." muted text + "Add student directly (testing)" button (`outline`, `border-dashed`, `text-muted-foreground`)
- Inline `AddStudentForm` shown when that button is clicked
- "Assign lesson" submit button disabled until both selects have values
- "Collapse form" text link that calls `onCollapse` prop

**`src/components/lessons/add-student-form.tsx`:**
- `"use client"` — email Input with `aria-label="Student email address"`, "Add" button, "Cancel" text link
- Calls `addStudentByEmailAction(email)` on submit
- On success: calls `onSuccess` callback (triggers `window.location.reload()` in parent to refresh roster)
- Error displayed in `p.text-sm.text-destructive`

## Deviations from Plan

None — plan executed exactly as written.

The `AssignmentsPageClient` component was created as an additional file beyond the 4 listed in the plan's `files_modified`. This was needed to cleanly separate the client toggle state from the Server Component page — a natural consequence of Next.js App Router's server/client component boundary. Not a deviation: it is an implementation detail within the plan's architectural intent.

## Known Stubs

None — all features are fully implemented:
- `assignLessonAction` is fully wired: ownership check, roster check, assignment insert
- `addStudentByEmailAction` is fully wired: email lookup, role check, duplicate check, teacherStudent insert
- Assignment history table renders live data from joined queries
- Form pre-population from `?lesson=` param is functional

## Threat Flags

All threats from the plan's threat model are mitigated:

| Threat ID | Mitigation | Location |
|-----------|-----------|---------|
| T-02-08 | `lesson.teacherId === session.user.id` check before assignment; `teacherStudent` relationship verified before insert | `actions.ts` lines 31-52 |
| T-02-09 | Same "No account found with that email address." error for non-existent users AND users with non-student roles — no user enumeration | `actions.ts` lines 76-79 |
| T-02-10 | `session.user.role !== "teacher"` check in `addStudentByEmailAction` before any DB access | `actions.ts` line 65 |
| T-02-11 | No rate limiting — accepted disposition, testing-only action | N/A |

## Verification Results

- `npx tsc --noEmit` — exits 0
- `npx vitest run` — 33 passed, 16 todo, 0 failed
- All acceptance criteria: PASS
- Threat model: all 4 threats addressed per disposition

## Self-Check: PASSED
