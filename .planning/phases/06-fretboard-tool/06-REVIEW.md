---
phase: 06-fretboard-tool
reviewed: 2026-05-15T02:28:23Z
depth: standard
files_reviewed: 8
files_reviewed_list:
  - src/lib/fretboard.ts
  - src/__tests__/fretboard/fretboard.test.ts
  - src/components/fretboard/fretboard-canvas.tsx
  - src/components/fretboard/fretboard-client.tsx
  - src/lib/canvas-empty.js
  - src/app/dashboard/practice/page.tsx
  - src/components/fretboard/note-picker.tsx
  - next.config.ts
findings:
  critical: 2
  warning: 3
  info: 3
  total: 8
  fixed: 5
  reverted: 1
  remaining: 3
status: fixed
---

# Phase 06: Code Review Report

**Reviewed:** 2026-05-15T02:28:23Z
**Depth:** standard
**Files Reviewed:** 8
**Status:** issues_found

## Summary

Eight files implementing the fretboard explorer/quiz tool were reviewed. The core data layer (`fretboard.ts`) is correct — note calculations and lookup table are accurate. The test suite covers the happy path thoroughly. However, two visual rendering bugs corrupt what users see on screen (canvas clipping and misplaced fret markers), and the quiz picker's overflow correction logic silently fails for most string rows. Additionally, the webpack externals configuration contains a type-unsafe spread that may silently discard existing externals in other build environments.

---

## Critical Issues

### CR-01: Canvas width clips the 12th-fret column by 23 pixels

**File:** `src/components/fretboard/fretboard-canvas.tsx:9`

**Issue:** `CANVAS_WIDTH = 832` is computed as `13 frets × 64px`, but the grid starts at `PAD_LEFT = 24`. The right edge of the last cell (fretIndex 12) is `24 + 13 × 64 = 856`. The canvas is 24px too narrow, so the 12th fret cell is clipped — its right ~23px and the closing fret line are not rendered. The comment "13 frets × 64px" documents the wrong formula.

**Fix:**
```ts
export const CANVAS_WIDTH = PAD_LEFT + 13 * CELL_W; // 24 + 832 = 856
```
Or as a literal with the correct derivation documented:
```ts
export const CANVAS_WIDTH = 856; // PAD_LEFT (24) + 13 frets × CELL_W (64)
```

---

### CR-02: Fret marker dots are displaced one full fret to the left

**File:** `src/components/fretboard/fretboard-canvas.tsx:95,106`

**Issue:** The marker x position is calculated as `PAD_LEFT + fret * CELL_W - CELL_W / 2`. This places each marker at the center of the cell *before* the intended fret. For example, the fret-3 marker lands at x = 184, which is the center of the fretIndex-2 cell, not the fretIndex-3 cell (center = 248). All single dots (frets 3, 5, 7, 9) and the double dot (fret 12) are shifted left by one full cell width, misrepresenting the standard guitar fretboard layout.

**Fix:** Replace the subtraction with an addition to land in the center of the correct cell:
```tsx
// Single dots
{SINGLE_FRET_MARKERS.map((fret) => (
  <Circle
    key={`marker-${fret}`}
    x={PAD_LEFT + fret * CELL_W + CELL_W / 2}  // was: fret * CELL_W - CELL_W / 2
    y={CANVAS_HEIGHT / 2}
    radius={4}
    fill="#555555"
  />
))}
// Double dot (same fix)
x={PAD_LEFT + DOUBLE_FRET_MARKER * CELL_W + CELL_W / 2}
```

---

## Warnings

### WR-01: Note picker vertical overflow only guards string 5; strings 2-4 also overflow

**File:** `src/components/fretboard/fretboard-client.tsx:80-85`

**Issue:** `getPickerStyle` renders the picker above the cell only when `stringIndex === 5`. However, the picker is `PICKER_HEIGHT = 120` tall and `CELL_H = 32`, so a picker below any string at y ≥ 64 overflows `CANVAS_HEIGHT = 192`:

| String | y   | Picker bottom | Overflows |
|--------|-----|---------------|-----------|
| 2      | 64  | 216           | yes       |
| 3      | 96  | 248           | yes       |
| 4      | 128 | 280           | yes       |
| 5      | 160 | 312           | yes       |

For strings 2, 3, and 4 the picker renders below the canvas boundary, clipped by the overflow of the containing `div` or extending outside the viewport.

