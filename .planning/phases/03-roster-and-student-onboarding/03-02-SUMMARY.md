---
phase: 03-roster-and-student-onboarding
plan: 02
subsystem: ui
tags: [next-js, drizzle, server-actions, shadcn, tailwind, react]

requires:
  - phase: 03-01
    provides: teacherInvite table, teacherStudent uniqueIndex, generateJoinCode utility, joinCodeSchema validation

provides:
  - generateInviteAction Server Action: expires old invite, inserts new one with 7-day TTL, returns code+expiresAt
  - removeStudentAction Server Action: IDOR-safe deletion filtering by both teacherId and studentId
  - getActiveInvite helper function for roster page Server Component
  - InviteLinkBlock client component: full URL display, clipboard copy, expiry badge, regenerate button
  - StudentCard server component: avatar with name initial fallback, name link, email, remove trigger
  - RemoveStudentDialog client component: D-13 confirmation copy, destructive confirm, router.refresh()
  - StudentsPage Server Component at /dashboard/students with auth guard, Drizzle join query, EmptyState
  - sidebar.tsx fix: teacherNavItems[0].href updated from /dashboard to /dashboard/students

affects: [03-03, 03-04, 03-05]

tech-stack:
  added: []
  patterns:
    - "InviteLinkBlock uses local useState to reflect server action result without page reload"
    - "RemoveStudentDialog calls router.refresh() after successful removal for optimistic-free update"
    - "StudentsPage queries teacherInvite inline (not via getActiveInvite helper) to keep Server Component pure"

key-files:
  created:
    - src/app/dashboard/students/actions.ts
    - src/app/dashboard/students/page.tsx
    - src/components/roster/invite-link-block.tsx
    - src/components/roster/student-card.tsx
    - src/components/roster/remove-student-dialog.tsx
  modified:
    - src/components/dashboard/sidebar.tsx

key-decisions:
  - "InviteLinkBlock manages local code+expiresAt state so UI updates without page navigation after generateInviteAction"
  - "getActiveInvite exported as named function (not Server Action) since it is called from Server Component"
  - "StudentsPage queries teacherInvite directly rather than calling getActiveInvite, keeping the page as a pure Server Component with no async helper indirection"

patterns-established:
  - "Client components that call Server Actions use useTransition + local state to reflect server result without navigation"
  - "Removal dialogs call router.refresh() on success to re-run Server Component data fetch"

requirements-completed: [ROST-01, ROST-03, ROST-04]

duration: ~2min
completed: 2026-05-12
---

# Phase 03 Plan 02: Roster Page — Invite Link Block, Student Grid, Remove Dialog

**Teacher roster page at /dashboard/students with invite link generation (7-day TTL, clipboard copy), student card grid via Drizzle innerJoin, and IDOR-safe student removal with D-13 confirmation copy**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-05-12T15:24:06Z
- **Completed:** 2026-05-12T15:26:26Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments

- Created `generateInviteAction` that expires any current active invite before inserting a new one (7-day TTL), satisfying the "regenerating an invite invalidates the previous active code" requirement
- Created `removeStudentAction` with IDOR protection (T-03-04): WHERE clause filters by both `teacherId = session.user.id` AND `studentId`, preventing a teacher from removing another teacher's students
- Built `InviteLinkBlock` client component with local state mirroring server action result — code and expiry update immediately without page reload; clipboard copy uses `navigator.clipboard.writeText`
- Built `StudentCard` server component with Avatar fallback initial, name linked to `/dashboard/students/{studentId}`, and email in muted text
- Built `RemoveStudentDialog` with D-13 confirmation copy ("Remove {name} from your roster?" / "This won't delete their account."), destructive confirm button, and `router.refresh()` after success
- Created `/dashboard/students` Server Component page: auth guard redirects non-teachers to `/login`, Drizzle `innerJoin` query on `teacherStudent + user`, `EmptyState` when roster is empty
- Fixed `sidebar.tsx` to route the Students nav item to `/dashboard/students` instead of `/dashboard`

## Task Commits

1. **Task 1: Server Actions for invite generation and student removal** - `b7fdbf8` (feat)
2. **Task 2: Roster page with invite block, student grid, remove dialog, and sidebar fix** - `d301826` (feat)

## Files Created/Modified

- `src/app/dashboard/students/actions.ts` - `generateInviteAction`, `removeStudentAction`, `getActiveInvite`
- `src/app/dashboard/students/page.tsx` - Roster page Server Component with auth guard and Drizzle join query
- `src/components/roster/invite-link-block.tsx` - Invite URL display, copy button, expiry badge, regenerate
- `src/components/roster/student-card.tsx` - Student card with Avatar, name link, email, remove trigger
- `src/components/roster/remove-student-dialog.tsx` - Confirmation dialog for student removal
- `src/components/dashboard/sidebar.tsx` - Fixed Students nav href to `/dashboard/students`

## Decisions Made

- `InviteLinkBlock` uses local `useState` to reflect server action result without page reload — on successful `generateInviteAction` the component updates `currentCode` and `currentExpiresAt` directly from the return value.
- `getActiveInvite` is a named export (not a `"use server"` bound action) because it is called from a Server Component. The Server Component queries the invite inline to keep the data-fetch explicit.
- `StudentsPage` queries `teacherInvite` inline rather than delegating to `getActiveInvite` to avoid async helper indirection in a Server Component.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- `/dashboard/students` page is live with invite link generation and student card grid
- `generateInviteAction` and `removeStudentAction` ready; join-code redemption (03-03) can import `generateInviteAction` result shape
- Sidebar navigation now routes to the correct Students URL
- Test stubs for `removeStudentAction` in `src/__tests__/roster/roster-actions.test.ts` remain `.todo()` — will be filled in 03-03 or 03-04 when DB-dependent test infrastructure is in place

---
*Phase: 03-roster-and-student-onboarding*
*Completed: 2026-05-12*
