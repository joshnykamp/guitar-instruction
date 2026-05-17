# Phase 5: Chord Change Timer - Pattern Map

**Mapped:** 2026-05-14
**Files analyzed:** 10
**Analogs found:** 10 / 10

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/app/dashboard/practice/page.tsx` | page (Server Component) | request-response | `src/app/dashboard/assignments/page.tsx` | exact |
| `src/components/chord-timer/chord-timer-client.tsx` | component (Client) | event-driven | `src/components/roster/remove-student-dialog.tsx` | role-match |
| `src/lib/chords.ts` | utility (static data) | transform | `src/lib/validations/lesson.ts` (export pattern) | partial |
| `src/lib/validations/chord-timer.ts` | utility (schema) | transform | `src/lib/validations/lesson.ts` | exact |
| `src/app/dashboard/practice/actions.ts` | service (Server Action) | CRUD | `src/app/dashboard/actions.ts` | exact |
| `src/components/roster/score-history-table.tsx` | component (stub → real) | CRUD | `src/app/dashboard/assignments/page.tsx` (table pattern) | role-match |
| `src/components/dashboard/sidebar.tsx` | component (nav) | request-response | self (modify in place) | self |
| `src/components/dashboard/mobile-nav.tsx` | component (nav) | request-response | self (modify in place) | self |
| `src/app/dashboard/students/[studentId]/page.tsx` | page (Server Component) | CRUD | self (modify in place) | self |
| `src/__tests__/chord-timer/chord-timer.test.ts` | test | transform | `src/__tests__/lessons/lesson-schema.test.ts` | exact |

---

## Pattern Assignments

### `src/app/dashboard/practice/page.tsx` (page, request-response)

**Analog:** `src/app/dashboard/assignments/page.tsx`

**Imports pattern** (lines 1–17):
```typescript
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, desc } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  lesson,
  teacherStudent,
  assignment,
  lessonCompletion,
  user,
} from "@/lib/db/schema";
import { EmptyState } from "@/components/dashboard/empty-state";
import { AssignmentsPageClient } from "@/components/lessons/assignments-page-client";
```

For `practice/page.tsx` replace the schema imports with `{ chordTimerScore }` and the client import with `{ ChordTimerClient }`.

**Auth + session guard pattern** (lines 32–35):
```typescript
const session = await auth.api.getSession({ headers: await headers() });

if (!session?.user || session.user.role !== "teacher") {
  redirect("/login");
}
```

For `practice/page.tsx` the role guard is `if (!session?.user) redirect("/login")` — both teachers and students may access (no role restriction per D-10/D-13).

**Drizzle query pattern** (lines 57–70 — single-table select, ordered desc):
```typescript
const assignmentHistory = await db
  .select({
    id: assignment.id,
    createdAt: assignment.createdAt,
    lessonTitle: lesson.title,
    studentName: user.name,
    completedAt: lessonCompletion.completedAt,
  })
  .from(assignment)
  .innerJoin(lesson, eq(assignment.lessonId, lesson.id))
  .innerJoin(user, eq(assignment.studentId, user.id))
  .leftJoin(lessonCompletion, eq(lessonCompletion.assignmentId, assignment.id))
  .where(eq(assignment.teacherId, session.user.id))
  .orderBy(desc(assignment.createdAt));
```

For `practice/page.tsx` use a simpler single-table query:
```typescript
const scores = await db
  .select()
  .from(chordTimerScore)
  .where(eq(chordTimerScore.userId, session.user.id))
  .orderBy(desc(chordTimerScore.recordedAt));
