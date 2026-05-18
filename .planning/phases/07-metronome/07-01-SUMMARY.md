---
phase: 07-metronome
plan: "01"
subsystem: metronome-ui
tags: [metronome, ui, shadcn, slider, tests]
dependency_graph:
  requires: []
  provides:
    - metronome-client-component
    - metronome-pure-logic
    - shadcn-slider
  affects:
    - src/app/dashboard/practice/page.tsx
tech_stack:
  added:
    - "@radix-ui/react-slider (via shadcn add slider)"
  patterns:
    - "Client wrapper pattern for ssr:false dynamic imports in Server Components"
    - "Exported pure functions from client component for unit testability"
key_files:
  created:
    - src/components/ui/slider.tsx
    - src/components/metronome/metronome-client.tsx
    - src/components/metronome/metronome-wrapper.tsx
    - src/__tests__/metronome/metronome.test.ts
  modified:
    - src/app/dashboard/practice/page.tsx
decisions:
  - "MetronomeWrapper client component created to hold dynamic(ssr:false) import — Next.js Turbopack disallows ssr:false in Server Components; client wrapper is the correct pattern (consistent with fretboard-client.tsx which does the same)"
  - "Pure utility functions (clampBpm, getBeatsPerMeasure, calcSecondsPerBeat) exported from metronome-client.tsx so unit tests can import them directly without React rendering"
metrics:
  duration: 203s
  completed: "2026-05-18"
  tasks: 2
  files: 5
requirements: [METRO-01]
---

# Phase 07 Plan 01: Metronome UI Shell Summary

Shadcn Slider installed, metronome pure logic functions exported and tested (20 tests passing), full MetronomeClient UI component built with BPM slider+input sync, time signature selector, beat indicator dots, and start/stop button; wired into practice page as third tab via client wrapper pattern.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Install shadcn Slider and scaffold metronome pure logic | dcb4990 | slider.tsx, metronome-client.tsx, metronome.test.ts |
| 2 | Wire MetronomeClient into practice page tabs | 0d7f4b4 | practice/page.tsx, metronome-wrapper.tsx |

## What Was Built

**MetronomeClient component** (`src/components/metronome/metronome-client.tsx`):
- Full metronome UI with all controls per UI-SPEC layout contract
- BPM display: 48px mono tabular-nums, centered
- Slider (40–240, step 1) and Input (w-20) synchronized bidirectionally via shared `bpm`/`bpmInputRaw` state
- `commitBpmInput()` calls `clampBpm` on blur and Enter key
- Time signature buttons: "3/4" / "4/4" / "6/8" — active uses default variant, inactive uses outline; switching resets `currentBeat` to 0
- Beat indicator: N dots (N = `getBeatsPerMeasure(timeSig)`), active dot pulses white or emerald-400 (downbeat), inactive dots show `bg-muted`
- Beat counter text with `aria-live="polite"` showing `{currentBeat+1} / {beatsPerMeasure}` when running
- Start/Stop button: default variant ("Start") / destructive variant ("Stop"), min-h-[44px] for touch target

**Exported pure functions** (T-07-01 threat mitigation applied):
- `clampBpm(value): number` — clamps to 40–240 range
- `getBeatsPerMeasure(timeSig): number` — maps time sig to beat count
- `calcSecondsPerBeat(bpm): number` — returns 60/bpm
- `TIME_SIGNATURES` constant array and `TimeSignature` type

**Unit tests** — 20 tests, 0 failures:
- clampBpm: 7 cases including boundaries, zero, negative
- getBeatsPerMeasure: all 3 time signatures
- calcSecondsPerBeat: 4 cases (60, 120, 40, 240 BPM)
- Beat counter cycling: 6 wrap/no-wrap cases for each time signature

**Practice page** (`src/app/dashboard/practice/page.tsx`):
- Added `<TabsTrigger value="metronome">Metronome</TabsTrigger>` after Fretboard trigger
- Added `<TabsContent value="metronome"><MetronomeWrapper /></TabsContent>`
- Imports `MetronomeWrapper` from `@/components/metronome/metronome-wrapper`

**MetronomeWrapper** (`src/components/metronome/metronome-wrapper.tsx`):
- `"use client"` component holding `dynamic(..., { ssr: false })` import
- Required because Next.js 16 Turbopack disallows `ssr: false` in Server Components

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Moved dynamic ssr:false import into client wrapper**
- **Found during:** Task 2 build verification
- **Issue:** Next.js 16 Turbopack emits a hard build error when `dynamic(..., { ssr: false })` is used in a Server Component. The plan specified using this pattern directly in `practice/page.tsx`, which is a Server Component.
- **Fix:** Created `src/components/metronome/metronome-wrapper.tsx` as a `"use client"` component containing the dynamic import. Practice page imports `MetronomeWrapper` instead. This matches the exact same pattern used by `fretboard-client.tsx` which wraps `FretboardCanvas` with `dynamic(..., ssr: false)`.
- **Files modified:** `src/components/metronome/metronome-wrapper.tsx` (created), `src/app/dashboard/practice/page.tsx` (updated import)
- **Commit:** 0d7f4b4

## Verification

- `npm test -- src/__tests__/metronome/metronome.test.ts` — 20/20 tests pass
- `npx next build` — Compiled successfully, TypeScript clean; DB env error is pre-existing (worktree lacks .env.local)
- Practice page has three tabs: Chord Timer, Fretboard, Metronome
- Metronome tab shows BPM slider, numeric input, time signature buttons, beat indicator dots, Start/Stop button
- BPM slider and input are synchronized bidirectionally
- Time signature buttons change dot count (3, 4, or 6)
- Start/Stop toggles `isRunning` state (audio deferred to Plan 02)

## Known Stubs

- `handleStart` and `handleStop` set React state only — no AudioContext or scheduler. Beat indicator dots do not advance on timer tick. All audio scheduling deferred to Plan 02 (07-02-PLAN.md).

## Threat Surface Scan

No new network endpoints, auth paths, or schema changes introduced. All state is client-side only. T-07-01 input validation mitigation (clampBpm on blur/Enter) is implemented.

## Self-Check: PASSED

- [x] `src/components/ui/slider.tsx` exists
- [x] `src/components/metronome/metronome-client.tsx` exists with "use client" on line 1
- [x] `src/components/metronome/metronome-wrapper.tsx` exists
- [x] `src/__tests__/metronome/metronome.test.ts` exists
- [x] `src/app/dashboard/practice/page.tsx` contains `TabsTrigger value="metronome"`
- [x] Commit dcb4990 exists
- [x] Commit 0d7f4b4 exists
