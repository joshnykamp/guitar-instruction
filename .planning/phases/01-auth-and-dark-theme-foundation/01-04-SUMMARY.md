---
phase: 01-auth-and-dark-theme-foundation
plan: 04
subsystem: auth
tags: [better-auth, google-oauth, role-select, drizzle, next-js, lucide-react, zod]

# Dependency graph
requires:
  - phase: 01-auth-and-dark-theme-foundation plan 01
    provides: "Better Auth server/client config (signIn.social, auth.api.getSession), Drizzle schema (user table with role column), shadcn components"
  - phase: 01-auth-and-dark-theme-foundation plan 02
    provides: "Login form and register form with OAuth placeholder buttons"
provides:
  - "GoogleOAuthButton component: signIn.social with provider google, callbackURL /dashboard, newUserCallbackURL /auth/role-select"
  - "setRoleAction Server Action: Zod enum validation + Drizzle db.update(user).set({ role }) + session check"
  - "RoleSelectForm client component: two clickable role cards (GraduationCap/BookOpen), useTransition pending state"
  - "Role-select page at /auth/role-select: session gate + role-already-set redirect"
  - "OAuth error handling in login form via ?error=oauth query parameter"
affects: [dashboard, auth-forms, role-enforcement]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "signIn.social with newUserCallbackURL for OAuth new-user gate: callbackURL=/dashboard for returning users, newUserCallbackURL=/auth/role-select for first login"
    - "useTransition for Server Action pending state in client form (replaces manual loading useState for Server Actions)"
    - "Suspense boundary around LoginForm in login page (required for useSearchParams in Next.js App Router)"
    - "aria-pressed for toggle card buttons (full-area clickable role selection cards)"

key-files:
  created:
    - "src/components/auth/google-oauth-button.tsx — GoogleOAuthButton with signIn.social, inline Google G SVG, loading state"
    - "src/app/(auth)/auth/role-select/actions.ts — setRoleAction Server Action with z.enum + db.update + session check"
    - "src/components/auth/role-select-form.tsx — RoleSelectForm with two selection cards, useTransition, error handling"
    - "src/app/(auth)/auth/role-select/page.tsx — Server Component with session and role checks, renders RoleSelectForm"
  modified:
    - "src/components/auth/login-form.tsx — replaced disabled placeholder with GoogleOAuthButton; added useSearchParams for ?error=oauth"
    - "src/components/auth/register-form.tsx — replaced disabled placeholder with GoogleOAuthButton"
    - "src/app/(auth)/login/page.tsx — added Suspense wrapper around LoginForm for useSearchParams compatibility"

key-decisions:
  - "useTransition for Server Action call in RoleSelectForm instead of manual useState loading — idiomatic React 19 pattern for Server Action pending state"
  - "button[aria-pressed] for role cards instead of RadioGroup — full-area click target without nested radio input; cleaner UX per UI-SPEC"
  - "Suspense boundary on login page for LoginForm — required by Next.js App Router when useSearchParams is used in a child component"

patterns-established:
  - "Pattern: useTransition wrapping Server Action call for automatic isPending state"
  - "Pattern: aria-pressed on toggle card buttons for accessibility without radio markup"

requirements-completed: [AUTH-02]

# Metrics
duration: 3min
completed: 2026-05-11
---

# Phase 01 Plan 04: Google OAuth Vertical Summary

**Google OAuth with signIn.social, newUserCallbackURL role-select gate, setRoleAction Server Action (Zod-validated), and role-select page with session enforcement**

## Performance

- **Duration:** ~3 min
- **Started:** 2026-05-11T05:12:12Z
- **Completed:** 2026-05-11T05:15:12Z
- **Tasks:** 2 completed
- **Files modified:** 7

## Accomplishments

