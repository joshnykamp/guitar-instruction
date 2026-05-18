# Phase 8: Chord Diagrams - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-17
**Phase:** 8-Chord-Diagrams
**Areas discussed:** How chords attach to lessons, Diagram rendering approach, Chord library scope, Where diagrams appear in the lesson

---

## How chords attach to lessons

| Option | Description | Selected |
|--------|-------------|----------|
| New section type 'chords' | Adds type='chords' to lessonSection. Content field stores chord names as JSON. Reuses existing section patterns. Zero new tables. | ✓ |
| Separate lessonChord table | New dedicated table with lessonId, chordName, position. Cleaner model but more work. | |

**User's choice:** New section type 'chords' (Recommended)
**Notes:** None beyond selection.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Exactly one chords section per lesson | Simpler — builder disables 'Add Chords' after first use. Matches handout model. | ✓ |
| Multiple chords sections allowed | Teacher could group chords by week/level in the same lesson. Adds complexity. | |

**User's choice:** Exactly one chords section per lesson
**Notes:** None beyond selection.

---

## Diagram rendering approach

| Option | Description | Selected |
|--------|-------------|----------|
| SVG in React JSX | Pure SVG — ~15-20 elements per chord, readable, CSS-themeable, no extra deps. | ✓ |
| react-konva canvas | Already installed for Fretboard. Works but overkill for static diagram grids. | |

**User's choice:** SVG in React JSX (Recommended)
**Notes:** None beyond selection.

---

| Option | Description | Selected |
|--------|-------------|----------|
| 5 frets | Standard chord diagram convention matching teacher's handout. | ✓ |
| 4 frets | More compact but non-standard — cuts off some chord shapes. | |

**User's choice:** 5 frets (Recommended)
**Notes:** None beyond selection.

---

## Chord library scope

| Option | Description | Selected |
|--------|-------------|----------|
| Open chords only — major + minor | A, Am, B, Bm, C, D, Dm, E, Em, F, G, Gm (~12 chords). Standard beginner set matching teacher's handout. | ✓ |
| Open chords + 7ths + sus | Adds A7, D7, E7, G7, Dsus2, Asus4, etc. (~20-25 chords). | |
| All common chords incl. barre | Adds F barre, Bm barre, Cadd9, power chords, etc. (~40+ chords). | |

**User's choice:** Open chords only — major + minor (Recommended)
**Notes:** None beyond selection.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Scrollable grid of chord cards with click-to-toggle | Show all ~12 chords as small preview cards. Click to select/deselect. Visual and fast. | ✓ |
| Search/filter + add button | Text input to filter, then click Add. Overkill for 12 chords. | |

**User's choice:** Scrollable grid with click-to-toggle (Recommended)
**Notes:** None beyond selection.

---

## Where diagrams appear in the lesson

| Option | Description | Selected |
|--------|-------------|----------|
| Chords tab (new tab alongside Notes/Video/Tab/Goals) | Adds a 'Chords' tab in the tabbed layout. Only appears if teacher added chords. | |
| Always visible above tabs | Chord diagrams shown at top of lesson page, above tabbed content. Always visible regardless of active tab. | ✓ |
| Inline in Notes tab | Chords render inside the Notes tab. Mixes chord grid with lesson text. | |

**User's choice:** Always visible above tabs
**Notes:** Prefers chords always in view so student can reference them while on any tab.

---

| Option | Description | Selected |
|--------|-------------|----------|
| 2 diagrams visible on mobile | 2 full diagrams visible, scroll for more. Larger, easier to read finger numbers. | |
| 3 diagrams visible on mobile | 3 smaller diagrams visible, scroll for more. More compact. | ✓ |

**User's choice:** 3 diagrams visible, scroll for more
**Notes:** None beyond selection.

---

## Claude's Discretion

- SVG diagram visual styling (stroke colors, fill colors, font size) — match dark theme CSS variables
- Exact diagram width/height and inter-diagram spacing
- Chord name label position (above or below diagram)
- Empty state text when no chords are attached to a lesson

## Deferred Ideas

- Barre chords (Bm barre, F barre) — open chords only for v1
- 7th chords and sus chords — future enhancement
- Teacher-defined custom chord shapes — future phase
- Chord diagrams in the Chord Change Timer UI — separate feature
- Print/export chord sheet — future phase
