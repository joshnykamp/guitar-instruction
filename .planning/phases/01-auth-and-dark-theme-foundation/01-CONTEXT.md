# Phase 1: Auth and Dark Theme Foundation - Context

**Gathered:** 2026-05-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 1 delivers: user registration (email/password + Google OAuth) with role assignment at account creation, session persistence, password reset via email, a shared dashboard stub with role-contextual navigation, middleware-enforced auth protection, and the dark theme baseline established from the first request. No lesson content, no roster management, no invite flows — those are Phase 2 and 3.

</domain>

<decisions>
## Implementation Decisions

### Role Selection at Signup

- **D-01:** Email/password signup includes a teacher/student radio toggle directly on the registration form. Role is captured at signup time, not post-signup.
- **D-02:** Google OAuth users complete a one-time post-OAuth role selection step (a minimal page: "Are you a teacher or student?") before entering the app. This step runs on first login only; subsequent logins skip it.
- **D-03:** Both teacher and student roles are available at self-registration in Phase 1. Students who register without an invite land in the app as students but with no teacher connection yet — that connection happens in Phase 3.

### Post-Auth Routing

- **D-04:** All authenticated users land on a single `/dashboard` route. The page renders role-contextual content: teachers and students see different navigation items and placeholder sections. No separate `/teacher` and `/student` route trees in Phase 1.
- **D-05:** The Phase 1 dashboard stub shows a nav skeleton with role-appropriate links (e.g., Teachers see: Students, Lessons, Resources; Students see: My Lessons, Resources). Content areas show empty states — navigation structure is established for Phase 2 to fill in.
- **D-06:** Post-OAuth role selection redirects directly to `/dashboard` upon completion. No intermediate welcome page.
- **D-07:** The root `/` redirects to `/dashboard` for authenticated users and to `/login` for unauthenticated users. No public landing page in Phase 1.

### Dark Theme

- **D-08:** Dark mode is the default; a light mode toggle is available. `next-themes` wired with `defaultTheme="dark"`. The toggle must be accessible from the layout (e.g., header or sidebar).
- **D-09:** `color-scheme: dark` is set on the `<html>` element in the root layout — not in `globals.css` — to prevent browser-default light leakage in YouTube iframes and file inputs before CSS loads. Use `suppressHydrationWarning` on `<html>` for next-themes compatibility.

### Protected Route Pattern

- **D-10:** Authentication is enforced in Next.js `middleware.ts`. The middleware checks for a valid session and redirects unauthenticated users to `/login`. Protected path prefix: `/dashboard` (and any future `/app/*` paths).
- **D-11:** Role-based access control is NOT in middleware for Phase 1. Middleware handles auth only. Role-contextual branching happens at the page/component level inside `/dashboard`. (Middleware role enforcement is appropriate when distinct `/teacher/*` and `/student/*` route trees exist — that's a future phase decision.)

### Claude's Discretion

- **Dashboard stub content:** Nav skeleton with role-appropriate links (D-05) — user said "you decide." Planner should implement a sidebar or top nav with empty sections, not a blank page.
- **Dark theme implementation:** `shadcn/ui` dark theme as the CSS variable base for components; Tailwind `dark:` variants for custom overrides. User said "you decide." This matches the stack's shadcn/ui + Tailwind v4 setup.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project and Requirements
- `.planning/ROADMAP.md` — Phase 1 goal, success criteria, and phase dependency
- `.planning/REQUIREMENTS.md` — AUTH-01 through AUTH-06 and UI-01, UI-02 (all Phase 1 requirements)
- `.planning/PROJECT.md` — Core value, constraints (dark mode hard requirement, browser-only, no billing)

### Stack Decisions (from CLAUDE.md)
- `CLAUDE.md` — Technology stack table: Better Auth 1.6.x + Organization plugin, Next.js 15.x, Drizzle ORM + Neon, Tailwind CSS v4, shadcn/ui, next-themes 0.4.x, Resend for email

### Prior Context (from STATE.md accumulated decisions)
- `.planning/STATE.md` §Accumulated Context → Decisions — Two Phase 1 decisions already locked: (1) Better Auth Organization plugin + custom TeacherStudent join table (never a simple role enum); (2) `color-scheme: dark` on `<html>` from day one.

No external ADRs or spec files — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None — greenfield project. No existing components, hooks, or utilities.

### Established Patterns
- None yet — Phase 1 establishes the patterns all subsequent phases will follow.

### Integration Points
- Phase 1 lays the foundation: auth session, role model, dark theme, and route protection are the integration points that Phases 2–6 build on top of.

</code_context>

<specifics>
## Specific Ideas

- Better Auth Organization plugin must be integrated with a custom `TeacherStudent` join table (not a simple role enum). This interaction should be spiked early in Phase 1 planning per the STATE.md blocker note.
- The `color-scheme: dark` on `<html>` is specifically required to prevent light leakage in YouTube iframes (used in Phase 2) and file inputs (used for tab uploads in Phase 2). Phase 1 must get this right so Phase 2 doesn't regress it.
- The light mode toggle (D-08) should be placed consistently — header or sidebar — so it's available across all pages without re-implementing per-page.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 1-Auth and Dark Theme Foundation*
*Context gathered: 2026-05-10*