**Fix:** Use a threshold-based check instead of a hardcoded string index:
```ts
const top =
  y + CELL_H + PICKER_HEIGHT > CANVAS_HEIGHT
    ? y - PICKER_HEIGHT
    : y + CELL_H;
```

---

### WR-02: Webpack `externals` spread uses incorrect type cast, may silently drop existing externals

**File:** `next.config.ts:14`

**Issue:** `config.externals = [...(config.externals as string[] || []), { canvas: "canvas" }]` casts `config.externals` as `string[]`. In practice, Next.js/Webpack sets `config.externals` to a mixed array of strings, objects, and functions. Spreading a value that is a function (or `undefined` when the cast hides it) does not throw — it silently spreads zero elements, discarding all previously configured externals and potentially breaking other dependencies that rely on them.

**Fix:** Use a type-safe append pattern:
```ts
webpack: (config) => {
  const existing = Array.isArray(config.externals) ? config.externals : config.externals ? [config.externals] : [];
  config.externals = [...existing, { canvas: "canvas" }];
  return config;
},
```

---

### WR-03: Quiz mode allows overwriting a correct answer with a wrong one

**File:** `src/components/fretboard/fretboard-client.tsx:50-52`

**Issue:** `handleCellClick` in quiz mode always opens the note picker regardless of whether the cell already has an answer. A user who correctly identified a note can click it again and change it to wrong. There is no guard on `answerMap.get(key)`. This is a logic error — once a cell is answered it should be locked (at minimum for correct answers), or the UI should indicate it is re-answerable.

**Fix:** Skip already-answered positions (or only allow re-answering incorrect ones):
```ts
} else {
  const existing = answerMap.get(`${stringIndex}-${fretIndex}`);
  if (existing?.status === "correct") return; // lock correct answers
  setPickerState({ stringIndex, fretIndex, x, y });
}
```

---

### WR-04: `getNoteAt` crashes with a `TypeError` for out-of-range inputs

**File:** `src/lib/fretboard.ts:33-35`

**Issue:** `getNoteAt` uses non-null assertions (`!`) on both array accesses. If `stringIndex` is outside 0–5 or `fretIndex` outside 0–12, `FRETBOARD_NOTES[stringIndex]` returns `undefined`, and the subsequent `!` dereference of `undefined![fretIndex]` throws `TypeError: Cannot read properties of undefined`. The canvas click handler does guard these values, but `getNoteAt` is a public export with no defensive check of its own — any future caller that passes unchecked input will crash.

**Fix:** Add a bounds guard or explicit validation:
```ts
export function getNoteAt(stringIndex: number, fretIndex: number): NoteName {
  const string = FRETBOARD_NOTES[stringIndex];
  const note = string?.[fretIndex];
  if (!note) {
    throw new RangeError(`Invalid position: string ${stringIndex}, fret ${fretIndex}`);
  }
  return note;
}
```

---

## Info

### IN-01: `showNote` condition in explore mode is dead code

**File:** `src/components/fretboard/fretboard-canvas.tsx:150-153`

**Issue:** The expression `(mode === "explore" && state?.status === "correct") || (state?.status === "correct") || (state?.status === "wrong")` logically reduces to `state?.status === "correct" || state?.status === "wrong"`. The mode guard is fully subsumed by the second condition and is never the deciding factor. The code implies mode affects label visibility when it does not.

**Fix:**
```ts
const showNote =
  state?.status === "correct" || state?.status === "wrong";
```

---

### IN-02: `fretIndex` destructured but never used in `getPickerStyle`

**File:** `src/components/fretboard/fretboard-client.tsx:72`

**Issue:** `const { stringIndex, fretIndex, x, y } = pickerState;` — `fretIndex` is extracted but not referenced in the function body. This is a leftover variable that suggests an incomplete implementation or refactor.

**Fix:** Remove it from the destructuring:
```ts
const { stringIndex, x, y } = pickerState;
```

---

### IN-03: `note-picker.tsx` uses React hooks without a `"use client"` directive

**File:** `src/components/fretboard/note-picker.tsx:1`

**Issue:** The component uses `useEffect` and `useRef` but has no `"use client"` directive. It works because it is only ever imported by `fretboard-client.tsx`, which is a client component (the directive propagates down the import tree). However, the absence of the directive violates the project's convention and will cause a build error if this component is ever imported directly into a server component.

**Fix:** Add `"use client";` as the first line of `note-picker.tsx`.

---

_Reviewed: 2026-05-15T02:28:23Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
