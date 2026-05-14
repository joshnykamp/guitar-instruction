# Phase 5: Chord Change Timer - Research

**Researched:** 2026-05-14
**Domain:** Next.js 16 / React 19 client state machine, Server Actions, Drizzle ORM, shadcn/ui
**Confidence:** HIGH — all findings verified against the live codebase; no external libraries introduced

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Chord selection uses shadcn `Select` dropdown components per slot. Already in codebase.
- **D-02:** Pair vs. sequence toggle via shadcn `Tabs` component. "Pair" = 2 dropdowns; "Sequence" = 3 dropdowns + optional 4th.
- **D-03:** Chord library: all four groups — majors (12), minors (12), dominant 7ths (12), common extras (72). Static TypeScript array in `src/lib/chords.ts`.
- **D-04:** Countdown displayed as a large centered number. No progress ring or bar.
- **D-05:** Cancel button visible during timer. Aborts without saving, returns to picker. Restart resets to 60.
- **D-06:** When timer hits 0, inline transition (no modal/navigation): summary line + count input + Save. On save success: "Saved! N changes" + "Run another session" button.
- **D-07:** Score history as accordion per chord combination. Header: combo name, personal best, last score. Body: Date/Count mini-table newest-first.
- **D-08:** History below timer on `/dashboard/practice`. After save, history refreshes. "Run another session" resets to picker state.
- **D-09:** Accordion uses plain controlled expand/collapse with React state — no shadcn Accordion component.
- **D-10:** Timer state managed with `useState` + `useEffect` in single `ChordTimerClient` component. No Zustand.
- **D-11:** Route `/dashboard/practice` — Server Component fetches history server-side, passes to `ChordTimerClient` as props. Chord library is static import.
- **D-12:** After save, call `router.refresh()` to re-fetch updated scores from the server — consistent with `RemoveStudentDialog` pattern.
- **D-13:** Both teacher and student sidebars get "Practice Tools" nav item. Student sidebar already has it.

### Claude's Discretion
- Chord library file structure (`src/lib/chords.ts`) — how chords are organized and named within the static array.
- Whether accordion expand/collapse uses CSS height transition or plain conditional render.
- Copy for the empty state on the practice page when the user has no score history.
- Exact visual layout spacing and card borders on the practice page.
- Numeric input for count entry: plain `<input type="number">` or +/- buttons.

### Deferred Ideas (OUT OF SCOPE)
- Zustand store for chord timer — plain React state covers the requirement.
- Improvement chart (line/bar chart per chord combination) — no charting library installed.
- Mobile nav: practice tools link — left to Claude's discretion (add it for parity per UI-SPEC).
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CHOR-01 | Logged-in user can choose a chord pair (2 chords) for a timer session | D-01/D-02: shadcn Select + Tabs; chord library in `src/lib/chords.ts`; Start disabled until both slots filled |
| CHOR-02 | Logged-in user can choose a chord sequence (3–4 chords) for a timer session | D-02: Sequence tab shows 3 required + 1 optional slot; 4th slot revealed by "+ Add chord" button |
| CHOR-03 | Timer runs for 60 seconds; user counts chord changes manually | D-04/D-10: `setInterval` countdown via `useState` + `useEffect` in `ChordTimerClient`; React StrictMode double-invoke pitfall documented below |
| CHOR-04 | After timer ends, user enters their count and saves the session | D-06: inline count `Input` + Save button; Zod validation; Server Action `saveChordTimerScore` |
| CHOR-05 | Score saved with chord pair/sequence, count, and timestamp | Schema confirmed: `chordTimerScore(id, userId, chordPair, count, recordedAt)` — no schema changes needed |
| CHOR-06 | User can view score history grouped by chord combination | D-07/D-09: accordion grouped by `chordPair` string; computed client-side from server-fetched array ordered by `recordedAt DESC` |
| CHOR-07 | Chord picker includes full standard library (majors, minors, 7ths, common chord types) | D-03: ~108 chords; static array with SelectGroup categories |
| ROST-05 | Teacher can view a specific student's chord timer score history | Student detail page at `/dashboard/students/[studentId]/page.tsx` currently calls `<ScoreHistoryTable />` with no props; Phase 5 must add query + pass scores prop |
</phase_requirements>

---

## Summary

