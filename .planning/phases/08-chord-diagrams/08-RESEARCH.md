# Phase 8: Chord Diagrams - Research

**Researched:** 2026-05-18
**Domain:** Lesson section extension, SVG chord diagram rendering, static chord library
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Chord shapes stored as new section type `'chords'` in existing `lessonSection` table — no new table. `content` field stores selected chord names as a JSON array string (e.g., `'["D","A","G"]'`).
- **D-02:** Exactly one `'chords'` section per lesson. Builder disables "Add Chords" button after the first chords section is added.
- **D-03:** Chord diagrams rendered as SVG in React JSX — not canvas/Konva.
- **D-04:** Each diagram shows 6 strings × 5 frets — standard chord diagram convention.
- **D-05:** Built-in library covers open chords only (major + minor): A, Am, B, Bm, C, D, Dm, E, Em, F, G, Gm — approximately 12 chords.
- **D-06:** Teacher picks chords from a scrollable grid of chord cards (name + small diagram preview). Click toggles selection on/off. All ~12 chords visible at once — no search.
- **D-07:** Chord diagrams appear **above the tabs** in the lesson detail view. Diagram block only renders if the lesson has a `'chords'` section.
- **D-08:** On mobile, 3 diagrams visible at once; overflow scrolls horizontally.

### Claude's Discretion
- Visual styling of SVG diagram: stroke colors, circle fill, font size for finger numbers — match dark theme using CSS variables (`--foreground`, `--muted-foreground`, `--border`)
- Exact sizing of diagrams (width/height) and spacing between them in the grid
- Whether the chord name label appears above or below the diagram
- Empty state text when no chords have been added to a lesson

### Deferred Ideas (OUT OF SCOPE)
- Barre chord support (Bm barre, F barre)
- 7th chords (A7, D7, E7, G7), sus chords
- Teacher-defined custom chord shapes
- Chord diagrams in the Chord Change Timer
- Print/export chord sheet
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CHORD-DIAG-01 | Teacher can open a chord picker while editing a lesson and select one or more named chord shapes from a standard library | `ChordPicker` client component added to `LessonBuilder`; `SectionType` union extended with `'chords'`; section type picker gains a "Chord Diagrams" button |
| CHORD-DIAG-02 | Selected chords saved with the lesson and displayed as rendered fretboard grid diagrams showing finger numbers, open strings (O), and muted strings (X) | `sectionSchema` discriminated union + `createLessonSchema` / `updateLessonAction` updated; `ChordDiagram` SVG component renders from `ChordDefinition`; `ChordDiagramRow` renders above `<Tabs>` in lesson detail |
| CHORD-DIAG-03 | Chord diagrams render correctly on mobile without overflow | `overflow-x: auto; scroll-snap-type: x mandatory` on the diagram row container |
| CHORD-DIAG-04 | Teacher can remove individual chord diagrams from a lesson | In the builder's chord picker, clicking a selected chord card deselects it; entire chords section removed via existing X button pattern |
</phase_requirements>

---

## Summary

Phase 8 is an **extension of the existing lesson system** — not a new feature surface. Every pattern needed already exists in the codebase: discriminated union section types, `SectionDraft` state in the builder, Server Actions that accept and persist sections, and a lesson detail page that filters and renders sections by type. The work is localized to four touch points: `validations/lesson.ts`, `lesson-builder.tsx`, `actions.ts` (no schema change needed, type is already `text`), and `lessons/[id]/page.tsx`.

The new components are pure React/SVG with no new npm dependencies. The chord library is a new static data module (`src/lib/chord-library.ts`) parallel to the existing `src/lib/chords.ts` and `src/lib/fretboard.ts` modules — same file shape, no imports, pure export. SVG coordinate geometry for the 6×5 grid is fully defined in the UI-SPEC (exact pixel positions for strings, frets, nut, finger circles, O/X markers).

The UI-SPEC is approved and provides exact SVG layout coordinates, component prop interfaces, Tailwind class names, and copy — the planner can reference it directly rather than making visual decisions.