- GoogleOAuthButton component wired with signIn.social: callbackURL=/dashboard for returning users, newUserCallbackURL=/auth/role-select for new Google users (T-04-02 handled by Better Auth email linking)
- setRoleAction Server Action validates role with z.enum (T-04-01) and checks session before writing to DB (T-04-03)
- RoleSelectForm: two large clickable cards with GraduationCap/BookOpen icons, useTransition pending state, primary border selection feedback
- Role-select page: session gate (T-04-03), role-already-set redirect (T-04-04), no back/cancel per D-02
- Login form handles ?error=oauth param (T-04-05) with generic "Google sign-in failed" message — no OAuth token details exposed

## Task Commits

1. **Task 1: Google OAuth button component, login/register form wiring** - `5fed47e` (feat)
2. **Task 2: Role-select page, Server Action, RoleSelectForm** - `b4582f8` (feat)

## Files Created/Modified

- `src/components/auth/google-oauth-button.tsx` — GoogleOAuthButton: signIn.social (provider google, callbackURL /dashboard, newUserCallbackURL /auth/role-select, errorCallbackURL /login?error=oauth), inline Google G multicolor SVG, Loader2 spinner during redirect
- `src/app/(auth)/auth/role-select/actions.ts` — setRoleAction: z.enum(["teacher","student"]) validation, auth.api.getSession session check, db.update(user).set({ role }), redirect to /dashboard
- `src/components/auth/role-select-form.tsx` — RoleSelectForm: two card buttons (GraduationCap/BookOpen, 32px icons), aria-pressed, primary border on selection, useTransition for pending state, error display
- `src/app/(auth)/auth/role-select/page.tsx` — Server Component: auth.api.getSession(), redirect /login if no session, redirect /dashboard if role not null
- `src/components/auth/login-form.tsx` — added useSearchParams for ?error=oauth param, replaced disabled placeholder with GoogleOAuthButton, added oauth error display
- `src/components/auth/register-form.tsx` — replaced disabled placeholder with GoogleOAuthButton
- `src/app/(auth)/login/page.tsx` — added Suspense wrapper around LoginForm for useSearchParams compatibility

## Decisions Made

- **useTransition for Server Action:** React 19 idiomatic pattern — useTransition provides isPending automatically when wrapping an async Server Action call, avoiding manual useState(loading).
- **aria-pressed card buttons instead of RadioGroup:** Full-area clickable cards per UI-SPEC (entire card clickable, not just radio button). Using button[aria-pressed] avoids nesting a RadioGroupItem inside a button, which would be invalid HTML. Cleaner accessibility model.
- **Suspense on login page:** Next.js App Router requires any component using useSearchParams to be wrapped in Suspense. Added boundary on login/page.tsx to avoid static rendering bailout.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical Functionality] Added Suspense boundary to login page for useSearchParams**
- **Found during:** Task 1
- **Issue:** LoginForm uses useSearchParams to detect ?error=oauth. Next.js App Router requires the component using useSearchParams to be inside a Suspense boundary — without it, the entire page opts out of static rendering (build warning) and may cause hydration issues
- **Fix:** Wrapped LoginForm in `<Suspense>` in src/app/(auth)/login/page.tsx
- **Files modified:** src/app/(auth)/login/page.tsx
- **Committed in:** 5fed47e (Task 1 commit)

Total deviations: 1 auto-fixed (Rule 2 — missing critical functionality for correct SSR behavior)

## Known Stubs

None — all plan goals are fully implemented and functional.

## Threat Surface Scan

All threats from the plan's threat_model are mitigated:
- T-04-01: z.enum(["teacher","student"]) in setRoleAction — rejects all invalid role values
- T-04-02: Better Auth handles OAuth email linking (accepted per threat register)
- T-04-03: Page and Server Action both check session; redirect to /login if missing
- T-04-04: Page checks session.user.role; redirect to /dashboard if already set
- T-04-05: errorCallbackURL="/login?error=oauth"; login form shows generic message

No new security surface introduced beyond what the plan specifies.

## Self-Check: PASSED