Phase 5 is primarily a client-side feature wired to a single server table. The `chordTimerScore` table (id, userId, chordPair, count, recordedAt) is already in production schema with no changes needed. All UI primitives are already installed. No new npm dependencies are required.

The central new artifact is `ChordTimerClient`, a `"use client"` component that owns a four-state machine (picker → running → entry → saved) entirely through React `useState` and `useEffect`. The countdown uses `setInterval` inside `useEffect` with cleanup on unmount — the standard React pattern, with one known pitfall (StrictMode double-invoke) that requires a `clearInterval` in the cleanup function.

After a successful score save, `router.refresh()` re-runs the Server Component's Drizzle query to load fresh history. This is the established pattern in the codebase: `RemoveStudentDialog` calls `router.refresh()` after `removeStudentAction` succeeds. The `MarkCompleteButton` pattern uses `useMutation` + `revalidatePath` in the action — both patterns coexist in this codebase; for `ChordTimerClient` the simpler `useState` + direct Server Action call + `router.refresh()` (without TanStack Query) is appropriate since no optimistic UI is needed.

ROST-05 satisfaction requires a surgical change to `src/app/dashboard/students/[studentId]/page.tsx`: add a Drizzle query for `chordTimerScore WHERE userId = studentId ORDER BY recordedAt DESC`, then update `ScoreHistoryTable` to accept a `scores` prop and render real rows.

**Primary recommendation:** Build in vertical MVP order — (1) chord library + Zod schema + Server Action + page scaffold, (2) ChordTimerClient state machine, (3) score history accordion, (4) ScoreHistoryTable real data + ROST-05.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Chord library (static data) | Frontend (module import) | — | Pure constants; no server round-trip needed |
| Countdown timer state machine | Browser / Client | — | All timer state is ephemeral UI — never persisted mid-session |
| Score save | API / Backend (Server Action) | Browser (calls action) | Auth check + DB insert must happen server-side |
| Score history fetch | Frontend Server (RSC) | — | Server Component queries DB at request time; passes array as prop |
| Score history display + accordion | Browser / Client | — | Accordion expand/collapse is local UI state |
| ROST-05 student history | Frontend Server (RSC) | — | Student detail page is already a Server Component; add query there |
| Sidebar nav addition | Frontend Server / Client | — | Sidebar is a Client Component; change is static array modification |

---

## Standard Stack

### Core (all already installed — verified against package.json)

| Library | Installed Version | Purpose in Phase 5 |
|---------|------------------|--------------------|
| Next.js | 16.2.6 | App Router page + Server Component for data fetch |
| React | 19.2.4 | `useState` + `useEffect` for timer state machine |
| TypeScript | (project default) | Type-safe schema shapes, chord type |
| Drizzle ORM | 0.45.2 | `db.select().from(chordTimerScore)` query; `db.insert()` in Server Action |
| Zod | 4.4.3 | `chordTimerSchema` — validates `chordPair` string + `count` (0–999 integer) |
| shadcn/ui | (CLI-installed) | Select, Tabs, Button, Input, Separator — all already in `src/components/ui/` |
| lucide-react | 1.14.0 | `Timer` icon (sidebar), `ChevronDown` (accordion), `Loader2` (saving state) |

[VERIFIED: package.json + src/components/ui/ directory listing]

### No new dependencies needed

All required primitives exist. No `npm install` step in the plan.

---

## Architecture Patterns

### Recommended Project Structure (new files only)

```
src/
├── app/dashboard/practice/
│   ├── page.tsx              # Server Component — fetches scores, renders ChordTimerClient
│   └── actions.ts            # "use server" — saveChordTimerScore action
├── components/chord-timer/
│   └── chord-timer-client.tsx # "use client" — full state machine
└── lib/
    ├── chords.ts             # Static chord library array
    └── validations/
        └── chord-timer.ts    # Zod schema (plain file, no "use server")
```

Note: `src/components/chord-timer/` directory does not yet exist. [VERIFIED: `ls src/components/chord-timer/` returned empty]

### Pattern 1: setInterval countdown in React 19 (React StrictMode safe)

```typescript
// Source: [VERIFIED from React docs + StrictMode behavior — well-established pattern]
// "use client"
const [secondsLeft, setSecondsLeft] = useState(60);
const [phase, setPhase] = useState<"picker" | "running" | "entry" | "saved">("picker");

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

  return () => clearInterval(id); // cleanup on unmount or phase change
}, [phase]);
```

