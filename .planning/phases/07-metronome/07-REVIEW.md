---
phase: 07-metronome
reviewed: 2026-05-17T00:00:00Z
depth: standard
files_reviewed: 5
files_reviewed_list:
  - src/__tests__/metronome/metronome.test.ts
  - src/app/dashboard/practice/page.tsx
  - src/components/metronome/metronome-client.tsx
  - src/components/metronome/metronome-wrapper.tsx
  - src/components/ui/slider.tsx
findings:
  critical: 3
  warning: 3
  info: 2
  total: 8
findings_fixed:
  critical: 3
  warning: 3
  info: 0
  total: 6
status: fixed
---

# Phase 07: Code Review Report

**Reviewed:** 2026-05-17T00:00:00Z
**Depth:** standard
**Files Reviewed:** 5
**Status:** issues_found

## Summary

Five files implement a Web Audio API metronome with a Radix UI slider, a dynamic-import wrapper, and a practice page tab host. The audio scheduling design (Web Audio lookahead + requestAnimationFrame drain queue for visual sync) is sound. However three blockers exist: an unguarded array index on the slider callback that silently sets BPM to `undefined`/`NaN`; a missing double-start guard on `handleStart` that allows two concurrent scheduler loops; and an unhandled async rejection in `handleStart` that crashes silently on Safari/Chrome autoplay rejection. Two warnings cover a React state-flooding issue in the draw loop and a wrong fallback in the shared `Slider` component. Two info items cover a dead import and a Tailwind class-construction inconsistency.

---

## Critical Issues

### CR-01: Unguarded `vals[0]` in Slider `onValueChange` sets BPM to `undefined`

**File:** `src/components/metronome/metronome-client.tsx:208`

**Issue:** The Radix UI `onValueChange` signature is `(value: number[]) => void`. The array is always non-empty for a mounted thumb, but the TypeScript type does not enforce this — `vals[0]` has type `number | undefined`. If the Slider ever fires with an empty array (or the type assertion is widened in a future Radix update), `setBpm(undefined)` and `setBpmInputRaw("undefined")` execute silently. BPM becomes `NaN`, which causes `calcSecondsPerBeat(NaN)` to return `NaN`, making `nextNoteTimeRef.current` `NaN` and the scheduler loop tight (the `while` condition `NaN < number` is always `false`, so the scheduler effectively stops — but only after potentially scheduling zero notes per cycle with no error surfaced to the user).

**Fix:**
```typescript
onValueChange={(vals) => {
  const v = vals[0];
  if (v === undefined) return;
  setBpm(v);
  setBpmInputRaw(String(v));
}}
```

---

### CR-02: No double-start guard in `handleStart` — two scheduler loops can run concurrently

**File:** `src/components/metronome/metronome-client.tsx:135`

**Issue:** `handleStart` does not check `isRunningRef.current` before proceeding. The Start button is replaced by the Stop button only after `setIsRunning(true)` causes a React re-render (asynchronous). In the gap between the first click and the re-render, a second click (or a programmatic call) launches a second `runScheduler` chain alongside the first. Both chains share `nextNoteTimeRef` and `currentBeatRef`, producing doubled clicks at twice the intended rate, with the timer references overwriting each other so `handleStop` only cancels one chain.

**Fix:**
```typescript
async function handleStart() {
  if (isRunningRef.current) return;   // guard against double-start
  // ...rest of function unchanged
}
```

---

### CR-03: Unhandled promise rejection in `async handleStart` passed to `onClick`

**File:** `src/components/metronome/metronome-client.tsx:135-156`

**Issue:** `handleStart` is `async` and calls `await audioCtxRef.current.resume()`, which can reject on browsers that enforce autoplay policy (iOS Safari, Chrome when the page is backgrounded or in a cross-origin iframe). When the promise rejects, the rejection is unhandled — React's synthetic event handler does not attach a `.catch()`, so the error is swallowed silently in production (logged to console only) and `isRunningRef.current` is left as `false` while `setIsRunning(true)` may or may not have been called depending on throw timing. The metronome UI shows "running" but produces no audio.

**Fix:**
```typescript
async function handleStart() {
  if (isRunningRef.current) return;
  try {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === "suspended") {
      await audioCtxRef.current.resume();
    }
  } catch {
    // AudioContext could not be resumed (autoplay policy, etc.)
    // Remain stopped — do not set isRunning
    return;
  }
  // Reset and start scheduler...
  currentBeatRef.current = 0;
  nextNoteTimeRef.current = audioCtxRef.current.currentTime;
  notesInQueueRef.current = [];
  isRunningRef.current = true;
  setIsRunning(true);
  setCurrentBeat(0);
  runScheduler();
  rafIdRef.current = requestAnimationFrame(draw);
}
```

