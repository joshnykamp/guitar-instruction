---
phase: 05-chord-change-timer
plan: "01"
subsystem: chord-change-timer
tags: [chord-library, server-action, navigation, tdd, zod, drizzle]
dependency_graph:
  requires: []
  provides:
    - src/lib/chords.ts
    - src/lib/validations/chord-timer.ts
    - src/app/dashboard/practice/actions.ts
    - src/app/dashboard/practice/page.tsx
  affects:
    - src/components/dashboard/sidebar.tsx
    - src/components/dashboard/mobile-nav.tsx
tech_stack:
  added: []
  patterns:
    - TDD RED/GREEN cycle for chord library and schema
    - Server Action with auth guard + Zod validation + db.insert
    - Plain validation file (no use-server directive) for zodResolver compatibility
key_files:
  created:
    - src/lib/chords.ts
    - src/lib/validations/chord-timer.ts
    - src/__tests__/chord-timer/chord-timer.test.ts
    - src/app/dashboard/practice/actions.ts
    - src/app/dashboard/practice/page.tsx
  modified:
    - src/components/dashboard/sidebar.tsx
    - src/components/dashboard/mobile-nav.tsx
decisions:
  - "Extended chord group uses 6 qualities (maj7, m7, sus2, sus4, add9, dim7) x 12 roots = 72 chords"
  - "CHORD_GROUPS uses sharp notation for values (C#, D#, etc.) for DB storage consistency"
  - "saveChordTimerScore action does not call revalidatePath — client uses router.refresh() (consistent with RemoveStudentDialog pattern)"
  - "practice/page.tsx renders placeholder div — ChordTimerClient wired in Plan 02"
metrics:
  duration: 153s
  completed: "2026-05-14"
  tasks: 2
  files: 7
---

# Phase 5 Plan 01: Data Layer and Navigation Wiring Summary

**One-liner:** Chord library (4 groups, 108 chords), Zod schema with coercion, Server Action with auth/validation, /dashboard/practice scaffold, and teacher nav wiring — all via TDD with 23 passing tests.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Chord library, Zod schema, and unit tests | 71f40cf (feat) + 18b3426 (test) | src/lib/chords.ts, src/lib/validations/chord-timer.ts, src/__tests__/chord-timer/chord-timer.test.ts |
| 2 | Server Action, practice page scaffold, and navigation wiring | 4ca23b5 | src/app/dashboard/practice/actions.ts, src/app/dashboard/practice/page.tsx, src/components/dashboard/sidebar.tsx, src/components/dashboard/mobile-nav.tsx |

## What Was Built

### Task 1: Chord Library + Schema (TDD)

**`src/lib/chords.ts`** — Static chord library exporting:
- `CHORD_GROUPS`: 4 groups — Majors (12), Minors (12), Dominant 7ths (12), Extended (72 = 6 qualities x 12 roots)
- `buildChordPairString(slots)`: filters empty strings, joins with dash (`"Am-G"`)
- `formatChordPair(chordPair)`: splits on dash, joins with arrow (`"Am → G"`)
- `groupByChordPair(scores)`: groups by chordPair, computes best (max count) and last (newest row's count)
- `Chord`, `ChordGroup`, `ScoreRow`, `GroupedScore` types

**`src/lib/validations/chord-timer.ts`** — Plain Zod schema file (no `"use server"` directive):
- `saveChordTimerScoreSchema`: chordPair min(3) + count coerce.number().int().min(0).max(999)
- `SaveChordTimerScoreInput` type via z.infer

**`src/__tests__/chord-timer/chord-timer.test.ts`** — 23 passing tests:
- Schema: valid input, boundary values, empty rejection, count coercion
- buildChordPairString: joins, filters empty slots
- formatChordPair: arrow separator for pairs and sequences
- CHORD_GROUPS: 4 groups, correct counts, value/label shape
- groupByChordPair: grouping, best/last computation, empty input

### Task 2: Server Action + Page + Nav

**`src/app/dashboard/practice/actions.ts`** — Server Action:
- `"use server"` directive on line 1
- `saveChordTimerScore(chordPair, count)` with auth check (T-05-01), Zod validation (T-05-02/03), db.insert
- Returns `{ error: string } | { success: true }`

**`src/app/dashboard/practice/page.tsx`** — Server Component scaffold:
- Auth guard: redirects to `/login` if no session (no role restriction — both teachers and students)
- DB query: scoped to `session.user.id` (T-05-04 IDOR prevention)
- Placeholder heading "Practice Tools" with comment for ChordTimerClient (Plan 02)

**`src/components/dashboard/sidebar.tsx`** and **`src/components/dashboard/mobile-nav.tsx`**:
- Added `Timer` to lucide-react import
- Added `{ label: "Practice Tools", icon: Timer, href: "/dashboard/practice" }` to `teacherNavItems`

## Verification Results

- npm test -- chord-timer: 23/23 tests pass
- npx tsc --noEmit: exits 0 (no TypeScript errors)
- npm test (full suite): 133 passed, 0 failed
- All acceptance criteria met

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

- `src/app/dashboard/practice/page.tsx`: Renders placeholder heading with comment; `ChordTimerClient` component will be wired in Plan 02. This is intentional — Plan 01 scope is data layer only.

## Threat Surface Scan

All security surface introduced in this plan matches the threat model:

| Threat ID | Mitigation | Status |
|-----------|------------|--------|
| T-05-01 | auth.api.getSession() check in saveChordTimerScore | Implemented |
| T-05-02 | z.coerce.number().int().min(0).max(999) for count | Implemented |
| T-05-03 | z.string().min(3) for chordPair | Implemented |
| T-05-04 | Query scoped to session.user.id | Implemented |

No new threat surface beyond what was planned.

## Self-Check: PASSED
