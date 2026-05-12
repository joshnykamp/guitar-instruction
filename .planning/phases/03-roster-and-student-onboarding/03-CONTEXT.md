# Phase 3: Roster and Student Onboarding - Context

**Gathered:** 2026-05-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 3 delivers the full teacher roster workflow and student onboarding: teachers generate a shareable invite link (with a 6-char join code), students redeem the code at registration or via a logged-in "Join a teacher" page, and teachers can view their student roster as a card grid, remove students (with confirmation), and navigate to a per-student detail page. A score history stub page (empty state, correct structure) is built now so Phase 5 can fill it in with real chord timer data.

No chord timer logic, no lesson assignment changes, no bulk operations, no email notifications on join — those are Phase 5, future phases, or v2 respectively.

</domain>

<decisions>
## Implementation Decisions

### Invite Link & Join Code Design

- **D-01:** The invite link and the join code are the **same token, two UX forms**. One `teacherInvite` row per active invite. The join code is a 6-char alphanumeric string (e.g. `ABC123`) embedded in the invite URL path (`/join/[code]`). Teacher can share the full URL or just the code for manual entry.
- **D-02:** Invite expires after **7 days**. Expiry is shown on the roster page next to the code.
- **D-03:** A teacher can have **one active invite at a time**. Generating a new one invalidates (marks expired) the previous active invite immediately.
- **D-04:** Join is **auto-add on redemption** — student redeems code → `teacherStudent` row inserted immediately. No teacher approval step.

### Token Storage

- **D-05:** New **`teacherInvite`** table in schema: `id`, `teacherId`, `code` (6-char alphanumeric, unique), `expiresAt`, `usedAt` (nullable — null means unused), `createdAt`.
- **D-06:** Join code format: **6-char uppercase alphanumeric** (e.g. `ABC123`). Generated with `crypto.randomBytes` + base36 encoding, stored as the short code. The `/join/[code]` route uses the code directly.
- **D-07:** Join flow has two entry points:
  1. **At registration:** Student registration form has an optional "Join code" field. If valid code provided, `teacherStudent` row inserted after account creation.
  2. **Logged-in "Join a teacher" page:** Logged-in students can navigate to `/dashboard/join` and enter a code there.
  3. **Invite link:** `/join/[code]` — if not logged in, redirects to registration with the code pre-filled in the form; if logged in, directly redeems the code.
- **D-08:** If a student tries to redeem a code for a teacher they're already connected to: show **"Already connected to this teacher"** message and redirect to dashboard. No duplicate row inserted (unique constraint on `teacherStudent` already prevents this).
- **D-09:** Invalid or expired code: show a clear error message on the join page ("This code is invalid or has expired. Ask your teacher for a new link.").

### Roster UI

- **D-10:** Roster is displayed as a **student card grid**. Each card shows: avatar (initials fallback if no image), student name, email, and a **Remove** button.
- **D-11:** No "View scores" link on the student card in Phase 3. The card links to the student detail page (`/dashboard/students/[studentId]`).
- **D-12:** The **invite link block** appears at the **top of the roster page**, above the student grid. It shows: the full shareable URL (copy button), the 6-char code, time until expiry, and a **Regenerate** button. Regenerating invalidates the current code and creates a new one.
- **D-13:** **Remove student** requires a **confirmation dialog** (shadcn `Dialog`): "Remove [Name] from your roster? This won't delete their account." Confirm proceeds; cancel closes. No undo after confirmation.

### Score History (Phase 3 Stub)

- **D-14:** Phase 3 builds a **student detail page** at `/dashboard/students/[studentId]`. The student card on the roster links to it. It shows the student's name, email, and a "Chord Timer Score History" section with an empty-state message ("No scores yet — the student hasn't used the chord timer") and a correctly-structured empty table (columns: Chord Combination, Count, Date).
- **D-15:** Phase 5 fills in the score history table with real data by querying `chordTimerScore` — the table structure from Phase 3's stub must match. Phase 3 does NOT query `chordTimerScore` (no data exists yet).

### Claude's Discretion