---

## Warnings

### WR-01: `draw()` calls `setCurrentBeat` multiple times per animation frame

**File:** `src/components/metronome/metronome-client.tsx:117-133`

**Issue:** The drain-queue loop calls `setCurrentBeat(...)` for every note whose scheduled time has passed. React 18 batches state updates inside event handlers but within a `requestAnimationFrame` callback multiple `setState` calls in a synchronous loop each enqueue a separate render. At 240 BPM with a stale RAF (e.g., tab backgrounded then foregrounded), the queue can hold many entries and the loop will fire many `setCurrentBeat` calls before `isRunningRef.current` is checked. Only the last call determines the displayed beat, but all intermediate calls waste React scheduler budget.

**Fix:** Collect the last beat value outside the loop and call `setCurrentBeat` once:
```typescript
function draw() {
  const ctx = audioCtxRef.current;
  if (!ctx) return;

  let lastBeat: number | null = null;
  while (
    notesInQueueRef.current.length > 0 &&
    notesInQueueRef.current[0]!.time < ctx.currentTime
  ) {
    lastBeat = notesInQueueRef.current[0]!.beat;
    notesInQueueRef.current.shift();
  }
  if (lastBeat !== null) {
    setCurrentBeat(lastBeat);
  }

  if (isRunningRef.current) {
    rafIdRef.current = requestAnimationFrame(draw);
  }
}
```

---

### WR-02: `Slider` component wrong fallback — renders two thumbs instead of one

**File:** `src/components/ui/slider.tsx:22`

**Issue:** When neither `value` nor `defaultValue` is provided, `_values` falls back to `[min, max]` (a two-element array). This causes `Array.from({ length: _values.length }, ...)` to render **two** `SliderPrimitive.Thumb` elements, producing a range slider when a single-value slider was intended. Any consumer that omits both `value` and `defaultValue` (e.g., an uncontrolled usage that only passes `min`/`max`) gets a broken two-thumb slider silently.

**Fix:** Default to a single thumb at `min`:
```typescript
const _values = React.useMemo(
  () =>
    Array.isArray(value)
      ? value
      : Array.isArray(defaultValue)
        ? defaultValue
        : [min],          // single thumb at minimum, not [min, max]
  [value, defaultValue, min]
)
```

---

### WR-03: Unused import `dynamic` in `practice/page.tsx`

**File:** `src/app/dashboard/practice/page.tsx:4`

**Issue:** `dynamic` is imported from `next/dynamic` but never used. The actual dynamic import is handled inside `metronome-wrapper.tsx`. This dead import adds noise, can confuse readers into thinking a dynamic import is happening in this file, and will trigger the project's Biome linter.

**Fix:** Remove the import:
```typescript
// Remove this line:
import dynamic from "next/dynamic";
```

---

## Info

### IN-01: `getBeatsPerMeasure` has no exhaustiveness default — returns `undefined` at runtime for unknown input

**File:** `src/components/metronome/metronome-client.tsx:17-26`

**Issue:** The `switch` has branches for all three `TimeSignature` union members with no `default`. TypeScript enforces exhaustiveness via the union type in the function signature, but the function is exported — if called at runtime with a value that TypeScript's type checker didn't catch (e.g., from a JSON parse or future union extension), it returns `undefined` implicitly. `beatsPerMeasureRef.current` would then be `undefined`, and `currentBeatRef.current % undefined` evaluates to `NaN`.

**Fix:** Add a narrow default that preserves type safety:
```typescript
export function getBeatsPerMeasure(timeSig: TimeSignature): number {
  switch (timeSig) {
    case "3/4": return 3;
    case "4/4": return 4;
    case "6/8": return 6;
    default: {
      const _exhaustive: never = timeSig;
      void _exhaustive;
      return 4; // safe fallback
    }
  }
}
```

---

### IN-02: Beat indicator dot classes built by string concatenation rather than `cn()`

**File:** `src/components/metronome/metronome-client.tsx:257-265`

**Issue:** The dot class names are assembled via `+=` string concatenation. This is inconsistent with the rest of the codebase which uses the `cn()` utility for conditional Tailwind classes. String concatenation can produce leading/trailing spaces in the class string and — depending on Tailwind build configuration — may not be tree-shaken correctly if the full class strings are never present in source as complete tokens.

**Fix:**
```typescript
import { cn } from "@/lib/utils";

// ...

const dotClass = cn(
  "w-10 h-10 rounded-full border border-border",
  isDownbeat && "bg-emerald-400 scale-110 transition-transform duration-100",
  !isDownbeat && isActive && "bg-primary",
  !isActive && "bg-muted",
);
```

---

_Reviewed: 2026-05-17T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