**Primary recommendation:** Implement in two waves: Wave 1 builds the static data layer and SVG rendering components with unit tests, Wave 2 wires the builder integration and lesson detail display.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Chord library data (finger positions) | Static data module (server/client) | — | Pure data, no side effects — same as `fretboard.ts` and `chords.ts` |
| SVG chord diagram rendering | React Server Component | — | Pure render from props, no interactivity; Server Component avoids client bundle |
| Chord picker (toggle selection) | React Client Component | — | Requires `useState` for selection tracking |
| Chord section persistence | API / Backend (Server Action) | — | `createLessonAction` / `updateLessonAction` already handle sections — just extend validation |
| Lesson detail chord display | Frontend Server (SSR) | — | `lessons/[id]/page.tsx` is a Server Component; inserts `ChordDiagramRow` above tabs |
| Schema/validation update | API / Backend | — | `sectionSchema` discriminated union in `validations/lesson.ts` |

---

## Standard Stack

### Core (all already installed — no new packages)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React (SVG JSX) | 19.2.4 | Chord diagram rendering | SVG is native to React JSX — no extra library needed for 15-20 elements per diagram |
| Zod | 4.4.3 | Section schema validation | Already used for all section types; `'chords'` arm added to discriminated union |
| Tailwind CSS | 4.3.x | Utility styling | Already in use; dark mode via CSS variables |
| shadcn/ui | current | Card, Button, Badge, Separator, Label | All five components already installed; no new installs |
| lucide-react | 1.14.0 | `Music` icon for chord section type button | Already installed; `Music` icon already imported in `dashboard/page.tsx` |

### No New Dependencies

[VERIFIED: package.json] The phase introduces zero new npm packages. SVG is rendered in React JSX. All required shadcn components (Card, Button, Badge, Separator, Label) are confirmed present in `src/components/ui/`.

---

## Architecture Patterns

### System Architecture Diagram

```
Teacher (lesson builder)
  └─ LessonBuilder (Client Component)
       ├─ SectionType union: 'notes'|'youtube'|'tab'|'goals'|'chords'  [extend]
       ├─ SectionDraft[]: chords draft has content = JSON.stringify(names)
       └─ ChordPicker (Client Component)          [new]
            ├─ ALL_CHORDS from chord-library.ts    [new]
            ├─ Renders ChordDiagram per chord (size="sm")
            └─ selected: string[] → onChange callback

            ↓ handleSave()

createLessonAction / updateLessonAction (Server Action)  [extend validation]
  └─ createLessonSchema → sectionSchema discriminatedUnion
       └─ add arm: z.object({ type: z.literal('chords'), content: z.string() })
            └─ DB: lessonSection.type='chords', content='["D","A","G"]'

Lesson Detail Page (Server Component)
  └─ lessons/[id]/page.tsx (student + teacher branches)  [extend]
       ├─ chordsSection = sections.find(s => s.type === 'chords')
       ├─ IF chordsSection:
       │    └─ <ChordDiagramRow chordNames={JSON.parse(chordsSection.content)} />  [new]
       │         └─ ChordDiagram per name (size="md", from chord-library.ts)       [new]
       └─ TAB_ORDER unchanged (does NOT include 'chords')
```

### Recommended Project Structure

```
src/
├── lib/
│   └── chord-library.ts        # new — ChordDefinition type, CHORD_LIBRARY array, getChord()
├── components/
│   └── chord-diagrams/
│       ├── chord-diagram.tsx       # new — single SVG diagram (Server Component)
│       ├── chord-diagram-row.tsx   # new — horizontal scroll row (Server Component)
│       └── chord-picker.tsx        # new — toggle grid (Client Component)
├── lib/validations/
│   └── lesson.ts               # extend — add 'chords' arm to sectionSchema
├── components/lessons/
│   └── lesson-builder.tsx      # extend — add SectionType 'chords', ChordPicker render
└── app/dashboard/lessons/
    └── [id]/page.tsx           # extend — insert ChordDiagramRow above <Tabs>
```

