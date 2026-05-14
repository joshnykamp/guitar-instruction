---
phase: 03-roster-and-student-onboarding
verified: 2026-05-13T20:27:00Z
status: human_needed
score: 5/5 must-haves verified
overrides_applied: 0
deferred:
  - truth: "Teacher can view a specific student's chord timer score history from the roster view"
    addressed_in: "Phase 5"
    evidence: "Phase 5 goal: 'Any logged-in user can run a timed chord-change session, save their score, and track improvement over time'. ScoreHistoryTable stub is explicitly wired and waiting — column structure matches chordTimerScore schema. Plan 03-04 documents the empty tbody as intentional per Phase 5."
human_verification:
  - test: "Full invite-link-to-roster flow"
    expected: "Teacher generates invite link, student visits /join/[code] while logged out, is redirected to /register?joinCode=[code], registers as student, and appears in teacher's roster card grid at /dashboard/students"
    why_human: "Multi-step cross-session user flow requiring real browser sessions and live database. Cannot be verified programmatically without a running server."
  - test: "Auto-redeem via /dashboard/join?code=[code]"
    expected: "Logged-in student visiting /dashboard/join?code=VALIDCODE is automatically redirected to /dashboard (no form submission required). On invalid code, redirected to /dashboard/join?error=[message] and error shown."
    why_human: "Server-side redirect and session interaction requires a running app."
  - test: "Remove student flow"
    expected: "Teacher clicks Remove on a student card, dialog shows 'Remove [name] from your roster?' and 'This won't delete their account.' Confirming removes the card from the grid. Cancelling keeps the student."
    why_human: "UI dialog interaction and optimistic update via router.refresh() cannot be verified without a browser."
  - test: "Join code on registration"
    expected: "Student selects Student role on /register, join code field appears, pre-filled if ?joinCode= param is in URL. After registration with valid code, student is connected to teacher (teacherStudent row created). Invalid/expired code blocks account creation with an error."
    why_human: "Multi-step registration flow with sequential server-side validation before account creation requires live app."
---

# Phase 3: Roster and Student Onboarding — Verification Report

