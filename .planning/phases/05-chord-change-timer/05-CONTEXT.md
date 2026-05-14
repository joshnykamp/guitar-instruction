# Phase 5: Chord Change Timer - Context

**Gathered:** 2026-05-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 5 delivers the full chord change timer feature: a logged-in user picks chords (pair or sequence), runs a 60-second countdown, enters how many changes they made, saves the result, and views their score history grouped by chord combination. Both teachers and students can access the tool.

All work lives under `/dashboard/practice` (new route). The `chordTimerScore` table already exists in the schema from Phase 2's stub. No schema changes needed. The `ScoreHistoryTable` stub component (from Phase 3's student detail page) remains a stub — Phase 5 populates it with real data.

The student dashboard page (`src/app/dashboard/page.tsx`) already queries `chordTimerScore` and shows a simple raw list in the "Practice Tools" section — that display stays as-is (it's a different, simpler view). Phase 5 builds the interactive tool and full grouped history at `/dashboard/practice`.

</domain>

<decisions>
## Implementation Decisions

### Chord Picker UX

- **D-01:** Chord selection uses **shadcn `Select` dropdown** components per slot. The existing `Select` component is in the codebase and dark-themed. No new dependencies needed.
- **D-02:** Pair vs. sequence is toggled via a **segmented control using the existing `Tabs` component** (shadcn). "Pair" tab shows 2 dropdowns; "Sequence" tab shows 3 dropdowns + an optional 4th.
- **D-03:** The chord library includes all four groups: **majors** (A–G# + sharps/flats, 12 total), **minors** (Am–G#m, 12 total), **dominant 7ths** (A7–G#7, 12 total), and **common extras** (maj7, m7, sus2, sus4, aug, dim — 6 qualities × 12 roots = 72). Total ~108 chords. The chord library is a static TypeScript array in a utility file (e.g., `src/lib/chords.ts`) — not stored in the database.

### Timer UI & Flow

- **D-04:** The countdown is displayed as a **large centered number** (e.g., `"60"`, `"59"`, ...) in a high-contrast, readable style. No progress ring or bar.
- **D-05:** A **Cancel button** is visible during the timer session. Cancel aborts without saving and returns to the chord picker state. A Restart button resets the countdown to 60 without leaving the session.
- **D-06:** When the timer hits 0, the UI **transitions inline** (same component state, no modal/navigation) to show: a summary line ("60 seconds · Am → G"), a numeric input for the change count, and a Save button. The user types or increments their count and saves. On successful save, the component shows a confirmation ("Saved! 42 changes") with a "Run another session" button.

### Score History Display

- **D-07:** Score history is displayed as an **accordion** (collapsible sections per chord combination). Each accordion header shows: chord combo name (e.g., "Am → G"), personal best, and last score. Expanded body shows all past scores for that combo in a mini-table (Date, Count columns), newest first.
- **D-08:** The history section lives **below the timer** on the same `/dashboard/practice` page. After saving a score, the history refreshes to include the new entry. The "Run another session" button resets the timer component to the picker state.
- **D-09:** The shadcn `Tabs` component can be reused for the Pair/Sequence toggle. For the accordion, use a simple controlled expand/collapse with React state — no shadcn Accordion component is needed (avoid introducing a new shadcn primitive if a basic open/close suffices).

### Page Structure & State Management

- **D-10:** Timer in-session state (selected chords, countdown running, elapsed seconds, post-session count input) is managed with **React `useState` + `useEffect`** in a single `ChordTimerClient` component. No Zustand — the state is fully local and ephemeral. The CLAUDE.md stack doc lists Zustand as recommended for this feature, but given the state doesn't cross component boundaries, plain React state is sufficient and avoids a new dependency.
- **D-11:** Route: `/dashboard/practice` — new page at `src/app/dashboard/practice/page.tsx`. This is a Server Component that fetches the user's score history server-side and passes it to `ChordTimerClient` as props. The chord library is a static import.
- **D-12:** After saving a score, show "Saved! [N] changes for [chord combo]" inline, then offer "Run another session" button. The "Run another session" click resets the `ChordTimerClient` state to the picker. History section calls `router.refresh()` (Next.js) after save to fetch updated scores from the server — consistent with the `MarkCompleteButton` pattern from Phase 2.
- **D-13:** Both **teacher and student sidebars** get a "Practice Tools" nav item pointing to `/dashboard/practice`. Requirements say any logged-in user can use the timer. The student sidebar already has the link stubbed; Phase 5 adds it to the teacher sidebar as well.

### Claude's Discretion

- The chord library file structure (`src/lib/chords.ts`) — how chords are organized and named within the static array (e.g., `{ value: "Am", label: "A minor" }`).
- Whether the accordion expand/collapse uses a simple CSS `height` transition or a plain conditional render.
- Copy for the empty state on the practice page when the user has no score history yet.
- The exact visual layout of the practice page (timer section above, score history section below — content order is decided; visual spacing and card borders are at Claude's discretion).
- Numeric input for count entry: whether it's a plain `<input type="number">` or uses +/- buttons alongside it.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project and Requirements
- `.planning/ROADMAP.md` — Phase 5 goal, success criteria, and requirement IDs (CHOR-01 through CHOR-07)
- `.planning/REQUIREMENTS.md` — CHOR-01 through CHOR-07 definitions; ROST-05 (teacher views student's chord timer history — Phase 5 must populate `ScoreHistoryTable`)
- `.planning/PROJECT.md` — Core value, constraints (dark mode hard requirement, browser-only, no Zustand introduction needed)

### Existing Foundation — Read These
- `src/lib/db/schema.ts` — `chordTimerScore` table definition (already exists; `chordPair` stores e.g. `"Am-G"` or `"C-G-Am-F"`). **No schema changes needed.**
- `src/components/roster/score-history-table.tsx` — Phase 3 stub; Phase 5 populates the `<tbody>` with real data from `chordTimerScore` query
- `src/app/dashboard/page.tsx` — Student dashboard already queries `chordTimerScore` for a simple list in "Practice Tools" section — do NOT modify this display; the full grouped history lives at `/dashboard/practice`
- `src/components/lessons/mark-complete-button.tsx` — `router.refresh()` pattern for post-Server-Action data refresh (replicate this pattern for score save)
- `src/app/dashboard/assignments/page.tsx` — Server Action + Drizzle query pattern reference

### UI Components Available
- `src/components/ui/select.tsx` — For chord dropdowns (shadcn Select)
- `src/components/ui/tabs.tsx` — For Pair / Sequence toggle (shadcn Tabs)
- `src/components/ui/button.tsx` — Start, Cancel, Restart, Save, Run Again buttons
- `src/components/ui/input.tsx` — Count entry after timer ends
- `src/components/dashboard/empty-state.tsx` — Empty state when no score history exists

### Navigation
- `src/components/dashboard/sidebar.tsx` — Phase 5 adds "Practice Tools" to `teacherNavItems` (already in `studentNavItems`); uses `Music` or `Timer` lucide icon

### Prior Phase Context
- `.planning/phases/02-lesson-content-and-delivery-slice/02-CONTEXT.md` — Server Action pattern, Zod schema location (`src/lib/validations/`), `router.refresh()` post-mutation pattern
- `.planning/phases/03-roster-and-student-onboarding/03-CONTEXT.md` — `ScoreHistoryTable` stub decisions (D-14, D-15): the stub column structure (Chord Combination, Count, Date) must be matched

### Stack
- `CLAUDE.md` — Full stack table; confirms TanStack Query installed, Zustand NOT installed (and not needed per D-10)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/select.tsx` — Shadcn Select for chord dropdowns; dark-themed, ready to use
- `src/components/ui/tabs.tsx` — Shadcn Tabs for Pair/Sequence toggle; dark-themed
- `src/components/ui/button.tsx` — All action buttons (Start, Cancel, Restart, Save, "Run another session")
- `src/components/ui/input.tsx` — Count entry field post-timer
- `src/components/dashboard/empty-state.tsx` — Empty state (icon, heading, body) for no-history state
- `src/components/roster/score-history-table.tsx` — Stub: Phase 5 passes `scores: ChordTimerScore[]` prop and renders rows; the table columns (Chord Combination, Count, Date) are already defined
- `src/lib/utils.ts` — `cn()` for class merging

### Established Patterns
- **Server Component data fetch:** `auth.api.getSession({ headers: await headers() })` + Drizzle query → pass data as props to Client Component
- **Client component post-mutation refresh:** `router.refresh()` after Server Action (see `MarkCompleteButton`)
- **Server Actions:** `"use server"` files export only async functions; Zod validation schemas in `src/lib/validations/`; return `{ error: string } | { success: true }`
- **Sidebar nav items:** Static array of `{ label, icon, href }` objects; `pathname === item.href` active check; add `Timer` or `Music` icon from lucide-react
- **Dark theme:** All new components follow existing dark theme — no `dark:` class needed if using shadcn primitives; use `text-foreground`, `text-muted-foreground`, `bg-card`, `border-border`

### Integration Points
- `src/app/dashboard/practice/page.tsx` — NEW Server Component; queries `chordTimerScore` ordered by `recordedAt DESC`, passes to `ChordTimerClient`
- `src/components/chord-timer/chord-timer-client.tsx` — NEW Client Component (`"use client"`); contains all timer state machine logic (picker → running → entry → saved → reset)
- `src/lib/chords.ts` — NEW static chord library; imported by `ChordTimerClient`
- `src/lib/validations/chord-timer.ts` — NEW Zod schema for score save action
- `src/app/dashboard/practice/actions.ts` — NEW Server Action: `saveChordTimerScore(userId, chordPair, count)`
- `src/components/dashboard/sidebar.tsx` — Add `{ label: "Practice Tools", icon: Timer, href: "/dashboard/practice" }` to `teacherNavItems`
- `src/components/roster/score-history-table.tsx` — Phase 5 adds real data rendering; the teacher's student detail page at `/dashboard/students/[studentId]` calls this component — Phase 5 must also update the page to pass real score data

</code_context>

<specifics>
## Specific Ideas

- The chord combo string stored in `chordPair` uses dash-separated format: `"Am-G"` for a pair, `"C-G-Am-F"` for a sequence (already established in the schema comment from Phase 2). The chord library should produce values in this format.
- The `ScoreHistoryTable` stub on the teacher's student detail page (`/dashboard/students/[studentId]/page.tsx`) currently renders an empty `<tbody>`. Phase 5 must update that page to query `chordTimerScore` for the viewed student and pass rows to `ScoreHistoryTable`. This satisfies ROST-05.
- The student dashboard's "Practice Tools" section (`src/app/dashboard/page.tsx`) already shows a simple score list — this is a lightweight summary, not the full grouped history. Leave it as-is; it will naturally show real data once Phase 5 saves scores.

</specifics>

<deferred>
## Deferred Ideas

- Zustand store for chord timer — judged unnecessary; plain React state covers the requirement. If the chord timer gains cross-session or cross-component state needs in v2, Zustand can be added then.
- Improvement chart (line/bar chart per chord combination) — high effort, no charting library installed. The "best score + last score" summary in the accordion header satisfies the "track improvement" requirement for v1.
- Mobile nav: the mobile nav (`src/components/dashboard/mobile-nav.tsx`) may also need a Practice Tools link. Leaving to Claude's discretion — add it if the mobile nav mirrors the sidebar.

</deferred>

---

*Phase: 5-Chord Change Timer*
*Context gathered: 2026-05-14*
