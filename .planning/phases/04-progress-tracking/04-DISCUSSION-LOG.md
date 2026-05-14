# Phase 4: Progress Tracking - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-14
**Phase:** 4-Progress Tracking
**Areas discussed:** Where Progress Lives, Completion View Layout, Student Summary Surface

---

## Where Progress Lives

| Option | Description | Selected |
|--------|-------------|----------|
| On the lesson detail page | Add completion visibility to /dashboard/lessons/[id] — no new route needed | ✓ |
| Separate /progress sub-route | Dedicated /dashboard/lessons/[id]/progress route | |
| You decide | Claude picks the most natural approach | |

**User's choice:** On the lesson detail page

---

| Option | Description | Selected |
|--------|-------------|----------|
| Teacher-only | Conditionally rendered for role === 'teacher' | ✓ |
| Visible to all | Students could also see who completed the lesson | |

**User's choice:** Teacher-only

---

| Option | Description | Selected |
|--------|-------------|----------|
| Server-side in the page component | Consistent with assignments page pattern | ✓ |
| Client-side fetch with TanStack Query | Loads content first, fetches completion data separately | |

**User's choice:** Server-side in the page component

---

## Completion View Layout

| Option | Description | Selected |
|--------|-------------|----------|
| It already satisfies PROG-01 | Existing Assignments section shows name + badge with timestamp | ✓ |
| Enhance the existing Assignments section | Add summary count, sorting, or student links | |
| Replace with a richer completion table | Rebuild as a proper table consistent with assignments history page | |

**User's choice:** It already satisfies PROG-01
**Notes:** Upon reading the existing lesson detail page code, the teacher view already has an Assignments section with student names, assigned dates, and completion badges (emerald "Completed [date]" or secondary "In progress"). PROG-01 is fully satisfied by existing code.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Leave it as-is | Phase 4 focuses exclusively on PROG-02 | ✓ |
| Add a completion count summary | '2 of 4 students completed' above the rows | |
| Add student name links to their detail pages | Link each row to /dashboard/students/[studentId] | |

**User's choice:** Leave it as-is

---

## Student Summary Surface

| Option | Description | Selected |
|--------|-------------|----------|
| Add to the existing student detail page | Natural home for all per-student info; Phase 3 built the stub | |
| A separate /progress sub-route | Cleaner separation but splits info across two URLs | |
| You decide | Claude picks the most natural location | ✓ |

**User's choice:** You decide (Claude discretion)
**Notes:** Claude decided to add the section to the existing student detail page — same reasoning as recommended option A.

---

| Option | Description | Selected |
|--------|-------------|----------|
| Table with columns: Lesson, Assigned Date, Status | Consistent with assignments history page | ✓ |
| Card grid of assigned lessons | Visual cards with status indicator | |
| Grouped by status (Completed vs. In Progress) | Two sections split by completion state | |

**User's choice:** Table with columns: Lesson, Assigned Date, Status

---

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — lesson title links to /dashboard/lessons/[id] | Jump from student summary into lesson detail | ✓ |
| No — plain text lesson title only | Simpler, no navigation link | |

**User's choice:** Yes — lesson title links to lesson detail page

---

## Claude's Discretion

- Where the per-student summary lives (existing student detail page vs. new route) — user said "you decide"; Claude chose the existing page for consistency.
- Badge styling and section header style — match existing codebase patterns.

## Deferred Ideas

None — discussion stayed within phase scope.
