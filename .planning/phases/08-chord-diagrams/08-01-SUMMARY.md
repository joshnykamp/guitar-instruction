---
phase: 08-chord-diagrams
plan: 01
subsystem: chord-diagrams
tags: [chord-library, svg, server-component, validation, tdd]
dependency_graph:
  requires: []
  provides: [chord-library, chord-diagram-component, chord-diagram-row-component, chords-schema-arm]
  affects: [lesson-validation, lesson-section-rendering]
tech_stack:
  added: []
  patterns: [static-data-module, svg-server-component, zod-discriminated-union-extension]
key_files:
  created:
    - src/lib/chord-library.ts
    - src/components/chord-diagrams/chord-diagram.tsx
    - src/components/chord-diagrams/chord-diagram-row.tsx
    - src/__tests__/chord-diagrams/chord-library.test.ts
  modified:
    - src/lib/validations/lesson.ts
    - src/__tests__/lessons/lesson-schema.test.ts
decisions:
  - "B and Bm use partial barre at fret 2 covering strings 1/5 (finger 1) with upper strings at fret 4 — beginner-friendly open voicing within fret 1-5 constraint"
  - "Gm uses simplified open voicing: strings 1/2/3 at fret 3 (fingers 4/3/2), string 4 open, string 5 fret 1 (finger 1) — avoids fret 5 positions"
  - "F uses mini-barre voicing: strings 1/2 at fret 1 (both finger 1), string 3 fret 2, string 4 fret 3 — standard beginner F"
  - "SVG coordinate system: STRING_X = [12, 23.2, 34.4, 45.6, 56.8, 68], FRET_Y = [16, 32, 48, 64, 80], finger cy = FRET_Y[fret-1] + 8"
  - "Open string markers use text O (fill=var(--foreground)), muted markers use text X (fill=var(--muted-foreground)) — not SVG circles/paths"
metrics:
  duration: 169s
  completed_date: "2026-05-18"
  tasks_completed: 2
  files_changed: 6
---

# Phase 8 Plan 01: Chord Diagrams — Data Layer and Components Summary

**One-liner:** Static 12-chord library with SVG diagram Server Components and Zod schema arm for 'chords' section type, built TDD with 32 passing tests.

## What Was Built

**Task 1: Chord Library Data Module (TDD)**

- `src/lib/chord-library.ts` — Pure static module with no imports, no directives. Exports `ChordDefinition` interface, `CHORD_LIBRARY` array (12 open chords: A, Am, B, Bm, C, D, Dm, E, Em, F, G, Gm), and `getChord(name)` lookup function returning `ChordDefinition | undefined`.
- Each chord definition specifies finger positions (string 1-6, fret 1-5, finger 1-4), open strings (ring without finger), and muted strings (do not play).
- `src/__tests__/chord-diagrams/chord-library.test.ts` — 15 unit tests covering structure validation, bounds checking (string/fret/finger ranges), no-overlap invariant (open vs muted), and name completeness.

**Task 2: SVG Components and Schema Extension**

- `src/components/chord-diagrams/chord-diagram.tsx` — Server Component. Renders a single chord as an SVG (viewBox="0 0 80 96") wrapped in `<figure aria-label="{name} chord diagram">`. SVG has `aria-hidden="true"`. Renders: 6 string lines, 5 fret lines, nut line (heavier stroke), open string O markers, muted string X markers, finger circles with finger number text. All colors use CSS variables (`--border`, `--foreground`, `--background`, `--muted-foreground`). Supports `size="sm"` (64x76) and `size="md"` (80x96).
- `src/components/chord-diagrams/chord-diagram-row.tsx` — Server Component. Maps chord names through `getChord`, filters undefined (T-08-02 mitigation), returns null if empty. Renders horizontal scroll container (`overflow-x-auto`, `scrollSnapType: "x mandatory"`) with each diagram in a snap-aligned div.
- Extended `src/lib/validations/lesson.ts` — Added `"chords"` to `sectionTypeSchema` enum (now 5 entries), added `z.literal("chords")` arm to `sectionSchema` discriminated union with `content: z.string().min(1)`.
- Extended `src/__tests__/lessons/lesson-schema.test.ts` — Added 2 test cases for chords section acceptance and rejection in existing `describe("sectionSchema")` block.

## Test Results

| Suite | Tests | Status |
|-------|-------|--------|
| chord-library.test.ts | 15 | PASS |
| lesson-schema.test.ts | 12 (was 10 + 2 new) | PASS |
| Full suite | 139 total | PASS (no regressions) |

## Deviations from Plan

None — plan executed exactly as written.

## Threat Surface Scan

T-08-01 and T-08-02 mitigations are in place:
- T-08-01: `z.literal("chords")` + `z.string().min(1)` in sectionSchema prevents empty-content chords sections.
- T-08-02: `getChord()` returns `undefined` for unknown names; `.filter(Boolean)` in `ChordDiagramRow` silently drops invalid entries.

No new threat surface beyond the plan's registered threats.

## Known Stubs

None — all components render from real data (CHORD_LIBRARY), no hardcoded placeholders.

## Self-Check

All created files present: chord-library.ts, chord-diagram.tsx, chord-diagram-row.tsx, chord-library.test.ts, 08-01-SUMMARY.md.
Commits confirmed: 5e4ec28 (Task 1), 4e42188 (Task 2).

## Self-Check: PASSED