**StrictMode double-invoke:** React 19 StrictMode mounts → unmounts → remounts in development. Without the cleanup `return () => clearInterval(id)`, two intervals run simultaneously and the count decrements twice per second. The cleanup function prevents this. [VERIFIED: known React behavior, cleanup is sufficient fix]

**Do NOT use** `setTimeout` recursively for a countdown — it drifts over 60 seconds. `setInterval` at 1000ms is accurate enough for this use case. Alternatively, `Date.now()` delta can be used for high-precision countdown, but is unnecessary here. [ASSUMED — both approaches work; setInterval is simpler for 60s countdown]

### Pattern 2: Server Action (matches existing `markCompleteAction` shape)

```typescript
// Source: [VERIFIED from src/app/dashboard/actions.ts]
// src/app/dashboard/practice/actions.ts
"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { chordTimerScore } from "@/lib/db/schema";
import { saveChordTimerScoreSchema } from "@/lib/validations/chord-timer";

export async function saveChordTimerScore(
  chordPair: string,
  count: number
): Promise<{ error: string } | { success: true }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "Not authenticated." };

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
}
```

[VERIFIED: column names confirmed from `src/lib/db/schema.ts` — `userId`, `chordPair`, `count`, `recordedAt` (defaults to `defaultNow()`)]

### Pattern 3: router.refresh() after Server Action success

```typescript
// Source: [VERIFIED from src/components/roster/remove-student-dialog.tsx]
// "use client"
import { useRouter } from "next/navigation";

const router = useRouter();

async function handleSave() {
  setIsSaving(true);
  const result = await saveChordTimerScore(chordPair, count);
  setIsSaving(false);
  if ("error" in result) {
    setSaveError(result.error);
    return;
  }
  setPhase("saved");
  router.refresh(); // re-runs Server Component query, picks up new score row
}
```

Note: `MarkCompleteButton` uses TanStack `useMutation` + `revalidatePath` in the action. `RemoveStudentDialog` uses plain `useState` + `router.refresh()` client-side. Both patterns work. For `ChordTimerClient`, the plain `useState` approach is correct per D-10 (no TanStack Query for this feature). [VERIFIED: both patterns confirmed in codebase]

### Pattern 4: Zod schema in plain shared file (not "use server")

```typescript
// Source: [VERIFIED from src/lib/validations/lesson.ts — no "use server" directive]
// src/lib/validations/chord-timer.ts  ← plain file, no directive
import { z } from "zod";

export const saveChordTimerScoreSchema = z.object({
  chordPair: z.string().min(3, "Select at least 2 chords."),
  count: z.number().int().min(0).max(999, "Enter a number between 0 and 999."),
});
```

**Critical:** Schemas must be in plain files, NOT in `"use server"` files. Exporting non-function values from `"use server"` files breaks the client `zodResolver` (see memory: `feedback_use_server_exports.md`). [VERIFIED: existing validations in `src/lib/validations/lesson.ts` — no "use server" directive]

### Pattern 5: Server Component history fetch

```typescript
// Source: [VERIFIED from src/app/dashboard/assignments/page.tsx]
// src/app/dashboard/practice/page.tsx
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { chordTimerScore } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export default async function PracticePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const scores = await db
    .select()
    .from(chordTimerScore)
    .where(eq(chordTimerScore.userId, session.user.id))
    .orderBy(desc(chordTimerScore.recordedAt));

  return <ChordTimerClient initialScores={scores} />;
}
```

### Pattern 6: Chord library static array with SelectGroup categories

```typescript
// Source: [ASSUMED — standard shadcn Select with SelectGroup usage]
// src/lib/chords.ts
export type Chord = { value: string; label: string };
export type ChordGroup = { group: string; chords: Chord[] };

export const CHORD_GROUPS: ChordGroup[] = [
  {
    group: "Majors",
    chords: [
      { value: "A", label: "A major" },
      { value: "Bb", label: "B♭ major" },
      // ... 12 total
    ],
  },
  { group: "Minors", chords: [ /* Am through G#m */ ] },
  { group: "Dominant 7ths", chords: [ /* A7 through G#7 */ ] },
  { group: "Extended", chords: [ /* maj7, m7, sus2, sus4, aug, dim per root */ ] },
];

// chordPair string: dash-joined values e.g. "Am-G" or "C-G-Am-F"
export function buildChordPairString(slots: string[]): string {
  return slots.filter(Boolean).join("-");
}
```