### Pattern 1: Extending the SectionType Discriminated Union

**What:** Adding `'chords'` as a new arm in `sectionSchema` in `validations/lesson.ts`. This is the only file that currently enforces type constraints at the schema level.

**When to use:** Any time a new section type is added to the lesson system.

**Current state (VERIFIED: src/lib/validations/lesson.ts line 18-41):**

```typescript
// Source: src/lib/validations/lesson.ts (verified)
export const sectionTypeSchema = z.enum(["notes", "youtube", "tab", "goals"]);

export const sectionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("notes"), content: z.string().min(1) }),
  z.object({ type: z.literal("youtube"), content: z.string().min(1) }),
  z.object({ type: z.literal("tab"), content: z.string().optional(), ... }),
  z.object({ type: z.literal("goals"), content: z.string().min(1) }),
]);
```

**After extension:**

```typescript
// Source: extension pattern (ASSUMED — follows existing arm shapes)
export const sectionTypeSchema = z.enum(["notes", "youtube", "tab", "goals", "chords"]);

export const sectionSchema = z.discriminatedUnion("type", [
  // ... existing arms ...
  z.object({
    type: z.literal("chords"),
    content: z.string().min(1),  // JSON array string: '["D","A","G"]'
  }),
]);
```

**Key constraint:** `sectionTypeSchema` (`z.enum`) must also be extended — it is a separate export from `sectionSchema`. Both must include `'chords'` for consistency, though the Server Action validation path only uses `sectionSchema`.

### Pattern 2: SectionDraft Extension in lesson-builder.tsx

**What:** Adding `'chords'` to the `SectionType` union and rendering `<ChordPicker>` inside the section card's `CardContent` when `section.type === "chords"`.

**Current state (VERIFIED: src/components/lessons/lesson-builder.tsx line 38-56):**

```typescript
// Source: lesson-builder.tsx (verified)
type SectionType = "notes" | "youtube" | "tab" | "goals";

const SECTION_TYPE_LABELS: Record<SectionType, string> = {
  notes: "Notes",
  youtube: "YouTube Video",
  tab: "Tab",
  goals: "Practice Goals",
};
```

**After extension:**

```typescript
// Source: extension pattern (ASSUMED — follows existing pattern)
type SectionType = "notes" | "youtube" | "tab" | "goals" | "chords";

const SECTION_TYPE_LABELS: Record<SectionType, string> = {
  notes: "Notes",
  youtube: "YouTube Video",
  tab: "Tab",
  goals: "Practice Goals",
  chords: "Chord Diagrams",
};
```

**handleSave() must also be extended** to map the `'chords'` draft to `{ type: "chords", content: section.content }`. The `'chords'` section content is `JSON.stringify(selectedChordNames)` — stored in `SectionDraft.content` as a string.

**Disable logic:** The "Chord Diagrams" type picker button must be disabled when `sections.some(s => s.type === "chords")` is true (D-02).

### Pattern 3: TAB_ORDER Exclusion in lesson detail page

**What:** `TAB_ORDER` in `lessons/[id]/page.tsx` controls which section types appear as tabs. `'chords'` must NOT be added to it — chord diagrams render above the tabs, not as a tab.

**Current state (VERIFIED: src/app/dashboard/lessons/[id]/page.tsx line 32-33):**

```typescript
// Source: lessons/[id]/page.tsx (verified)
const TAB_ORDER = ["notes", "youtube", "tab", "goals"] as const;
```

`TAB_ORDER` is unchanged. The chord section is found separately:

```typescript
// Source: insertion pattern (ASSUMED — follows existing section query pattern)
const chordsSection = sections.find((s) => s.type === "chords");
```

### Pattern 4: ChordDiagramRow Insertion in lesson detail

**What:** Insert `<ChordDiagramRow>` above `<Tabs>` in both the student and teacher view branches of `lessons/[id]/page.tsx`. The UI-SPEC specifies `<Separator />` both above and below the row.