- Empty state copy for roster page when no students yet: friendly message explaining how to use the invite link above.
- The join success message wording after a student redeems a code.
- Whether to use shadcn `Avatar` component (already available from Phase 1/2 codebase) for student cards — preferred since it exists.
- Code generation: uppercase alphanumeric, exclude visually ambiguous characters (0/O, 1/I/l) for better readability.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project and Requirements
- `.planning/ROADMAP.md` — Phase 3 goal, success criteria, and requirement IDs (ROST-01 through ROST-05)
- `.planning/REQUIREMENTS.md` — ROST-01 through ROST-05 definitions
- `.planning/PROJECT.md` — Core value, constraints (dark mode hard requirement, browser-only)

### Existing Foundation
- `src/lib/db/schema.ts` — Current schema: `teacherStudent` join table (already exists, Phase 3 adds `teacherInvite` table). `chordTimerScore` stub table already defined (Phase 5 populates it).
- `src/lib/auth.ts` — Better Auth server config; Resend already wired for password reset emails — same `resend` instance available for any invite emails if needed
- `src/lib/auth-client.ts` — Better Auth client exports
- `.planning/phases/02-lesson-content-and-delivery-slice/02-CONTEXT.md` — Phase 2 decisions: Server Action pattern, Zod schema location, form patterns, route structure

### Stack
- `CLAUDE.md` — Full stack table: Drizzle ORM + Neon, shadcn/ui components, React Hook Form + Zod, Server Actions pattern, Resend for email

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ui/` — Button, Card, Input, Label, Dialog, Avatar, DropdownMenu — all available, dark-themed. Avatar component for student cards.
- `src/components/dashboard/empty-state.tsx` — Reusable empty state component, works for both roster empty state and score history empty state.
- `src/lib/utils.ts` — `cn()` utility (clsx + tailwind-merge)
- `src/lib/validations/auth.ts` and `src/lib/validations/lesson.ts` — Pattern for Zod schemas: keep in `src/lib/validations/`, NOT in `"use server"` files.
- `src/app/dashboard/assignments/actions.ts` — Server Action pattern: import schema from validations, `auth.api.getSession()` for auth, return `{ error: string } | { success: true }`.

### Established Patterns
- Server Actions: `"use server"` files export only async functions; Zod schemas live in `src/lib/validations/`
- Forms: React Hook Form + Zod resolver + Server Action submission
- Session access in Server Components: `auth.api.getSession({ headers: await headers() })`
- Dark theme: all new pages/components use `dark:` Tailwind variants; follow existing dashboard layout
- Route groups: dashboard pages in `src/app/dashboard/`; public join page in `src/app/(auth)/` or a new `src/app/join/` route

### Integration Points
- `src/app/dashboard/layout.tsx` — Phase 3 adds `/dashboard/students/` route tree and `/dashboard/join` route
- `src/components/dashboard/sidebar.tsx` — Teacher sidebar needs a "Students" nav item wired to `/dashboard/students` (may already be stubbed from Phase 1)
- `src/lib/db/schema.ts` — Phase 3 adds `teacherInvite` table; re-uses existing `teacherStudent` join table
- `src/middleware.ts` — Already protects `/dashboard` — no changes needed. `/join/[code]` is public (handles both logged-in and not-logged-in users at the page level).

</code_context>

<specifics>
## Specific Ideas

- The `/join/[code]` route should be public (not middleware-protected). Handle the two cases at the page level: if session exists → redeem and redirect; if no session → redirect to `/register?joinCode=[code]` with the code pre-filled.
- The 6-char code should exclude visually ambiguous characters (0, O, 1, I, l) to reduce student confusion when typing manually.
- The `teacherInvite` table needs an index on `code` (for fast lookup during redemption) and `teacherId` (for finding the teacher's active invite).
- When a teacher removes a student, the `teacherStudent` row is deleted. Existing lesson assignments between this teacher and student are NOT deleted (per ROST-04 — "ending the teacher-student relationship", not deleting assignment history).

</specifics>

<deferred>
## Deferred Ideas

- Email notification when a student joins via invite link — v2 requirement (NOTF-01 scope)
- Teacher approval step before student joins roster — not in ROST-01/02 requirements; too much friction for a private teacher context
- Multiple active invite links — Phase 3 keeps it simple (one at a time)
- Bulk student operations (bulk remove, bulk assign lessons) — future phase when roster is larger
- Student search/filter on roster page — v2 when roster scales

</deferred>

---

*Phase: 3-Roster and Student Onboarding*
*Context gathered: 2026-05-11*