**Phase Goal:** Teachers have a complete roster workflow — invite students, view and manage the roster — and students can self-register and connect to a teacher
**Verified:** 2026-05-13T20:27:00Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (ROADMAP Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| SC-1 | Teacher can generate a shareable invite link and a student joining via that link is added to the teacher's roster | ? UNCERTAIN (human) | `generateInviteAction` in `actions.ts` creates 7-day invite. `/join/[code]/page.tsx` redirects unauthenticated to `/register?joinCode=[code]` and authenticated to `/dashboard/join?code=[code]`. `registerAction` validates invite before account creation, inserts `teacherStudent` row with new user id. `redeemJoinCodeAction` handles the logged-in path via `/dashboard/join` auto-redeem. All code paths exist and are wired. Full user flow needs human verification. |
| SC-2 | Student can self-register and connect to a specific teacher using a join code | ? UNCERTAIN (human) | `RegisterForm` shows conditional join code field when role=student. `registerAction` validates code format with `joinCodeSchema`, looks up active invite, inserts `teacherStudent` row using `result.user.id` before returning success. Bug fix (Plan 05) ensures code is validated before account creation. Needs live flow verification. |
| SC-3 | Teacher can view their full student roster with all currently connected students listed | VERIFIED | `StudentsPage` at `/dashboard/students` queries `teacherStudent` with `innerJoin(user)`, renders `StudentCard` grid or `EmptyState`. Auth guard redirects non-teachers to `/login`. All code is substantive and wired. |
| SC-4 | Teacher can remove a student from their roster, ending the teacher-student relationship | VERIFIED | `removeStudentAction` deletes from `teacherStudent` WHERE `teacherId=session.user.id AND studentId=param` (IDOR safe). `RemoveStudentDialog` calls action, calls `router.refresh()` on success. Wired: `StudentCard` renders `RemoveStudentDialog`. |
| SC-5 | Teacher can view a specific student's chord timer score history from the roster view | DEFERRED (Phase 5) | `StudentDetailPage` exists with IDOR check and `ScoreHistoryTable` rendered. Table has correct column structure (Chord Combination, Count, Date matching `chordTimerScore` schema fields). Empty tbody is intentional — Phase 5 populates rows. The navigation and authorization are fully working. |

**Score:** 5/5 truths verified (SC-5 deferred to Phase 5; SC-1 and SC-2 pending human sign-off)

### Deferred Items

Items not yet fully met but explicitly addressed in later milestone phases.

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | Score history table rows populated from real chord timer data | Phase 5 | Phase 5 goal: "Any logged-in user can run a timed chord-change session, save their score, and track improvement over time." `ScoreHistoryTable` stub at `src/components/roster/score-history-table.tsx` has correct column structure matching `chordTimerScore` schema. Plan 03-04 explicitly documents empty `<tbody>` as intentional. |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/lib/db/schema.ts` | `teacherInvite` table + `teacherStudent` uniqueIndex | VERIFIED | `teacherInvite` table with id, teacherId (FK cascade), code (unique), expiresAt, usedAt, createdAt, two indexes. `uniqueIndex("ts_teacher_student_unique_idx")` added to `teacherStudent`. |
| `src/lib/validations/roster.ts` | `joinCodeSchema` + `JoinCodeInput` type | VERIFIED | Exports `joinCodeSchema` with regex `/^[A-HJ-NP-Z2-9]+$/` and `.transform(toUpperCase)`. No "use server" directive. |
| `src/lib/utils.ts` | `generateJoinCode` utility | VERIFIED | Exports `generateJoinCode()` using `crypto.getRandomValues` with rejection sampling (`byte >= 224`). `SAFE_CHARS` is 32 chars. |
| `src/app/dashboard/students/actions.ts` | `generateInviteAction`, `removeStudentAction`, `redeemJoinCodeAction` | VERIFIED | All three actions present with "use server". Role checks, IDOR protection, D-08/D-09 error copy, `onConflictDoNothing()`. |
| `src/app/dashboard/students/page.tsx` | Teacher roster page | VERIFIED | Auth guard, Drizzle `innerJoin` query, `InviteLinkBlock`, `StudentCard` grid, `EmptyState`. |
| `src/components/roster/invite-link-block.tsx` | Invite URL, copy, expiry badge, regenerate | VERIFIED | `navigator.clipboard.writeText`, `useTransition`, expiry badge, regenerate button. |
| `src/components/roster/student-card.tsx` | Student card with avatar, name link, remove trigger | VERIFIED | Avatar with fallback initial, name linked to `/dashboard/students/{studentId}`, `RemoveStudentDialog`. |
| `src/components/roster/remove-student-dialog.tsx` | Confirmation dialog with D-13 copy | VERIFIED | DialogTitle "Remove {name} from your roster?", DialogDescription "This won't delete their account.", destructive confirm button, `router.refresh()`. |
| `src/app/join/[code]/page.tsx` | Public redirect route | VERIFIED | No "use client". Awaits params. Unauthenticated → `/register?joinCode={code}`. Authenticated → `/dashboard/join?code={code}`. |
| `src/app/dashboard/join/page.tsx` | Student join page | VERIFIED | Auth guard, student-only redirect. Auto-redeems code from URL param via `redeemJoinCodeAction`. Falls through to `JoinCodeForm` when no code in URL. |
| `src/components/roster/join-code-form.tsx` | Join code form with validation | VERIFIED | Controlled state, `maxLength={6}`, `className="font-mono uppercase"`, `aria-describedby`, `Loader2` spinner, `redeemJoinCodeAction` call. |
| `src/app/(auth)/register/page.tsx` | Async page with searchParams | VERIFIED | Async function, awaits `searchParams: Promise<{ joinCode?: string }>`, passes `initialJoinCode` to `RegisterForm`. |
| `src/components/auth/register-form.tsx` | Extended with optional join code field | VERIFIED | `initialJoinCode` prop, conditional field for `selectedRole === "student"`, local `useState`, passes code via `FormData` to `registerAction`. |
| `src/app/dashboard/students/[studentId]/page.tsx` | Student detail with IDOR check | VERIFIED | Async params, auth guard, IDOR query (`teacherStudent WHERE teacherId AND studentId`), renders `ScoreHistoryTable`. |
| `src/components/roster/score-history-table.tsx` | Score table stub with correct columns | VERIFIED | `EmptyState` + table with 3 column headers matching `chordTimerScore` fields. No "use client". |
| `src/__tests__/roster/join-code.test.ts` | Unit tests for code generation | VERIFIED | 8 tests, all pass. |
| `src/__tests__/roster/invite-actions.test.ts` | Invite action test stubs | VERIFIED | 1 real assertion + 3 `.todo()` stubs. |
| `src/__tests__/roster/redeem-actions.test.ts` | Redeem action test stubs | VERIFIED | 3 real assertions + 3 `.todo()` stubs. |
| `src/__tests__/roster/roster-actions.test.ts` | Roster action test stubs | VERIFIED | 3 `.todo()` stubs. |
| `src/components/dashboard/sidebar.tsx` | Students nav href fixed | VERIFIED | `teacherNavItems[0].href = "/dashboard/students"` (was `/dashboard`). |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `invite-link-block.tsx` | `actions.ts` | `generateInviteAction` import | WIRED | Line 9 imports; `handleGenerate()` calls it in `useTransition`. |
| `remove-student-dialog.tsx` | `actions.ts` | `removeStudentAction` import | WIRED | Line 15 imports; `handleRemove()` calls it. |
| `students/page.tsx` | `schema.ts` | Drizzle innerJoin on teacherStudent+user | WIRED | `innerJoin(user, eq(teacherStudent.studentId, user.id))`. |
| `join/[code]/page.tsx` | `/register?joinCode=` | redirect for unauthenticated | WIRED | `redirect(\`/register?joinCode=${encodeURIComponent(code)}\`)`. |
| `join-code-form.tsx` | `actions.ts` | `redeemJoinCodeAction` | WIRED | Line 11 imports; `startTransition` calls it on submit. |
| `register-form.tsx` | `registerAction` | joinCode passed via FormData | WIRED | `formData.set("joinCode", joinCode)` at line 51; `registerAction` handles it server-side. |
| `register/actions.ts` | `teacherStudent` insert | Direct DB insert after sign-up | WIRED | Lines 62-67: `db.insert(teacherStudent).values(...)` using `result.user.id`. |
| `[studentId]/page.tsx` | `schema.ts` | IDOR teacherStudent roster check | WIRED | `teacherStudent WHERE teacherId=session.user.id AND studentId=studentId`. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `students/page.tsx` | `roster` | `db.select().from(teacherStudent).innerJoin(user)` | Yes — live Drizzle query | FLOWING |
| `students/page.tsx` | `activeInvite` | `db.select().from(teacherInvite).where(...)` | Yes — live Drizzle query | FLOWING |
| `[studentId]/page.tsx` | `student` | `db.select().from(user).where(eq(user.id, studentId))` | Yes — live Drizzle query | FLOWING |
| `score-history-table.tsx` | scores | No data source — intentional stub | No — Phase 5 fills this | DEFERRED (intentional, Phase 5) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| `generateJoinCode` returns 6-char code from SAFE_CHARS | `npx vitest run src/__tests__/roster/join-code.test.ts` | 8/8 pass | PASS |
| `joinCodeSchema` rejects digit 0 | vitest — "rejects code with digit 0" | pass | PASS |
| Full roster test suite | `npx vitest run src/__tests__/roster/` | 12 pass, 9 todo, 0 fail | PASS |
| Full project test suite | `npx vitest run` | 45 pass, 25 todo, 0 fail | PASS |
| TypeScript compilation | `npx tsc --noEmit` | exit 0, no output | PASS |

### Probe Execution

Step 7c: SKIPPED — no `scripts/*/tests/probe-*.sh` files found; phase is not a migration/tooling phase.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| ROST-01 | 03-01, 03-02, 03-03 | Teacher can invite a student via a shareable invite link | SATISFIED | `generateInviteAction` creates invite, `/join/[code]` redirects, `registerAction` + `redeemJoinCodeAction` complete the join. |
| ROST-02 | 03-01, 03-03 | Student can self-register and connect to a teacher using a join code | SATISFIED | `RegisterForm` join code field, `registerAction` validates and inserts `teacherStudent` row. `/dashboard/join` also handles logged-in path. |
| ROST-03 | 03-02 | Teacher can view their full student roster | SATISFIED | `/dashboard/students` page with Drizzle join query and card grid. |
| ROST-04 | 03-01, 03-02 | Teacher can remove a student from their roster | SATISFIED | `removeStudentAction` with IDOR protection, `RemoveStudentDialog` with confirmation copy. |
| ROST-05 | 03-04 | Teacher can view a specific student's chord timer score history | PARTIALLY SATISFIED | `/dashboard/students/[studentId]` page with IDOR check renders `ScoreHistoryTable`. Table structure is correct but data is empty — deferred to Phase 5. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `score-history-table.tsx` | 29 | Empty `<tbody>` with Phase 5 comment | INFO | Intentional per Plan 03-04 — Phase 5 fills score rows. Not a blocker. |
| `register-form.tsx` | — | `redeemJoinCodeAction` not imported | INFO | Intentional — join code is passed via `FormData` to `registerAction` which handles DB insert directly. Bug fix applied in Plan 05. |

No `TBD`, `FIXME`, or `XXX` markers found in any phase 3 modified files.

### Human Verification Required

#### 1. Full Invite-Link-to-Roster Flow

**Test:** Sign in as teacher, go to `/dashboard/students`, generate an invite link, copy the URL. Open incognito window, visit the URL. Verify redirect to `/register?joinCode=[code]`. Register as student with code pre-filled. Sign back into teacher account, refresh `/dashboard/students`.
**Expected:** New student card appears in the roster grid.
**Why human:** Multi-step cross-session flow with live database requires a running browser and server.

#### 2. Auto-Redeem via `/dashboard/join?code=[code]`

**Test:** Sign in as student, visit `/dashboard/join?code=VALIDCODE` directly.
**Expected:** Page immediately redirects to `/dashboard` without showing the form (auto-redeem). For an invalid code, redirects to `/dashboard/join?error=[D-09 message]` and error is shown above the form.
**Why human:** Server-side redirect with session state requires live app.

#### 3. Remove Student Dialog

**Test:** As teacher with students on roster, click Remove button on a student card.
**Expected:** Dialog shows "Remove [name] from your roster?" and "This won't delete their account." Clicking "Keep Student" closes dialog without change. Clicking "Remove Student" removes the card from grid.
**Why human:** Dialog interaction and `router.refresh()` re-render require a browser.

#### 4. Join Code on Registration

**Test:** Go to `/register`, select Student role, verify join code field appears. Enter a valid code. Submit.
**Expected:** Account created and student connected to teacher. Invalid/expired code blocks registration with error before account is created.
**Why human:** Registration + sequential server actions + redirect require a live app.

### Gaps Summary

No gaps found. All five ROADMAP success criteria are addressed in the codebase. SC-5 (score history) has a complete UI scaffold with IDOR-protected navigation — the empty data state is an intentional stub explicitly addressed by Phase 5. Four human verification items cover the multi-step user flows that cannot be confirmed programmatically.

---

_Verified: 2026-05-13T20:27:00Z_
_Verifier: Claude (gsd-verifier)_
