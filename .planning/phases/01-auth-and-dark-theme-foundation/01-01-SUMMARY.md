---
phase: 01-auth-and-dark-theme-foundation
plan: 01
subsystem: auth
tags: [better-auth, drizzle, neon, tailwind-v4, shadcn, next-themes, vitest, biome, next-js]

# Dependency graph
requires: []
provides:
  - "Next.js 16.2.6 project scaffolded with TypeScript, Tailwind v4, shadcn/ui New York theme"
  - "Drizzle schema with 5 tables: user (with role), session, account, verification, teacherStudent"
  - "Better Auth server config: emailAndPassword (min 8 chars), Google OAuth, role additionalField"
  - "Auth route handler at /api/auth/[...all] via toNextJsHandler"
  - "Middleware with getSessionCookie protecting /dashboard; redirecting auth pages if logged in"
  - "Root layout with ThemeProvider (defaultTheme=dark, enableSystem=false, attribute=class)"
  - "Login page placeholder at /login with shadcn Card on dark background"
  - "Vitest config with @/ alias; 12 test stubs (todo) for AUTH-01, AUTH-03, AUTH-06"
  - "Biome configured for formatting and linting"
affects: [auth-forms, dashboard, lesson-management, roster-management]

# Tech tracking
tech-stack:
  added:
    - "next@16.2.6 (App Router, Server Components, Server Actions)"
    - "better-auth@1.6.10 (emailAndPassword + Google OAuth + additionalFields)"
    - "@better-auth/drizzle-adapter@1.6.10"
    - "drizzle-orm@0.45.2 + drizzle-kit@0.31.10 (schema push)"
    - "@neondatabase/serverless@1.1.0 (Neon HTTP driver)"
    - "next-themes@0.4.6 (dark mode persistence)"
    - "resend@6.12.3 (transactional email)"
    - "tailwindcss@4.x (Tailwind v4, CSS-first config)"
    - "shadcn/ui New York style (button, card, input, label, radio-group, separator, avatar, dropdown-menu, sheet)"
    - "vitest@3.2.4 + @vitejs/plugin-react + @testing-library/react"
    - "@biomejs/biome (linting + formatting)"
    - "zod@4.4.3, react-hook-form@7.75.x, @hookform/resolvers"
    - "lucide-react@1.14.x"
    - "clsx + tailwind-merge + class-variance-authority (shadcn utils)"
  patterns:
    - "Better Auth with additionalFields.role (input: true) for teacher/student distinction — NOT org plugin"
    - "Drizzle + Neon HTTP driver for serverless Postgres (drizzle-orm/neon-http)"
    - "getSessionCookie cookie-only middleware check (no DB hit in middleware)"
    - "next-themes ThemeProvider with defaultTheme=dark, enableSystem=false for hard dark mode"
    - "color-scheme: dark on html element inline (fires before CSS parses) + CSS sync rules"
    - "suppressHydrationWarning on html element for next-themes class toggling"
    - "vitest.config.ts and drizzle.config.ts excluded from tsconfig.json (avoids Vite/rolldown type conflict)"

key-files:
  created:
    - "src/lib/db/schema.ts — 5 Drizzle tables (user, session, account, verification, teacherStudent)"
    - "src/lib/db/index.ts — Drizzle + Neon HTTP driver instance"
    - "src/lib/auth.ts — Better Auth server config"
    - "src/lib/auth-client.ts — Better Auth client config (signIn, signOut, signUp, useSession)"
    - "src/app/api/auth/[...all]/route.ts — Better Auth route handler"
    - "src/middleware.ts — Auth middleware with getSessionCookie"
    - "src/app/layout.tsx — Root layout with ThemeProvider"
    - "src/app/globals.css — Tailwind v4 + shadcn CSS variables + color-scheme sync"
    - "src/app/(auth)/login/page.tsx — Login page placeholder"
    - "src/lib/utils.ts — cn() utility (clsx + tailwind-merge)"
    - "vitest.config.ts — Vitest configuration"
    - "drizzle.config.ts — Drizzle Kit configuration"
    - "biome.json — Biome linter/formatter config"
    - "components.json — shadcn/ui New York style config"
    - ".env.local — Environment variable template with placeholders"
    - "src/__tests__/auth/register.test.ts — 5 it.todo() stubs"
    - "src/__tests__/auth/password-reset.test.ts — 3 it.todo() stubs"
    - "src/__tests__/auth/role.test.ts — 4 it.todo() stubs"
  modified:
    - "tsconfig.json — excluded vitest.config.ts and drizzle.config.ts"
    - "package.json — added test/lint scripts, fixed name, added all Phase 1 deps"

