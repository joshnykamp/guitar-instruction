---
phase: 05-chord-change-timer
plan: "02"
subsystem: chord-change-timer
tags: [chord-timer, client-component, state-machine, setInterval, server-action, router-refresh, accordion]
dependency_graph:
  requires:
    - src/lib/chords.ts
    - src/lib/validations/chord-timer.ts
    - src/app/dashboard/practice/actions.ts
    - src/app/dashboard/practice/page.tsx
  provides:
    - src/components/chord-timer/chord-timer-client.tsx
    - src/app/dashboard/practice/page.tsx (updated)
  affects: []
tech_stack:
  added: []
  patterns:
    - 4-state machine via useState (picker/running/entry/saved)
    - setInterval countdown with clearInterval cleanup in useEffect [phase] dependency
    - router.refresh() post-mutation (matches RemoveStudentDialog pattern)
    - Grouped Select dropdowns via shadcn SelectGroup + SelectLabel
    - Plain show/hide accordion via useState<string | null> (no animation needed)
key_files:
  created:
    - src/components/chord-timer/chord-timer-client.tsx
  modified:
    - src/app/dashboard/practice/page.tsx
decisions:
  - "Accordion implemented as plain show/hide via useState (no shadcn Accordion, no CSS animation) — matches D-09 from CONTEXT.md"
  - "ChordSelectDropdown extracted as local helper component to reduce repetition across Pair/Sequence tabs"
  - "Mode switch (Pair/Sequence tab change) clears all chord slots to prevent stale selections carrying over"
metrics:
  duration: "~10 min"
  completed: "2026-05-14"
  tasks: 2
  files: 2
---

# Phase 5 Plan 02: ChordTimerClient Component Summary

**One-liner:** Full interactive chord timer client — 4-state machine (picker/running/entry/saved), 60-second countdown via setInterval, Pair/Sequence chord selection with grouped dropdowns, score save via Server Action with router.refresh(), and score history accordion grouped by chord pair.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | ChordTimerClient component with full state machine | 38a2fce | src/components/chord-timer/chord-timer-client.tsx |
| 2 | Wire ChordTimerClient into practice page | 709cfb0 | src/app/dashboard/practice/page.tsx |

## What Was Built

### Task 1: ChordTimerClient (460 lines)

**`src/components/chord-timer/chord-timer-client.tsx`** — Full interactive client component:

**State machine** (`useState<Phase>`):
- `picker`: Tabs (Pair/Sequence) with grouped chord Select dropdowns. Start button disabled until all required slots filled.
- `running`: Large countdown (`text-7xl`) with `aria-live="polite"` + `aria-label="N seconds remaining"`. Cancel (returns to picker) and Restart (resets to 60) buttons.
- `entry`: Summary line, count Input (type=number, min=0, max=999), Save score Button with Loader2 spinner while saving. Error display in `text-destructive`.
- `saved`: Emerald confirmation (`bg-emerald-400/10 text-emerald-400`), Run another session Button that resets all state.

**Timer logic**: `useEffect([phase])` — when `phase === "running"`, starts `setInterval` decrementing `secondsLeft`. Functional updater `setSecondsLeft(prev => ...)` prevents stale closure on `secondsLeft`. Cleanup `return () => clearInterval(id)` prevents StrictMode double-interval (T-05-06).

**Score save**: `handleSave` calls `saveChordTimerScore(chordPairString, Number(countInput))`, then on success `setPhase("saved")` + `router.refresh()`. T-05-05 satisfied: `Number()` conversion before action call.

**Score history**: `groupByChordPair(initialScores)` produces accordion groups. Each group header shows `formatChordPair(chordPair)` left, "Best: N · Last: N" right, ChevronDown rotating 180° when open. Expanded body shows mini-table with Date/Count, alternating `bg-muted/30` rows. `aria-expanded` + `aria-controls` on each button.

**Responsive**: Chord dropdowns `flex-col sm:flex-row` — stack on mobile, inline on desktop.

### Task 2: Practice Page Update

**`src/app/dashboard/practice/page.tsx`** — Removed Plan 01 placeholder comment, added `ChordTimerClient` import and rendering with `initialScores={scores}` prop. Full end-to-end flow operational.

## Verification Results

- `npx tsc --noEmit`: exits 0 (no TypeScript errors) — both tasks
- `npm test`: 156 passed, 0 failed (50 todos/skipped — pre-existing)
- All acceptance criteria met for both tasks

## Deviations from Plan

### Auto-added Enhancements (Rule 2 - Minor)

**1. [Rule 2 - Enhancement] Extracted ChordSelectDropdown local helper**
- **Found during:** Task 1 implementation
- **Issue:** The chord dropdown is used 4 times (2 in Pair mode, 3-4 in Sequence mode) with identical structure
- **Fix:** Extracted as a local `ChordSelectDropdown` function component inside the file to avoid repetition without adding a new file
- **Files modified:** src/components/chord-timer/chord-timer-client.tsx only

**2. [Rule 2 - Enhancement] Mode-switch clears chord slots**
- **Found during:** Task 1 implementation
- **Issue:** Switching from Pair to Sequence (or back) could leave stale chord selections in slots beyond the active mode's count
- **Fix:** `onValueChange` on the Tabs component clears all 4 slots + resets showFourthSlot to false
- **Files modified:** src/components/chord-timer/chord-timer-client.tsx only

## Known Stubs

None — all interactive states are fully implemented and wired to real data.

## Threat Surface Scan

All security surface introduced in this plan matches the threat model. No new surface beyond what was planned.

| Threat ID | Mitigation | Status |
|-----------|------------|--------|
| T-05-05 | Number(countInput) before action call + server-side Zod coercion | Implemented |
| T-05-06 | clearInterval in useEffect cleanup, functional updater prevents stale closure | Implemented |
| T-05-07 | initialScores from auth-scoped server query (session.user.id), client display only | Inherited from Plan 01 |

## Self-Check: PASSED
