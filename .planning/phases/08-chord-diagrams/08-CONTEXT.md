# Phase 8: Chord Diagrams - Context

**Gathered:** 2026-05-17
**Status:** Ready for planning

<domain>
## Phase Boundary

A teacher can attach a set of chord shapes from a built-in library to any lesson. Both teacher and student see the selected chords rendered as standard fretboard grid diagrams (finger numbers in circles, O for open strings, X for muted strings) displayed above the lesson's tabbed section content. Students can reference the chord sheet while reading notes or watching video without switching tabs.

</domain>

<decisions>
## Implementation Decisions

### Schema / Data Model
- **D-01:** Chord shapes are stored as a new section type `'chords'` in the existing `lessonSection` table — no new table. The `content` field stores the selected chord names as a JSON array (e.g., `'["D","A","G"]'`). Reuses existing section ordering, builder patterns, and save/load logic.
- **D-02:** Exactly one `'chords'` section per lesson. The builder disables the "Add Chords" button after the first chords section is added.

### Diagram Rendering
- **D-03:** Chord diagrams rendered as SVG in React JSX — not canvas/Konva. A chord diagram is ~15–20 SVG elements (lines for strings/frets, circles for finger positions, text for numbers). SVG is readable, themeable with CSS variables, and has zero extra dependencies.
- **D-04:** Each diagram shows 6 strings × 5 frets — standard chord diagram convention matching the teacher's handout format.

### Chord Library
- **D-05:** Built-in library covers open chords only (major + minor): A, Am, B, Bm, C, D, Dm, E, Em, F, G, Gm — approximately 12 chords. This is the standard beginner set and matches the handout in the photo reference.
- **D-06:** Teacher picks chords from a scrollable grid of chord cards (name + small diagram preview). Click toggles selection on/off. All ~12 chords visible at once — no search needed at this scale.

### Placement in Lesson View
- **D-07:** Chord diagrams appear **above the tabs** in the lesson detail view (both teacher and student). The diagram block only renders if the lesson has a `'chords'` section. Students can see the chord sheet while on any tab (Notes, Video, Tab, Goals).
- **D-08:** On mobile, 3 diagrams are visible at once; overflow scrolls horizontally.

### Claude's Discretion
- Visual styling of the SVG diagram: stroke colors, circle fill, font size for finger numbers — should match dark theme using CSS variables (`--foreground`, `--muted-foreground`, `--border`)
- Exact sizing of diagrams (width/height) and spacing between them in the grid
- Whether the chord name label appears above or below the diagram
- Empty state text when no chords have been added to a lesson

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Lesson System (integration targets)
- `src/lib/db/schema.ts` — `lessonSection` table definition; `type` field currently accepts `'notes'|'youtube'|'tab'|'goals'`; adding `'chords'` here
- `src/app/dashboard/lessons/[id]/page.tsx` — Lesson detail page (teacher + student views); chord block inserts above the `<Tabs>` component at line ~151 (student) and ~325 (teacher)
- `src/components/lessons/lesson-builder.tsx` — Lesson creation/edit form; chord picker added as a new section type button
- `src/app/dashboard/lessons/actions.ts` — Server Actions for create/update lesson; must accept `'chords'` section type

### Project Constraints
- `CLAUDE.md` — Dark mode hard requirement; tech stack (Next.js, Tailwind, shadcn/ui, Drizzle+Neon)

No external specs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/card.tsx` — Card component for chord picker UI in the builder
- `src/components/ui/button.tsx` — shadcn Button for toggle selection state in chord picker
- `src/components/ui/badge.tsx` — Already used in lesson detail for section type labels; may suit chord name labels
- `src/components/ui/separator.tsx` — Used between sections in lesson detail; can separate chord block from tabs

### Established Patterns
- `lessonSection` sections use `type` as a discriminator; all section rendering paths filter by `type` — adding `'chords'` follows the same pattern
- `TAB_ORDER` in `lessons/[id]/page.tsx` filters tabs to only present types — chords section is NOT added to `TAB_ORDER` (it renders above tabs, not as a tab)
- Client components use `"use client"` + local state; chord picker in builder should be a client sub-component
- Lesson builder stores section drafts in `useState` as `SectionDraft[]`; chord draft can fit the same shape with `content` = JSON string of selected chord names

### Integration Points
- `src/app/dashboard/lessons/[id]/page.tsx` — Insert `<ChordDiagramRow chords={...} />` above `<Tabs>` in both student and teacher view branches
- `src/components/lessons/lesson-builder.tsx` — Add "Add Chords" button to the section type radio group; render `<ChordPicker />` client component for the chords draft
- New components needed:
  - `src/components/chord-diagrams/chord-diagram.tsx` — Single SVG chord diagram (name, 6×5 grid, finger dots, open/muted markers)
  - `src/components/chord-diagrams/chord-diagram-row.tsx` — Horizontal scrollable row of diagrams (above-tabs display)
  - `src/components/chord-diagrams/chord-picker.tsx` — Grid of all library chords with toggle selection (builder use)
  - `src/lib/chord-library.ts` — Static data: chord definitions (name, finger positions, open/muted strings)

</code_context>

<specifics>
## Specific Ideas

- **Photo reference:** Teacher's handout shows standard 6-string chord diagrams with finger numbers in circles, O above open strings, and X above muted strings. The grid is 5 frets deep with vertical string lines and horizontal fret lines. This is the exact format to replicate.
- **Chord library data shape** (per chord): `{ name: string, fingers: Array<{ string: 1-6, fret: 1-5, finger: 1-4 }>, openStrings: number[], mutedStrings: number[] }` — where string 1 = high E, string 6 = low E.

</specifics>

<deferred>
## Deferred Ideas

- Barre chord support (Bm barre, F barre) — deferred; open chords only for v1
- 7th chords (A7, D7, E7, G7), sus chords — deferred to future enhancement
- Teacher-defined custom chord shapes — deferred; library-only for v1
- Chord diagrams in the Chord Change Timer (showing the chord while the timer runs) — separate feature, different phase
- Print/export chord sheet — future phase

</deferred>

---

*Phase: 8-Chord-Diagrams*
*Context gathered: 2026-05-17*