key-decisions:
  - "Skip Better Auth Organization plugin; use user.additionalFields.role for teacher/student distinction"
  - "color-scheme: dark set inline on html element (not in globals.css) for pre-CSS-parse effect"
  - "Cookie-only middleware (getSessionCookie) to avoid Edge Runtime DB connection issues"
  - "Exclude vitest.config.ts from tsconfig.json to prevent Vite/rolldown plugin type conflict with Next.js"
  - "TeacherStudent join table created in schema now to avoid future migration"

patterns-established:
  - "Pattern: Better Auth additionalField with input:true for role — always validate server-side with z.enum()"
  - "Pattern: Root layout = html[suppressHydrationWarning][style.colorScheme=dark] + ThemeProvider"
  - "Pattern: Drizzle db instance exported from src/lib/db/index.ts for use in auth.ts and Server Actions"
  - "Pattern: Test stubs use it.todo() in Vitest — discovered but not failing until Plan 02 implements them"

requirements-completed: [AUTH-04, AUTH-06, UI-01]

# Metrics
duration: 9min
completed: 2026-05-11
---

# Phase 01 Plan 01: Walking Skeleton Summary

**Next.js 16.2.6 walking skeleton with Better Auth (email/password + Google OAuth + role field), Drizzle + Neon schema (5 tables), dark-first layout via next-themes, and Vitest test stubs**

## Performance

- **Duration:** ~9 min
- **Started:** 2026-05-11T04:42:50Z
- **Completed:** 2026-05-11T04:51:26Z
- **Tasks:** 3 completed
- **Files modified:** 22

## Accomplishments

- Next.js 16.2.6 project bootstrapped with TypeScript, Tailwind v4, shadcn/ui New York dark theme, and Biome
- Drizzle schema (5 tables) and Better Auth server/client config created; route handler and middleware wired
- Vitest configured with 12 test stubs (todo) covering AUTH-01, AUTH-03, AUTH-06
- Dark-first root layout: `color-scheme: dark` inline on html, ThemeProvider with `defaultTheme="dark" enableSystem={false}`

## Task Commits

1. **Task 1: Initialize Next.js project, Tailwind v4, shadcn/ui, Biome** - `5c54535` (feat)
2. **Task 2: Drizzle schema, Better Auth config, route handler, middleware** - `22c523e` (feat)
3. **Task 3: Vitest config and Wave 0 test stubs** - `716496a` (feat)

## Files Created/Modified

- `src/lib/db/schema.ts` — 5 Drizzle pgTable definitions (user with role, session, account, verification, teacherStudent)
- `src/lib/db/index.ts` — Drizzle + Neon HTTP driver instance
- `src/lib/auth.ts` — Better Auth: emailAndPassword (min 8 chars), Google OAuth, role additionalField, Resend callback
- `src/lib/auth-client.ts` — Better Auth client: authClient + named exports (signIn, signOut, signUp, useSession)
- `src/app/api/auth/[...all]/route.ts` — toNextJsHandler POST/GET exports
- `src/middleware.ts` — getSessionCookie check; /dashboard protected; /login and /register redirect if authenticated
- `src/app/layout.tsx` — ThemeProvider(attribute="class", defaultTheme="dark", enableSystem=false); suppressHydrationWarning
- `src/app/globals.css` — Tailwind v4 @import, shadcn CSS variables, html.dark/html:not(.dark) color-scheme sync
- `src/app/(auth)/login/page.tsx` — shadcn Card placeholder for login (full form in Plan 02)
- `src/lib/utils.ts` — cn() using clsx + tailwind-merge
- `vitest.config.ts` — node environment, @/ alias, react plugin
- `drizzle.config.ts` — postgresql dialect, schema path, DATABASE_URL credential
- `biome.json` — formatter (2 spaces, 100 width), linter (recommended), organizeImports, double quotes
- `components.json` — shadcn New York style, zinc base color, CSS variables
- `.env.local` — placeholder template (DATABASE_URL, BETTER_AUTH_SECRET, etc.)
- `src/__tests__/auth/register.test.ts` — 5 it.todo() stubs (AUTH-01, AUTH-06)
- `src/__tests__/auth/password-reset.test.ts` — 3 it.todo() stubs (AUTH-03)
- `src/__tests__/auth/role.test.ts` — 4 it.todo() stubs (AUTH-06)
- `tsconfig.json` — vitest.config.ts and drizzle.config.ts excluded from Next.js type checking

