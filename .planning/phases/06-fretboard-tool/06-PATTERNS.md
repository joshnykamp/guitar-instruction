# Phase 6: Fretboard Tool - Pattern Map

**Mapped:** 2026-05-14
**Files analyzed:** 6 new/modified files
**Analogs found:** 5 / 6

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/app/dashboard/practice/page.tsx` | page (Server Component) | request-response | itself (modify) | exact — same file |
| `src/components/fretboard/fretboard-client.tsx` | component (Client) | event-driven | `src/components/chord-timer/chord-timer-client.tsx` | role-match |
| `src/components/fretboard/fretboard-canvas.tsx` | component (Client, dynamic) | event-driven | `src/components/chord-timer/chord-timer-client.tsx` | partial (no Konva analog exists) |
| `src/components/fretboard/note-picker.tsx` | component (Client) | event-driven | `src/components/ui/button.tsx` + chord-timer-client mode toggle | partial |
| `src/lib/fretboard.ts` | utility | transform | `src/lib/chords.ts` | role-match |
| `src/__tests__/fretboard/fretboard.test.ts` | test | — | `src/__tests__/chord-timer/chord-timer.test.ts` | exact |

---

## Pattern Assignments

### `src/app/dashboard/practice/page.tsx` (Server Component, modified)

**Analog:** itself — current version at `src/app/dashboard/practice/page.tsx`

**Current imports pattern** (lines 1-8):
```typescript
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, desc } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { chordTimerScore } from "@/lib/db/schema";
import { ChordTimerClient } from "@/components/chord-timer/chord-timer-client";
```
Add to imports: `import { FretboardClient } from "@/components/fretboard/fretboard-client";` and `import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";`

**Current JSX pattern** (lines 25-33) — this entire return block is replaced:
```tsx
return (
  <div>
    <h1 className="text-xl font-semibold text-foreground mb-6">
      Practice Tools
    </h1>
    <ChordTimerClient initialScores={scores} />
  </div>
);
```
Replace `<ChordTimerClient initialScores={scores} />` with a `Tabs` wrapper that follows the exact `Tabs` usage already established in `chord-timer-client.tsx` (lines 203-215). Use `defaultValue="chord-timer"`.

**Auth guard pattern** (lines 11-16) — unchanged, copy as-is:
```typescript
const session = await auth.api.getSession({ headers: await headers() });

if (!session?.user) {
  redirect("/login");
}
```

---

### `src/components/fretboard/fretboard-client.tsx` (component, event-driven)

**Analog:** `src/components/chord-timer/chord-timer-client.tsx`

**Imports pattern** — model after chord-timer-client.tsx lines 1-27, adapted for fretboard:
```typescript
"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { NotePicker } from "./note-picker";
import { FRETBOARD_NOTES, getNoteAt, CHROMATIC_NOTES, type NoteName } from "@/lib/fretboard";

const FretboardCanvas = dynamic(
  () => import("./fretboard-canvas").then((m) => ({ default: m.FretboardCanvas })),
  { ssr: false }
);
```

**State shape pattern** — model after chord-timer-client.tsx lines 84-103 (multiple typed `useState` calls, no Zustand):
```typescript
type FretboardMode = "explore" | "quiz";

type PositionStatus = "unanswered" | "correct" | "wrong";
type PositionState = { status: PositionStatus; note: NoteName };

type PickerState = {
  stringIndex: number;
  fretIndex: number;
  x: number;
  y: number;
} | null;

const [mode, setMode] = useState<FretboardMode>("explore");
const [answerMap, setAnswerMap] = useState<Map<string, PositionState>>(new Map());
const [pickerState, setPickerState] = useState<PickerState>(null);
```

**Mode toggle pattern** — copy Tabs usage from chord-timer-client.tsx lines 203-215 (inner Tabs for mode, not the outer page tabs):
```tsx
<Tabs value={mode} onValueChange={(val) => setMode(val as FretboardMode)}>
  <TabsList>
    <TabsTrigger value="explore">Explore</TabsTrigger>
    <TabsTrigger value="quiz">Quiz</TabsTrigger>
  </TabsList>
</Tabs>
```

**Reset button pattern** — copy Button usage from chord-timer-client.tsx lines 271-277 (conditional render), adapted:
```tsx
{mode === "quiz" && (
  <Button
    variant="outline"
    size="sm"
    onClick={() => setAnswerMap(new Map())}
  >
    Reset Quiz
  </Button>
)}
```

