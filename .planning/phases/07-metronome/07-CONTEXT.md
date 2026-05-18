# Phase 7: Metronome - Context

**Gathered:** 2026-05-18
**Status:** Ready for planning

<domain>
## Phase Boundary

An interactive metronome added to the practice page as a third tab alongside Chord Timer and Fretboard. All logged-in users can set a BPM, start/stop the metronome, and get both audio and visual beat feedback. Client-side only — no server persistence.

</domain>

<decisions>
## Implementation Decisions

### Sound Source
- **D-01:** Use the Web Audio API (AudioContext oscillator) to generate click sounds programmatically. Zero dependencies, zero latency, works offline. No audio file assets needed.

### BPM Controls
- **D-02:** BPM control uses a range slider + numeric input together. Slider for quick scrubbing, input for precision.
- **D-03:** BPM range: 40–240. Default BPM on load: 80.

### Beat Subdivisions
- **D-04:** Quarter notes only in v1. No subdivision selector.

### Visual Feedback
- **D-05:** Both a flashing beat indicator (circle/dot that pulses on each beat) AND a beat counter showing position in the measure.
- **D-06:** Time signature is user-selectable: 3/4, 4/4, and 6/8. Beat counter cycles accordingly (1-2-3 for 3/4, 1-2-3-4 for 4/4, 1-2-3-4-5-6 for 6/8).

### Claude's Discretion
- Visual design of the flash indicator (color, size, animation style) — should match dark theme and feel consistent with the Fretboard and Chord Timer tabs
- Start/stop button placement and labeling
- Whether BPM persists in local state between tab switches within a session

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Existing Practice Tools (integration targets)
- `src/app/dashboard/practice/page.tsx` — Practice page with Tabs (Chord Timer + Fretboard); metronome adds a third tab here
- `src/components/fretboard/fretboard-client.tsx` — Pattern for a client component that lives inside a tab
- `src/components/chord-timer/chord-timer-client.tsx` — Pattern for a stateful practice tool client component

### Project Constraints
- `CLAUDE.md` — Dark mode hard requirement; tech stack constraints (Next.js, Tailwind, shadcn/ui)

No external specs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/button.tsx` — shadcn Button for start/stop and time signature controls
- `src/components/ui/slider.tsx` — shadcn Slider for BPM range input (if it exists — check before assuming)
- `src/components/ui/tabs.tsx` — Already used on the practice page; metronome slots in as a new TabsTrigger + TabsContent

### Established Patterns
- Client components use `"use client"` directive and `useState`/`useRef` for local state — no server persistence needed
- Dynamic import with `ssr: false` used for Konva (canvas) components; Web Audio API also requires `window` — same pattern may apply
- `src/lib/canvas-empty.js` shim pattern for browser-only APIs in Next.js

### Integration Points
- `src/app/dashboard/practice/page.tsx` — Add `<TabsTrigger value="metronome">Metronome</TabsTrigger>` and `<TabsContent value="metronome"><MetronomeClient /></TabsContent>`
- New component: `src/components/metronome/metronome-client.tsx`

</code_context>

<specifics>
## Specific Ideas

No specific references — open to standard approaches for Web Audio metronome implementation.

</specifics>

<deferred>
## Deferred Ideas

- Tap tempo — came up as an option, deferred to a future enhancement
- Subdivision selector (8th notes, triplets, 16th notes) — deferred to future phase
- Sound selector (multiple click sounds) — deferred to future phase

</deferred>

---

*Phase: 7-Metronome*
*Context gathered: 2026-05-18*
