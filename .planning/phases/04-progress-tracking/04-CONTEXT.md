# Phase 4: Progress Tracking - Context

**Gathered:** 2026-05-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 4 delivers PROG-02: teachers can view a per-student summary of all assigned lessons and their completion status. The teacher's lesson detail page (`/dashboard/lessons/[id]`) already satisfies PROG-01 (which students completed a lesson and when) via the existing Assignments section — that section is left as-is. Phase 4's only net-new work is adding an "Assigned Lessons" section to the existing student detail page at `/dashboard/students/[studentId]`.

No schema changes, no new routes, no new tables — the `assignment` and `lessonCompletion` tables already have all necessary data.

</domain>

<decisions>
## Implementation Decisions

### PROG-01 — Lesson Completion by Student

- **D-01:** PROG-01 is **already satisfied** by the existing teacher lesson detail page (`/dashboard/lessons/[id]`). The Assignments section currently shows each assigned student with a completion badge ("Completed [date]" or "In progress"). Phase 4 does NOT modify this page — it is considered complete for PROG-01.

### PROG-02 — Per-Student Lesson Summary

- **D-02:** The per-student summary lives on the **existing student detail page** at `/dashboard/students/[studentId]` (built in Phase 3). No new route is needed.
- **D-03:** Phase 4 adds an **"Assigned Lessons" section** to the student detail page, positioned above the existing "Chord Timer Score History" stub.
- **D-04:** The assigned lessons summary is a **table** with columns: Lesson (linked to `/dashboard/lessons/[id]`), Assigned Date, Status (badge: "Completed [date]" or "In progress") — consistent with the assignments history page style already in the codebase.
- **D-05:** The query must be scoped to **this teacher's assignments for this student only** — a three-way JOIN: `assignment` → `lesson` (for title and id) → `lessonCompletion` (for completion status). Filter by `assignment.teacherId = session.user.id` AND `assignment.studentId = studentId`. Use `leftJoin` on `lessonCompletion` (matches the existing assignments page pattern).
- **D-06:** Data is queried **server-side** in the page component, consistent with the assignments page pattern. No TanStack Query or client-side fetching.
- **D-07:** Empty state: if no lessons have been assigned to this student by this teacher, show a message like "No lessons assigned yet." using the existing `EmptyState` component.
- **D-08:** Order the assigned lessons by `assignment.createdAt DESC` (most recent first).

### Claude's Discretion

- The student detail page layout (header, back button, separator) is already established from Phase 3 — match the existing structure.
- Badge styling: use the same emerald "Completed" badge and secondary "In progress" badge as the assignments page (`bg-emerald-400/10 text-emerald-400` and `variant="secondary"`).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project and Requirements
- `.planning/ROADMAP.md` — Phase 4 goal, success criteria, and requirement IDs (PROG-01, PROG-02)
- `.planning/REQUIREMENTS.md` — PROG-01, PROG-02 definitions
- `.planning/PROJECT.md` — Core value, constraints (dark mode hard requirement, browser-only)

### Existing Foundation — Read These
- `src/lib/db/schema.ts` — `assignment`, `lessonCompletion`, `lesson`, `user`, `teacherStudent` table definitions (no changes needed in Phase 4)
- `src/app/dashboard/students/[studentId]/page.tsx` — Phase 3 student detail page (Phase 4 adds to this file)
- `src/app/dashboard/assignments/page.tsx` — Reference: three-way JOIN pattern (`assignment` + `lesson` + `user` + `lessonCompletion`), badge styling, table UI pattern
- `src/app/dashboard/lessons/[id]/page.tsx` — Teacher view Assignments section (PROG-01 already satisfied here — do NOT modify)

### Prior Phase Context
- `.planning/phases/03-roster-and-student-onboarding/03-CONTEXT.md` — Phase 3 decisions: student detail page structure, IDOR protection pattern (T-03-11), Server Action pattern, route structure

### Stack
- `CLAUDE.md` — Full stack table: Drizzle ORM + Neon, shadcn/ui, Server Components pattern, dark mode enforcement

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/dashboard/empty-state.tsx` — Use for "No lessons assigned yet" empty state
- `src/components/ui/badge.tsx` — Emerald "Completed" badge + secondary "In progress" badge (already styled in assignments page)
- `src/components/ui/separator.tsx` — Used in student detail page for section dividers
- `src/components/ui/table.tsx` (or inline table HTML) — Follow the pattern from assignments page which uses plain `<table>` HTML with Tailwind, not the shadcn Table component
- `src/lib/db/schema.ts` — All needed tables already exist: `assignment`, `lessonCompletion`, `lesson`, `user`

### Established Patterns
- Server Components: `auth.api.getSession({ headers: await headers() })` for session access
- IDOR protection: verify `teacherStudent` ownership before rendering any student data (Phase 3 already does this)
- Left join for optional completion status: `leftJoin(lessonCompletion, eq(lessonCompletion.assignmentId, assignment.id))`
- Badge pattern: `bg-emerald-400/10 text-emerald-400 border-0` for completed, `variant="secondary"` for pending
- Inline table HTML with `border border-border`, `bg-muted/50` header, `border-b border-border` rows

### Integration Points
- `src/app/dashboard/students/[studentId]/page.tsx` — Phase 4 adds the "Assigned Lessons" query and section UI to this file; existing structure (back link, avatar, profile info, separator, score history stub) stays untouched
- `src/lib/db/schema.ts` — No changes needed; all tables and relations are already defined

</code_context>

<specifics>
## Specific Ideas

- The "Assigned Lessons" section header should match the "Chord Timer Score History" heading style already on the student detail page.
- Table columns: **Lesson** (clickable link to `/dashboard/lessons/[id]`), **Assigned**, **Status** — mirrors the assignments history page columns (Lesson, Student, Assigned, Completion) but drops the Student column (already on a per-student page).
- The Assigned Lessons section should appear **above** the Chord Timer Score History section on the student detail page (lesson context is more primary than chord timer scores at this stage of the product).

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 4-Progress Tracking*
*Context gathered: 2026-05-14*
