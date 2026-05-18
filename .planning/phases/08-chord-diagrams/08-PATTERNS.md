# Phase 8: Chord Diagrams - Pattern Map

**Mapped:** 2026-05-18
**Files analyzed:** 7 (4 new, 3 modified)
**Analogs found:** 7 / 7

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/lib/chord-library.ts` | utility/static-data | transform | `src/lib/fretboard.ts` | exact |
| `src/components/chord-diagrams/chord-diagram.tsx` | component (Server) | request-response | `src/components/auth/google-oauth-button.tsx` (SVG-in-JSX) | partial (role: Server Component, SVG pattern extracted) |
| `src/components/chord-diagrams/chord-diagram-row.tsx` | component (Server) | request-response | `src/app/dashboard/lessons/[id]/page.tsx` (server component, section rendering) | role-match |
| `src/components/chord-diagrams/chord-picker.tsx` | component (Client) | event-driven | `src/components/lessons/lesson-builder.tsx` (client, useState + toggle grid) | exact |
| `src/lib/validations/lesson.ts` | validation | transform | self (extend existing `sectionSchema`) | exact |
| `src/components/lessons/lesson-builder.tsx` | component (Client) | event-driven | self (extend existing patterns) | exact |
| `src/app/dashboard/lessons/[id]/page.tsx` | route/page (Server) | request-response | self (extend existing patterns) | exact |

---

## Pattern Assignments

### `src/lib/chord-library.ts` (utility, static data)

**Analog:** `src/lib/fretboard.ts`

**File header pattern** (lines 1-2):
```typescript
// Fretboard lookup table for the Fretboard Tool (Phase 6)
// No imports needed — pure static data and utility functions
```
Apply as:
```typescript
// Chord library for the Chord Diagrams feature (Phase 8)
// No imports needed — pure static data and utility functions
```

**Type + data constant pattern** (lines 4-17):
```typescript
export const CHROMATIC_NOTES = [
  "A", "A#", "B", "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#",
] as const;

export type NoteName = typeof CHROMATIC_NOTES[number];

export const OPEN_STRINGS: NoteName[] = ["E", "B", "G", "D", "A", "E"];
```
Copy the pattern: exported interface, exported `const` array with `as const` where appropriate, exported utility function.

**Lookup function pattern** (lines 33-40):
```typescript
export function getNoteAt(stringIndex: number, fretIndex: number): NoteName {
  const string = FRETBOARD_NOTES[stringIndex];
  const note = string?.[fretIndex];
  if (!note) {
    throw new RangeError(`Invalid position: string ${stringIndex}, fret ${fretIndex}`);
  }
  return note;
}
```
Apply for `getChord`: return `undefined` (not throw) for unknown chord names since callers must handle gracefully at render time.

**Complete shape to implement:**
```typescript
// src/lib/chord-library.ts
// No imports needed — pure static data and utility functions

export interface ChordDefinition {
  name: string
  fingers: Array<{ string: number; fret: number; finger: number }>
  openStrings: number[]   // string numbers that ring open (no finger placed)
  mutedStrings: number[]  // string numbers marked X (do not play)
}
// string 1 = high E, string 6 = low E (standard chord diagram convention)

export const CHORD_LIBRARY: ChordDefinition[] = [
  // A, Am, B, Bm, C, D, Dm, E, Em, F, G, Gm — 12 open chords
]

export function getChord(name: string): ChordDefinition | undefined {
  return CHORD_LIBRARY.find((c) => c.name === name)
}
```

---

### `src/components/chord-diagrams/chord-diagram.tsx` (Server Component, SVG render)

**Analog:** `src/components/auth/google-oauth-button.tsx` (SVG-in-JSX structure, lines 46-69)

**SVG-in-JSX pattern** (google-oauth-button.tsx lines 46-52):
```tsx
<svg
  className="mr-2 h-4 w-4"
  aria-hidden="true"
  viewBox="0 0 24 24"
>
  <path d="..." fill="#4285F4" />
