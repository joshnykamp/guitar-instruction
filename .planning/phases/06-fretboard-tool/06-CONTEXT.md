# Phase 6: Fretboard Tool - Context

**Gathered:** 2026-05-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 6 delivers the interactive fretboard tool: a canvas-based (react-konva) guitar neck with two modes — explore (click any position to reveal its note name) and quiz (board starts blank; user clicks a position, picks from a 12-note button grid, gets immediate green/red feedback). The tool is stateless — no database persistence. It lives as a new tab on the existing `/dashboard/practice` page alongside the chord timer.

Requirements: FRET-01, FRET-02, FRET-03, FRET-04, FRET-05. No new DB schema. react-konva must be installed (not yet in package.json).

</domain>

<decisions>
## Implementation Decisions

### Page Integration

- **D-01:** The fretboard tool lives at `/dashboard/practice` on the **existing page** — the page gets a top-level tab layout with "Chord Timer" and "Fretboard" tabs. The `Tabs` component (shadcn, already installed) wraps both tools. The Server Component `page.tsx` is the tab host.
- **D-02:** The tabbed layout is added **at the page level** (`page.tsx`), not inside a combined client wrapper. Each tab mounts its own Client Component: `ChordTimerClient` (existing) and `FretboardClient` (new). Clean separation of concerns — each tool is independent.
- **D-03:** No sidebar nav changes needed — "Practice Tools" link already points to `/dashboard/practice` and works for both tools.

### Quiz Input Method

- **D-04:** In quiz mode, clicking a fret position opens a **small popover or inline note-picker UI** (not a text input or native select). The picker is a button grid of the 12 chromatic notes: A, A#, B, C, C#, D, D#, E, F, F#, G, G#. User clicks a note name → immediate right/wrong feedback. No typing required — works on mobile.
- **D-05:** After feedback, **the note stays colored**: correct = green, wrong = red (showing the correct note name at the position, not the wrong answer). The position remains clickable — user can re-answer any position at any time.
- **D-06:** Both explore mode and quiz mode use the same click-to-interact pattern. Explore reveals the note immediately; quiz shows the picker first, then reveals with color feedback.

### Quiz Progression

- **D-07:** Quiz mode is **free-form** — no guided one-at-a-time flow. User clicks any position in any order. All 78 positions (6 strings × 13 columns including open string) are interactive throughout the session.
- **D-08:** A **"Reset Quiz" button** is visible in quiz mode. Clicking it clears all answered positions back to blank (no color, no note shown). Lets the user re-drill the same board without switching modes. The button is absent in explore mode.
- **D-09:** No score counter or tally. Feedback is purely visual (green/red coloring on the canvas). Score tracking is v2 (FRET-06, FRET-07 are out of scope for this phase).

### Note Naming & Fretboard Scope

- **D-10:** Use **sharps only** for accidental note names: A, A#, B, C, C#, D, D#, E, F, F#, G, G#. Simple data model — 12 canonical names. Quiz answer validation matches against the single sharp name.
- **D-11:** **Include open strings (fret 0)**. Standard EADGBE tuning open strings: string 1 (high E) = E4, string 2 = B3, string 3 = G3, string 4 = D3, string 5 = A2, string 6 (low E) = E2. Total positions: 6 strings × 13 columns (fret 0–12) = 78 positions.
- **D-12:** On small screens, the fretboard canvas is wrapped in a **horizontally scrollable container** (`overflow-x: auto`). The canvas renders at full width (e.g., ~800px) and scrolls rather than scaling down. This is the expected pattern for guitar tablature on mobile.

### Canvas Implementation

- **D-13:** Use **react-konva** (ROADMAP.md specifies it, CLAUDE.md recommends it). Install `react-konva` and `konva` as new dependencies. This is the only new dependency introduced in this phase.
- **D-14:** The note-picker popover (quiz mode) can be implemented as an **HTML overlay** positioned over the canvas using absolute positioning + React state tracking the clicked cell's pixel coordinates — simpler than drawing the picker inside the canvas itself. Konva's `Stage` `onClick` gives the x/y position to calculate which string/fret was clicked.
- **D-15:** The fretboard data (string × fret → note name) is a **static 2D lookup table** in a utility file (e.g., `src/lib/fretboard.ts`). Computed from standard EADGBE tuning + chromatic scale. Not stored in the database.

### Claude's Discretion

- Exact canvas dimensions (width, height, cell size, string spacing, fret spacing) — size to look good at desktop widths (~800px wide).
- Visual styling: fret markers (dots at frets 3, 5, 7, 9, 12), nut rendering (thicker left border), string thickness variation (thicker for low strings).
- How the note-picker popover is dismissed (click outside, pick a note, press Escape).
- Styling of the right/wrong feedback (exact green/red color values — use dark theme Tailwind tokens where possible, or hardcoded CSS colors for canvas elements).
- Tab label copy ("Chord Timer" / "Fretboard" vs "Chord Change Timer" / "Fretboard Explorer").
- Empty state or loading state (if any) for the fretboard tab before the canvas mounts.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project and Requirements
- `.planning/ROADMAP.md` — Phase 6 goal, success criteria, and requirement IDs (FRET-01 through FRET-05)
- `.planning/REQUIREMENTS.md` — FRET-01 through FRET-05 definitions; also FRET-06/FRET-07 marked v2 (confirm they are out of scope here)
- `.planning/PROJECT.md` — Core constraints: dark mode hard requirement, browser-only, stateless fretboard (no persistence in v1)

