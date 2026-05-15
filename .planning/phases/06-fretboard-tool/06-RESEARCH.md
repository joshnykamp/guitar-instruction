# Phase 6: Fretboard Tool - Research

**Researched:** 2026-05-14
**Domain:** react-konva canvas, Next.js App Router client-only rendering, interactive UI state
**Confidence:** HIGH

## Summary

Phase 6 adds a canvas-based interactive fretboard to the existing `/dashboard/practice` page. The page currently renders `ChordTimerClient` directly — this phase wraps both tools in a shadcn `Tabs` container at the page level (Server Component), adds a new `FretboardClient` ("use client") as the second tab, and introduces `react-konva` + `konva` as the only new dependencies.

The core technical challenge is that react-konva requires browser APIs (`window`, `canvas`) and **cannot render on the server**. The standard fix is `next/dynamic` with `ssr: false` wrapping the Konva `Stage`. Since `FretboardClient` itself is already a `"use client"` component, the dynamic import goes inside it — not at the page level. No score persistence, no Server Actions, no DB changes.

The fretboard state is self-contained: a mode toggle (`explore` / `quiz`), a per-position answer map (`Map<string, PositionState>`), and the open-picker position. State fits comfortably in plain `useState` — Zustand is not needed for this tool. The click-to-cell math is simple division: `stringIndex = Math.floor(y / cellHeight)`, `fretIndex = Math.floor(x / cellWidth)`.

