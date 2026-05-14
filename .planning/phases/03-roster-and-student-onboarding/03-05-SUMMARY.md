---
phase: 03-roster-and-student-onboarding
plan: 05
subsystem: verification
tags: [drizzle-kit, schema-push, vitest, manual-verification]

requires:
  - phase: 03-roster-and-student-onboarding
    provides: all Phase 3 plans (03-01 through 03-04)

provides:
  - teacher_invite table live in Neon Postgres
  - ts_teacher_student_unique_idx live in Neon Postgres
  - all Phase 3 automated tests passing
  - manual walkthrough of full invite/join/roster/remove flow verified

affects: []

tech-stack:
  - drizzle-kit push
  - vitest
---

# Plan 03-05 Summary: Schema Push and Full Phase Verification

## What Was Built

Applied all Phase 3 schema changes to the live Neon Postgres database and completed full manual verification of the roster and student onboarding feature.

## Tasks Completed

### Task 1: Schema Push
- `npx drizzle-kit push` applied successfully
- `teacher_invite` table created with columns: id, teacher_id (FK→user cascade), code (unique), expires_at, used_at, created_at
- `teacher_invite_code_idx` and `teacher_invite_teacher_idx` indexes applied
- `ts_teacher_student_unique_idx` unique composite index applied to `teacher_student`

### Task 2: Automated Verification
- `npx tsc --noEmit` — exit 0
- `npx vitest run` — 45 passing, 25 todo, 0 failures

### Task 3: Human Verification (approved)
All flows verified manually:
- Teacher generates invite link, copies URL, regenerates code
- Student joins via invite link → appears in teacher's roster card grid
- Student detail page shows info + empty score history table
- Remove student: dialog confirms, cancel keeps, confirm removes
- Invalid join code blocks registration (no orphan account created)
- `/dashboard/join` with valid code → success redirect
- `/dashboard/join` with invalid code → error message
- `/dashboard/join` already connected → correct D-08 error

## Bug Fixes Applied During Verification

Three bugs found and fixed during manual walkthrough:

1. **Join code not redeemed at registration** — `redeemJoinCodeAction` was called after sign-up but before session cookie was set, always returning Unauthorized. Fixed by passing joinCode through `registerAction` FormData and inserting the `teacherStudent` row directly using the new user.id.

2. **Revalidation miss** — `redeemJoinCodeAction` called `revalidatePath("/dashboard")` which doesn't invalidate the teacher's `/dashboard/students` page. Fixed to revalidate both paths.

3. **Auto-redeem on invite link** — `/dashboard/join?code=...` showed a form requiring manual submission instead of auto-redeeming. Fixed to call `redeemJoinCodeAction` server-side on page load.

4. **Invalid code created account** — Join code was validated after `signUpEmail`, so invalid codes created orphan accounts. Fixed by validating and looking up the invite before account creation.

5. **JoinCodeForm validation broken** — `react-hook-form` + `setValue` pattern didn't track typed value correctly, always validating the initial value. Replaced with simple controlled state + `useTransition`.

## Key Files

- `src/app/(auth)/register/actions.ts` — pre-validates join code before account creation
- `src/app/dashboard/join/page.tsx` — auto-redeems code from URL on page load
- `src/app/dashboard/students/actions.ts` — revalidates correct paths
- `src/components/roster/join-code-form.tsx` — simplified to controlled state

## Self-Check: PASSED

Schema push confirmed. All automated tests pass. Full manual walkthrough approved by user.

---
*Phase: 03-roster-and-student-onboarding*
*Completed: 2026-05-13*