**Key detail:** The teacher view currently renders sections differently from the student view. The student view uses the `presentTypes` / `TAB_ORDER` filter pattern. The teacher view renders `sections.map(s => <LessonSectionCard .../>)`. Both branches need the `ChordDiagramRow` insertion, but in the teacher view the existing `LessonSectionCard` with `type="chords"` will need a no-op render (or a chord display card). See Pitfall 2 below.

### Pattern 5: Static Chord Library Module

**What:** `src/lib/chord-library.ts` is a pure data module — same pattern as `src/lib/fretboard.ts` and `src/lib/chords.ts`. No imports, no `"use client"` / `"use server"` directives, pure TypeScript exports.

**Data shape (VERIFIED: CONTEXT.md `<specifics>`):**

```typescript
// Source: CONTEXT.md + UI-SPEC (verified)
export interface ChordDefinition {
  name: string
  fingers: Array<{ string: number; fret: number; finger: number }>
  openStrings: number[]   // string numbers where string rings open (no finger)
  mutedStrings: number[]  // string numbers that are muted (X above nut)
}
// string 1 = high E, string 6 = low E
```

The 12 chords in the library (D-05): A, Am, B, Bm, C, D, Dm, E, Em, F, G, Gm. The actual finger position data for each chord is **open chord fingerings from standard guitar chord convention** — these are well-established positions (e.g., G major: fingers at string 6 fret 3, string 5 fret 2, string 1 fret 3). The planner should task implementing these values; they are stable reference data.

### Pattern 6: SVG Chord Diagram Coordinate System

**What:** The SVG uses a fixed `viewBox="0 0 80 96"` with exact pixel positions from the UI-SPEC.

**Layout (VERIFIED: UI-SPEC layout notes section):**

```
viewBox: 0 0 80 96
Nut line: y=16, stroke-width=2.5, stroke=var(--foreground)
String x positions: 12, 23.2, 34.4, 45.6, 56.8, 68  (6 strings, ~11.2px apart, across 12–68)
Fret y positions: y=16 (nut), y=32, y=48, y=64, y=80  (5 lines = 4 fret spaces, 16px each)
Finger circle radius: 7px
O/X markers: y=5 (above nut, 11px headroom)
Finger number text: dominant-baseline="central", text-anchor="middle", 10px 600-weight
SVG aria-hidden="true" (label on outer <figure>)
<figure aria-label="{chord.name} chord diagram">
<figcaption>{chord.name}</figcaption>  (12px, weight 600)
```

**Sizes:**
- `size="md"` (display row): `width=80 height=96`
- `size="sm"` (chord picker): `width=64 height=76` (scale factor ~0.8)

### Anti-Patterns to Avoid

- **Adding `'chords'` to `TAB_ORDER`:** This would create a "Chords" tab in the lesson tabs instead of rendering above them. The entire design intent is that chord diagrams are always visible while the student navigates other tabs.
- **Storing chord names as a comma-separated string:** Use `JSON.stringify(string[])` for the content field. `JSON.parse` is reliable; string splitting on chord names that may contain special characters is fragile.
- **Rendering `<ChordPicker>` as a Server Component:** It uses `useState` for selection toggle — it must be `"use client"`.
- **Rendering `<ChordDiagram>` as a Client Component:** It is pure SVG from props with no interactivity — it should be a Server Component to avoid adding it to the client bundle.
- **Exporting Zod schemas from a `"use server"` file:** [VERIFIED: memory/feedback_use_server_exports.md] Zod schemas exported from `"use server"` files break the client `zodResolver`. The `sectionSchema` lives in `src/lib/validations/lesson.ts` — a plain shared file with no `"use server"` directive. This must remain unchanged.
- **Using `sectionTypeSchema` in the Server Action rather than `sectionSchema`:** The Server Action validates with `createLessonSchema` which uses `sectionSchema` (the discriminated union). `sectionTypeSchema` is a separate simpler enum used only for type checking. Don't conflate them.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| SVG path for guitar fret grid | Custom path math | Direct `<line>` elements with computed x/y from constants | Straight lines need only start/end coordinates; `<path>` adds complexity for zero benefit |
| Toggle state in ChordPicker | Custom event system | `useState` with toggle function | Standard React pattern; chord picker is a client component |
| Chord name validation on save | Custom allow-list check | Zod `.string()` on `content` field + `getChord(name)` lookup at render time | Server Action just validates the JSON string is non-empty; chord name validity is enforced by the static library at render time |
| Mobile horizontal scroll | Custom scroll logic | `overflow-x: auto` + `scroll-snap-type: x mandatory` on container | Native CSS handles this correctly; all modern browsers support it |

