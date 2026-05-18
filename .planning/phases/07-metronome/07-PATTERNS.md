# Phase 7: Metronome — Pattern Map

**Mapped:** 2026-05-17
**Files analyzed:** 4 (3 new/modified + 1 test)
**Analogs found:** 4 / 4

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/components/metronome/metronome-client.tsx` | component | event-driven | `src/components/chord-timer/chord-timer-client.tsx` | exact (stateful practice tool, same card+heading layout, same dark-theme tokens) |
| `src/app/dashboard/practice/page.tsx` | route (Server Component) | request-response | `src/app/dashboard/practice/page.tsx` | self (modify in-place) |
| `src/components/ui/slider.tsx` | component (shadcn) | — | `src/components/ui/button.tsx` (any shadcn primitive) | structural-match (same shadcn CLI install pattern) |
| `src/__tests__/metronome/metronome.test.ts` | test | — | `src/__tests__/chord-timer/chord-timer.test.ts` | exact (same vitest describe/it/expect pattern, same pure-function unit test scope) |

---

## Pattern Assignments

### `src/components/metronome/metronome-client.tsx` (component, event-driven)

**Analog:** `src/components/chord-timer/chord-timer-client.tsx`

**Imports pattern** (lines 1–26):
```typescript
"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
// Slider is not yet installed — add after `npx shadcn add slider`:
// import { Slider } from "@/components/ui/slider";
```

Note: `chord-timer-client.tsx` also imports from `next/navigation` and server actions — the metronome has neither. Strip those. The `useRef` hook replaces the `useRouter` dependency entirely.

**"use client" directive** (line 1):
```typescript
"use client";
```
Required. All metronome state (AudioContext, BPM, beat counter, running flag) is browser-only. Matches chord-timer-client.tsx line 1 and fretboard-client.tsx line 1.

**Dynamic import for SSR guard** — from `src/components/fretboard/fretboard-client.tsx` lines 11–14:
```typescript
const FretboardCanvas = dynamic(
  () => import("./fretboard-canvas").then((m) => ({ default: m.FretboardCanvas })),
  { ssr: false }
);
```
Apply this pattern at module level in `src/app/dashboard/practice/page.tsx`, not inside `metronome-client.tsx`:
```typescript
const MetronomeClient = dynamic(
  () =>
    import("@/components/metronome/metronome-client").then((m) => ({
      default: m.MetronomeClient,
    })),
  { ssr: false }
);
```

**Card layout + heading pattern** (chord-timer-client.tsx lines 195–198):
```typescript
<div className="space-y-8">
  <div className="rounded-lg border border-border bg-card p-6">
    <h2 className="mb-6 text-base font-semibold text-foreground">
      Chord Timer
    </h2>
```
Replace "Chord Timer" with "Metronome". Same `rounded-lg border border-border bg-card p-6` card shell, same `text-base font-semibold text-foreground` heading. This is the established card pattern for all three practice tool tabs.

**Button variants** (chord-timer-client.tsx lines 282–310):
```typescript
// Primary action (idle):
<Button onClick={handleStart} disabled={!isStartEnabled}>
  Start session
</Button>

// Cancel/destructive action (running):
<Button variant="destructive" onClick={handleCancel}>
  Cancel
</Button>

// Secondary action:
<Button variant="outline" onClick={handleRestart}>
  Restart
</Button>
```
Metronome maps:
- Idle → `<Button onClick={handleStart}>Start</Button>` (default variant)
- Running → `<Button variant="destructive" onClick={handleStop}>Stop</Button>`

**Success/accent color pattern** (chord-timer-client.tsx line 362):
```typescript
<div className="rounded bg-emerald-400/10 p-3 text-sm text-emerald-400">
```
The emerald-400 token is the established project accent for positive/active highlight. Apply to the downbeat flash: `fill` or `bg` of `emerald-400` on beat index 0.

**Large numeric display pattern** (chord-timer-client.tsx lines 295–300):
```typescript
<p
  className="text-7xl font-semibold text-foreground tabular-nums"
  aria-live="polite"
  aria-label={`${secondsLeft} seconds remaining`}
>
  {secondsLeft}