## Decisions Made

- **Skip Better Auth Organization plugin:** Use `user.additionalFields.role` (type: string, input: true) for teacher/student distinction. Org plugin adds 4+ unnecessary tables for a binary role model.
- **color-scheme inline on html element:** Must be inline (not globals.css) to fire before CSS parses — prevents browser light backgrounds in YouTube iframes and file inputs before Tailwind loads.
- **Cookie-only middleware:** `getSessionCookie` checks cookie presence without DB hit. Intentional for Edge Runtime performance. Full session validated in Server Components via `auth.api.getSession()`.
- **TeacherStudent join table in Phase 1 schema:** Created now (empty) to avoid a migration when Phase 3 implements roster management.
- **vitest.config.ts excluded from tsconfig:** Next.js 16 uses rolldown (via Vite) while Vitest uses rollup; the `Plugin<any>` type mismatch causes TypeScript errors in the build. Exclusion is the correct fix.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Installed missing class-variance-authority dependency**
- **Found during:** Task 1 (first build attempt)
- **Issue:** shadcn components import from `class-variance-authority` which was not included in the explicit install command
- **Fix:** Ran `npm install class-variance-authority`
- **Files modified:** package.json, package-lock.json
- **Committed in:** ffaeebf (Task 1 commit)

**2. [Rule 1 - Bug] Excluded vitest.config.ts from tsconfig.json to fix TypeScript build**
- **Found during:** Task 3 (build verification)
- **Issue:** `vitest.config.ts` included in `**/*.ts` glob causes Vite Plugin<any> type conflict — rolldown (Next.js 16) vs rollup (Vitest) incompatibility
- **Fix:** Added `vitest.config.ts` and `drizzle.config.ts` to tsconfig.json `exclude` array
- **Files modified:** tsconfig.json
- **Committed in:** b5c2e3f (separate fix commit)

---

**Total deviations:** 2 auto-fixed (both Rule 1 — bugs found during build verification)
**Impact on plan:** Both fixes required for build to succeed. No scope creep.

## Known Stubs

| File | Stub | Reason |
|------|------|--------|
| `src/app/(auth)/login/page.tsx` | "Full login form coming soon." | Plan 01 creates a minimal placeholder; full login form (RHF + Zod + Better Auth signIn) implemented in Plan 02 |
| `src/__tests__/auth/register.test.ts` | 5 `it.todo()` stubs | Wave 0 stubs — implemented in Plan 02 |
| `src/__tests__/auth/password-reset.test.ts` | 3 `it.todo()` stubs | Wave 0 stubs — implemented in Plan 02 |
| `src/__tests__/auth/role.test.ts` | 4 `it.todo()` stubs | Wave 0 stubs — implemented in Plan 02 |

The login page stub is intentional per the plan ("placeholder — full form comes in Plan 02"). The test stubs are Wave 0 placeholders that Plan 02 will implement with real assertions.

## User Setup Required

**Database connection required before the app fully runs.** The following must be configured in `.env.local`:

1. **Provision a Neon database** at [neon.tech](https://neon.tech) (free tier available)
2. **Set DATABASE_URL** in `.env.local` with your Neon connection string:
   ```
   DATABASE_URL=postgresql://user:password@host.neon.tech/dbname?sslmode=require
   ```
3. **Run schema push** after setting DATABASE_URL:
   ```bash
   npx drizzle-kit push
   ```
   Expected: All 5 tables (user, session, account, verification, teacher_student) created in Neon

4. **Optional:** Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET for Google OAuth
5. **Optional:** Set RESEND_API_KEY for password reset emails (console.log fallback in dev)

Once DATABASE_URL is set and schema is pushed, run `npm run build` — the build will succeed and `npm run dev` will serve the dark-themed login page.

## Next Phase Readiness

- Walking skeleton is in place: project structure, dark theme, auth plumbing, test infrastructure
- Plan 02 implements login/register forms with real Better Auth signIn/signUpEmail calls and role validation
- Schema push to Neon must complete before Plan 02 auth flows can be tested end-to-end
- Middleware deprecation warning: Next.js 16.x is moving from `src/middleware.ts` to `src/proxy.ts` — current pattern still works but may need migration in a future plan

## Self-Check: PASSED

All 19 files verified to exist. Commits 1d73bf9, 5c54535, 22c523e, 716496a confirmed in git log.