```

Apply: `aria-hidden="true"` on `<svg>`, semantic wrapper (`<figure>`) carries the accessible label. No `"use client"` directive — this is a Server Component.

**No `"use client"` directive** — pure render from props. Contrast with client components that always begin with `"use client";` as line 1.

**Complete structure to implement:**
```tsx
// src/components/chord-diagrams/chord-diagram.tsx
// No "use client" — Server Component (pure SVG render from props, no interactivity)

import type { ChordDefinition } from "@/lib/chord-library"

interface ChordDiagramProps {
  chord: ChordDefinition
  size?: "sm" | "md"  // sm=64×76 (chord picker), md=80×96 (display row). Default: "md"
}

// SVG coordinate constants (viewBox="0 0 80 96")
const STRING_X = [12, 23.2, 34.4, 45.6, 56.8, 68] // string 1 (high E) to string 6 (low E)
const FRET_Y = [16, 32, 48, 64, 80]                 // nut (y=16) + 4 fret lines

export function ChordDiagram({ chord, size = "md" }: ChordDiagramProps) {
  const width = size === "sm" ? 64 : 80
  const height = size === "sm" ? 76 : 96
  // scale factor for sm: 0.8 applied to SVG width/height; viewBox stays 0 0 80 96
  return (
    <figure aria-label={`${chord.name} chord diagram`} className="flex flex-col items-center">
      <svg
        viewBox="0 0 80 96"
        width={width}
        height={height}
        aria-hidden="true"
      >
        {/* 6 vertical string lines */}
        {/* 5 horizontal fret lines */}
        {/* Nut line (stroke-width=2.5, stroke=var(--foreground)) */}
        {/* Open string O markers at y=5 */}
        {/* Muted string X markers at y=5 */}
        {/* Finger circles (r=7, fill=var(--foreground)) + finger number text */}
      </svg>
      <figcaption className="text-[12px] font-semibold text-center mt-1">
        {chord.name}
      </figcaption>
    </figure>
  )
}
```

**SVG color tokens** (from UI-SPEC, using CSS variables already in globals.css):
- String/fret grid lines: `stroke="var(--border)"`
- Nut line: `stroke="var(--foreground)"` `strokeWidth={2.5}`
- Finger circles: `fill="var(--foreground)"`
- Finger number text: `fill="var(--background)"` (inverted against filled circle)
- Open string O: `stroke="var(--foreground)"` `fill="none"` `strokeWidth={1.5}`
- Muted string X: `stroke="var(--muted-foreground)"` `strokeWidth={1.5}`

---

### `src/components/chord-diagrams/chord-diagram-row.tsx` (Server Component, display row)

**Analog:** `src/app/dashboard/lessons/[id]/page.tsx` — student view section rendering pattern (lines 119-153)

**Section filter + conditional render pattern** (lines 119-152):
```tsx
// Determine which section types are present in order (D-11)
const presentTypes = TAB_ORDER.filter((type) =>
  sections.some((s) => s.type === type)
);

