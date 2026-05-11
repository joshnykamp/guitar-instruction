---
phase: 02-lesson-content-and-delivery-slice
plan: "04"
subsystem: student-view-vertical
tags: [student-view, mark-complete, tanstack-query, shadcn-tabs, server-actions, drizzle, optimistic-ui]
dependency_graph:
  requires: [02-01-SUMMARY, 02-02-SUMMARY, 02-03-SUMMARY]
  provides: [markCompleteAction, mark-complete-button, student-lesson-card, student-dashboard, student-lesson-detail-tabbed]
  affects: [02-05-PLAN]
tech_stack:
  added: []
  patterns: [useMutation-optimistic-update, server-component-data-fetch, client-component-island, shadcn-tabs-dynamic-section-types]
key_files:
  created:
    - src/app/dashboard/actions.ts
    - src/components/lessons/mark-complete-button.tsx
    - src/components/lessons/student-lesson-card.tsx
  modified:
    - src/app/dashboard/page.tsx
    - src/app/dashboard/lessons/[id]/page.tsx
decisions:
  - "MarkCompleteButton uses useState to manage optimistic completed state — avoids re-fetching the full page after mutation"
  - "StudentLessonCard has no directive — it passes data to MarkCompleteButton as props; Next.js handles the client component boundary automatically"
  - "Dashboard student view fetches section types via Promise.all per lesson — acceptable at current scale, consistent with teacher lesson list pattern"
  - "Student lesson detail: if lesson has no sections, renders a muted 'no content' message rather than an empty Tabs component"
  - "Teacher view on [id]/page.tsx: checks teacherId === session.user.id (not just role === teacher) for authorization — prevents any authenticated teacher from viewing another teacher's lesson"
metrics:
  duration: "~4 minutes"
  completed: "2026-05-11"
  tasks_completed: 3
  files_created: 3
  files_modified: 2
---

# Phase 02 Plan 04: Student View Vertical Summary

**One-liner:** Student lesson list with mark-complete via TanStack Query optimistic mutation (T-02-12/14), tabbed lesson detail with dynamic tab presence per section type (D-11), and chord timer score history empty state (STUD-04) — completing the full teacher-creates→assigns→student-views→marks-complete product loop.

## What Was Built

### Task 1: markCompleteAction Server Action and client components (commit: fc17b0f)

**`src/app/dashboard/actions.ts`:**
- `"use server"` directive on line 1
- `markCompleteAction(assignmentId: string)` with student role guard
- Zod validation via `markCompleteSchema.safeParse`
- Authorization check: `assignment.studentId === session.user.id` before insert (T-02-12)
- `db.insert(lessonCompletion).values(...).onConflictDoNothing()` prevents duplicate completions (T-02-14, Pitfall 5)
- `revalidatePath("/dashboard")` after successful insert
- Returns `{ success: true, completedAt: string }` or `{ error: string }`

**`src/components/lessons/mark-complete-button.tsx`:**
- `"use client"` directive
- Props: `{ assignmentId, isCompleted, completedAt? }`
- Uses `useMutation` from `@tanstack/react-query` with `mutationFn: () => markCompleteAction(assignmentId)`
- Local `useState` for `completed` and `completedTimestamp` — optimistic update on `onSuccess`
- Completed state: emerald Badge "Completed" with `role="status"` + "Completed on {date}" timestamp
- Not-completed state: default Button "Mark complete", Loader2 spinner during pending
- Error state: `p.text-sm.text-destructive` with "Couldn't mark this lesson complete. Please try again."

**`src/components/lessons/student-lesson-card.tsx`:**
- No directive — server-renderable component, passes data to MarkCompleteButton as props
- Props: `{ lessonId, lessonTitle, teacherName, assignedAt, assignmentId, isCompleted, completedAt?, sectionTypes[] }`
- Renders Card with title as link to `/dashboard/lessons/{lessonId}`, teacher attribution, assigned date, section type badges, MarkCompleteButton in CardFooter