```

**Return pattern** (lines 72–79):
```typescript
return (
  <div>
    <AssignmentsPageClient
      lessons={lessons}
      students={rosterRows}
      defaultLessonId={defaultLessonId}
    />
```

For `practice/page.tsx`: `return <ChordTimerClient initialScores={scores} />;`

**`formatDate` utility** (lines 19–25 — copy verbatim, used for score date display):
```typescript
function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
```

---

### `src/components/chord-timer/chord-timer-client.tsx` (component, event-driven)

**Analog:** `src/components/roster/remove-student-dialog.tsx`

**Client component + imports pattern** (lines 1–16):
```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  ...
} from "@/components/ui/dialog";
import { removeStudentAction } from "@/app/dashboard/students/actions";
```

For `chord-timer-client.tsx` swap dialog imports for `Select`, `Tabs`, `Input` from `@/components/ui/*`, import `saveChordTimerScore` from `@/app/dashboard/practice/actions`, and import `CHORD_GROUPS` from `@/lib/chords`.

**useState + loading + error pattern** (lines 24–26):
```typescript
const [open, setOpen] = useState(false);
const [isDeleting, setIsDeleting] = useState(false);
const [error, setError] = useState<string | null>(null);
```

For `chord-timer-client.tsx` expand this to the full state machine:
```typescript
const [phase, setPhase] = useState<"picker" | "running" | "entry" | "saved">("picker");
const [secondsLeft, setSecondsLeft] = useState(60);
const [isSaving, setIsSaving] = useState(false);
const [saveError, setSaveError] = useState<string | null>(null);
const [countInput, setCountInput] = useState("");
// chord selection slots managed separately
```

**router.refresh() after action success** (lines 28–42):
```typescript
async function handleRemove() {
  setError(null);
  setIsDeleting(true);
  try {
    const result = await removeStudentAction(studentId);
    if ("error" in result) {
      setError("Failed to remove student. Please try again.");
      return;
    }
    setOpen(false);
    router.refresh();
  } finally {
    setIsDeleting(false);
  }
}
```

For `chord-timer-client.tsx` the save handler follows the same try/finally shape:
```typescript
async function handleSave() {
  setSaveError(null);
  setIsSaving(true);
  try {
    const result = await saveChordTimerScore(chordPair, Number(countInput));
    if ("error" in result) {
      setSaveError(result.error);
      return;
    }
    setPhase("saved");
    router.refresh();
  } finally {
    setIsSaving(false);
  }
}
```

**Loader2 pending spinner pattern** (lines 82–89 of `remove-student-dialog.tsx`):
```typescript
{isDeleting ? (
  <>
    <Loader2 size={16} className="animate-spin mr-2" />
    Removing...
  </>
) : (
  "Remove Student"
)}
```

For Save button: replace `isDeleting`/`"Removing..."` with `isSaving`/`"Saving..."`.

**Error inline display pattern** (lines 63–65):
```typescript
{error && (
  <p className="text-sm text-destructive" role="alert">
    {error}
  </p>
)}
```

**setInterval countdown useEffect** (from RESEARCH.md Pattern 1 — no codebase analog, use research pattern directly):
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

  return () => clearInterval(id); // REQUIRED — prevents StrictMode double-interval
}, [phase]);
```

---

### `src/lib/chords.ts` (utility, static data)

**Analog:** `src/lib/validations/lesson.ts` (export pattern only — no behavioral analog exists)

**Export pattern** (lines 1–2 and 66–69):
```typescript
import { z } from "zod";
// ...
export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type AssignmentInput = z.infer<typeof assignmentSchema>;
```

For `chords.ts` follow the same plain-file, named-export pattern — no directives, export types and data together:
```typescript
// src/lib/chords.ts — no directives, no imports needed
export type Chord = { value: string; label: string };
export type ChordGroup = { group: string; chords: Chord[] };

export const CHORD_GROUPS: ChordGroup[] = [ ... ];

export function buildChordPairString(slots: string[]): string {
  return slots.filter(Boolean).join("-");
}

export function formatChordPair(chordPair: string): string {
  return chordPair.split("-").join(" → ");
}
```

The `value` field must be the canonical short form used for DB storage (`"Am"`, `"G"`, `"Bb"`). The `label` field is display-only (`"A minor"`, `"G major"`, `"B♭ major"`). Never join labels into the chordPair string.

---

### `src/lib/validations/chord-timer.ts` (utility, schema)

**Analog:** `src/lib/validations/lesson.ts` — exact match

**File structure** (lines 1–2 — plain file, no directive):
```typescript
import { z } from "zod";
```

**Schema definition pattern** (lines 61–63):
```typescript
export const markCompleteSchema = z.object({
  assignmentId: z.string().min(1, "Assignment ID is required"),
});
```

For `chord-timer.ts`:
```typescript
// src/lib/validations/chord-timer.ts — plain file, NO "use server" directive
import { z } from "zod";

export const saveChordTimerScoreSchema = z.object({
  chordPair: z.string().min(3, "Select at least 2 chords."),
  count: z.coerce.number().int().min(0).max(999, "Enter a number between 0 and 999."),
});

export type SaveChordTimerScoreInput = z.infer<typeof saveChordTimerScoreSchema>;
```

Note: `z.coerce.number()` is used instead of `z.number()` to handle the HTML input string-to-number conversion (RESEARCH.md Pitfall 5). Critical: no `"use server"` directive — that would break client-side `zodResolver` use (memory: `feedback_use_server_exports.md`).

---

### `src/app/dashboard/practice/actions.ts` (Server Action, CRUD)

**Analog:** `src/app/dashboard/actions.ts` — exact match

**File header + imports** (lines 1–11):
```typescript
"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { assignment, lessonCompletion } from "@/lib/db/schema";
import { markCompleteSchema } from "@/lib/validations/lesson";
```

For `practice/actions.ts` replace schema/table imports:
```typescript
"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { chordTimerScore } from "@/lib/db/schema";
import { saveChordTimerScoreSchema } from "@/lib/validations/chord-timer";
```

Note: No `revalidatePath` needed — client calls `router.refresh()` after action success (D-12, consistent with `RemoveStudentDialog` pattern rather than `markCompleteAction` pattern).

**Auth check + return shape** (lines 15–19):
```typescript
export async function markCompleteAction(
  assignmentId: string
): Promise<{ error: string } | { success: true; completedAt: string }> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return { error: "Not authenticated." };
  }
```

For `practice/actions.ts`:
```typescript
export async function saveChordTimerScore(
  chordPair: string,
  count: number
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "Not authenticated." };
```

**Zod parse + db insert pattern** (lines 25–54):
```typescript
const parsed = markCompleteSchema.safeParse({ assignmentId });
if (!parsed.success) {
  return { error: parsed.error.issues[0]?.message ?? "Invalid assignment ID." };
}

// ...

await db
  .insert(lessonCompletion)
  .values({
    id: crypto.randomUUID(),
    assignmentId: parsed.data.assignmentId,
    studentId: session.user.id,
  })
  .onConflictDoNothing();
```

For `practice/actions.ts` (simpler — no conflict check needed, scores are always new rows):
```typescript
const parsed = saveChordTimerScoreSchema.safeParse({ chordPair, count });
if (!parsed.success) {
  return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
}

await db.insert(chordTimerScore).values({
  id: crypto.randomUUID(),
  userId: session.user.id,
  chordPair: parsed.data.chordPair,
  count: parsed.data.count,
});

return { success: true };
```

---

### `src/components/roster/score-history-table.tsx` (component, CRUD — stub to real)

**Analog:** `src/app/dashboard/assignments/page.tsx` (table with empty state pattern) and self (existing stub structure)

**Current stub** (lines 1–35 — read from file):
- Imports: `Timer` from lucide-react, `EmptyState` from `@/components/dashboard/empty-state`
- Table columns already defined: Chord Combination, Count, Date
- `<tbody>` is empty with stub comment
- Currently accepts no props

**EmptyState usage pattern** (assignments/page.tsx lines 83–88):
```typescript
{assignmentHistory.length === 0 ? (
  <EmptyState
    icon={ClipboardList}
    heading="No assignments yet"
    body="Assign a lesson to a student to see it here."
  />
) : (
  <div className="overflow-hidden rounded-lg border border-border">
```

**Table row pattern** (assignments/page.tsx lines 109–131):
```typescript
{assignmentHistory.map((row) => (
  <tr
    key={row.id}
    className="border-b border-border last:border-0"
  >
    <td className="px-4 py-3 text-foreground">
      {row.lessonTitle}
    </td>
    <td className="px-4 py-3 text-muted-foreground">
      {formatDate(row.createdAt)}
    </td>
  </tr>
))}
```

**Required interface update for `ScoreHistoryTable`:**
```typescript
interface ScoreHistoryTableProps {
  scores: {
    id: string;
    chordPair: string;
    count: number;
    recordedAt: Date;
  }[];
}

export function ScoreHistoryTable({ scores }: ScoreHistoryTableProps) {
```

The existing `EmptyState` call (with `Timer` icon, "No scores yet" heading) stays; wrap it in `{scores.length === 0 ? <EmptyState ... /> : <table>...}` conditional.

---

### `src/components/dashboard/sidebar.tsx` (component, nav — modify in place)

**Self-analog** (lines 1–21 — read from file)

**teacherNavItems array** (lines 17–21):
```typescript
const teacherNavItems = [
  { label: "Students", icon: Users, href: "/dashboard/students" },
  { label: "Lessons", icon: BookOpen, href: "/dashboard/lessons" },
  { label: "Assignments", icon: ClipboardList, href: "/dashboard/assignments" },
];
```

**studentNavItems pattern** (lines 23–26 — shows what to copy for teacher):
```typescript
const studentNavItems = [
  { label: "My Lessons", icon: BookOpen, href: "/dashboard" },
  { label: "Practice Tools", icon: ClipboardList, href: "/dashboard/practice" },
];
```

**Required change:** Add `Timer` to the lucide-react import on line 3, then add to `teacherNavItems`:
```typescript
// Line 3 — add Timer:
import { BookOpen, ClipboardList, LogOut, Timer, Users } from "lucide-react";

// teacherNavItems — append:
{ label: "Practice Tools", icon: Timer, href: "/dashboard/practice" },
```

The `studentNavItems` already uses `ClipboardList` for Practice Tools; the teacher item uses `Timer` to distinguish it visually.

---

### `src/components/dashboard/mobile-nav.tsx` (component, nav — modify in place)

**Self-analog** (lines 1–27 — read from file)

**teacherNavItems array** (lines 23–27):
```typescript
const teacherNavItems = [
  { label: "Students", icon: Users, href: "/dashboard" },
  { label: "Lessons", icon: BookOpen, href: "/dashboard/lessons" },
  { label: "Assignments", icon: ClipboardList, href: "/dashboard/assignments" },
];
```

**Required change — mirror the sidebar change exactly:**
```typescript
// Line 3 — add Timer:
import { BookOpen, ClipboardList, LogOut, Menu, Timer, Users } from "lucide-react";

// teacherNavItems — append:
{ label: "Practice Tools", icon: Timer, href: "/dashboard/practice" },
```

The `onClick={() => setOpen(false)}` on each nav `<a>` tag (line 82) is mobile-nav-specific — do not remove it when modifying the array.

---

### `src/app/dashboard/students/[studentId]/page.tsx` (page, CRUD — modify in place)

**Self-analog** (full file — read from file)

**Existing Drizzle query pattern to copy** (lines 66–84 — scoped query with IDOR-verified studentId):
```typescript
const assignedLessons = await db
  .select({
    id: assignment.id,
    createdAt: assignment.createdAt,
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    completedAt: lessonCompletion.completedAt,
  })
  .from(assignment)
  .innerJoin(lesson, eq(assignment.lessonId, lesson.id))
  .leftJoin(lessonCompletion, eq(lessonCompletion.assignmentId, assignment.id))
  .where(
    and(
      eq(assignment.teacherId, session.user.id),
      eq(assignment.studentId, studentId)
    )
  )
  .orderBy(desc(assignment.createdAt));
```

**New query to add** (after `assignedLessons` query, before `return`):
```typescript
// ROST-05: chord timer score history for this student
// Note: query uses studentId (NOT session.user.id) — student's scores, not teacher's
const studentScores = await db
  .select()
  .from(chordTimerScore)
  .where(eq(chordTimerScore.userId, studentId))
  .orderBy(desc(chordTimerScore.recordedAt));
```

**Required imports to add** (line 9 — extend existing schema import):
```typescript
import { teacherStudent, user, assignment, lesson, lessonCompletion, chordTimerScore } from "@/lib/db/schema";
```

Also add `desc` is already imported (line 3). No additional Drizzle imports needed.

**ScoreHistoryTable call** (line 171 — change from no-props to props):
```typescript
// Before:
<ScoreHistoryTable />

// After:
<ScoreHistoryTable scores={studentScores} />
```

---

### `src/__tests__/chord-timer/chord-timer.test.ts` (test, unit)

**Analog:** `src/__tests__/lessons/lesson-schema.test.ts` — exact match for structure

**Test file structure** (lines 1–8):
```typescript
import { describe, it, expect } from "vitest";
import {
  createLessonSchema,
  sectionSchema,
  assignmentSchema,
  addStudentByEmailSchema,
  markCompleteSchema,
} from "@/lib/validations/lesson";
```

For `chord-timer.test.ts`:
```typescript
import { describe, it, expect } from "vitest";
import { saveChordTimerScoreSchema } from "@/lib/validations/chord-timer";
import { CHORD_GROUPS, buildChordPairString, formatChordPair } from "@/lib/chords";
```

**describe/it/expect pattern** (lines 11–43):
```typescript
describe("createLessonSchema", () => {
  it("rejects empty title", () => {
    const result = createLessonSchema.safeParse({ ... });
    expect(result.success).toBe(false);
  });

  it("accepts valid title and one notes section", () => {
    const result = createLessonSchema.safeParse({ ... });
    expect(result.success).toBe(true);
  });
});
```

**Test file location:** `src/__tests__/chord-timer/chord-timer.test.ts` (new subdirectory under `__tests__`, consistent with `src/__tests__/lessons/` and `src/__tests__/roster/` pattern).

**Required test cases** (from RESEARCH.md Validation Architecture):
```typescript
describe("saveChordTimerScoreSchema", () => {
  it("accepts valid chordPair and count in range");
  it("rejects count > 999");
  it("rejects count < 0");
  it("rejects empty chordPair");
  it("coerces string count to number");
});

describe("buildChordPairString", () => {
  it("joins chord values with dash — joins values not labels");
  it("filters empty slots");
});

describe("formatChordPair", () => {
  it('converts "Am-G" to "Am → G"');
  it('converts "C-G-Am-F" to "C → G → Am → F"');
});

describe("CHORD_GROUPS", () => {
  it("contains exactly 4 groups");
  it("Majors group has 12 chords");
  it("Minors group has 12 chords");
  it("Dominant 7ths group has 12 chords");
});

// stub from existing chord-history.test.ts — promote to real assertion:
describe("groupByChordPair", () => {
  it("groups flat scores array by chordPair key");
  it("computes best as max count per group");
  it("last is first element (newest-first from DB order)");
});
```

---

## Shared Patterns

### Authentication Guard
**Source:** `src/app/dashboard/assignments/page.tsx` lines 32–35
**Apply to:** `practice/page.tsx`, `practice/actions.ts`
```typescript
const session = await auth.api.getSession({ headers: await headers() });
if (!session?.user) redirect("/login");
// practice/page.tsx — no role restriction (both teacher and student)
// practice/actions.ts — return { error: "Not authenticated." } instead of redirect
```

### Error Return Shape `{ error: string } | { success: true }`
**Source:** `src/app/dashboard/actions.ts` lines 12–14
**Apply to:** `practice/actions.ts`
```typescript
export async function markCompleteAction(
  assignmentId: string
): Promise<{ error: string } | { success: true; completedAt: string }> {
```

### router.refresh() Post-Mutation
**Source:** `src/components/roster/remove-student-dialog.tsx` lines 38
**Apply to:** `chord-timer-client.tsx` after successful save
```typescript
router.refresh(); // re-runs Server Component query, picks up new score row
```

### Loader2 Pending State
**Source:** `src/components/roster/remove-student-dialog.tsx` lines 82–89
**Apply to:** `chord-timer-client.tsx` Save button
```typescript
{isSaving ? (
  <>
    <Loader2 size={16} className="animate-spin mr-2" />
    Saving...
  </>
) : (
  "Save"
)}
```

### EmptyState Component
**Source:** `src/components/dashboard/empty-state.tsx` (full file, 17 lines)
**Apply to:** `score-history-table.tsx` (already imported), `practice/page.tsx` (import if needed for empty history)
```typescript
import type { LucideIcon } from "lucide-react";
// Usage:
<EmptyState
  icon={Timer}
  heading="No scores yet"
  body="Run a chord timer session to see your history here."
/>
```

### Table Styling Pattern
**Source:** `src/app/dashboard/assignments/page.tsx` lines 90–108
**Apply to:** `score-history-table.tsx` `<tbody>` rows
```typescript
<div className="overflow-hidden rounded-lg border border-border">
  <table className="w-full text-sm">
    <thead>
      <tr className="border-b border-border bg-muted/50">
        <th className="px-4 py-3 text-left font-medium text-muted-foreground">...</th>
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr key={row.id} className="border-b border-border last:border-0">
          <td className="px-4 py-3 text-foreground">...</td>
          <td className="px-4 py-3 text-muted-foreground">...</td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

### Zod Schema Plain File (no directive)
**Source:** `src/lib/validations/lesson.ts` line 1 — file has no `"use server"` directive
**Apply to:** `src/lib/validations/chord-timer.ts`
Critical: Exporting non-function values (schemas, types) from a `"use server"` file breaks `zodResolver` on the client. Schemas always live in plain `src/lib/validations/` files.

### crypto.randomUUID() for Insert IDs
**Source:** `src/app/dashboard/actions.ts` line 50
**Apply to:** `practice/actions.ts`
```typescript
id: crypto.randomUUID(),
```

### formatDate Utility
**Source:** `src/app/dashboard/assignments/page.tsx` lines 19–25 (and identical copy in `src/app/dashboard/students/[studentId]/page.tsx` lines 16–22)
**Apply to:** `score-history-table.tsx` for date column, `practice/page.tsx` if dates shown
```typescript
function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
```

---

## No Analog Found

All 10 files have analogs. The `setInterval` countdown pattern in `chord-timer-client.tsx` has no codebase analog (no other countdown timer exists), but RESEARCH.md Pattern 1 provides the verified React pattern to use directly.

---

## Metadata

**Analog search scope:** `src/app/dashboard/`, `src/components/`, `src/lib/validations/`, `src/__tests__/`
**Files scanned:** 14 source files read directly
**Pattern extraction date:** 2026-05-14