**Relative container for overlay** — established by RESEARCH.md Pattern 3:
```tsx
return (
  <div className="space-y-4">
    {/* mode toggle + reset button row */}
    <div style={{ position: "relative", overflowX: "auto" }}>
      <FretboardCanvas
        mode={mode}
        answerMap={answerMap}
        onCellClick={handleCellClick}
      />
      {pickerState && (
        <NotePicker
          style={{
            position: "absolute",
            left: pickerState.x,
            top: pickerState.y + CELL_H,
          }}
          onSelect={(note) => handleNoteSelect(note)}
          onDismiss={() => setPickerState(null)}
        />
      )}
    </div>
  </div>
);
```

**Cell click handler pattern** — uses same guard pattern as chord-timer-client.tsx handleStart/handleSave (function declarations, not arrow functions):
```typescript
function handleCellClick(stringIndex: number, fretIndex: number, x: number, y: number) {
  if (mode === "explore") {
    const key = `${stringIndex}-${fretIndex}`;
    setAnswerMap((prev) => new Map(prev).set(key, { status: "correct", note: getNoteAt(stringIndex, fretIndex) }));
  } else {
    setPickerState({ stringIndex, fretIndex, x, y });
  }
}

function handleNoteSelect(note: NoteName) {
  if (!pickerState) return;
  const { stringIndex, fretIndex } = pickerState;
  const correct = getNoteAt(stringIndex, fretIndex);
  const key = `${stringIndex}-${fretIndex}`;
  setAnswerMap((prev) =>
    new Map(prev).set(key, { status: note === correct ? "correct" : "wrong", note: correct })
  );
  setPickerState(null);
}
```

---

### `src/components/fretboard/fretboard-canvas.tsx` (component, dynamic/client-only)

**Analog:** No exact Konva analog exists in the codebase. Use RESEARCH.md Pattern 1 + 2 + code examples as primary reference.

**File shape** — model `"use client"` directive and named export after chord-timer-client.tsx line 1 and line 80:
```typescript
"use client";

import { Stage, Layer, Rect, Line, Circle, Text } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { NoteName } from "@/lib/fretboard";
```

**Canvas constants** — define at module top level (no Tailwind utilities inside Konva props — hardcoded CSS color strings from globals.css dark theme values verified in RESEARCH.md):
```typescript
export const CANVAS_WIDTH = 832;  // 13 × 64
export const CANVAS_HEIGHT = 192; // 6 × 32
export const CELL_W = 64;
export const CELL_H = 32;
export const PAD_LEFT = 24; // nut area

// Dark theme colors (from src/app/globals.css .dark variables)
const COLOR_BG = "#1a1a1a";            // --background
const COLOR_CELL = "#2a2a2a";          // --card
const COLOR_BORDER = "rgba(255,255,255,0.1)"; // --border
const COLOR_TEXT = "#f5f5f5";          // --foreground
const COLOR_MUTED = "#909090";         // --muted-foreground
const COLOR_CORRECT = "#4ade80";       // emerald-400 (matches chord-timer saved state)
const COLOR_WRONG = "#f87171";         // red-400
```

**Stage click handler** — from RESEARCH.md Pattern 2 + Code Examples:
```typescript
function handleStageClick(e: KonvaEventObject<MouseEvent>) {
  const pos = e.target.getStage()!.getPointerPosition()!;
  const fretIndex = Math.floor((pos.x - PAD_LEFT) / CELL_W);
  const stringIndex = Math.floor(pos.y / CELL_H);
  if (fretIndex < 0 || fretIndex > 12) return;
  if (stringIndex < 0 || stringIndex > 5) return;
  const x = PAD_LEFT + fretIndex * CELL_W;
  const y = stringIndex * CELL_H;
  onCellClick(stringIndex, fretIndex, x, y);
}
```

**Props pattern** — receives all state as props (no direct useState here), per RESEARCH.md Pitfall 4 (stale closure avoidance):
```typescript
interface FretboardCanvasProps {
  mode: "explore" | "quiz";
  answerMap: Map<string, { status: "unanswered" | "correct" | "wrong"; note: NoteName }>;
  onCellClick: (stringIndex: number, fretIndex: number, x: number, y: number) => void;
}
```

---

### `src/components/fretboard/note-picker.tsx` (component, event-driven)

**Analog:** `src/components/ui/button.tsx` (Button primitive) + chord-timer-client.tsx ChordSelectDropdown sub-component (lines 48-78) for co-located helper component pattern.