### Pattern 7: ROST-05 — ScoreHistoryTable receives real data

Current state (confirmed from codebase):
- `src/app/dashboard/students/[studentId]/page.tsx` calls `<ScoreHistoryTable />` with no props
- `src/components/roster/score-history-table.tsx` renders an empty `<tbody>` with a stub comment

Required changes:
1. Add Drizzle query in student detail page (scoped to `studentId`)
2. Update `ScoreHistoryTable` to accept `scores: { id: string; chordPair: string; count: number; recordedAt: Date }[]` prop
3. Render rows in `<tbody>` conditional on `scores.length`
4. Show `EmptyState` when `scores.length === 0`

```typescript
// In StudentDetailPage (Server Component):
// Source: [VERIFIED — schema column names from src/lib/db/schema.ts]
const studentScores = await db
  .select()
  .from(chordTimerScore)
  .where(eq(chordTimerScore.userId, studentId))
  .orderBy(desc(chordTimerScore.recordedAt));

// Then:
<ScoreHistoryTable scores={studentScores} />
```

Note: `studentId` is already IDOR-verified against `teacherStudent` earlier in the page. Scoping the `chordTimerScore` query to `studentId` (not the teacher's id) is correct and safe. [VERIFIED: IDOR check pattern confirmed in page.tsx lines 39–51]

### Anti-Patterns to Avoid

- **setInterval without cleanup:** React StrictMode double-invokes effects in development. Always `return () => clearInterval(id)`.
- **Exporting non-functions from "use server" files:** Breaks zodResolver on client. Zod schemas stay in plain `src/lib/validations/` files.
- **Mutating ScoreHistoryTable without updating its prop interface:** The stub currently takes no props; adding rows without updating the TypeScript interface will cause a type error.
- **Calling `router.refresh()` before `setPhase("saved")`:** State update order matters — update local state first, then refresh so the re-render doesn't race with the new prop.
- **Querying chordTimerScore with teacher's userId instead of studentId on ROST-05:** The teacher detail page must query for `studentId`, not `session.user.id`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Chord dropdown options | Custom select with `<option>` tags | shadcn `Select` + `SelectGroup` | Already installed, dark-themed, accessible |
| Pair/Sequence toggle | Custom radio/button group | shadcn `Tabs` | Already installed, consistent visual style |
| Loading/pending state on Save | Custom spinner | `Loader2` from lucide-react | Pattern already established in `MarkCompleteButton` |
| Score insert ID | Custom random string | `crypto.randomUUID()` | Already used in every `db.insert` in the codebase |
| Date formatting | Custom date string | `toLocaleDateString("en-US", { year, month, day })` | Pattern established in `formatDate()` across multiple pages |

---

## Common Pitfalls

### Pitfall 1: StrictMode double-interval
**What goes wrong:** Two `setInterval` timers fire simultaneously; countdown decrements 2 seconds per tick in development.
**Why it happens:** React 19 StrictMode mounts, unmounts, and remounts effects to detect side-effect bugs. Without cleanup, both the first and second interval survive.
**How to avoid:** Always `return () => clearInterval(id)` from the `useEffect`. The cleanup runs on the first unmount, leaving only the second interval active.
**Warning signs:** Countdown goes 60, 58, 56... instead of 60, 59, 58...

### Pitfall 2: chordPair format inconsistency
**What goes wrong:** History groups break because stored values differ (e.g., `"Am - G"` vs `"Am-G"`).
**Why it happens:** Chord labels include spaces; if the `buildChordPairString` function joins labels instead of values, the stored string won't match.
**How to avoid:** Always join the `value` field (`"Am"`, `"G"`), never the `label` (`"A minor"`, "G major"`). Enforce this in the Zod schema with a regex that disallows spaces.
**Warning signs:** Each session creates a new accordion group instead of grouping with prior sessions.

### Pitfall 3: ScoreHistoryTable ROST-05 prop mismatch
**What goes wrong:** TypeScript error on the student detail page after adding scores prop.
**Why it happens:** The current `ScoreHistoryTable` signature is `ScoreHistoryTable()` with no props. Adding a prop without updating the interface causes a compile error.
**How to avoid:** Update the component interface in the same task that adds the query to the student detail page.

### Pitfall 4: router.refresh() race with saved state
**What goes wrong:** The page re-renders with new `initialScores` prop before `phase` state is `"saved"`, causing the UI to flash to picker state (because `ChordTimerClient` re-initializes from fresh props).
**Why it happens:** `router.refresh()` triggers a re-render of the Server Component, which passes new props. If `ChordTimerClient` re-initializes state from props on every render, it would reset.
**How to avoid:** `ChordTimerClient` must initialize `useState` from props only once (in the `useState` initializer), not on every render. The component manages its own state after mount. `router.refresh()` updates the `initialScores` prop, but the component's own `useState` for `phase`/`secondsLeft` is independent.

### Pitfall 5: Count input as string, not number
**What goes wrong:** `count` arrives as a string from an uncontrolled `<input type="number">` and fails the Zod `.number()` schema.
**Why it happens:** HTML inputs always yield string values.
**How to avoid:** Parse with `Number(inputValue)` before passing to the action, OR use `z.coerce.number()` in the schema.

### Pitfall 6: Sidebar Timer icon not imported
**What goes wrong:** TypeScript error: `Timer` is not exported from lucide-react (or not imported in sidebar.tsx).
**Why it happens:** Current `sidebar.tsx` does not import `Timer` — it imports `BookOpen`, `ClipboardList`, `LogOut`, `Users`. [VERIFIED: sidebar.tsx line 2]
**How to avoid:** Add `Timer` to the lucide-react import in `sidebar.tsx`. Note: `Timer` is already imported in `score-history-table.tsx` [VERIFIED: line 1], confirming it exists in the installed lucide-react version.

---

## Code Examples

### Score history accordion grouping (client-side)

```typescript
// Source: [ASSUMED — standard array reduce pattern]
// Group flat scores array by chordPair
type ScoreRow = { id: string; chordPair: string; count: number; recordedAt: Date };

function groupByChordPair(scores: ScoreRow[]) {
  const map = new Map<string, ScoreRow[]>();
  for (const s of scores) {
    if (!map.has(s.chordPair)) map.set(s.chordPair, []);
    map.get(s.chordPair)!.push(s);
  }
  return Array.from(map.entries()).map(([chordPair, rows]) => ({
    chordPair,
    rows, // already ordered newest-first from DB query
    best: Math.max(...rows.map((r) => r.count)),
    last: rows[0]!.count,
  }));
}
```

Because the DB query is `ORDER BY recordedAt DESC`, rows are newest-first within each group.

### Accordion controlled state

```typescript
// Source: [VERIFIED — D-09 from CONTEXT.md; plain useState pattern]
const [openGroup, setOpenGroup] = useState<string | null>(null);

// In render:
{groups.map(({ chordPair, rows, best, last }) => (
  <div key={chordPair}>
    <button
      onClick={() => setOpenGroup(openGroup === chordPair ? null : chordPair)}
      aria-expanded={openGroup === chordPair}
      aria-controls={`history-${chordPair}`}
    >
      {/* chord name + best/last summary + ChevronDown icon */}
    </button>
    {openGroup === chordPair && (
      <div id={`history-${chordPair}`}>
        {/* mini-table of rows */}
      </div>
    )}
  </div>
))}
```

### chordPair display format

The DB stores `"Am-G"` or `"C-G-Am-F"`. For display, replace `-` with ` → `:

```typescript
// Source: [VERIFIED from UI-SPEC.md accordion contract]
function formatChordPair(chordPair: string): string {
  return chordPair.split("-").join(" → ");
}
// "Am-G" → "Am → G"
// "C-G-Am-F" → "C → G → Am → F"
```

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| Zustand for timer state | Plain `useState` + `useEffect` (D-10) | No new dependency; simpler; sufficient for local ephemeral state |
| TanStack Query mutation | Direct Server Action call + `router.refresh()` | Consistent with `RemoveStudentDialog` pattern; no query key management needed |
| shadcn Accordion component | Plain controlled `useState` accordion (D-09) | Avoids new shadcn primitive install; full control over styling |

---

## Codebase State Summary

Confirmed findings from reading the live codebase:

| Item | State | Source |
|------|-------|--------|
| `chordTimerScore` table | Exists in schema: id, userId, chordPair, count, recordedAt | `src/lib/db/schema.ts` lines 191–201 |
| `ScoreHistoryTable` stub | Exists, no props, empty tbody | `src/components/roster/score-history-table.tsx` |
| Student detail page calls stub | `<ScoreHistoryTable />` with no props at line 171 | `src/app/dashboard/students/[studentId]/page.tsx` |
| `router.refresh()` pattern | Used in `RemoveStudentDialog` after action success | `src/components/roster/remove-student-dialog.tsx` |
| `revalidatePath` pattern | Used in multiple Server Actions | `src/app/dashboard/actions.ts`, `assignments/actions.ts` |
| Student sidebar already has Practice Tools | `{ label: "Practice Tools", icon: ClipboardList, href: "/dashboard/practice" }` | `src/components/dashboard/sidebar.tsx` line 25 |
| Teacher sidebar missing Practice Tools | `teacherNavItems` has Students, Lessons, Assignments only | `src/components/dashboard/sidebar.tsx` lines 17–21 |
| Student mobile nav already has Practice Tools | `studentNavItems` has Practice Tools | `src/components/dashboard/mobile-nav.tsx` line 31 |
| Teacher mobile nav missing Practice Tools | Same gap as sidebar | `src/components/dashboard/mobile-nav.tsx` lines 23–27 |
| `Timer` icon not imported in sidebar | Imports: BookOpen, ClipboardList, LogOut, Users | `src/components/dashboard/sidebar.tsx` line 2 |
| `Timer` icon confirmed available | Imported in `score-history-table.tsx` | `src/components/roster/score-history-table.tsx` line 1 |
| `chord-timer/` component dir | Does not exist yet | Directory listing |
| Zod schema pattern | Plain file, no "use server", exports type and schema | `src/lib/validations/lesson.ts` |
| Server Action pattern | auth check → Zod parse → db operation → return `{ error } \| { success }` | `src/app/dashboard/actions.ts` |
| `crypto.randomUUID()` for IDs | Established across all insert operations | schema.ts insert pattern |

---

## Runtime State Inventory

Step 2.5 SKIPPED — this is a greenfield feature phase, not a rename/refactor/migration. No runtime state to inventory.

---

## Environment Availability

Step 2.6 SKIPPED — no external tools, CLIs, or services beyond the project's existing stack (Neon, Next.js). All runtime dependencies already configured.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 3.2.4 |
| Config file | `vitest.config.ts` (root) |
| Quick run command | `npm test` (runs `vitest run --reporter=verbose`) |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CHOR-03 | Chord pair string builder joins values not labels | unit | `npm test -- chord-timer` | Wave 0 |
| CHOR-07 | Chord library covers all 4 groups, correct count | unit | `npm test -- chord-timer` | Wave 0 |
| CHOR-04/05 | `saveChordTimerScoreSchema` validates count 0–999 | unit | `npm test -- chord-timer` | Wave 0 |
| CHOR-04/05 | `saveChordTimerScoreSchema` rejects count > 999, count < 0 | unit | `npm test -- chord-timer` | Wave 0 |
| CHOR-04/05 | `saveChordTimerScoreSchema` rejects empty chordPair | unit | `npm test -- chord-timer` | Wave 0 |
| CHOR-06 | `groupByChordPair` groups correctly; computes best/last | unit | `npm test -- chord-timer` | Wave 0 |
| CHOR-06 | `formatChordPair` converts dash to arrow notation | unit | `npm test -- chord-timer` | Wave 0 |

Manual-only (UI interaction — not automatable with node environment):
- Timer counts down from 60 to 0 without StrictMode drift (visual verification)
- Accordion expand/collapse toggle works correctly
- Save button disabled until valid count entered

### Sampling Rate
- **Per task commit:** `npm test`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/chord-timer/chord-timer.test.ts` — covers all unit requirements above

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | `auth.api.getSession()` in Server Action — no score saved without session |
| V3 Session Management | no (inherited) | Session handled by Better Auth from Phase 1 |
| V4 Access Control | yes | Any logged-in user (teacher or student) may save scores — no role restriction needed; IDOR on ROST-05 inherited from existing teacherStudent check |
| V5 Input Validation | yes | Zod schema validates `chordPair` (non-empty string) and `count` (int, 0–999) |
| V6 Cryptography | no | No crypto operations introduced |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Unauthenticated score save | Spoofing | `auth.api.getSession()` check at action entry; return `{ error: "Not authenticated." }` |
| Count out of range (negative or huge number) | Tampering | Zod: `z.number().int().min(0).max(999)` |
| Injected chordPair string | Tampering | Zod: `z.string().min(3)` + optional regex; stored as plain text, never interpreted as SQL or rendered as HTML unescaped (React handles XSS by default) |
| IDOR on student score history (ROST-05) | Elevation of privilege | Student detail page already verifies teacher owns studentId via `teacherStudent` check (lines 39–51 of student detail page). Drizzle query scoped to `studentId`, not unconstrained. |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `setInterval` drift over 60s is acceptable for this use case (vs. `Date.now()` delta timing) | Common Pitfalls / Pattern 1 | Cosmetic only — timer might show wrong second for a single tick if tab is backgrounded; not a functional bug |
| A2 | Chord library grouping (value string format per chord) matches what DB expects | Pattern 6 | If values include spaces, `buildChordPairString` would produce `"A minor-G major"` instead of `"Am-G"`; groups would not match across sessions |
| A3 | `z.coerce.number()` or `Number()` conversion is needed for count input before Server Action call | Pitfall 5 | If not handled, Zod `.number()` rejects string; count save always fails |

---

## Open Questions (RESOLVED)

1. **Chord value string format for enharmonic equivalents** — RESOLVED
   - What we know: D-03 mentions "A#/Bb" and "C#/Db" — the chord picker shows both names in the label
   - What's unclear: Should the stored `value` be `"Bb"` or `"A#"`? (Affects history grouping — a user who saves "Bb-G" and another who saves "A#-G" would get separate accordion groups)
   - Recommendation: Pick one canonical form per pitch class (e.g., always sharps: `"A#"`) and label it `"A#/Bb"`. This is Claude's discretion per the CONTEXT.md. **RESOLVED: Use canonical flat notation (Bb/Eb/Ab/Db/Gb) for enharmonics — per Plan 01 Task 1 acceptance criteria.**

2. **"+ Add chord" button in Sequence mode — is the 4th slot optional after being revealed?** — RESOLVED
   - What we know: UI-SPEC says "Fourth slot appears as a '+ Add chord' button that reveals a fourth Select when clicked. All present slots must be filled before Start is enabled."
   - What's unclear: If the user reveals the 4th slot then clears it, can they still start with 3 chords?
   - Recommendation: Once revealed, the 4th slot becomes required (shown and must be filled). A "Remove" affordance is not in scope per D-02 — keep it simple. **RESOLVED: Once revealed, the 4th slot is required (must be filled before Start is enabled) — per Plan 02 Task 1 action spec.**

---

## Sources

### Primary (HIGH confidence)
- `src/lib/db/schema.ts` — `chordTimerScore` table definition verified
- `src/components/roster/score-history-table.tsx` — stub shape confirmed
- `src/app/dashboard/students/[studentId]/page.tsx` — ROST-05 integration point confirmed
- `src/components/dashboard/sidebar.tsx` — teacher nav gaps confirmed
- `src/components/dashboard/mobile-nav.tsx` — mobile nav gaps confirmed
- `src/components/lessons/mark-complete-button.tsx` — mutation + emerald pattern
- `src/components/roster/remove-student-dialog.tsx` — `router.refresh()` pattern confirmed
- `src/app/dashboard/actions.ts` — Server Action shape (auth → Zod → db → return)
- `src/lib/validations/lesson.ts` — plain file Zod schema pattern (no "use server")
- `package.json` — all dependency versions verified
- `vitest.config.ts` — test framework config confirmed
- `.planning/phases/05-chord-change-timer/05-CONTEXT.md` — all locked decisions
- `.planning/phases/05-chord-change-timer/05-UI-SPEC.md` — visual/interaction contract

### Secondary (MEDIUM confidence)
- React documentation on `useEffect` cleanup and StrictMode behavior — established pattern, widely verified

### Tertiary (LOW confidence)
- None — all material claims verified against the live codebase

---

## Metadata

**Confidence breakdown:**
- Codebase findings: HIGH — read directly from source files
- Standard stack: HIGH — verified from package.json
- Architecture patterns: HIGH — extracted from live codebase patterns
- Pitfalls: HIGH (StrictMode cleanup) / MEDIUM (count coercion, chord format)

**Research date:** 2026-05-14
**Valid until:** Phase 5 execution (codebase state current as of this research)