return (
  <div className="max-w-2xl mx-auto">
    {presentTypes.length === 0 ? (
      <p className="mt-8 text-sm text-muted-foreground">
        This lesson has no content yet.
      </p>
    ) : (
      <div className="mt-8">
        <Tabs defaultValue={presentTypes[0]}>
```

Apply: `ChordDiagramRow` renders nothing (or the caller guards with `chordNames.length > 0`). No empty-state branch needed — the row only renders when called with names.

**Horizontal scroll + snap pattern** (from UI-SPEC decision D-08):
```tsx
<div
  className="flex gap-6 overflow-x-auto pb-2"
  style={{ scrollSnapType: "x mandatory" }}
  role="region"
  aria-label="Chord diagrams, scroll horizontally"
>
```

**Complete structure to implement:**
```tsx
// src/components/chord-diagrams/chord-diagram-row.tsx
// No "use client" — Server Component

import { ChordDiagram } from "@/components/chord-diagrams/chord-diagram"
import { getChord } from "@/lib/chord-library"

interface ChordDiagramRowProps {
  chordNames: string[]
}

export function ChordDiagramRow({ chordNames }: ChordDiagramRowProps) {
  const chords = chordNames.map(getChord).filter(Boolean)
  if (chords.length === 0) return null
  return (
    <section aria-label="Chord diagrams">
      <h2 className="text-base font-semibold mb-3">Chords</h2>
      <div
        className="flex gap-6 overflow-x-auto pb-2"
        style={{ scrollSnapType: "x mandatory" }}
        role="region"
        aria-label="Chord diagrams, scroll horizontally"
      >
        {chords.map((chord) => (
          <div key={chord!.name} style={{ scrollSnapAlign: "start" }}>
            <ChordDiagram chord={chord!} size="md" />
          </div>
        ))}
      </div>
    </section>
  )
}
```

---

### `src/components/chord-diagrams/chord-picker.tsx` (Client Component, toggle grid)

**Analog:** `src/components/lessons/lesson-builder.tsx`

**"use client" + useState imports pattern** (lesson-builder.tsx lines 1-16):
```tsx
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  Plus,
  X,
  FileText,
  Video,
  FileMusic,
  Target,
  Loader2,
} from "lucide-react";
```
Apply: `"use client"` line 1, then imports. `ChordPicker` only needs `useState` from React.

**Section type picker button pattern** (lesson-builder.tsx lines 413-440):
```tsx
{(
  [
    { type: "notes" as SectionType, icon: FileText, label: "Notes" },
    { type: "youtube" as SectionType, icon: Video, label: "YouTube Video" },
    { type: "tab" as SectionType, icon: FileMusic, label: "Tab" },
    {
      type: "goals" as SectionType,
      icon: Target,
      label: "Practice Goals",
    },
  ] as const
).map(({ type, icon: Icon, label }) => (
  <button
    key={type}
    type="button"
    aria-label={`Add ${label} section`}
    onClick={() => addSection(type)}
    className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border p-4 hover:bg-muted transition-colors cursor-pointer"
  >
    <Icon size={20} className="text-muted-foreground" />
    <span className="text-sm font-medium">{label}</span>
  </button>
))}
```
Apply: grid of chord buttons. Selected state uses `ring-2 ring-primary` instead of hover. `aria-pressed` replaces `aria-label` approach. Use `CHORD_LIBRARY` from `chord-library.ts` to enumerate all chords.

**updateSection onChange propagation pattern** (lesson-builder.tsx lines 118-122):
```tsx
function updateSection(id: string, updates: Partial<SectionDraft>) {
  setSections((prev) =>
    prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
  );
}
```
Apply: `ChordPicker` calls `onChange(newNames)` on every click — same lightweight propagation pattern.

**Complete structure to implement:**
```tsx
"use client";

import { CHORD_LIBRARY } from "@/lib/chord-library"
import { ChordDiagram } from "@/components/chord-diagrams/chord-diagram"
import { Label } from "@/components/ui/label"

interface ChordPickerProps {
  selected: string[]
  onChange: (names: string[]) => void
}

export function ChordPicker({ selected, onChange }: ChordPickerProps) {
  function toggle(name: string) {
    if (selected.includes(name)) {
      onChange(selected.filter((n) => n !== name))
    } else {
      onChange([...selected, name])
    }
  }

  return (
    <div>
      <Label>Chords</Label>
      <div className="grid grid-cols-4 gap-3 mt-2">
        {CHORD_LIBRARY.map((chord) => {
          const isSelected = selected.includes(chord.name)
          return (
            <button
              key={chord.name}
              type="button"
              aria-label={
                isSelected
                  ? `${chord.name} chord diagram — selected. Click to remove.`
                  : `${chord.name} chord diagram — click to add.`
              }
              aria-pressed={isSelected}
              onClick={() => toggle(chord.name)}
              className={
                isSelected
                  ? "ring-2 ring-primary bg-card rounded-lg p-2 transition-colors"
                  : "border border-border rounded-lg p-2 hover:bg-muted transition-colors"
              }
            >
              <ChordDiagram chord={chord} size="sm" />
            </button>
          )
        })}
      </div>
      {selected.length === 0 && (
        <p className="text-xs text-muted-foreground mt-2">
          Select chords to include in this lesson.
        </p>
      )}
    </div>
  )
}
```

---

### `src/lib/validations/lesson.ts` (extend — add 'chords' arm)

**Analog:** self — `src/lib/validations/lesson.ts` (current content)

**Existing discriminated union pattern** (lines 18-41):
```typescript
export const sectionTypeSchema = z.enum(["notes", "youtube", "tab", "goals"]);

export const sectionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("notes"),
    content: z.string().min(1),
  }),
  z.object({
    type: z.literal("youtube"),
    content: z.string().min(1), // stores extracted videoId
  }),
  z.object({
    type: z.literal("tab"),
    content: z.string().optional(),   // ASCII tab text
    fileUrl: z.string().optional(),   // UploadThing CDN URL
    fileName: z.string().optional(),  // original filename for display
    fileSize: z.number().optional(),  // file size in bytes for display
  }),
  z.object({
    type: z.literal("goals"),
    content: z.string().min(1),
  }),
]);
```

**Changes required — two lines added in two places:**

1. `sectionTypeSchema` (line 18) — extend the enum:
```typescript
export const sectionTypeSchema = z.enum(["notes", "youtube", "tab", "goals", "chords"]);
```

2. `sectionSchema` (after line 40, before `]);`) — add new arm:
```typescript
  z.object({
    type: z.literal("chords"),
    content: z.string().min(1),  // JSON array string, e.g. '["D","A","G"]'
  }),
