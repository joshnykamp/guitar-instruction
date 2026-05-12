---
phase: 03-roster-and-student-onboarding
plan: 03
subsystem: ui
tags: [next-js, drizzle, server-actions, react-hook-form, zod, shadcn, tailwind, join-code, student-onboarding]

requires:
  - phase: 03-01
    provides: joinCodeSchema, teacherInvite table, teacherStudent uniqueIndex
  - phase: 03-02
    provides: generateInviteAction, students/actions.ts base, students page

provides:
  - redeemJoinCodeAction Server Action: session + role check, joinCodeSchema validation, D-09/D-08 error messages, onConflictDoNothing insert
  - /join/[code] public route: pure redirect — unauthenticated to /register?joinCode={code}, authenticated to /dashboard/join?code={code}
  - /dashboard/join page: student-only page with JoinCodeForm and auth guard
  - JoinCodeForm client component: zodResolver(joinCodeSchema), font-mono uppercase input, Loader2 spinner, server error display
  - RegisterForm extended: initialJoinCode prop, optional join code field for students, sequential redeemJoinCodeAction call after registration

affects: [03-04, 03-05]

tech-stack:
  added: []
  patterns:
    - "Public route with no middleware protection uses Server Component redirect logic for auth check"
    - "Optional join code on registration handled via local useState separate from react-hook-form (not part of Zod schema)"
    - "redeemJoinCodeAction errors on registration flow are silently ignored — user is already registered"

key-files:
  created:
    - src/app/join/[code]/page.tsx
    - src/app/dashboard/join/page.tsx
    - src/components/roster/join-code-form.tsx
  modified:
    - src/app/dashboard/students/actions.ts
    - src/app/(auth)/register/page.tsx
    - src/components/auth/register-form.tsx

key-decisions:
  - "join code on registration uses local useState (not react-hook-form) because it is processed separately from the main form schema"
  - "redeemJoinCodeAction errors after registration are ignored — student is registered regardless; code can be redeemed later from /dashboard/join"
  - "/join/[code] has no middleware protection (middleware matcher excludes /join/*); auth check is done in the Server Component itself"

patterns-established:
  - "Server Components can perform auth-gated redirects without middleware by calling auth.api.getSession with awaited headers"
  - "Optional post-registration actions (join code) called sequentially after main action, errors discarded"

requirements-completed: [ROST-01, ROST-02]

duration: ~4min
completed: 2026-05-12
---

# Phase 03 Plan 03: Student Join Flow — Invite Link Redirect, Dashboard Join Page, Extended Registration

**Complete student onboarding via three entry points: public invite link redirect, logged-in join page with code form, and optional join code field on registration — all wired to redeemJoinCodeAction with D-09/D-08 error copy**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-05-12T15:43:00Z
- **Completed:** 2026-05-12T15:47:57Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments

- Added `redeemJoinCodeAction` to `src/app/dashboard/students/actions.ts`: validates session (role === "student"), validates code format with `joinCodeSchema`, queries active invite (not expired), checks for duplicate teacher-student relationship (D-08 copy), inserts `teacherStudent` row with `.onConflictDoNothing()` (T-03-08), revalidates `/dashboard`
- Created `src/app/join/[code]/page.tsx`: pure redirect Server Component with no UI — unauthenticated users go to `/register?joinCode={code}`, authenticated users go to `/dashboard/join?code={code}`. Awaits params per Next.js 15 async params pattern. No "use client" directive.
- Created `src/app/dashboard/join/page.tsx`: student-only page with auth guard (redirects non-students to `/dashboard`), renders `JoinCodeForm` with `initialCode` pre-filled from URL search param
- Created `src/components/roster/join-code-form.tsx`: client component with `zodResolver(joinCodeSchema)`, `maxLength={6}`, `font-mono uppercase` className, `aria-describedby` on input, server error display with `role="alert"`, `Loader2` spinner during submission, router push to `/dashboard` on success
- Made `RegisterPage` async with `searchParams: Promise<{ joinCode?: string }>`, passes `initialJoinCode` to `RegisterForm`
- Extended `RegisterForm` with `initialJoinCode` prop: join code field only renders when `selectedRole === "student"`, managed via local `useState` (not react-hook-form), auto-uppercased on change, `maxLength={6}`, calls `redeemJoinCodeAction` after successful registration (errors ignored)

## Task Commits

1. **Task 1: redeemJoinCodeAction + public join redirect + dashboard join page** - `aac5be4` (feat)
2. **Task 2: Extend registration form with optional join code field** - `6ea8e90` (feat)

## Files Created/Modified

- `src/app/dashboard/students/actions.ts` - Added `redeemJoinCodeAction` and `joinCodeSchema` import
- `src/app/join/[code]/page.tsx` - New: public redirect route (no UI)
- `src/app/dashboard/join/page.tsx` - New: student join page with JoinCodeForm
- `src/components/roster/join-code-form.tsx` - New: join code form with validation and error display
- `src/app/(auth)/register/page.tsx` - Made async, added searchParams, passes initialJoinCode
- `src/components/auth/register-form.tsx` - Extended with initialJoinCode prop and conditional join code field

## Decisions Made

- Join code on registration uses local `useState` separate from react-hook-form — the code is not part of `registerSchema` and is processed as a separate action call after registration succeeds.
- `redeemJoinCodeAction` errors in the registration flow are silently ignored — the student is registered regardless, and they can redeem the code later from `/dashboard/join`.
- `/join/[code]` has no middleware protection (the matcher pattern `/dashboard/:path*` and `/login`, `/register` does not cover `/join/*`); the Server Component checks session directly.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- `redeemJoinCodeAction` is live and handles all three error cases (invalid format, expired/not found, already connected)
- All three student join entry points are functional: public invite link, logged-in dashboard page, registration form
- `teacherStudent` rows are now created via both join code redemption paths
- Test stubs in `src/__tests__/roster/redeem-actions.test.ts` remain `.todo()` — await DB-dependent test infrastructure

---
*Phase: 03-roster-and-student-onboarding*
*Completed: 2026-05-12*

## Self-Check: PASSED

All created files exist. All task commits verified (aac5be4, 6ea8e90). TypeScript passes. Full test suite passes (45 passing, 25 todo).