</p>
```
BPM display uses the same `tabular-nums` + `aria-live` pattern. Per UI-SPEC the BPM readout is `text-5xl font-semibold font-mono tabular-nums` (48px vs chord timer's 7xl). Copy the `aria-live="polite"` and `tabular-nums` convention exactly.

**useEffect cleanup pattern** (chord-timer-client.tsx lines 123–138):
```typescript
useEffect(() => {
  if (phase !== "running") return;

  const id = setInterval(() => {
    setSecondsLeft((prev) => {
      if (prev <= 1) {
        clearInterval(id);
        setPhase("entry");
        return 0;
      }
      return prev - 1;
    });
  }, 1000);

  return () => clearInterval(id);
}, [phase]);
```
The metronome scheduler uses `setTimeout` (not `setInterval`) and a `requestAnimationFrame` loop. Both need cleanup on unmount. Copy the `return () => clearTimeout(timerIdRef.current)` + `cancelAnimationFrame(rafIdRef.current)` pattern from this same useEffect shape.

**Ref-based mutable state** (fretboard-client.tsx lines 34):
```typescript
const pickerStateRef = useRef<PickerState>(null);
```
The metronome scheduler requires refs for all values that the scheduler closure must read without triggering re-renders: `audioCtxRef`, `timerIdRef`, `nextNoteTimeRef`, `currentBeatRef`, `bpmRef`, `beatsPerMeasureRef`, `notesInQueueRef`, `rafIdRef`. This is the same pattern used in fretboard-client for `pickerStateRef`.

---

### `src/app/dashboard/practice/page.tsx` (route, request-response) — MODIFY

**Analog:** itself (current version)

**Current full file** (lines 1–46):
```typescript
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, desc } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { chordTimerScore } from "@/lib/db/schema";
import { ChordTimerClient } from "@/components/chord-timer/chord-timer-client";
import { FretboardClient } from "@/components/fretboard/fretboard-client";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default async function PracticePage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect("/login");
  }

  const scores = await db
    .select()
    .from(chordTimerScore)
    .where(eq(chordTimerScore.userId, session.user.id))
    .orderBy(desc(chordTimerScore.recordedAt));

  return (
    <div>
      <h1 className="text-xl font-semibold text-foreground mb-6">
        Practice Tools
      </h1>
      <Tabs defaultValue="chord-timer" className="w-full">
        <TabsList>
          <TabsTrigger value="chord-timer">Chord Timer</TabsTrigger>
          <TabsTrigger value="fretboard">Fretboard</TabsTrigger>
        </TabsList>
        <TabsContent value="chord-timer">
          <ChordTimerClient initialScores={scores} />
        </TabsContent>
        <TabsContent value="fretboard">
          <FretboardClient />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

**Three changes required:**

1. Add `import dynamic from "next/dynamic"` at the top (after existing imports)
2. Add the dynamic wrapper at module level (before the `export default`):
```typescript
import dynamic from "next/dynamic";

const MetronomeClient = dynamic(
  () =>
    import("@/components/metronome/metronome-client").then((m) => ({
      default: m.MetronomeClient,
    })),
  { ssr: false }
);
```
3. Add the third tab inside the existing `<Tabs>` JSX — insert after the fretboard TabsTrigger and TabsContent, keeping existing content unchanged:
```typescript
<TabsList>
  <TabsTrigger value="chord-timer">Chord Timer</TabsTrigger>
  <TabsTrigger value="fretboard">Fretboard</TabsTrigger>
  <TabsTrigger value="metronome">Metronome</TabsTrigger>   {/* ADD */}
</TabsList>
{/* existing TabsContent blocks unchanged */}
<TabsContent value="metronome">                            {/* ADD */}
  <MetronomeClient />
</TabsContent>
```

Note: `FretboardClient` is imported normally (not via `dynamic`) because `fretboard-client.tsx` handles its own `dynamic` call internally for `FretboardCanvas`. `MetronomeClient` IS the top-level client component, so the `dynamic({ ssr: false })` wrapper belongs in the page, not inside the component itself.

---

### `src/components/ui/slider.tsx` (component, shadcn)

**Analog:** Any existing `src/components/ui/*.tsx` (e.g., `src/components/ui/button.tsx`)

This file is created exclusively via `npx shadcn add slider`, not by hand. The shadcn CLI writes the component using the project's detected style (new-york) and theme tokens. Do not hand-author this file.

**Install command:**
```bash
npx shadcn add slider
```

**Controlled usage pattern** — from RESEARCH.md Pattern 5:
```typescript
<Slider
  value={[bpm]}
  onValueChange={(vals) => {
    const next = vals[0]!;
    setBpm(next);
    setBpmInputRaw(String(next));
  }}
  min={40}
  max={240}
  step={1}
  aria-label="BPM slider, 40 to 240"
  className="w-full"
/>
```
Always use `value` (controlled array), never `defaultValue`. The shadcn Slider follows Radix UI's controlled pattern — mixing `defaultValue` with external state changes causes the thumb to visually desync.

---

### `src/__tests__/metronome/metronome.test.ts` (test)

**Analog:** `src/__tests__/chord-timer/chord-timer.test.ts`

**File header pattern** (chord-timer.test.ts lines 1–8):
```typescript
import { describe, it, expect } from "vitest";
import { saveChordTimerScoreSchema } from "@/lib/validations/chord-timer";
import {
  CHORD_GROUPS,
  buildChordPairString,
  formatChordPair,
  groupByChordPair,
} from "@/lib/chords";
```
Metronome test imports only pure utility functions from `metronome-client.tsx` (or a co-located `metronome-utils.ts` if the planner extracts them). No imports of React components, AudioContext, or browser APIs — Vitest runs in `node` environment per `vitest.config.ts`.

**describe/it/expect structure** (chord-timer.test.ts lines 11–18):
```typescript
describe("saveChordTimerScoreSchema", () => {
  it("accepts valid chordPair and count in range", () => {
    const result = saveChordTimerScoreSchema.safeParse({ chordPair: "Am-G", count: 42 });
    expect(result.success).toBe(true);
  });
  // ...boundary cases follow
});
```
Apply the same `describe` block per logical unit, `it` per case, boundary cases explicitly named. The metronome test file covers:
- BPM clamping (boundary: 40, 240, below/above)
- BPM parse (non-numeric input reverts)
- Beat counter cycling per time signature (3/4 → 1-2-3 wrap, 4/4 → 1-2-3-4 wrap, 6/8 → 1-2-3-4-5-6 wrap)
- Beats-per-measure map (3/4=3, 4/4=4, 6/8=6)
- Scheduler math: `secondsPerBeat = 60 / bpm` at BPM boundaries (40 → 1.5s, 240 → 0.25s)

**Second analog:** `src/__tests__/fretboard/fretboard.test.ts` — for the pattern of testing pure computation functions extracted from a component (FRETBOARD_NOTES, getNoteAt). The same approach applies here: extract `clampBpm`, `getBeatsPerMeasure`, `calcSecondsPerBeat` as pure functions testable without a DOM.

---

## Shared Patterns

### Dark mode tokens — apply to all UI in `metronome-client.tsx`
**Source:** `src/components/chord-timer/chord-timer-client.tsx` throughout
```typescript
// Card shell — copy exactly:
className="rounded-lg border border-border bg-card p-6"

// Section heading — copy exactly:
className="mb-6 text-base font-semibold text-foreground"

// Muted secondary text:
className="text-sm text-muted-foreground"

// Downbeat accent (beat 1 flash):
className="bg-emerald-400"  // or text-emerald-400 for indicators

// Error / destructive state:
className="text-sm text-destructive"  // or variant="destructive" on Button
```
**Apply to:** `metronome-client.tsx` — all card, heading, label, and accent elements.

### Named export convention
**Source:** `src/components/chord-timer/chord-timer-client.tsx` line 80, `src/components/fretboard/fretboard-client.tsx` line 30
```typescript
export function ChordTimerClient(...) { ... }
export function FretboardClient() { ... }
```
Both practice tool components use named exports (not default exports). `MetronomeClient` must also use a named export so the `dynamic().then((m) => ({ default: m.MetronomeClient }))` wrapper in `practice/page.tsx` resolves correctly.

### Auth guard (Server Component)
**Source:** `src/app/dashboard/practice/page.tsx` lines 13–17
```typescript
const session = await auth.api.getSession({ headers: await headers() });
if (!session?.user) {
  redirect("/login");
}
```
**Apply to:** No new route files in this phase. The existing `practice/page.tsx` auth guard already covers the metronome tab — no changes needed to auth logic.

### `aria-live` on dynamic numeric displays
**Source:** `src/components/chord-timer/chord-timer-client.tsx` lines 296–299
```typescript
<p
  aria-live="polite"
  aria-label={`${secondsLeft} seconds remaining`}
>
```
**Apply to:** BPM display and beat counter in `metronome-client.tsx`. Beat counter gets `aria-live="polite"` per UI-SPEC copywriting contract.

---

## No Analog Found

All files have close analogs. No entries in this section.

---

## Metadata

**Analog search scope:** `src/components/`, `src/app/dashboard/practice/`, `src/__tests__/`
**Files scanned:** 5 (chord-timer-client.tsx, fretboard-client.tsx, practice/page.tsx, chord-timer.test.ts, fretboard.test.ts)
**Pattern extraction date:** 2026-05-17