---

## Common Pitfalls

### Pitfall 1: handleSave() doesn't map 'chords' section type
**What goes wrong:** The `handleSave()` function in `lesson-builder.tsx` (lines 147-160) currently maps each section type explicitly with `if (s.type === "notes")`, etc. If `'chords'` is not added as a case, the chords draft will be silently omitted from the save payload, or the TypeScript exhaustiveness check will fail.

**Why it happens:** The existing mapping uses explicit type branches rather than a generic fallthrough.

**How to avoid:** Add a `'chords'` branch that returns `{ type: "chords", content: s.content }`. The content is already a JSON string stored in `SectionDraft.content`.

**Warning signs:** Saved lesson has no chords section; TypeScript reports unreachable code; `createLessonSchema` validation fails because the section type is not recognized.

### Pitfall 2: Teacher view renders LessonSectionCard for 'chords' type — TypeScript type error
**What goes wrong:** The teacher detail view in `lessons/[id]/page.tsx` (line 326-338) calls `<LessonSectionCard type={s.type as "notes" | "youtube" | "tab" | "goals"} .../>` for every section. After adding a chords section, the `as` cast will silently pass `"chords"` to a component that doesn't handle it — rendering nothing for the chord card in the teacher view, or causing a TypeScript error if the type is tightened.

**Why it happens:** The teacher view renders all sections via `sections.map(s => <LessonSectionCard .../>)` without filtering out `'chords'`. The student view uses `TAB_ORDER` filtering which naturally excludes `'chords'`.

**How to avoid:** In the teacher detail view, filter out the chords section before the `sections.map()` call:

```typescript
// Source: insertion pattern (ASSUMED)
const displaySections = sections.filter(s => s.type !== "chords");
// ...
{displaySections.map((s) => <LessonSectionCard ... />)}
```

The chord content is already shown above tabs via `ChordDiagramRow`. The teacher does not need a second rendering of the chord section inside the main section list.

### Pitfall 3: JSON.parse failure on empty or null chords content
**What goes wrong:** If a chords section is saved with `content = null` (the DB column allows null) or an empty string, `JSON.parse(chordsSection.content)` in `lesson detail page.tsx` will throw.

**Why it happens:** `lessonSection.content` is `text("content")` with no `.notNull()` constraint in the schema. Existing section types (tab) can have null content.

**How to avoid:** The `sectionSchema` arm for `'chords'` uses `.string().min(1)` — this ensures a valid JSON string is always required. Additionally, defensively guard the parse:

```typescript
// Source: defensive pattern (ASSUMED)
const chordNames = chordsSection?.content
  ? (JSON.parse(chordsSection.content) as string[])
  : [];
```

### Pitfall 4: Chord picker re-renders parent on every keystroke if state is lifted too high
**What goes wrong:** If `selectedChordNames` is stored in the `LessonBuilder` parent via `updateSection()` on every click, and the parent has many sections, unnecessary re-renders occur.

**Why it happens:** `ChordPicker` uses `onChange` callback to propagate selection changes up, which triggers `setSections()` in the parent.

**How to avoid:** This is acceptable for this feature — chord selection changes are click events (not keystroke events), and the builder already has similar patterns (YouTube URL onChange). The existing `updateSection` pattern handles it correctly.

### Pitfall 5: Duplicate chords section enforcement only on client
**What goes wrong:** D-02 requires exactly one chords section per lesson. If the disable-button check only exists in the client UI, a duplicate chords section could be submitted via direct API call or if the client state is stale.

