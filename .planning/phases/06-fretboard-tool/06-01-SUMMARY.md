---
phase: 06-fretboard-tool
plan: 01
subsystem: ui
tags: [react-konva, konva, canvas, fretboard, interactive-tools, tabs, dark-mode]

requires:
  - phase: 05-chord-change-timer
    provides: practice page at /dashboard/practice with ChordTimerClient, shadcn Tabs component

provides:
  - Static fretboard data module (6-string EADGBE lookup table, 78 positions)
  - FretboardCanvas Konva Stage component (6 strings, 13 frets, dark theme)
  - FretboardClient wrapper with explore/quiz mode toggle and mobile scroll
  - Practice page wrapped in Tabs with Chord Timer and Fretboard tabs

affects: [06-02, fretboard-note-picker, fretboard-quiz-mode]

tech-stack:
  added:
    - react-konva@19.2.4 (Konva React declarative API)
    - konva@10.3.0 (core Konva runtime, peer dep)
  patterns:
    - Dynamic import with ssr:false for Konva Stage components (prevents window ReferenceError)
    - Turbopack resolveAlias for optional canvas node module (Next.js 16 default)
    - Static lookup table pattern for pure data modules (analog to chords.ts)
    - TDD RED/GREEN cycle for utility functions

key-files:
  created:
    - src/lib/fretboard.ts
    - src/__tests__/fretboard/fretboard.test.ts
    - src/components/fretboard/fretboard-canvas.tsx
    - src/components/fretboard/fretboard-client.tsx
    - src/lib/canvas-empty.js
  modified:
    - next.config.ts
    - src/app/dashboard/practice/page.tsx
    - package.json

key-decisions:
  - "Turbopack resolveAlias used for canvas module shim (Next.js 16 defaults to Turbopack; research assumed Webpack — auto-fixed)"
  - "canvas-empty.js shim created at src/lib/canvas-empty.js for Turbopack alias target"
  - "FretboardClient is Plan 01 stub: quiz mode sets pickerState but NotePicker is wired in Plan 02"
  - "CANVAS_WIDTH/CANVAS_HEIGHT exported from fretboard-canvas.tsx so parent can read dimensions"
  - "CELL_H exported from fretboard-canvas.tsx for NotePicker positioning in Plan 02"

patterns-established:
  - "Pattern: SSR prevention for Konva — dynamic import with ssr:false inside an already-client component"
  - "Pattern: Canvas constants exported (CANVAS_WIDTH, CELL_W, CELL_H, PAD_LEFT) for reuse by picker/overlay"
  - "Pattern: answerMap key is stringIndex-fretIndex string (e.g. '2-5') for O(1) lookup"
  - "Pattern: explore mode reveals note on click; quiz mode sets pickerState for overlay (Plan 02)"

requirements-completed:
  - FRET-01

duration: 5min
completed: 2026-05-15
---

# Phase 6 Plan 01: Fretboard Tool - Canvas Rendering Slice Summary

**Konva-based 6-string 12-fret guitar neck rendered on the practice page via dark-themed canvas, backed by a unit-tested EADGBE lookup table and wrapped in page-level Chord Timer / Fretboard tabs.**

## What Was Built

A full vertical slice from static data module to rendered canvas:

1. **`src/lib/fretboard.ts`** — Pure static data module. `CHROMATIC_NOTES` (12 entries), `OPEN_STRINGS` (display order high E first), `FRETBOARD_NOTES` (6x13 lookup table), `getNoteAt(s, f)` utility. Pattern follows chords.ts.

2. **`src/__tests__/fretboard/fretboard.test.ts`** — 24 unit tests covering all 78 positions, open string correctness, specific positions (G string fret 5 = C), and octave boundary (fret 12 = same note as open).

3. **`src/components/fretboard/fretboard-canvas.tsx`** — Konva Stage (832x192px) with: background Rect, 78 cell Rects with dynamic fill based on answerMap state, vertical fret lines, horizontal string lines (variable stroke width for realism), nut line (PAD_LEFT=24), fret marker dots at frets 3/5/7/9 (single) and 12 (double), note name Text labels.

4. **`src/components/fretboard/fretboard-client.tsx`** — Client wrapper with dynamic FretboardCanvas import (ssr:false), explore/quiz mode Tabs toggle, answerMap state, handleCellClick (explore reveals immediately; quiz sets pickerState for Plan 02), Reset Quiz button, overflow-x auto mobile wrapper, aria-live hint text.

5. **`src/app/dashboard/practice/page.tsx`** — Added Tabs wrapper with defaultValue="chord-timer", Chord Timer and Fretboard TabsTriggers, each with their own TabsContent.

## TDD Gate Compliance

- RED: `test(06-01)` commit d47985a — failing tests (module not found)
- GREEN: `feat(06-01)` commit d6907b4 — fretboard.ts passes all 24 tests
- REFACTOR: No cleanup needed

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Next.js 16 Turbopack default breaks webpack-only canvas config**

- **Found during:** Task 2 verification (npm run build)
- **Issue:** RESEARCH.md assumption A4 was wrong — Next.js 16 defaults to Turbopack, not Webpack. The research assumed project used Webpack because `package.json` scripts lacked `--turbopack`. But Next.js 16 changed the default, making Turbopack always-on unless `--webpack` is passed explicitly.
- **Error:** `ERROR: This build is using Turbopack, with a webpack config and no turbopack config`
- **Fix:** Added `turbopack.resolveAlias: { canvas: './src/lib/canvas-empty.js' }` to next.config.ts and created `src/lib/canvas-empty.js` as the empty module shim. Retained webpack config for `--webpack` CI environments.
- **Files modified:** `next.config.ts`, `src/lib/canvas-empty.js` (new)
- **Commits:** 6d72995

## Known Stubs

- **FretboardClient quiz mode picker:** In quiz mode, clicking a cell sets `pickerState` but renders only a placeholder `div` ("Note picker (Plan 02)"). The `NotePicker` component and full quiz flow are implemented in Plan 02. This is intentional — Plan 01 scope is rendering (FRET-01 only).

## Threat Flags

None. No new trust boundary crossings — tool is purely client-side with no server persistence. Auth guard on the practice page was already in place.

## Self-Check

**Files exist:**
- src/lib/fretboard.ts: YES
- src/__tests__/fretboard/fretboard.test.ts: YES
- src/components/fretboard/fretboard-canvas.tsx: YES
- src/components/fretboard/fretboard-client.tsx: YES
- src/app/dashboard/practice/page.tsx (modified): YES
- next.config.ts (modified): YES

**Commits exist:**
- d47985a: test(06-01) — RED phase
- d6907b4: feat(06-01) — GREEN phase (fretboard.ts + next.config.ts)
- 6d72995: feat(06-01) — Task 2 (canvas + client + page)

## Self-Check: PASSED
