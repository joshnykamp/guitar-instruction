---
phase: 03-roster-and-student-onboarding
plan: 01
subsystem: database
tags: [drizzle, zod, vitest, crypto, schema, validation, join-code]

requires:
  - phase: 02-lesson-content-and-delivery-slice
    provides: teacherStudent table base definition (added uniqueIndex in this plan)

provides:
  - teacherInvite table in schema with code uniqueness, FK to user, expiry columns
  - uniqueIndex on teacherStudent (teacherId, studentId) preventing duplicates
  - joinCodeSchema in src/lib/validations/roster.ts (no "use server")
  - generateJoinCode utility using Web Crypto API with rejection sampling
  - 4 test files in src/__tests__/roster/ covering pure functions and todo stubs

affects: [03-02, 03-03, 03-04, 03-05]

tech-stack:
  added: []
  patterns:
    - "Inline schema copy in test files avoids importing use server modules"
    - "Rejection sampling (byte >= 224) eliminates modulo bias for 32-char alphabet"

key-files:
  created:
    - src/lib/validations/roster.ts
    - src/__tests__/roster/join-code.test.ts
    - src/__tests__/roster/invite-actions.test.ts
    - src/__tests__/roster/redeem-actions.test.ts
    - src/__tests__/roster/roster-actions.test.ts
  modified:
    - src/lib/db/schema.ts
    - src/lib/utils.ts

key-decisions:
  - "SAFE_CHARS includes L (plan note said no L but actual string and regex both include it — L is not visually ambiguous)"
  - "joinCodeSchema regex /^[A-HJ-NP-Z2-9]+$/ excludes I, O (letters) and 0, 1 (digits); L is intentionally included"
  - "generateJoinCode uses rejection sampling: rejects byte >= 224 to avoid modulo bias with 32-char alphabet"

patterns-established:
  - "Schema-only validation files (no use server) can be safely imported by both client zodResolver and server actions"
  - "Test files inline schema copies rather than importing from action files with DB dependencies"

requirements-completed: [ROST-01, ROST-02, ROST-04]

duration: ~5min
completed: 2026-05-12
---

# Phase 03 Plan 01: Schema Foundation and Test Infrastructure Summary

**teacherInvite table, composite unique index on teacherStudent, joinCodeSchema with ambiguous-char exclusion, and generateJoinCode using Web Crypto with rejection sampling**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-05-12
- **Completed:** 2026-05-12
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments

- Added `teacherInvite` table to schema with `code` uniqueness, FK to user, `expiresAt`/`usedAt` columns, and two indexes
- Added `uniqueIndex("ts_teacher_student_unique_idx")` to `teacherStudent` preventing duplicate teacher-student pairs (T-03-02)
- Created `src/lib/validations/roster.ts` with `joinCodeSchema` (regex `/^[A-HJ-NP-Z2-9]+$/`) and `JoinCodeInput` type — no "use server" directive (T-03-03)
- Added `generateJoinCode` to `src/lib/utils.ts` using `crypto.getRandomValues` with rejection sampling for unbiased 32-char alphabet codes (T-03-01)
- Created 4 test files in `src/__tests__/roster/`: 12 real assertions pass, 9 `.todo()` stubs for DB-dependent behaviors

## Task Commits

1. **RED - join-code tests** - `8b7c8f3` (test)
2. **GREEN - schema + validation + utility** - `053c05e` (feat)
3. **Task 2: test stubs for Server Actions** - `c5f8e88` (feat)

## Files Created/Modified

- `src/lib/db/schema.ts` - Added `teacherInvite` table and `uniqueIndex` on `teacherStudent`
- `src/lib/validations/roster.ts` - New: `joinCodeSchema`, `JoinCodeInput` type
- `src/lib/utils.ts` - Added `generateJoinCode` function and `SAFE_CHARS` constant
- `src/__tests__/roster/join-code.test.ts` - 8 tests for code generation and schema validation
- `src/__tests__/roster/invite-actions.test.ts` - 1 real assertion + 3 `.todo()` stubs
- `src/__tests__/roster/redeem-actions.test.ts` - 3 real assertions (empty, digit 0, letter O) + 3 `.todo()` stubs
- `src/__tests__/roster/roster-actions.test.ts` - 3 `.todo()` stubs for removeStudentAction

## Decisions Made

- `SAFE_CHARS` includes `L` — the plan note said "no L" but the actual specified string `"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"` and the regex `/^[A-HJ-NP-Z2-9]+$/` both include `L`. The string is the authoritative specification; test adjusted accordingly.
- Rejection sampling threshold: `byte >= 224` — `224 = 7 * 32` is the largest multiple of 32 that fits in a byte, ensuring all 256 byte values map uniformly onto the 32-char alphabet.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed test ambiguous-char set to match authoritative SAFE_CHARS**
- **Found during:** Task 1 GREEN verification
- **Issue:** Plan behavior spec said "never contains 0, O, 1, I, or L" but the authoritative `SAFE_CHARS` string and regex both include `L`. Test failed with `L` appearing in generated codes.
- **Fix:** Removed `L` from the ambiguous-char set in the test; updated test description to match actual spec.
- **Files modified:** `src/__tests__/roster/join-code.test.ts`
- **Verification:** All 8 tests pass after fix
- **Committed in:** `053c05e` (Task 1 GREEN commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 - Bug in test spec vs implementation spec)
**Impact on plan:** The fix aligns the test with the authoritative SAFE_CHARS string. No scope creep.

## Issues Encountered

None beyond the plan spec contradiction documented above.

## User Setup Required

None - no external service configuration required. Schema changes will be applied via `drizzle-kit push` when later plans run the migration step.

## Next Phase Readiness

- `teacherInvite` table and `teacherStudent` uniqueIndex ready for 03-02 (generate invite action)
- `joinCodeSchema` importable from `src/lib/validations/roster.ts` for both client and server use
- `generateJoinCode` available from `src/lib/utils.ts`
- Test stubs in `src/__tests__/roster/` ready to be filled in as Server Actions are implemented in 03-02 through 03-04

---
*Phase: 03-roster-and-student-onboarding*
*Completed: 2026-05-12*