### Task 2: Dashboard page rewrite with real data (commit: 580466e)

**`src/app/dashboard/page.tsx`:**
- Teacher view:
  - Queries `teacherStudent` for roster count (replaces static EmptyState with dynamic count or EmptyState)
  - Queries `lesson` for recent 5 lessons ordered `desc(lesson.createdAt)`, renders as title links
  - "View all lessons" link to `/dashboard/lessons`
- Student view:
  - Queries `assignment` joined with `lesson`, `user` (teacher name), and left-joined with `lessonCompletion`
  - Fetches section types per lesson via `Promise.all` for `StudentLessonCard` props
  - Renders `grid-cols-1 md:grid-cols-2 gap-6` of `StudentLessonCard` components
  - EmptyState fallback with `BookOpen` icon, "No lessons assigned yet"
  - Chord timer scores section with `chordTimerScore` query (STUD-04 empty state): EmptyState "No scores yet"

### Task 3: Student tabbed lesson detail view (commit: 38c7875)

**`src/app/dashboard/lessons/[id]/page.tsx`:**
- Student branch added before teacher branch
- Authorization: `assignment.lessonId === id AND assignment.studentId === session.user.id` — redirects to `/dashboard` if no match (T-02-13)
- Fetches teacher name via `user` table join
- Fetches `lessonCompletion` to determine initial completed state
- Tabbed layout (D-11):
  - `TAB_ORDER = ["notes", "youtube", "tab", "goals"]`
  - `presentTypes` filtered to only types actually present in sections
  - `Tabs defaultValue={presentTypes[0]}` — first present type is active by default
  - `TabsTrigger` and `TabsContent` rendered only for present types
  - Notes/Goals: `whitespace-pre-wrap` content with `Separator` between multiple sections
  - Video: `YouTubeEmbed` component with `aspect-video w-full`
  - Tab: LessonSectionCard for Guitar Pro files, `<pre>` for ASCII text
- Header: lesson title (text-2xl), teacher attribution, `MarkCompleteButton` top-right (D-12)
- Teacher branch: unchanged from Plan 02, added explicit `teacherId === session.user.id` authorization

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Zod v4 uses `.issues` not `.errors` on `ZodError`**
- **Found during:** Task 1 (TypeScript compile error)
- **Issue:** `parsed.error.errors[0]?.message` caused `TS2339: Property 'errors' does not exist on type 'ZodError'` — Zod v4 renamed the property to `.issues`
- **Fix:** Changed to `parsed.error.issues[0]?.message ?? "Invalid assignment ID."`
- **Files modified:** `src/app/dashboard/actions.ts`
- **Commit:** fc17b0f (inline fix before commit)

## Known Stubs

None — all features are fully implemented:
- `markCompleteAction` is fully wired: role guard, Zod validation, ownership check, insert, revalidation
- `MarkCompleteButton` provides real optimistic UI with mutation state
- Dashboard student view shows real assigned lessons from database
- Chord timer scores section shows empty state (STUD-04: intentional, data arrives Phase 5)
- Student lesson detail renders all section types in tabbed layout

## Threat Flags

All threats from the plan's threat model are mitigated:

| Threat ID | Mitigation | Location |
|-----------|-----------|---------|
| T-02-12 | `assignment.studentId === session.user.id` check before insert | `actions.ts` lines 35-43 |
| T-02-13 | Student view queries assignment by `lessonId AND studentId`; redirects to `/dashboard` if not found | `[id]/page.tsx` lines 65-74 |
| T-02-14 | `onConflictDoNothing()` on `(assignmentId, studentId)` unique index | `actions.ts` line 48 |
| T-02-15 | Button disabled during `mutation.isPending`; DB unique constraint as backstop | `mark-complete-button.tsx` |

## Verification Results

- `npx tsc --noEmit` — exits 0
- `npx vitest run` — 33 passed, 16 todo, 0 failed
- All 3 task acceptance criteria: PASS
- Full product loop operational: teacher creates → assigns → student views → marks complete

## Self-Check: PASSED
