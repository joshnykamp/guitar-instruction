# Phase 2: Lesson Content and Delivery Slice - Context

**Gathered:** 2026-05-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 2 delivers the full core product loop: teacher creates a lesson with ordered sections (notes, YouTube embed, tab content, practice goals), assigns it to a student, and the student can open, read, and mark it complete. Also includes a minimal "add student by email" action so teachers can populate their roster for Phase 2 testing (Phase 3 replaces this with invite links and join codes).

No invite flows, no join codes, no roster management UI beyond the minimal email-link action — those are Phase 3.

</domain>

<decisions>
## Implementation Decisions

### Lesson Section Types

- **D-01:** YouTube sections — teacher pastes a video URL (e.g. `https://youtu.be/abc123` or `https://www.youtube.com/watch?v=abc123`). The app extracts the video ID and renders a responsive YouTube iframe embed. No raw `<iframe>` paste.
- **D-02:** Tab sections support two formats: (1) plain text (ASCII tab notation in a `<pre>`-style display), and (2) Guitar Pro file upload (`.gp` / `.gpx` files stored via UploadThing, displayed as a download link). No image upload for tabs in Phase 2.
- **D-03:** Notes sections are rich text or plain textarea — planner decides the simplest approach that renders well.
- **D-04:** Practice goals are a simple text area (one goal per section, or a list — planner decides).
- **D-05:** Section order is fixed at creation time. No drag-and-drop or reordering in Phase 2.

### Lesson Builder UX

- **D-06:** Teachers build lessons using an **add-section flow**: start with a title, then click "Add section" to choose a section type (Notes / YouTube / Tab / Practice Goals) and fill it in. Each section is added sequentially.
- **D-07:** A lesson can have multiple sections of any type in any combination (e.g. Notes → YouTube → Tab → Goals, or Notes → Notes → YouTube).

### Assignment Flow

- **D-08:** Assignment is accessible from **two entry points**: (1) a button on the lesson detail page ("Assign to student"), and (2) a dedicated Assignments page where the teacher selects a lesson + student.
- **D-09:** The student picker is scoped to the teacher's own roster (via the `teacherStudent` join table). Since no roster data exists until Phase 3's invite flow, Phase 2 includes a minimal **"Add student by email"** action that creates a `teacherStudent` row directly — no invite email, no join code. This is a dev/testing convenience; Phase 3 replaces it with the proper onboarding flow.
- **D-10:** In Phase 2, a lesson can be assigned to one student at a time (no bulk assignment). Each assignment creates one row.

### Student Lesson View

- **D-11:** Student lesson detail uses a **tabbed layout** — each section type gets its own tab (Notes / Video / Tab / Goals). Student clicks between tabs to read the lesson content.
- **D-12:** Mark-complete appears in **two places**: (1) a button on the lesson detail page, and (2) a button on the student's lesson list (index) page alongside each lesson card. After marking complete, the button changes to a "✓ Completed" state with a timestamp.

### Claude's Discretion

- Notes section rendering: simple `<textarea>`-backed display or markdown — planner picks the simplest approach.
- Practice goals: single textarea or bulleted list input — planner decides.
- Empty state copy for the "no students in roster yet" scenario on the assignment dropdown.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project and Requirements
- `.planning/ROADMAP.md` — Phase 2 goal, success criteria, and requirement IDs
- `.planning/REQUIREMENTS.md` — LESS-01 through LESS-08, STUD-01 through STUD-04
- `.planning/PROJECT.md` — Core value, constraints (YouTube embeds only, no video hosting, dark mode hard requirement)

### Existing Foundation (Phase 1)
- `src/lib/db/schema.ts` — Current schema: `user` (with `role`), `session`, `account`, `verification`, `teacherStudent`. Phase 2 adds `lesson`, `lessonSection`, `assignment`, `lessonCompletion` tables.
- `src/lib/auth.ts` — Better Auth server config; use `auth.api.getSession()` in Server Components for session access
- `src/lib/auth-client.ts` — Better Auth client exports (`useSession`, `signOut`)
- `.planning/phases/01-auth-and-dark-theme-foundation/01-CONTEXT.md` — Phase 1 decisions: dark theme pattern, Server Action pattern, route protection pattern
- `.planning/phases/01-auth-and-dark-theme-foundation/01-01-SUMMARY.md` — Established patterns: Drizzle db instance, auth middleware, `cn()` utility

### Stack
- `CLAUDE.md` — Full stack table: UploadThing 7.7.x for file uploads, Drizzle ORM + Neon, shadcn/ui components, TanStack Query for client-side data, Zod + React Hook Form for forms

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/` — Button, Card, Input, Label, RadioGroup, Separator, Sheet, Avatar, DropdownMenu — all available, dark-themed
- `src/components/dashboard/sidebar.tsx` — Sidebar has nav item slots for "Lessons" (teacher) and "My Lessons" (student) already stubbed — Phase 2 wires these to real routes
- `src/components/dashboard/empty-state.tsx` — Reusable empty state component for lesson lists
- `src/lib/utils.ts` — `cn()` utility (clsx + tailwind-merge)
- `src/lib/validations/auth.ts` — Pattern: keep Zod schemas in `src/lib/validations/` (NOT in `"use server"` files)
- `src/app/(auth)/register/actions.ts` — Pattern: Server Actions import schema from `src/lib/validations/`, export only async functions

### Established Patterns
- Server Actions: `"use server"` files export only async functions; schemas live in `src/lib/validations/`
- Forms: React Hook Form + Zod resolver + Server Action submission (see `register-form.tsx`)
- Session access in Server Components: `auth.api.getSession({ headers: await headers() })`
- Dark theme: all new pages/components use `dark:` Tailwind variants; follow existing dashboard layout pattern
- Route groups: auth pages in `src/app/(auth)/`, dashboard pages in `src/app/dashboard/`

### Integration Points
- `src/app/dashboard/page.tsx` — Teacher's lesson list and student's lesson list will replace the current empty states
- `src/app/dashboard/layout.tsx` — Phase 2 pages live under `/dashboard/lessons/`, `/dashboard/assignments/`
- `src/lib/db/schema.ts` — Phase 2 adds new tables; follow existing pgTable pattern with Drizzle indexes
- `src/middleware.ts` — Already protects `/dashboard` — no changes needed for Phase 2 routes

</code_context>

<specifics>
## Specific Ideas

- YouTube URL parsing: extract video ID from both `youtu.be/ID` and `youtube.com/watch?v=ID` formats. Render as a responsive 16:9 iframe embed.
- Guitar Pro files: store via UploadThing, display as a styled download link (filename + file size). No in-browser playback — out of scope (CLAUDE.md "Out of Scope").
- The "Add student by email" action (D-09) should be visually distinct from Phase 3's proper invite flow — label it something like "Add student directly (testing)" so it's clearly a dev convenience.

</specifics>

<deferred>
## Deferred Ideas

- Image uploads for tab sections — Phase 3 or later
- Bulk lesson assignment (assign to multiple students at once) — Phase 3 when roster exists
- Email notifications when a lesson is assigned — v2 requirement (NOTF-02)
- Drag-and-drop section reordering — future phase

</deferred>

---

*Phase: 2-Lesson Content and Delivery Slice*
*Context gathered: 2026-05-11*