### Existing Foundation — Read These
- `src/app/dashboard/practice/page.tsx` — Current Server Component; renders `ChordTimerClient` directly. Phase 6 adds `Tabs` wrapper and `FretboardClient` tab.
- `src/components/chord-timer/chord-timer-client.tsx` — Existing Client Component pattern; `FretboardClient` follows the same Client Component shape (no server data needed — fully stateless).
- `src/components/lessons/mark-complete-button.tsx` — `router.refresh()` post-mutation pattern (not needed for fretboard — stateless — but illustrates the Client Component pattern in use).

### UI Components Available
- `src/components/ui/tabs.tsx` — shadcn Tabs for "Chord Timer" / "Fretboard" tab toggle at page level
- `src/components/ui/button.tsx` — "Reset Quiz" button in quiz mode
- `src/components/dashboard/empty-state.tsx` — If needed for any empty/loading state

### Stack Reference
- `CLAUDE.md` — Full stack table; react-konva (19.2.x) and konva (10.3.x) listed as the canvas solution. Confirms no CSS-in-JS — canvas styling uses direct Konva fill/stroke props.

### Prior Phase Context
- `.planning/phases/05-chord-change-timer/05-CONTEXT.md` — Established patterns: Server Component data fetch → Client Component props, `Tabs` component for mode toggle (D-02, D-09 there), dark theme token usage (`text-foreground`, `bg-card`, etc.)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/tabs.tsx` — shadcn Tabs; already dark-themed; used for Pair/Sequence toggle in Phase 5. Phase 6 uses it at the page level for Chord Timer / Fretboard tabs.
- `src/components/ui/button.tsx` — For the "Reset Quiz" button in quiz mode.
- `src/components/dashboard/empty-state.tsx` — Available if a loading/empty fallback is needed.
- `src/lib/utils.ts` — `cn()` for class merging in any wrapper HTML elements.

### Established Patterns
- **Client Component shape:** `"use client"` component receives all needed data as props from a Server Component parent. `FretboardClient` needs no props — fully stateless, all data is the static `fretboard.ts` lookup table imported directly.
- **Dark theme on HTML elements:** Use `text-foreground`, `text-muted-foreground`, `bg-card`, `border-border` Tailwind tokens. Canvas elements (Konva `Rect`, `Text`, `Line`) use hardcoded CSS color values — no Tailwind utilities inside Konva primitives.
- **Server Component → Client Component:** `page.tsx` (Server Component) fetches chord timer scores server-side, then renders both the `ChordTimerClient` and `FretboardClient`. The fretboard client receives no props from the server — it self-contains its static data.
- **Zod schemas in `src/lib/validations/`:** Not needed for this phase — no Server Actions, no mutations.

### Integration Points
- `src/app/dashboard/practice/page.tsx` — ADD `Tabs` wrapper around existing `ChordTimerClient`; ADD `FretboardClient` as second tab content. This is the only modification to existing files.
- `src/components/fretboard/fretboard-client.tsx` — NEW Client Component (`"use client"`); contains all fretboard state: current mode (explore/quiz), per-position answer state (unanswered/correct/wrong + user's answer), picker open state + target position.
- `src/lib/fretboard.ts` — NEW static 2D lookup table: `FRETBOARD_NOTES[string][fret]` → note name (sharps). 6 strings × 13 frets (0–12) = 78 entries. Standard EADGBE tuning.
- `src/components/fretboard/note-picker.tsx` — NEW small popover component (HTML, not canvas); absolute-positioned over the `Stage`; shows 12 note buttons (A through G#); closes on selection or click-outside.

</code_context>

<specifics>
## Specific Ideas

- The fretboard lookup table uses standard EADGBE tuning, chromatic scale ascending: string 6 (low E) fret 0 = E, fret 1 = F, fret 2 = F#, fret 3 = G, fret 4 = G#, fret 5 = A, fret 6 = A#, fret 7 = B, fret 8 = C, fret 9 = C#, fret 10 = D, fret 11 = D#, fret 12 = E.
- The note-picker button grid shows all 12 notes (A, A#, B, C, C#, D, D#, E, F, F#, G, G#). 3 columns × 4 rows is a natural layout.
- In explore mode: click a position → immediately show the note name in/on that cell. In quiz mode: click a position → show the picker overlay; on selection → compare to correct note; color the cell green (correct) or red (wrong, show correct note).
- The quiz "Reset Quiz" button resets all `answerState` entries to `unanswered` — the canvas re-renders blank. No navigation or mode switch required.
- Konva `Stage` `onClick` returns pixel coordinates; divide by cell dimensions to get `(stringIndex, fretIndex)` — use those as keys into `FRETBOARD_NOTES`.

</specifics>

<deferred>
## Deferred Ideas

- **Score tracking / heat map** (FRET-06, FRET-07) — v2 requirements; explicitly out of scope for Phase 6. Requires DB schema additions and persistence.
- **Sharps/flats toggle** — User chose sharps-only for v1. A toggle that shows both (e.g., "A#/Bb") could be a v2 UX improvement.
- **String filter / position filter** — Ability to quiz only specific strings or fret ranges (e.g., "quiz me on frets 5–9 only"). Out of scope for v1.

</deferred>

---

*Phase: 6-Fretboard Tool*
*Context gathered: 2026-05-14*
