---
phase: 06-fretboard-tool
plan: 02
subsystem: ui
tags: [note-picker, quiz-mode, answer-validation, interactive-tools, dark-mode]

requires:
  - phase: 06-fretboard-tool
    plan: 01
    provides: FretboardCanvas, FretboardClient stub, fretboard.ts, pickerState infrastructure

provides:
  - NotePicker component: 12-button chromatic note grid with role=dialog, backdrop, Escape dismiss
  - Complete quiz interaction flow: click cell -> picker -> correct/wrong feedback
  - Edge-overflow picker positioning (right edge + last string)
  - Mode switch clears all state

affects: [fretboard-quiz-complete, FRET-02, FRET-03, FRET-04, FRET-05]

tech-stack:
  added:
    - react-konva and konva installed (were missing, caused build failure in Plan 01 wave)
  patterns:
    - NotePicker uses fixed backdrop div + absolute picker div for click-outside dismissal
    - autoFocus via useEffect + ref for immediate Escape key capture
    - answerMap always stores CORRECT note (not wrong guess) per D-05

key-files:
  created:
    - src/components/fretboard/note-picker.tsx
  modified:
    - src/components/fretboard/fretboard-client.tsx

key-decisions:
  - "answerMap stores correct note always: user can re-quiz and see what they missed"
  - "Hint text logic: showHint = mode=explore OR answerMap.size=0 (disappears after first quiz answer)"
  - "Picker edge-overflow: shift left if x + PICKER_WIDTH > CANVAS_WIDTH; render above if stringIndex === 5"

requirements-completed:
  - FRET-02
  - FRET-03
  - FRET-04
  - FRET-05

status: CHECKPOINT_REACHED
checkpoint_task: 2
checkpoint_type: human-verify
---

# Phase 6 Plan 02: Quiz Interaction Wiring — PARTIAL SUMMARY (at checkpoint)

**NotePicker overlay with 12 chromatic note buttons wired to full quiz flow: correct=green cell, wrong=red cell showing correct note, picker dismisses on selection/click-outside/Escape, mode switch and Reset Quiz clear state.**

## What Was Built

### Task 1 (complete, committed 42ad7c4)

1. **`src/components/fretboard/note-picker.tsx`** — New component. Fixed-position backdrop div (click-outside dismissal via `onClick={onDismiss}`), absolute-positioned picker container with `role="dialog"` and `aria-label="Select note for this position"`. 3x4 grid of 12 Button elements (one per `CHROMATIC_NOTES` entry). `onKeyDown` on picker div: Escape key calls `onDismiss`. `useEffect` + `useRef` for `autoFocus` on mount.

2. **`src/components/fretboard/fretboard-client.tsx`** — Updated:
   - Added `handleNoteSelect(note)`: reads pickerState, calls `getNoteAt(s, f)` for correct answer, sets answerMap to `{status: note===correct ? "correct" : "wrong", note: correct}` (always stores correct note per D-05), closes picker.
   - Added `getPickerStyle()`: computes absolute position with right-edge overflow correction (shifts left if `x + PICKER_WIDTH > CANVAS_WIDTH`) and top-edge correction for string 5 (renders above cell).
   - Mode switch (`onValueChange`): clears `answerMap` and `pickerState`.
   - Hint text logic: `showHint = mode==="explore" || answerMap.size === 0` — disappears after first quiz answer.
   - Conditionally renders `<NotePicker>` when `pickerState !== null`.

### Task 2 (pending — checkpoint)

Awaiting visual verification at http://localhost:3000/dashboard/practice.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] react-konva and konva packages not installed**
- **Found during:** Task 1 verification (npm run build)
- **Issue:** Build failed with "Module not found: Can't resolve 'react-konva'" — packages not installed despite being in CLAUDE.md tech stack
- **Fix:** Ran `npm install react-konva konva` from the main repo directory
- **Commit:** Included in 42ad7c4 (packages installed before commit)

## Known Stubs

None. All interactive behaviors implemented and wired.

## Threat Flags

None. No new trust boundary crossings — tool remains purely client-side.

## Self-Check

**Files exist:**
- src/components/fretboard/note-picker.tsx: YES (created)
- src/components/fretboard/fretboard-client.tsx: YES (modified)

**Commits exist:**
- 42ad7c4: feat(06-02) — NotePicker component and quiz interaction wiring

## Self-Check: PASSED (Task 1 only — at checkpoint before Task 2)