**Why it happens:** The builder disables the button, but the Server Action doesn't enforce uniqueness.

**How to avoid:** For v1, client-side enforcement (disabling the button) is sufficient — the Server Action receives the full sections array and the discriminated union will accept multiple chords arms. The planner should note this as an acceptable v1 trade-off consistent with how other section-level constraints are handled (no server-side enforcement of section count limits for other types either).

---

## Code Examples

### Chord Library Module Pattern

```typescript
// Source: src/lib/fretboard.ts pattern (verified — same shape to follow)
// src/lib/chord-library.ts — no "use client" / "use server"

export interface ChordDefinition {
  name: string
  fingers: Array<{ string: number; fret: number; finger: number }>
  openStrings: number[]
  mutedStrings: number[]
}

export const CHORD_LIBRARY: ChordDefinition[] = [
  {
    name: "A",
    fingers: [
      { string: 2, fret: 2, finger: 1 },
      { string: 3, fret: 2, finger: 2 },
      { string: 4, fret: 2, finger: 3 },
    ],
    openStrings: [1, 5],
    mutedStrings: [6],
  },
  // ... 11 more chords
]

export function getChord(name: string): ChordDefinition | undefined {
  return CHORD_LIBRARY.find((c) => c.name === name)
}
```

### SVG String X Positions Calculation

```typescript
// Source: UI-SPEC layout notes (verified)
// 6 strings across x=12 to x=68, evenly spaced
const STRING_X = [12, 23.2, 34.4, 45.6, 56.8, 68] // string 1 (high E) to string 6 (low E)
const FRET_Y = [16, 32, 48, 64, 80]                 // nut + 4 fret lines
```

### Chord Diagram Component Structure

```typescript
// Source: UI-SPEC component inventory (verified)
// src/components/chord-diagrams/chord-diagram.tsx — Server Component

interface ChordDiagramProps {
  chord: ChordDefinition
  size?: "sm" | "md"  // sm=64×76 (picker), md=80×96 (display). Default: "md"
}

// <figure aria-label="{chord.name} chord diagram">
//   <svg viewBox="0 0 80 96" aria-hidden="true" width={width} height={height}>
//     {/* 6 vertical string lines */}
//     {/* 5 horizontal fret lines */}
//     {/* Nut line (thicker) */}
//     {/* Open string O markers */}
//     {/* Muted string X markers */}
//     {/* Finger position circles */}
//     {/* Finger number text inside circles */}
//   </svg>
//   <figcaption class="text-[12px] font-semibold text-center mt-1">{chord.name}</figcaption>
// </figure>
```

### ChordDiagramRow Insertion in Lesson Detail

```typescript
// Source: UI-SPEC layout integration (verified)
// Both student and teacher view branches — insert above <Tabs>

const chordsSection = sections.find((s) => s.type === "chords");
const chordNames = chordsSection?.content
  ? (JSON.parse(chordsSection.content) as string[])
  : [];

// In JSX, above <Tabs defaultValue={...}>:
{chordNames.length > 0 && (
  <>
    <Separator />
    <ChordDiagramRow chordNames={chordNames} />
    <Separator />
  </>
)}
```

### Validation Schema Extension