**File shape** — co-located helper component, named export, `"use client"` not needed (parent already is):
```typescript
import { Button } from "@/components/ui/button";
import type { NoteName } from "@/lib/fretboard";
import { CHROMATIC_NOTES } from "@/lib/fretboard";
```

**12-note grid pattern** — 3 columns × 4 rows using Tailwind grid (same Tailwind utility pattern as chord-timer-client.tsx throughout):
```tsx
interface NotePickerProps {
  style?: React.CSSProperties;
  onSelect: (note: NoteName) => void;
  onDismiss: () => void;
}

export function NotePicker({ style, onSelect, onDismiss }: NotePickerProps) {
  return (
    <>
      {/* Backdrop to capture click-outside */}
      <div
        className="fixed inset-0 z-10"
        onClick={onDismiss}
        aria-hidden="true"
      />
      <div
        style={style}
        className="absolute z-20 rounded-lg border border-border bg-card p-2 shadow-lg"
      >
        <div className="grid grid-cols-3 gap-1">
          {CHROMATIC_NOTES.map((note) => (
            <Button
              key={note}
              variant="outline"
              size="sm"
              onClick={() => onSelect(note)}
            >
              {note}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}
```

**Card/border styling** — copy from chord-timer-client.tsx line 195 (`rounded-lg border border-border bg-card p-6`) — same tokens, smaller padding.

---

### `src/lib/fretboard.ts` (utility, transform)

**Analog:** `src/lib/chords.ts`

**File structure pattern** — copy from chords.ts lines 1-6 (comment header, no imports for pure static data):
```typescript
// Fretboard lookup table for the Fretboard Tool (Phase 6)
// No imports needed — pure static data and utility functions
```

**Const-array export pattern** — copy from chords.ts lines 12-17 (typed array with `as const`, individual type exported):
```typescript
// From chords.ts lines 12-17 — same pattern:
export const CHROMATIC_NOTES = [
  "A", "A#", "B", "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#",
] as const;
export type NoteName = typeof CHROMATIC_NOTES[number];
```

**Open string + builder pattern** — follows chords.ts ROOTS + MAJORS pattern (lines 34-35: derive arrays from base arrays using map/flatMap):
```typescript
const OPEN_STRINGS: NoteName[] = ["E", "B", "G", "D", "A", "E"];

function buildStringNotes(openNote: NoteName): NoteName[] {
  const startIdx = CHROMATIC_NOTES.indexOf(openNote);
  return Array.from({ length: 13 }, (_, fret) =>
    CHROMATIC_NOTES[(startIdx + fret) % 12]!
  );
}

export const FRETBOARD_NOTES: NoteName[][] = OPEN_STRINGS.map(buildStringNotes);
```

**Named utility export pattern** — copy from chords.ts lines 83-95 (JSDoc comment + named exported function):
```typescript
/**
 * Return the note name at a given string and fret position.
 * stringIndex 0 = high E, stringIndex 5 = low E (display order, top to bottom).
 * fretIndex 0 = open string, fretIndex 12 = 12th fret.
 */
export function getNoteAt(stringIndex: number, fretIndex: number): NoteName {
  return FRETBOARD_NOTES[stringIndex]![fretIndex]!;
}
```

---

### `src/__tests__/fretboard/fretboard.test.ts` (test)

**Analog:** `src/__tests__/chord-timer/chord-timer.test.ts`

**Imports pattern** — copy from chord-timer.test.ts lines 1-8 (describe/it/expect from vitest, named imports from the lib module under test):
```typescript
import { describe, it, expect } from "vitest";
import {
  FRETBOARD_NOTES,
  CHROMATIC_NOTES,
  getNoteAt,
} from "@/lib/fretboard";
```

**Describe block structure** — copy from chord-timer.test.ts (one `describe` per exported entity, `it()` covers boundary values and representative samples):
```typescript
describe("FRETBOARD_NOTES", () => {
  it("has exactly 6 strings", () => { ... });
  it("each string has exactly 13 frets (0-12)", () => { ... });
  it("all 78 note values are members of CHROMATIC_NOTES", () => { ... });
});

describe("getNoteAt", () => {
  it("getNoteAt(0, 0) returns 'E' (high E open string)", () => { ... });
  it("getNoteAt(5, 0) returns 'E' (low E open string)", () => { ... });
  it("getNoteAt(4, 0) returns 'A' (A string open)", () => { ... });
  it("getNoteAt(2, 5) returns 'C' (G string fret 5)", () => { ... });
  it("getNoteAt(0, 12) returns 'E' (octave at fret 12)", () => { ... });
});
```