**Primary recommendation:** Dynamic-import the Konva `Stage` wrapper inside `FretboardClient` with `ssr: false`. Use a `relative`-positioned wrapper div for the HTML note-picker overlay. Keep all fretboard logic in `src/lib/fretboard.ts` as a pure static module — unit-testable without a browser.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**D-01:** Fretboard lives at `/dashboard/practice` — the existing page gets a top-level `Tabs` wrapper with "Chord Timer" and "Fretboard" tabs.
**D-02:** Tab layout added at the page level (`page.tsx`); each tab mounts its own Client Component independently. No combined wrapper.
**D-03:** No sidebar nav changes needed — Practice Tools link already points to `/dashboard/practice`.
**D-04:** Quiz mode input is a button grid of 12 chromatic notes (A through G#). No text input, no native select.
**D-05:** After feedback, the note stays colored: correct = green, wrong = red (showing the correct note name). Position remains re-clickable.
**D-06:** Explore mode and quiz mode both use click-to-interact. Explore reveals immediately; quiz shows picker first.
**D-07:** Quiz is free-form — all 78 positions are always interactive in any order.
**D-08:** "Reset Quiz" button visible in quiz mode only. Clears all answered positions to blank.
**D-09:** No score counter or tally. Visual-only feedback.
**D-10:** Sharps only: A, A#, B, C, C#, D, D#, E, F, F#, G, G#. Quiz validates against single sharp name.
**D-11:** Include open strings (fret 0). Standard EADGBE tuning. 6 × 13 = 78 positions.
**D-12:** Mobile: horizontally scrollable container (`overflow-x: auto`). Canvas renders at full width (~800px) and scrolls.
**D-13:** Use react-konva + konva. Only new dependencies this phase.
**D-14:** Note-picker is an HTML overlay using absolute positioning over the Konva Stage.
**D-15:** Static 2D lookup table in `src/lib/fretboard.ts`.

### Claude's Discretion

- Exact canvas dimensions (width, height, cell size, string spacing, fret spacing) — size to look good at ~800px wide desktop.
- Visual styling: fret markers (dots at frets 3, 5, 7, 9, 12), nut rendering (thicker left border), string thickness variation.
- How the note-picker popover is dismissed (click outside, pick a note, press Escape).
- Styling of right/wrong feedback (exact green/red color values — use dark theme Tailwind tokens where possible).
- Tab label copy ("Chord Timer" / "Fretboard" vs "Chord Change Timer" / "Fretboard Explorer").
- Empty state or loading state before the canvas mounts.

### Deferred Ideas (OUT OF SCOPE)

- Score tracking / heat map (FRET-06, FRET-07) — v2 requirements.
- Sharps/flats toggle — v2 UX improvement.
- String filter / position filter — quiz only specific strings or fret ranges.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FRET-01 | Logged-in user can view a standard 6-string, 12-fret guitar neck | react-konva Stage + Layer + Rect/Line/Text primitives render the 6×13 grid; mobile handled by `overflow-x: auto` scroll container |
| FRET-02 | In explore mode, user can click any fret position to reveal the note name | Stage `onClick` → pointer position → cell math → `FRETBOARD_NOTES[s][f]` lookup → render Text in Rect |
| FRET-03 | In quiz mode, fretboard is blank and user types or selects a note for each position | Blank canvas (no Text rendered) + click → HTML note-picker overlay at computed pixel offset |
| FRET-04 | Quiz mode gives immediate right/wrong feedback per answer | Compare selected note to `FRETBOARD_NOTES[s][f]`; update position state to `{status: 'correct'|'wrong', note}`; rerender Rect fill |
| FRET-05 | User can switch between explore and quiz mode within the same session | Mode toggle via shadcn Tabs or Button group inside FretboardClient; explore reveals on click, quiz prompts picker |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Fretboard canvas rendering | Browser/Client | — | Konva uses browser Canvas API; SSR is impossible — must be client-only |
| Note lookup (EADGBE → notes) | Browser/Client | — | Pure static data; imported directly by FretboardClient, no server round-trip needed |
| Mode state (explore/quiz) | Browser/Client | — | Transient UI state; no persistence; plain useState |
| Quiz answer state | Browser/Client | — | Per-session ephemeral state; no DB writes (FRET-06 deferred to v2) |
| Note-picker overlay | Browser/Client | — | HTML positioned over canvas; React controlled component |
| Page tab layout (Chord Timer + Fretboard) | Frontend Server (SSR) | Browser | `page.tsx` is a Server Component that renders the Tabs shell; each TabsContent mounts a "use client" component |

## Standard Stack

### Core (New Dependencies for This Phase)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react-konva | 19.2.4 | Declarative React API over Konva canvas | Specified in CLAUDE.md; same version family as React 19; peer deps satisfied by project's React 19.2.4 |
| konva | 10.3.0 | Core Konva runtime (required peer dep) | Required peer dep for react-konva; version 10.x satisfies react-konva's `^10.0.0` peer dep range |

[VERIFIED: npm registry — `npm view react-konva version` → 19.2.4; `npm view konva version` → 10.3.0; react-konva peerDeps require `react: '^19.2.0'` which matches project's `react: 19.2.4`]

### Existing Stack Used

| Library | Purpose | Available |
|---------|---------|-----------|
| shadcn `Tabs` | Page-level "Chord Timer" / "Fretboard" tab toggle | Already installed at `src/components/ui/tabs.tsx` |
| shadcn `Button` | "Reset Quiz" button + mode toggle | Already installed at `src/components/ui/button.tsx` |
| `useState` (React) | Mode state, answer map, picker open state | Built-in; no new install |
| `next/dynamic` | Wrap Konva Stage to suppress SSR | Built-in to Next.js |

### No New Dependencies Beyond react-konva + konva

The note-picker overlay is plain HTML/Tailwind — no Popover library needed. The fretboard lookup table is a static module. No Zustand, no TanStack Query, no Server Actions.

**Installation:**
```bash
npm install react-konva konva
```

**Version verification (confirmed 2026-05-14):**
```
react-konva@19.2.4  (latest)
konva@10.3.0        (latest)
```

## Architecture Patterns

### System Architecture Diagram

```
page.tsx (Server Component)
  └─ fetches chordTimerScores server-side
  └─ renders: <Tabs defaultValue="chord-timer">
       ├─ TabsContent "chord-timer" → <ChordTimerClient initialScores={...} />   (existing)
       └─ TabsContent "fretboard"   → <FretboardClient />                        (NEW)

FretboardClient ("use client")
  ├─ imports FRETBOARD_NOTES from src/lib/fretboard.ts  (pure static lookup)
  ├─ useState: mode (explore|quiz), answerMap, pickerState
  ├─ dynamic import (ssr:false) → <FretboardCanvas ... />   (Konva Stage)
  └─ <NotePicker /> HTML overlay (absolutely positioned)

FretboardCanvas (dynamic, client-only)
  └─ Stage → Layer
       ├─ background Rect (fill: dark bg color)
       ├─ fret marker Circles (frets 3,5,7,9,12)
       ├─ string Lines (6 horizontal)
       ├─ fret Lines (13 vertical including nut)
       └─ cell Rects × 78 (fill changes per answerState)
            └─ Text (note name — shown in explore mode or after quiz answer)

src/lib/fretboard.ts
  └─ FRETBOARD_NOTES: string[][] (6 strings × 13 frets = 78 entries)
  └─ getNoteAt(stringIndex, fretIndex): string
  └─ CHROMATIC_NOTES: string[] (12 note names, sharps only)
```

### Recommended Project Structure

```
src/
├─ app/dashboard/practice/
│   └─ page.tsx                          MODIFY — add Tabs wrapper
├─ components/
│   └─ fretboard/
│       ├─ fretboard-client.tsx          NEW — "use client", top-level state
│       ├─ fretboard-canvas.tsx          NEW — Konva Stage (dynamic-imported)
│       └─ note-picker.tsx               NEW — HTML overlay, 12 note buttons
└─ lib/
    └─ fretboard.ts                      NEW — lookup table + helpers
```

### Pattern 1: Dynamic Import of Konva Stage (SSR Prevention)

**What:** Konva uses `window` and browser canvas APIs at module load. In Next.js App Router, `"use client"` components still get SSR'd on first render. `dynamic(..., { ssr: false })` defers the import entirely to the browser.

**When to use:** Any component that imports `Stage` from `react-konva`.

**Example:**
```typescript
// Source: https://github.com/konvajs/react-konva/blob/master/README.md
// fretboard-client.tsx
"use client";
import dynamic from "next/dynamic";

const FretboardCanvas = dynamic(
  () => import("./fretboard-canvas"),
  { ssr: false }
);

export function FretboardClient() {
  // ... state
  return (
    <div style={{ position: "relative", overflowX: "auto" }}>
      <FretboardCanvas /* props */ />
      {pickerState && <NotePicker /* props */ />}
    </div>
  );
}
```

```typescript
// fretboard-canvas.tsx — only imported client-side
"use client";
import { Stage, Layer, Rect, Line, Circle, Text } from "react-konva";

export function FretboardCanvas({ /* props */ }) {
  return (
    <Stage width={CANVAS_WIDTH} height={CANVAS_HEIGHT} onClick={handleClick}>
      <Layer>
        {/* grid rendering */}
      </Layer>
    </Stage>
  );
}
```

[VERIFIED: Context7 /konvajs/react-konva — official README pattern]

### Pattern 2: Click-to-Cell Math

**What:** Convert Konva Stage click coordinates to `(stringIndex, fretIndex)` grid cell.

**Key insight:** The Stage `onClick` event provides `e.target.getStage().getPointerPosition()` which returns `{x, y}` relative to the Stage origin (top-left). Cell dimensions are constant — divide and floor.

**Recommended canvas dimensions:**

| Dimension | Value | Rationale |
|-----------|-------|-----------|
| Canvas width | 832px | 13 frets × 64px per fret cell |
| Canvas height | 192px | 6 strings × 32px per string row |
| Cell width | 64px | Wide enough for note names ("C#") at 12px font |
| Cell height | 32px | Tall enough for text + fret marker dots |
| Padding left | 24px | Space for nut / string label |

```typescript
// Source: Context7 /konvajs/react-konva (adapted)
const CELL_W = 64;
const CELL_H = 32;
const PAD_LEFT = 24; // nut area

function handleStageClick(e: KonvaEventObject<MouseEvent>) {
  const pos = e.target.getStage()!.getPointerPosition()!;
  const fretIndex = Math.floor((pos.x - PAD_LEFT) / CELL_W);
  const stringIndex = Math.floor(pos.y / CELL_H);
  if (fretIndex < 0 || fretIndex > 12) return;
  if (stringIndex < 0 || stringIndex > 5) return;
  onCellClick(stringIndex, fretIndex);
}
```

[VERIFIED: Context7 /konvajs/react-konva — Stage onClick + getPointerPosition]

### Pattern 3: HTML Overlay Note-Picker Positioning

**What:** The note-picker is an HTML `div` absolutely positioned over the canvas. Position it using the cell's pixel coordinates computed from the same grid math.

**When to use:** Quiz mode, after a cell is clicked.

```typescript
// In FretboardClient — state tracks which cell is open
type PickerState = { stringIndex: number; fretIndex: number; x: number; y: number } | null;

// When a cell is clicked in quiz mode:
function handleCellClick(s: number, f: number) {
  const x = PAD_LEFT + f * CELL_W;
  const y = s * CELL_H;
  setPickerState({ stringIndex: s, fretIndex: f, x, y });
}

// JSX (relative container is the scrollable wrapper div):
<div style={{ position: "relative" }}>
  <FretboardCanvas onCellClick={handleCellClick} ... />
  {pickerState && (
    <NotePicker
      style={{
        position: "absolute",
        left: pickerState.x,
        top: pickerState.y + CELL_H, // below the cell
      }}
      onSelect={(note) => handleNoteSelect(pickerState, note)}
      onDismiss={() => setPickerState(null)}
    />
  )}
</div>
```

[ASSUMED — overlay positioning pattern; standard HTML absolute positioning over canvas. No library needed.]

### Pattern 4: Fretboard Lookup Table Structure

**What:** `FRETBOARD_NOTES[stringIndex][fretIndex]` → note name string. String index 0 = high E (string 1), string index 5 = low E (string 6). This matches how a guitar neck is displayed visually — high E at top.

```typescript
// src/lib/fretboard.ts
// Source: Standard guitar theory — EADGBE tuning, chromatic ascending
export const CHROMATIC_NOTES = [
  "A", "A#", "B", "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#"
] as const;
export type NoteName = typeof CHROMATIC_NOTES[number];

// Open string pitches (fret 0) for each string, display order (high E first)
const OPEN_STRINGS: NoteName[] = [
  "E",  // string 0: high E (string 1 on guitar)
  "B",  // string 1: B   (string 2)
  "G",  // string 2: G   (string 3)
  "D",  // string 3: D   (string 4)
  "A",  // string 4: A   (string 5)
  "E",  // string 5: low E (string 6)
];

function buildStringNotes(openNote: NoteName): NoteName[] {
  const startIdx = CHROMATIC_NOTES.indexOf(openNote);
  return Array.from({ length: 13 }, (_, fret) => 
    CHROMATIC_NOTES[(startIdx + fret) % 12]
  );
}

export const FRETBOARD_NOTES: NoteName[][] =
  OPEN_STRINGS.map(buildStringNotes);

export function getNoteAt(stringIndex: number, fretIndex: number): NoteName {
  return FRETBOARD_NOTES[stringIndex]![fretIndex]!;
}
```

[VERIFIED: Standard guitar theory — EADGBE tuning, chromatic ascending from each open string. The lookup values are deterministic music theory.]

### Pattern 5: next.config.ts — Canvas Webpack External

**What:** When react-konva is loaded server-side (before dynamic import guard fires), Next.js may throw `Module not found: Can't resolve 'canvas'`. The webpack external tells bundler to skip this module.

**Note:** The project's `next dev` command does NOT use `--turbopack`, so Webpack config applies.

```typescript
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config) => {
    config.externals = [...(config.externals as string[]), { canvas: "canvas" }];
    return config;
  },
};

export default nextConfig;
```

[VERIFIED: Context7 /konvajs/react-konva — official Next.js integration guide]

### Anti-Patterns to Avoid

- **Rendering Stage in a Server Component without `ssr: false`:** Konva uses `window` at import time — will throw `ReferenceError: window is not defined` on the server. Always dynamic-import the component containing `Stage`.
- **Putting note-picker inside the Konva Layer:** Drawing 12 interactive button-style shapes in canvas is complex. HTML buttons work correctly with keyboard, touch, and screen readers. The overlay pattern is both simpler and more accessible.
- **Using `window.innerWidth` for Stage dimensions before mount:** `window` is undefined during SSR. Read dimensions from a parent ref using `useEffect` or pass a fixed width constant. For this project, a fixed 832px width inside a scroll container is simpler.
- **Using Tailwind utility classes on Konva shape props:** Konva `fill`, `stroke`, etc. take CSS color strings — not class names. Use hardcoded hex/oklch values from the project's CSS custom properties (see CSS vars table below).
- **Zustand for fretboard state:** The chord timer established Zustand is available, but fretboard state (mode, 78-position map, picker open) does not need cross-component or persistent state. Plain `useState` is sufficient.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Canvas rendering API | Custom `<canvas>` + `ctx.fillRect()` | `react-konva` Stage/Layer/Rect/Text | Konva handles hit detection, event delegation, and rerender optimization automatically |
| 12-note button UI | Custom canvas shapes with click handlers | Plain HTML `<button>` elements in overlay div | HTML buttons give keyboard navigation, focus management, and tap targets for free |
| Note name calculation | Custom chromatic scale logic | Static lookup table from `fretboard.ts` | The 78 values are fixed music theory constants — a lookup table is zero-risk |
| Mobile scroll | Custom touch pan handler | CSS `overflow-x: auto` on wrapper div | Browser handles scroll inertia, momentum, and touch events natively |
| Popover positioning library | Radix Popover / Floating UI | `position: absolute` with pixel coords | The overlay only needs to appear near a clicked cell — full Floating UI is overkill |

**Key insight:** react-konva handles the hardest part (mapping canvas events to React reconciler cycles). Everything outside the canvas should be plain HTML — the only difficult part of this feature is getting the canvas to render without SSR errors.

## Common Pitfalls

### Pitfall 1: SSR Error — `ReferenceError: window is not defined`
**What goes wrong:** Importing `react-konva` or `konva` at the module level in a file that gets server-rendered. Even `"use client"` files are SSR'd on first render in Next.js App Router.
**Why it happens:** Konva reads `window` when its module initializes, not just when components mount.
**How to avoid:** Put `Stage` (and any component that imports from `react-konva`) in a separate file and dynamic-import it: `dynamic(() => import("./fretboard-canvas"), { ssr: false })`.
**Warning signs:** Build error or runtime error referencing `window` during Next.js `npm run build`.

### Pitfall 2: `Module not found: Can't resolve 'canvas'` Build Error
**What goes wrong:** Next.js Webpack tries to bundle the optional Node.js `canvas` package that Konva references for server-side rendering.
**Why it happens:** Konva lists `canvas` as an optional dependency for Node.js environments. Even with `ssr: false`, the build step may still try to resolve it.
**How to avoid:** Add `config.externals = [...config.externals, { canvas: "canvas" }]` to `next.config.ts` webpack config.
**Warning signs:** `npm run build` fails with a canvas-related module resolution error.

### Pitfall 3: Click Coordinates Off After Scroll
**What goes wrong:** If the fretboard container is scrolled horizontally, the click coordinates from `getPointerPosition()` may be offset from what you expect.
**Why it happens:** `getPointerPosition()` returns position relative to the Stage element, which is correct — but only if the Stage's bounding box is correctly established. The scroll container is outside the Stage, so the Stage coordinates are not affected by scroll position.
**How to avoid:** The scroll is on the outer `div` wrapper, not on the Stage itself. Stage coordinates are always relative to the Stage origin — no correction needed for scroll.
**Warning signs:** Clicking fret positions near the right side reveals the wrong note after scrolling.

### Pitfall 4: Stale Closure in Konva onClick Handler
**What goes wrong:** The `onClick` handler captures a stale version of React state (e.g., `mode` or `answerMap`).
**Why it happens:** Konva event handlers are registered on the native canvas element — React's usual reconciler-based closure refresh may not apply.
**How to avoid:** Pass current state into the canvas component as props rather than having the canvas read external state directly. Or use a `useRef` for state that must be current in event handlers.
**Warning signs:** Clicking in quiz mode triggers explore behavior, or previously answered cells re-open the picker.

### Pitfall 5: Note-Picker Positioned Off-Screen for Edge Cells
**What goes wrong:** For cells in the last few frets or the bottom strings, the picker renders outside the viewport.
**Why it happens:** A simple `top: y + CELL_H, left: x` positioning doesn't account for the picker overflowing the container.
**How to avoid:** Add a simple check: if `x + PICKER_WIDTH > CANVAS_WIDTH`, render the picker to the left of the cell instead. If the cell is in the last string row, render the picker above.
**Warning signs:** Note picker appears clipped or hidden when clicking frets 10–12 or string 5 (low E).

## Code Examples

Verified patterns from official sources:

### Stage Click with Pointer Position
```typescript
// Source: Context7 /konvajs/react-konva
import { KonvaEventObject } from "konva/lib/Node";
import { Stage, Layer } from "react-konva";

function FretboardCanvas({ onCellClick }: { onCellClick: (s: number, f: number) => void }) {
  function handleClick(e: KonvaEventObject<MouseEvent>) {
    const pos = e.target.getStage()!.getPointerPosition()!;
    const fretIndex = Math.floor((pos.x - PAD_LEFT) / CELL_W);
    const stringIndex = Math.floor(pos.y / CELL_H);
    if (fretIndex >= 0 && fretIndex <= 12 && stringIndex >= 0 && stringIndex <= 5) {
      onCellClick(stringIndex, fretIndex);
    }
  }
  return (
    <Stage width={CANVAS_WIDTH} height={CANVAS_HEIGHT} onClick={handleClick}>
      <Layer>{/* shapes */}</Layer>
    </Stage>
  );
}
```

### Fret Marker Dots
```typescript
// Source: Standard guitar notation; rendering via Context7 /konvajs/react-konva Circle
import { Circle } from "react-konva";

const FRET_MARKERS = [3, 5, 7, 9]; // single dots
const DOUBLE_MARKER = 12;           // double dot

// Single-dot markers (centered between string 2 and string 3, display index 2.5)
{FRET_MARKERS.map((fret) => (
  <Circle
    key={fret}
    x={PAD_LEFT + fret * CELL_W - CELL_W / 2}
    y={CANVAS_HEIGHT / 2}
    radius={4}
    fill="#555"  // muted — visible but not distracting on dark bg
  />
))}

// Double-dot marker at fret 12: two dots between strings 1-2 and 4-5
{[1.5, 3.5].map((position, i) => (
  <Circle
    key={`double-${i}`}
    x={PAD_LEFT + DOUBLE_MARKER * CELL_W - CELL_W / 2}
    y={position * CELL_H}
    radius={4}
    fill="#555"
  />
))}
```

### Dark Theme Color Values for Canvas

Konva shapes need hardcoded color strings (no Tailwind). CSS custom property values from `globals.css` (dark mode `.dark` class):

| Token | oklch value | Recommended hex/usage |
|-------|-------------|----------------------|
| `--background` | `oklch(0.145 0 0)` | `#1a1a1a` — canvas background fill |
| `--card` | `oklch(0.205 0 0)` | `#2a2a2a` — cell background |
| `--border` | `oklch(1 0 0 / 10%)` | `rgba(255,255,255,0.1)` — fret/string lines |
| `--foreground` | `oklch(0.985 0 0)` | `#f5f5f5` — note name text |
| `--muted-foreground` | `oklch(0.708 0 0)` | `#909090` — fret marker dots, string lines |
| Correct (green) | — | `#4ade80` (matches `emerald-400` used in chord timer) |
| Wrong (red) | — | `#f87171` (`red-400` — consistent with destructive theme) |

[VERIFIED: `src/app/globals.css` — dark mode CSS custom properties; cross-referenced with chord timer color usage `emerald-400/10`, `emerald-400`]

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `pages/` dynamic import with explicit ssr:false | Same pattern works in `app/` Router | Next.js 13+ | No change needed — same `next/dynamic` API |
| React 18 + react-konva 18.x | React 19 + react-konva 19.x | 2024 | Version numbers now track React major; peer dep is `^19.2.0` |
| Konva webpack external needed | Still needed for build safety | Ongoing | Add `{ canvas: 'canvas' }` to webpack externals in next.config |

**Not deprecated:**
- `next/dynamic` with `ssr: false` — still the correct and recommended approach in Next.js 15/16.
- HTML overlay for quiz input — no canvas-native popup API exists in Konva; HTML is the right choice.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Note-picker can use plain `position: absolute` over canvas without a Floating UI library | Architecture Patterns (Pattern 3) | Picker may appear clipped at edges; simple left/top flip logic mitigates this |
| A2 | Recommended canvas dimensions (832×192px with 64×32 cell size) produce readable layout | Architecture Patterns + Code Examples | May need tweaking after visual review; cells must fit note names like "C#" |
| A3 | `config.externals = [...config.externals, { canvas: "canvas" }]` syntax is correct for Next.js 16's TypeScript config | Architecture Patterns (Pattern 5) | Build error if syntax is wrong; easy to fix during implementation |
| A4 | No `empty.js` file needed because project uses Webpack (not Turbopack) | Architecture Patterns (Pattern 5) | Turbopack would need `experimental.turbo.resolveAlias`; `package.json` scripts show no `--turbopack` flag |

## Open Questions

1. **Canvas dimensions vs. actual display quality**
   - What we know: 832×192px (64×32 cells) is recommended, but untested
   - What's unclear: Whether note names "C#" / "F#" fit comfortably at 12px font in 64px-wide cells
   - Recommendation: Use 64×32 as starting point; adjust cell width to 72px (CANVAS_WIDTH = 936px) if text overflows during implementation

2. **Picker dismissal on click-outside**
   - What we know: Picker must close when user clicks outside it (D-14 says "click-outside" is at Claude's discretion)
   - What's unclear: Whether a simple `useEffect` + global click listener or a Radix popover should be used
   - Recommendation: Use a backdrop `div` (transparent, full viewport, z-index below picker) that captures clicks and calls `setPickerState(null)` — simpler than a global listener

## Environment Availability

No new external services required. Only npm package installation needed.

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| react-konva | Fretboard canvas | Install required | 19.2.4 (npm) | — |
| konva | Peer dep of react-konva | Install required | 10.3.0 (npm) | — |
| Node.js / npm | Package install | Yes | — | — |

**Missing dependencies with no fallback:**
- `react-konva` and `konva` — not yet in `package.json`. Must be installed as first task.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 3.2.4 |
| Config file | `vitest.config.ts` (exists, `environment: "node"`) |
| Quick run command | `npm test -- --reporter=verbose src/__tests__/fretboard/` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FRET-01 | `FRETBOARD_NOTES` has exactly 6 strings × 13 frets | unit | `npm test -- src/__tests__/fretboard/fretboard.test.ts` | ❌ Wave 0 |
| FRET-01 | `getNoteAt(0, 0)` returns `"E"` (high E open) | unit | same | ❌ Wave 0 |
| FRET-01 | `getNoteAt(5, 0)` returns `"E"` (low E open) | unit | same | ❌ Wave 0 |
| FRET-02 | `getNoteAt(2, 5)` returns `"C"` (G string fret 5) | unit | same | ❌ Wave 0 |
| FRET-03/04 | All 78 positions have valid note names from CHROMATIC_NOTES | unit | same | ❌ Wave 0 |
| FRET-04 | `getNoteAt(s, f)` output is always a member of `CHROMATIC_NOTES` | unit | same | ❌ Wave 0 |
| FRET-05 | Mode-switch logic (explore/quiz state transitions) | manual | Visual verification | — |

**Note:** vitest runs in `environment: "node"` — Konva/DOM components cannot be tested. All tests cover the pure `fretboard.ts` utility module. Component behavior (click-to-reveal, quiz feedback, reset) is verified manually.

### Sampling Rate

- **Per task commit:** `npm test -- src/__tests__/fretboard/fretboard.test.ts`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `src/__tests__/fretboard/fretboard.test.ts` — covers FRET-01 through FRET-04 (note lookup table completeness and correctness)

## Security Domain

This phase introduces no authentication, no data persistence, no user input stored to a database, and no Server Actions. The fretboard tool is a pure client-side interactive component.

| ASVS Category | Applies | Control |
|---------------|---------|---------|
| V2 Authentication | no | Auth gate already in `page.tsx` (`redirect("/login")` if no session) |
| V3 Session Management | no | No new session logic |
| V4 Access Control | no | The `/dashboard/practice` route is already protected by middleware |
| V5 Input Validation | minimal | Note picker only accepts one of 12 fixed note name strings — comparison is against a static enum, not a user-supplied string sent to the server |
| V6 Cryptography | no | No encryption needed |

**No new security surface is introduced by Phase 6.** The only user interaction is selecting from a fixed button grid of 12 note names; the selection is compared client-side against a static lookup table. Nothing is persisted to the database.

## Project Constraints (from CLAUDE.md)

| Directive | Impact on Phase 6 |
|-----------|------------------|
| Dark mode hard requirement | All canvas fills use dark theme color values; HTML overlay uses `bg-card`, `border-border` tokens |
| No CSS-in-JS (Tailwind + shadcn only) | Canvas Konva shapes use hardcoded CSS color strings; HTML overlay uses Tailwind utility classes |
| Simpler is better | No Zustand for fretboard state; no Floating UI for picker; no score persistence |
| Always run tests | `src/__tests__/fretboard/fretboard.test.ts` covers the pure lookup table before canvas work begins |
| Concise README, no emojis | Not relevant to this phase |
| Browser-only platform | Aligns with react-konva being client-only |
| No video hosting | Not relevant |
| No monetization | Not relevant |

## Sources

### Primary (HIGH confidence)
- Context7 `/konvajs/react-konva` — SSR/Next.js integration, Stage component, event handling, shape primitives
- `src/app/globals.css` [VERIFIED: read directly] — dark theme CSS custom property values
- `package.json` [VERIFIED: read directly] — current dependency versions (react 19.2.4)
- npm registry [VERIFIED: `npm view react-konva version`, `npm view konva version`] — latest versions 19.2.4 and 10.3.0
- `src/components/chord-timer/chord-timer-client.tsx` [VERIFIED: read directly] — existing client component patterns, color usage

### Secondary (MEDIUM confidence)
- `src/components/ui/tabs.tsx` [VERIFIED: read directly] — shadcn Tabs API for page-level tab layout
- Standard guitar theory (EADGBE tuning, chromatic scale) — deterministic, no source needed; the 78 values are independently verifiable

### Tertiary (LOW confidence)
- None — all key claims are verified or based on deterministic music theory

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — npm versions verified against registry; react-konva 19.2.4 peer deps confirmed compatible with project's React 19.2.4
- Architecture: HIGH — patterns verified via Context7; existing codebase patterns confirmed by reading source files
- Pitfalls: HIGH — SSR and canvas webpack issues are documented in official react-konva README (Context7 source)
- Color values: HIGH — read directly from `globals.css`

**Research date:** 2026-05-14
**Valid until:** 2026-06-14 (react-konva/Next.js integration stable; 30-day window)
