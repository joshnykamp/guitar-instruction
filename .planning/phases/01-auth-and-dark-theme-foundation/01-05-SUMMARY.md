---
phase: 01-auth-and-dark-theme-foundation
plan: 05
subsystem: dashboard
tags: [next-js, next-themes, shadcn, lucide-react, better-auth, tailwind-v4, dark-mode, responsive]

# Dependency graph
requires:
  - phase: 01-auth-and-dark-theme-foundation plan 01
    provides: "Better Auth server/client config (auth.api.getSession, signOut), ThemeProvider in root layout, shadcn components (Sheet, Avatar, Button, Separator)"
  - phase: 01-auth-and-dark-theme-foundation plan 02
    provides: "signOut exported from auth-client.ts"
  - phase: 01-auth-and-dark-theme-foundation plan 04
    provides: "role-select redirect target for null-role OAuth users"
provides:
  - "ThemeToggle: Sun/Moon toggle with mounted guard, 44px touch target, dynamic aria-label"
  - "Sidebar: 240px desktop nav with role-based items (teacher/student), Avatar, signOut, ThemeToggle in footer"
  - "MobileNav: fixed 56px header with Sheet hamburger drawer (left), same nav items + signOut"
  - "DashboardLayout: server-side session gate (no session -> /login, null role -> /auth/role-select)"
  - "EmptyState component: dashed border, 32px icon, text-sm heading, text-base body, py-12"
  - "DashboardPage: time-based greeting, role-conditional sections (teacher: Students/Lessons, student: Assigned Lessons/Practice Tools)"
  - "RootPage: always-redirect root — session -> /dashboard, no session -> /login"
affects: [all-dashboard-pages, lesson-management, roster-management, practice-tools]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "ThemeToggle mounted guard: useEffect + useState(false) to prevent hydration mismatch with next-themes"
    - "Dashboard layout: md:flex for desktop sidebar, md:hidden for mobile header (single breakpoint switch)"
    - "signOut with fetchOptions.onSuccess callback for post-sign-out redirect"
    - "LucideIcon type import for EmptyState icon prop"
    - "Time-based greeting via new Date().getHours() in Server Component — no client state needed"

key-files:
  created:
    - "src/components/dashboard/theme-toggle.tsx — ThemeToggle client component"
    - "src/components/dashboard/sidebar.tsx — Desktop sidebar with role nav and signOut"
    - "src/components/dashboard/mobile-nav.tsx — Mobile header with Sheet hamburger drawer"
    - "src/app/dashboard/layout.tsx — Server Component: session gate + role null guard"
    - "src/components/dashboard/empty-state.tsx — EmptyState reusable component"
    - "src/app/dashboard/page.tsx — Role-contextual dashboard content"
  modified:
    - "src/app/page.tsx — Replaced Next.js boilerplate with auth-aware redirect"

key-decisions:
  - "Sidebar active state hardcoded to /dashboard href for Phase 1 — subsequent phases add router.pathname-based active detection"
  - "signOut uses fetchOptions.onSuccess callback pattern rather than callbackURL option — matches actual better-auth client API"
  - "DashboardLayout uses h-14 spacer div for mobile offset instead of padding-top — cleaner with overflow-y-auto on main"
  - "EmptyState heading uses text-sm (Label 14px) and body uses text-base (Body 16px) per UI-SPEC empty state pattern"

patterns-established:
  - "Pattern: ThemeToggle with mounted guard — always render null until useEffect fires; prevents next-themes hydration mismatch"
  - "Pattern: Dashboard layout breakpoint — hidden md:flex on Sidebar, md:hidden on MobileNav header; single breakpoint"
  - "Pattern: Server Component time-of-day greeting — getHours() in async Server Component avoids client state for static-ish data"

requirements-completed: [UI-01, UI-02, AUTH-05]

# Metrics
duration: 2min
completed: 2026-05-11
---

# Phase 01 Plan 05: Dashboard and Dark Theme Polish Summary

**Role-contextual dashboard shell with sidebar (desktop), hamburger drawer (mobile), theme toggle, sign-out, and root redirect completing the Phase 1 auth and dark theme foundation**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-05-11T05:21:39Z
- **Completed:** 2026-05-11T05:23:41Z
- **Tasks:** 3 completed (including Task 3 human-verify checkpoint — approved)
- **Files modified:** 7

## Accomplishments

- ThemeToggle client component with mounted guard, Sun/Moon icons, 44px touch target, dynamic aria-label
- Sidebar: 240px desktop component with role-based nav items (teacher: Students/Lessons/Resources, student: My Lessons/Resources), Avatar with fallback initial, signOut call, ThemeToggle in footer
- MobileNav: fixed 56px header with Sheet (shadcn) hamburger drawer from left, same nav structure as Sidebar
- DashboardLayout server component: auth.api.getSession gate — unauthenticated -> /login, null role -> /auth/role-select (T-05-01)
- EmptyState reusable component per UI-SPEC: dashed border, 32px muted icon, text-sm heading, text-base body, py-12
- DashboardPage: time-based greeting, teacher-specific sections (Your Students, Your Lessons), student-specific sections (Assigned Lessons, Practice Tools) with exact UI-SPEC copy
- RootPage: replaces Next.js boilerplate with always-redirect logic (session -> /dashboard, no session -> /login, D-07)