```

**Critical constraint:** `validations/lesson.ts` has NO `"use server"` directive (line 1 is `import { z } from "zod"`). Do not add one — the Zod schemas are imported by client components via `zodResolver` and must remain in a plain shared file.

---

### `src/components/lessons/lesson-builder.tsx` (extend — add chords section type)

**Analog:** self — current file

**SectionType union** (line 38):
```typescript
type SectionType = "notes" | "youtube" | "tab" | "goals";
```
Extend to:
```typescript
type SectionType = "notes" | "youtube" | "tab" | "goals" | "chords";
```

**SECTION_TYPE_LABELS record** (lines 52-57):
```typescript
const SECTION_TYPE_LABELS: Record<SectionType, string> = {
  notes: "Notes",
  youtube: "YouTube Video",
  tab: "Tab",
  goals: "Practice Goals",
};
```
Add `chords: "Chord Diagrams"`.

**Icon imports** (lines 8-16) — add `Music` from lucide-react:
```typescript
import {
  Plus,
  X,
  FileText,
  Video,
  FileMusic,
  Target,
  Music,    // add this
  Loader2,
} from "lucide-react";
```

**Section type picker grid** (lines 413-440) — add chords entry and disable-when-present logic:
```tsx
{(
  [
    { type: "notes" as SectionType, icon: FileText, label: "Notes" },
    { type: "youtube" as SectionType, icon: Video, label: "YouTube Video" },
    { type: "tab" as SectionType, icon: FileMusic, label: "Tab" },
    { type: "goals" as SectionType, icon: Target, label: "Practice Goals" },
    { type: "chords" as SectionType, icon: Music, label: "Chord Diagrams" },
  ] as const
).map(({ type, icon: Icon, label }) => {
  const disabled = type === "chords" && sections.some((s) => s.type === "chords")
  return (
    <button
      key={type}
      type="button"
      aria-label={`Add ${label} section`}
      onClick={() => !disabled && addSection(type)}
      disabled={disabled}
      className="flex flex-col items-center justify-center gap-2 rounded-lg border border-border p-4 hover:bg-muted transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Icon size={20} className="text-muted-foreground" />
      <span className="text-sm font-medium">{label}</span>
    </button>
  )
})}
```

**handleSave() section mapping** (lines 147-160) — add `'chords'` branch before the tab fallthrough:
```typescript
sections: sections.map((s) => {
  if (s.type === "notes") return { type: "notes", content: s.content };
  if (s.type === "youtube") return { type: "youtube", content: s.content };
  if (s.type === "goals") return { type: "goals", content: s.content };
  if (s.type === "chords") return { type: "chords", content: s.content };
  // tab
  return {
    type: "tab",
    content: s.tabFormat === "text" ? s.content : undefined,
    fileUrl: s.tabFormat === "file" ? s.fileUrl : undefined,
    fileName: s.tabFormat === "file" ? s.fileName : undefined,
    fileSize: s.tabFormat === "file" ? s.fileSize : undefined,
  };
}),
```

**CardContent section render** (lines 224-405) — add chords branch after goals:
```tsx
{section.type === "chords" && (
  <ChordPicker
    selected={section.content ? (JSON.parse(section.content) as string[]) : []}
    onChange={(names) =>
      updateSection(section.id, { content: JSON.stringify(names) })
    }
  />
)}
```

**Import** — add `ChordPicker` import alongside other component imports:
```typescript
import { ChordPicker } from "@/components/chord-diagrams/chord-picker";
```

---

### `src/app/dashboard/lessons/[id]/page.tsx` (extend — insert ChordDiagramRow)

**Analog:** self — current file

**Existing section fetch and filter pattern** (lines 97-122):
```typescript
const sections = await db
  .select()
  .from(lessonSection)
  .where(eq(lessonSection.lessonId, id))
  .orderBy(asc(lessonSection.order));

