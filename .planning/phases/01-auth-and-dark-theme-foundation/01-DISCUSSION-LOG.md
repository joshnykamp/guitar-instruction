# Phase 1: Auth and Dark Theme Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-10
**Phase:** 1-Auth and Dark Theme Foundation
**Areas discussed:** Role selection at signup, Post-auth routing, Dark theme approach, Protected route pattern

---

## Role Selection at Signup

### Email/password role capture

| Option | Description | Selected |
|--------|-------------|----------|
| Radio on the signup form | Teacher/student toggle on the registration form | ✓ |
| Post-signup profile step | Role asked in a post-email-verification onboarding step | |
| Separate signup URLs | /signup/teacher vs /signup/student — role implied by URL | |

**User's choice:** Radio on the signup form
**Notes:** Role is captured at registration time, not deferred.

---

### Google OAuth role assignment

| Option | Description | Selected |
|--------|-------------|----------|
| Post-OAuth onboarding step | One-time role selection page after first Google login | ✓ |
| Role selection before OAuth | Pick role first on login page, then click "Continue with Google" | |
| Default to student, promote later | All Google signups start as student | |

**User's choice:** Post-OAuth onboarding step
**Notes:** Runs once on first login only. Subsequent logins skip the step.

---

### Student self-registration in Phase 1

| Option | Description | Selected |
|--------|-------------|----------|
| Both paths in Phase 1 | Students can self-register freely; roster connection deferred to Phase 3 | ✓ |
| Teacher-invite only for students | Student signup path not needed in Phase 1 | |
| You decide | Support both signup roles now | |

**User's choice:** Both paths in Phase 1
**Notes:** Students without a teacher connection are valid accounts — Phase 3 handles the join/invite flow.

---

## Post-Auth Routing

### Teacher landing destination

| Option | Description | Selected |
|--------|-------------|----------|
| Teacher dashboard (/dashboard) | Teacher-specific route | |
| Shared home, role-contextual content | One /dashboard, different content per role | ✓ |
| You decide | Separate /teacher and /student routes | |

**User's choice:** Shared home, role-contextual content
**Notes:** Single /dashboard route, role-contextual rendering. Keeps routing simple for Phase 1.

---

### Phase 1 dashboard stub content

| Option | Description | Selected |
|--------|-------------|----------|
| Role label + placeholder message | "Welcome, Teacher" + "coming soon" | |
| Nav skeleton with role-appropriate links | Empty sections but navigation structure established | |
| You decide | Nav skeleton — sets up structure Phase 2 fills in | ✓ |

**User's choice:** You decide (Claude's discretion)
**Notes:** Nav skeleton approach chosen — establishes the navigation structure that Phase 2 will populate.

---

### Post-OAuth onboarding redirect

| Option | Description | Selected |
|--------|-------------|----------|
| Redirect to /dashboard directly | Same flow as email/password login | ✓ |
| Show a /welcome page first | Brief welcome screen before /dashboard | |
| You decide | Redirect to /dashboard — consistent flow | |

**User's choice:** Redirect to /dashboard directly

---

## Dark Theme Approach

### Toggle availability

| Option | Description | Selected |
|--------|-------------|----------|
| Dark only — no toggle | No theme switcher; enforces hard requirement | |
| Dark default, light toggle available | next-themes with defaultTheme="dark", toggle available | ✓ |
| You decide | Dark only | |

**User's choice:** Dark default, light toggle available
**Notes:** Light mode toggle is available. defaultTheme="dark" via next-themes.

---

### color-scheme placement

| Option | Description | Selected |
|--------|-------------|----------|
| In globals.css on :root | CSS-only, may flash before CSS loads | |
| On the html element in root layout | Inline on <html>, runs before CSS — no flash, solves iframe/input leak | ✓ |
| You decide | On <html> in root layout | |

**User's choice:** On the html element in root layout
**Notes:** Matches the STATE.md pre-decided pattern. Prevents light leakage in YouTube iframes and file inputs.

---

### Component dark theme approach

| Option | Description | Selected |
|--------|-------------|----------|
| Tailwind dark: variants throughout | dark: prefix on every component | |
| shadcn/ui dark theme + Tailwind dark: where needed | shadcn handles components; Tailwind dark: for custom overrides | |
| You decide | shadcn/ui dark as base + Tailwind dark: for custom overrides | ✓ |

**User's choice:** You decide (Claude's discretion)

---

## Protected Route Pattern

### Auth enforcement mechanism

| Option | Description | Selected |
|--------|-------------|----------|
| Next.js middleware redirect | middleware.ts intercepts protected paths, redirects to /login | |
| Per-page server-side check | Each protected page reads session and redirects | |
| You decide | Next.js middleware redirect — centralized, edge-optimized | ✓ |

**User's choice:** You decide (Claude's discretion)
**Notes:** Middleware handles auth. Path prefix: /dashboard.

---

### Role enforcement location

| Option | Description | Selected |
|--------|-------------|----------|
| Middleware handles both auth + role | Single middleware for auth AND role routing | |
| Middleware for auth only, page-level for role | Middleware checks login only; role branching in /dashboard component | |
| You decide | Page-level role branching for Phase 1; middleware role enforcement deferred until distinct route trees exist | ✓ |

**User's choice:** You decide (Claude's discretion)

---

### Root / behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Redirect to /dashboard | / sends authenticated users to /dashboard | ✓ |
| Show a landing / marketing page | / is public landing page for all | |
| Redirect to /login if not auth'd | / → /login for unauth'd, /dashboard for auth'd | |

**User's choice:** Redirect to /dashboard
**Notes:** Authenticated: / → /dashboard. Unauthenticated: / → /login. No public landing page.

---

## Claude's Discretion

- **Dashboard stub content:** Nav skeleton with role-appropriate links (not a blank page)
- **Dark theme implementation:** shadcn/ui dark CSS variables as base; Tailwind `dark:` variants for custom overrides
- **Auth enforcement:** Next.js middleware redirect for unauthenticated users
- **Role enforcement:** Page-level in Phase 1 (not in middleware) — middleware role routing deferred until distinct route trees are needed

## Deferred Ideas

None — discussion stayed within phase scope.