```typescript
// Source: src/lib/validations/lesson.ts extension (ASSUMED — follows existing arm shape)
export const sectionTypeSchema = z.enum(["notes", "youtube", "tab", "goals", "chords"]);

export const sectionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("notes"), content: z.string().min(1) }),
  z.object({ type: z.literal("youtube"), content: z.string().min(1) }),
  z.object({ type: z.literal("tab"), content: z.string().optional(), /* ... */ }),
  z.object({ type: z.literal("goals"), content: z.string().min(1) }),
  z.object({
    type: z.literal("chords"),
    content: z.string().min(1),  // JSON array string, e.g. '["D","A","G"]'
  }),
]);
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Canvas-based chord diagrams (Konva) | SVG in React JSX | Phase 8 decision (D-03) | No new dependencies; directly themeable with CSS variables; readable markup |
| Separate chord table | `lessonSection` with `type='chords'` (D-01) | Phase 8 decision | Reuses all existing section ordering, CRUD, and validation infrastructure |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The `handleSave()` extension for `'chords'` follows the same explicit-branch pattern | Code Examples | Implementation would still work but TypeScript may flag unreachable code differently |
| A2 | The teacher detail view's `sections.map(<LessonSectionCard>)` should filter out `'chords'` before rendering | Common Pitfalls | If not filtered, TypeScript `as` cast silently passes; component renders nothing — not catastrophic but visual gap |
| A3 | Finger positions for the 12 open chords (A, Am, B, Bm, C, D, Dm, E, Em, F, G, Gm) are standard open chord fingerings as found in any beginner guitar chart | Standard Stack | Wrong finger positions would be a data bug — fixable but would require a data correction commit |

**If this table is empty:** Not empty — A3 is the one factual claim that requires human verification (actual chord fingering data).

---

## Open Questions (RESOLVED)

1. **Chord finger position data accuracy**
   - What we know: The data shape is defined (`{ string, fret, finger }`, string 1 = high E)
   - What's unclear: Whether to verify open chord fingerings against a canonical source or trust training knowledge — these are well-established standard positions (A major: strings 2/3/4 all at fret 2; G major: string 6 fret 3, string 5 fret 2, string 1 fret 3, etc.)
   - Recommendation: Implement from training knowledge; the teacher (domain expert) will see the rendered diagrams immediately and can flag any errors. The data is in `chord-library.ts` and trivial to correct.

2. **Teacher view chords section display**
   - What we know: The teacher detail page renders all sections via `LessonSectionCard` loop; the student view uses `TAB_ORDER` filter
   - What's unclear: Whether the chord diagrams should also render above tabs in the teacher view (D-07 says "both teacher and student") — the teacher view doesn't use a `<Tabs>` component, it shows all sections as cards
   - Recommendation: Apply the same `chordsSection` extraction and `ChordDiagramRow` insertion above the sections list in the teacher view. Skip rendering the chords section in the `LessonSectionCard` loop.

---

## Environment Availability

Step 2.6: SKIPPED — Phase 8 is purely code/config changes. No external tools, services, CLIs, databases, or runtimes beyond the existing Next.js/Neon stack are required. SVG rendering is browser-native.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 3.2.4 |
| Config file | `vitest.config.ts` (root, environment: node) |
| Quick run command | `npx vitest run src/__tests__/chord-diagrams/ --reporter=verbose` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CHORD-DIAG-01 | `CHORD_LIBRARY` has 12 entries with required fields | unit | `npx vitest run src/__tests__/chord-diagrams/chord-library.test.ts -x` | ❌ Wave 0 |
| CHORD-DIAG-01 | `getChord("A")` returns chord with correct name | unit | same file | ❌ Wave 0 |
| CHORD-DIAG-01 | `getChord("ZZZ")` returns undefined | unit | same file | ❌ Wave 0 |
| CHORD-DIAG-02 | `sectionSchema` accepts `{ type: "chords", content: '["D","A"]' }` | unit | `npx vitest run src/__tests__/lessons/lesson-schema.test.ts -x` | ✅ extend existing |
| CHORD-DIAG-02 | `sectionSchema` rejects `{ type: "chords", content: "" }` | unit | same file | ✅ extend existing |
| CHORD-DIAG-02 | `createLessonSchema` accepts a lesson with a chords section | unit | same file | ✅ extend existing |
| CHORD-DIAG-03 | No test — mobile layout is visual; covered by manual verification | manual | — | — |
| CHORD-DIAG-04 | Toggle selection: clicking selected chord removes it from array | unit | `npx vitest run src/__tests__/chord-diagrams/chord-library.test.ts -x` | ❌ Wave 0 |

### Sampling Rate

- **Per task commit:** `npx vitest run src/__tests__/chord-diagrams/ src/__tests__/lessons/lesson-schema.test.ts --reporter=verbose`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `src/__tests__/chord-diagrams/chord-library.test.ts` — covers CHORD-DIAG-01 (library structure, `getChord` lookup, toggle logic)
- [ ] Extend `src/__tests__/lessons/lesson-schema.test.ts` — add 'chords' arm tests to existing `sectionSchema describe` block

*(All other test infrastructure exists — no new vitest config, no conftest needed)*

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Teacher-only mutation already enforced by session check in Server Actions |
| V3 Session Management | no | Existing session handling unchanged |
| V4 Access Control | yes (minimal) | Teacher ownership already enforced in `createLessonAction` / `updateLessonAction` — no new access control surface |
| V5 Input Validation | yes | `sectionSchema` discriminated union validates the `'chords'` content field; Zod `.string().min(1)` prevents empty content injection |
| V6 Cryptography | no | No crypto operations |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Arbitrary chord names injected into content field | Tampering | `getChord(name)` returns `undefined` for unknown names; `ChordDiagramRow` silently skips unknown names (renders nothing) — no crash, no injection |
| Student accessing lesson without assignment | Information Disclosure | Existing check in `lessons/[id]/page.tsx` student branch (line 80-93) — unchanged; chord data is lesson content, same protection |
| Duplicate chords section submitted | Tampering | Client-side: button disabled. Server-side: no enforcement in v1 — consistent with existing section policy |

---

## Sources

### Primary (HIGH confidence)
- `[VERIFIED: src/lib/validations/lesson.ts]` — exact `sectionSchema` discriminated union structure, `sectionTypeSchema` enum
- `[VERIFIED: src/components/lessons/lesson-builder.tsx]` — `SectionType` union, `SectionDraft` interface, `handleSave()` mapping, `addSection()`, type picker button pattern
- `[VERIFIED: src/app/dashboard/lessons/[id]/page.tsx]` — `TAB_ORDER`, student view `presentTypes` filter, teacher view `sections.map(LessonSectionCard)`, insertion points
- `[VERIFIED: src/app/dashboard/lessons/actions.ts]` — Server Action structure, section insert loop, transaction pattern for updates
- `[VERIFIED: src/lib/db/schema.ts]` — `lessonSection` table, `type text()`, `content text()`, nullable columns
- `[VERIFIED: .planning/phases/08-chord-diagrams/08-UI-SPEC.md]` — SVG coordinates, component props, Tailwind classes, copy contract, accessibility attributes
- `[VERIFIED: .planning/phases/08-chord-diagrams/08-CONTEXT.md]` — locked decisions D-01 through D-08
- `[VERIFIED: src/lib/fretboard.ts]` — pattern for pure static data module (no imports, pure exports)
- `[VERIFIED: src/lib/chords.ts]` — second pattern for static data module with similar purpose
- `[VERIFIED: package.json]` — all required packages already installed; no new dependencies needed
- `[VERIFIED: src/components/ui/]` — Card, Button, Badge, Separator, Label all present
- `[VERIFIED: vitest.config.ts]` — test framework, environment, alias config
- `[VERIFIED: src/app/globals.css]` — CSS variable values for dark mode
- `[VERIFIED: memory/feedback_use_server_exports.md]` — Zod schemas must not be exported from "use server" files

### Secondary (MEDIUM confidence)
- `[CITED: UI-SPEC.md spacing section]` — SVG internal coordinate system (80×96 viewBox, string x positions, fret y positions, circle radius 7px)

### Tertiary (LOW confidence)
- `[ASSUMED]` — Standard open chord finger positions for 12 beginner chords — well-established guitar reference data but not verified against an authoritative source in this session

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages verified in package.json; no new dependencies
- Architecture: HIGH — all integration points verified by reading actual source files
- Pitfalls: HIGH — derived from direct inspection of the code that will be modified
- Chord fingering data: LOW — training knowledge; domain expert review at render time

**Research date:** 2026-05-18
**Valid until:** 2026-06-18 (stable — no external dependencies; codebase changes are the only invalidation trigger)