const presentTypes = TAB_ORDER.filter((type) =>
  sections.some((s) => s.type === type)
);
```

**chordsSection extraction** — add after sections fetch in both student (line ~102) and teacher (line ~269) branches:
```typescript
const chordsSection = sections.find((s) => s.type === "chords");
const chordNames = chordsSection?.content
  ? (JSON.parse(chordsSection.content) as string[])
  : [];
```

**Insertion point in student view JSX** (above `<Tabs>` around line 151):
```tsx
{/* Chord block — only renders if chords section present */}
{chordNames.length > 0 && (
  <>
    <Separator />
    <ChordDiagramRow chordNames={chordNames} />
    <Separator />
  </>
)}

{/* Tabbed section content (D-11) */}
{presentTypes.length === 0 ? (
```

**Teacher view sections map** (lines 325-337) — filter out chords before map:
```tsx
{/* Sections (exclude chords — displayed above in ChordDiagramRow) */}
<div className="mt-8 flex flex-col gap-4">
  {sections
    .filter((s) => s.type !== "chords")
    .map((s) => (
      <LessonSectionCard
        key={s.id}
        type={s.type as "notes" | "youtube" | "tab" | "goals"}
        content={s.content}
        fileUrl={s.fileUrl}
        fileName={s.fileName}
        fileSize={s.fileSize}
        order={s.order}
        lessonTitle={lessonData.title}
        sectionId={s.id}
      />
    ))}
</div>
```

**Import** — add `ChordDiagramRow` import at top of file alongside other component imports:
```typescript
import { ChordDiagramRow } from "@/components/chord-diagrams/chord-diagram-row";
```

---

## Shared Patterns

### No `"use server"` on Validation Files
**Source:** `src/lib/validations/lesson.ts` (line 1: `import { z } from "zod"` — no directive)
**Apply to:** `src/lib/validations/lesson.ts` — ensure no `"use server"` directive is added
**Rationale** (from memory/feedback_use_server_exports.md): Zod schemas exported from `"use server"` files break client `zodResolver`. `validations/lesson.ts` must remain a plain shared module.

### No `"use client"` on Server Components
**Source:** `src/lib/fretboard.ts`, `src/app/dashboard/lessons/[id]/page.tsx`
**Apply to:** `chord-diagram.tsx`, `chord-diagram-row.tsx`, `chord-library.ts` — none of these have `"use client"`. Contrast with `lesson-builder.tsx` and `chord-picker.tsx` which always begin with `"use client";` as line 1.

### CSS Variables for Dark Theme Colors
**Source:** `src/components/fretboard/fretboard-canvas.tsx` (uses hardcoded dark hex constants)
**Apply to:** `chord-diagram.tsx` — use CSS variables instead of hardcoded hex, as specified in UI-SPEC:
```tsx
stroke="var(--border)"
stroke="var(--foreground)"
fill="var(--foreground)"
fill="var(--background)"
```
This is correct for chord diagrams. The fretboard canvas hardcodes hex because it uses react-konva (Canvas API, not SVG); SVG can use CSS variables natively.

### Destructive Remove Button
**Source:** `src/components/lessons/lesson-builder.tsx` (lines 212-221):
```tsx
<Button
  type="button"
  variant="ghost"
  size="icon"
  className="h-7 w-7 hover:text-destructive hover:bg-destructive/10"
  aria-label="Remove section"
  onClick={() => removeSection(section.id)}
>
  <X size={14} />
</Button>
```
**Apply to:** The chords section card remove button in `lesson-builder.tsx` — copy this exact pattern (same as all other section types, no per-chord removal in display row).

### Static Module File Structure
**Source:** `src/lib/fretboard.ts` (lines 1-2) and `src/lib/chords.ts` (lines 1-2)
**Apply to:** `src/lib/chord-library.ts`
```typescript
// [Description] for [Feature] (Phase N)
// No imports needed — pure static data and utility functions
```
No `import`, no directives. Pure TypeScript exports only.

### Test File Pattern for Static Data Modules
**Source:** `src/lib/fretboard.ts` test at `src/__tests__/fretboard/fretboard.test.ts`
```typescript
import { describe, it, expect } from "vitest";
import {
  FRETBOARD_NOTES,
  CHROMATIC_NOTES,
  getNoteAt,
  OPEN_STRINGS,
} from "@/lib/fretboard";

describe("CHROMATIC_NOTES", () => {
  it("has exactly 12 entries", () => {
    expect(CHROMATIC_NOTES).toHaveLength(12);
  });
  // ...
});
```
**Apply to:** `src/__tests__/chord-diagrams/chord-library.test.ts`
```typescript
import { describe, it, expect } from "vitest";
import { CHORD_LIBRARY, getChord } from "@/lib/chord-library";

describe("CHORD_LIBRARY", () => {
  it("has exactly 12 entries", () => {
    expect(CHORD_LIBRARY).toHaveLength(12);
  });
  // ...
});
```

### Test File Pattern for Extending sectionSchema
**Source:** `src/__tests__/lessons/lesson-schema.test.ts` (lines 45-75)
```typescript
describe("sectionSchema", () => {
  it("accepts notes type with valid content", () => {
    const result = sectionSchema.safeParse({ type: "notes", content: "Here are some notes." });
    expect(result.success).toBe(true);
  });
  // ...
  it("rejects unknown type value", () => {
    const result = sectionSchema.safeParse({ type: "video", content: "something" });
    expect(result.success).toBe(false);
  });
});
```
**Apply to:** Extend the existing `describe("sectionSchema", ...)` block in the same file — add two new `it()` cases:
```typescript
it("accepts chords type with valid JSON array content", () => {
  const result = sectionSchema.safeParse({ type: "chords", content: '["D","A","G"]' });
  expect(result.success).toBe(true);
});

it("rejects chords type with empty content", () => {
  const result = sectionSchema.safeParse({ type: "chords", content: "" });
  expect(result.success).toBe(false);
});
```

---

## No Analog Found

No files are without analog. All patterns are directly mapped to existing codebase examples.

---

## Metadata

**Analog search scope:** `src/lib/`, `src/components/`, `src/app/dashboard/lessons/`, `src/__tests__/`
**Files scanned:** 10 source files, 3 test files
**Pattern extraction date:** 2026-05-18