**Boundary value style** — copy from chord-timer.test.ts lines 56-68 (comments labeling boundary tests):
```typescript
it("accepts count of 0 (boundary)", () => { ... });
// → fretboard equivalent:
it("fret 0 is open string (boundary)", () => { ... });
it("fret 12 returns correct octave note (boundary)", () => { ... });
```

---

## Shared Patterns

### Dark Mode Tailwind Token Usage (HTML elements)
**Source:** `src/components/chord-timer/chord-timer-client.tsx` lines 193-195, 374
**Apply to:** `fretboard-client.tsx`, `note-picker.tsx`

The established dark theme token set used throughout the project:
```tsx
// Card container
<div className="rounded-lg border border-border bg-card p-6">

// Primary text
<h2 className="text-base font-semibold text-foreground">

// Secondary/label text
<p className="text-sm text-muted-foreground">

// Success feedback background (green)
<div className="rounded bg-emerald-400/10 p-3 text-sm text-emerald-400">
```

### Hardcoded CSS Colors for Konva Shapes
**Source:** `src/app/globals.css` (verified in RESEARCH.md) + `src/components/chord-timer/chord-timer-client.tsx` line 362
**Apply to:** `fretboard-canvas.tsx` exclusively — Tailwind classes CANNOT be used on Konva `fill`/`stroke` props

| Token | Value | Used for |
|-------|-------|----------|
| `--background` | `#1a1a1a` | Stage background Rect fill |
| `--card` | `#2a2a2a` | Cell Rect fill (unanswered) |
| `--border` | `rgba(255,255,255,0.1)` | Fret/string Line stroke |
| `--foreground` | `#f5f5f5` | Note name Text fill |
| `--muted-foreground` | `#909090` | Fret marker Circle fill, string Lines |
| emerald-400 | `#4ade80` | Correct answer cell fill (matches line 362) |
| red-400 | `#f87171` | Wrong answer cell fill |

### Named Export + "use client" Directive
**Source:** `src/components/chord-timer/chord-timer-client.tsx` line 1 and line 80
**Apply to:** `fretboard-client.tsx`, `note-picker.tsx`
```typescript
"use client";
// ...
export function FretboardClient(...) { ... }
export function NotePicker(...) { ... }
```

### Co-located Sub-component Pattern
**Source:** `src/components/chord-timer/chord-timer-client.tsx` lines 48-78 (`ChordSelectDropdown` defined in same file)
**Apply to:** Small helper components that are only used by one parent — keep in same directory, separate file is fine for `note-picker.tsx` (it warrants its own file given its distinct behavior).

### Tabs Component API
**Source:** `src/components/chord-timer/chord-timer-client.tsx` lines 203-215 + `src/components/ui/tabs.tsx`
**Apply to:** Both the page-level `page.tsx` Tabs (Chord Timer / Fretboard) and the in-component mode tabs (Explore / Quiz)
```tsx
// Named export from src/components/ui/tabs.tsx line 91:
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// Usage pattern from chord-timer-client.tsx lines 203-215:
<Tabs value={mode} onValueChange={(val) => setMode(val as Mode)}>
  <TabsList>
    <TabsTrigger value="explore">Explore</TabsTrigger>
    <TabsTrigger value="quiz">Quiz</TabsTrigger>
  </TabsList>
  <TabsContent value="explore">...</TabsContent>
  <TabsContent value="quiz">...</TabsContent>
</Tabs>
```

### Path Alias Convention
**Source:** Every existing file in the codebase (`@/lib/...`, `@/components/...`)
**Apply to:** All new files
```typescript
// Always use @/ alias — never relative imports like ../../
import { FRETBOARD_NOTES } from "@/lib/fretboard";
import { Button } from "@/components/ui/button";
```

---

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/components/fretboard/fretboard-canvas.tsx` | component | event-driven | No Konva/react-konva canvas component exists anywhere in the codebase. Use RESEARCH.md Pattern 1 (dynamic import), Pattern 2 (click-to-cell math), and Code Examples (Stage/Layer/Rect/Line/Circle/Text) as primary reference. |

---

## Metadata

**Analog search scope:** `src/components/`, `src/lib/`, `src/__tests__/`, `src/app/dashboard/`
**Files read:** 9 source files + 2 planning documents
**Pattern extraction date:** 2026-05-14