## Task Commits

1. **Task 1: Dashboard app shell — sidebar, mobile nav, theme toggle, layout** - `62829b2` (feat)
2. **Task 2: Dashboard page, empty states, root redirect** - `2db4e21` (feat)
3. **Task 3: Human verification — approved** - checkpoint gate passed 2026-05-11

## Files Created/Modified

- `src/components/dashboard/theme-toggle.tsx` — ThemeToggle: mounted guard, Sun/Moon, setTheme, 44px Button variant=ghost size=icon
- `src/components/dashboard/sidebar.tsx` — Sidebar: role-based navItems arrays, active border-l-[3px] border-primary, signOut fetchOptions.onSuccess, Avatar + Fallback
- `src/components/dashboard/mobile-nav.tsx` — MobileNav: Sheet side="left", fixed header h-14, Menu icon 44px, same nav items + signOut
- `src/app/dashboard/layout.tsx` — DashboardLayout: auth.api.getSession, redirect(no-session)/redirect(null-role), Sidebar + MobileNav + main with spacer div
- `src/components/dashboard/empty-state.tsx` — EmptyState: LucideIcon prop, dashed border, py-12, h-8 w-8 icon, text-sm heading, text-base body
- `src/app/dashboard/page.tsx` — DashboardPage: getHours()-based greeting, role-conditional teacher/student sections
- `src/app/page.tsx` — RootPage: auth.api.getSession + redirect chains (replaced Next.js boilerplate)

## Decisions Made

- **Sidebar active state hardcoded to /dashboard:** Phase 1 maps the first nav item to /dashboard; router.pathname-based active detection added when routes diverge in later phases.
- **signOut fetchOptions.onSuccess callback:** The better-auth client signOut function uses `fetchOptions.onSuccess` for post-sign-out redirect — confirmed against the actual API shape in auth-client.ts.
- **h-14 spacer div for mobile offset:** Main content area uses a sibling div (h-14) to offset below the fixed mobile header rather than padding-top. Works correctly with overflow-y-auto on main.
- **EmptyState heading/body sizes:** text-sm for heading (14px Label size), text-base for body (16px Body size) — matches UI-SPEC empty state pattern exactly.

## Deviations from Plan

None — plan executed exactly as written. All acceptance criteria met for Tasks 1 and 2.

## Known Stubs

| File | Stub | Reason |
|------|------|--------|
| `src/app/dashboard/page.tsx` | Practice Tools empty state | Phase 1 placeholder — chord timer and fretboard are non-functional stubs per plan specification |
| `src/components/dashboard/sidebar.tsx` | Active state hardcoded to /dashboard | Phase 1 only has one route; active detection added in future phases when /lessons, /resources routes exist |

Both stubs are intentional per the plan. The Practice Tools stub does not prevent Phase 1's goal. The active state stub is a Phase 1 constraint.

## Threat Surface Scan

All threats from the plan's threat_model mitigated:
- T-05-01: DashboardLayout checks session (redirect /login) and session.user.role (redirect /auth/role-select)
- T-05-02: Accepted — role-conditional content is structural only (nav labels, empty states), no PII
- T-05-03: signOut() with fetchOptions.onSuccess destroys server session then redirects
- T-05-04: RootPage has exactly two redirect paths, no loop possible
- T-05-05: Accepted — theme preference is non-sensitive, stored in localStorage by next-themes

No new security surface introduced beyond what the plan specifies.

## Human Verification Result

Task 3 (`checkpoint:human-verify`) — **APPROVED** by user on 2026-05-11.

All Phase 1 verification flows passed:
1. Visit http://localhost:3000 — redirects to /login (dark background, no white flash)
2. Register as Teacher — dashboard greeting + teacher nav (Students, Lessons, Resources) + correct empty state copy
3. Register as Student — student nav (My Lessons, Resources) + correct empty state copy
4. Theme toggle switches between dark and light mode and persists across refresh
5. Mobile: sidebar collapses at 768px, hamburger opens Sheet drawer
6. Sign out redirects to /login and clears session
7. Google OAuth: role-select gate appears for new Google users (if configured)
8. All pages: no light-background leakage — all surfaces dark

## Self-Check: PASSED

Files exist:
- `src/components/dashboard/theme-toggle.tsx` — FOUND
- `src/components/dashboard/sidebar.tsx` — FOUND
- `src/components/dashboard/mobile-nav.tsx` — FOUND
- `src/app/dashboard/layout.tsx` — FOUND
- `src/components/dashboard/empty-state.tsx` — FOUND
- `src/app/dashboard/page.tsx` — FOUND
- `src/app/page.tsx` — FOUND (modified)

Commits: 62829b2, 2db4e21 — confirmed in git log.
Tests: 12/12 passing.
TypeScript: npx tsc --noEmit exits 0.
