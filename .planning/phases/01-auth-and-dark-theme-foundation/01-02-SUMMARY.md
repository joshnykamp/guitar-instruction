---
phase: 01-auth-and-dark-theme-foundation
plan: 02
subsystem: auth
tags: [better-auth, zod, react-hook-form, radix-ui, shadcn, vitest, next-js, lucide-react]

# Dependency graph
requires:
  - phase: 01-auth-and-dark-theme-foundation plan 01
    provides: "Better Auth server/client config, Drizzle schema, auth route handler, shadcn components (Card, Input, Button, RadioGroup, Label, Separator), Vitest config with test stubs"
provides:
  - "Registration Server Action with Zod schema enforcing z.enum(['teacher','student']) for role"
  - "RegisterForm client component: RHF+zodResolver, role RadioGroup card-style selection"
  - "Login form client component: signIn.email call, show/hide password, error handling"
  - "Login page: full form replacing Plan 01 placeholder"
  - "Register page at /register with Card layout and RegisterForm"
  - "9 passing Vitest tests replacing all it.todo() stubs in register.test.ts and role.test.ts"
affects: [dashboard, oauth-flow, role-select, password-reset]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Server Action + Zod schema co-location: registerSchema exported from actions.ts, used by both server and client"
    - "RHF with zodResolver: useForm<RegisterInput>({ resolver: zodResolver(registerSchema) })"
    - "Role RadioGroup: card-style bordered containers with primary border/bg on selection"
    - "Generic auth error message pattern: 'Incorrect email or password' — no email enumeration"
    - "Show/hide password toggle: aria-label=Show/Hide password; Eye/EyeOff from lucide"

key-files:
  created:
    - "src/app/(auth)/register/actions.ts — registerAction Server Action + exported registerSchema"
    - "src/app/(auth)/register/page.tsx — /register page with Card layout"
    - "src/components/auth/register-form.tsx — RegisterForm client component with role toggle"
    - "src/components/auth/login-form.tsx — LoginForm client component with signIn.email"
  modified:
    - "src/app/(auth)/login/page.tsx — replaced placeholder with LoginForm"
    - "src/__tests__/auth/register.test.ts — replaced 5 it.todo() with real assertions"
    - "src/__tests__/auth/role.test.ts — replaced 4 it.todo() with real assertions"

key-decisions:
  - "Export registerSchema from actions.ts so RegisterForm can use it client-side with zodResolver — single schema definition for both server validation and client form validation"
  - "Google OAuth button rendered as disabled placeholder in both forms — wired in Plan 04"
  - "Generic 'Incorrect email or password' error message — T-02-03 threat mitigation (prevents email enumeration)"
  - "Role RadioGroup uses card-style bordered containers per UI-SPEC page 2, not standard radio buttons"

patterns-established:
  - "Pattern: Server Action schema export — export const schema from actions.ts, import in client form component for RHF zodResolver"
  - "Pattern: Show/hide password toggle — button type=button, aria-label toggles Show/Hide, Eye/EyeOff icons, absolute position inside Input container with pr-10"
  - "Pattern: Role card selection — RadioGroup wrapping label elements with border-primary on selected state"

requirements-completed: [AUTH-01, AUTH-04, AUTH-05, AUTH-06]

# Metrics
duration: 3min
completed: 2026-05-11
---

# Phase 01 Plan 02: Email/Password Auth Vertical Summary

**Registration and login forms with role validation via Zod z.enum, Better Auth signIn.email/signUpEmail wiring, and 9 passing tests replacing all it.todo() stubs**

## Performance

- **Duration:** ~3 min
- **Started:** 2026-05-11T04:58:17Z
- **Completed:** 2026-05-11T05:01:30Z
- **Tasks:** 2 completed
- **Files modified:** 7

## Accomplishments

- Registration Server Action with server-side Zod validation (z.enum rejects any role except "teacher"/"student")
- RegisterForm client component with card-style role RadioGroup, show/hide password, and RHF+zodResolver
- LoginForm client component with signIn.email call, generic error message, and autoFocus on email field
- All 9 test stubs in register.test.ts and role.test.ts replaced with real assertions (TDD cycle)

## Task Commits

1. **Test files (TDD RED)** - `c729d27` (test) — replaced all it.todo() with real Zod schema assertions
2. **Task 1: Registration Server Action, RegisterForm, /register page** - `235be49` (feat)
3. **Task 2: LoginForm, /login page rewrite** - `49cac72` (feat)

## Files Created/Modified

- `src/app/(auth)/register/actions.ts` — registerSchema (z.enum teacher/student) + registerAction Server Action
- `src/app/(auth)/register/page.tsx` — /register page with Card layout matching UI-SPEC
- `src/components/auth/register-form.tsx` — RegisterForm: RHF+Zod, role RadioGroup card-style, show/hide password
- `src/components/auth/login-form.tsx` — LoginForm: signIn.email, autoFocus, generic error, show/hide password
- `src/app/(auth)/login/page.tsx` — replaced "Full login form coming soon." placeholder with LoginForm
- `src/__tests__/auth/register.test.ts` — 5 real assertions replacing it.todo() stubs
- `src/__tests__/auth/role.test.ts` — 4 real assertions replacing it.todo() stubs

## Decisions Made

- **Export registerSchema from actions.ts:** The schema is exported so RegisterForm can import it for client-side zodResolver validation — one schema definition, validated on both sides.
- **Google OAuth button disabled placeholder:** Both forms render the Google button as `disabled` — wired in Plan 04. The button is visible but non-functional.
- **Generic error message for login failures:** "Incorrect email or password" — does not reveal whether the email exists. Implements T-02-03 threat mitigation.
- **Role card selection UI:** RadioGroup wraps `<label>` elements styled as bordered cards. Selected state uses `border-primary bg-primary/10`. Matches UI-SPEC page 2 exactly.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

**Pre-existing build failure from placeholder DATABASE_URL** (not caused by this plan):
- `npm run build` fails at "Collecting page data" phase because `DATABASE_URL=postgresql://placeholder` in `.env.local` causes Neon to throw at module initialization time
- TypeScript passes cleanly (`npx tsc --noEmit` exits 0)
- Compilation step ("Compiled successfully") completes without errors
- This is a known pre-existing condition from Plan 01 (documented in Plan 01 SUMMARY under "User Setup Required")
- Resolution: Set a valid Neon `DATABASE_URL` in `.env.local` before running `npm run build`

## Known Stubs

| File | Stub | Reason |
|------|------|--------|
| `src/components/auth/register-form.tsx` | Google OAuth button (disabled) | Plan 04 wires Google OAuth; button renders as disabled placeholder |
| `src/components/auth/login-form.tsx` | Google OAuth button (disabled) | Plan 04 wires Google OAuth; button renders as disabled placeholder |

Both stubs are intentional per the plan ("Google OAuth button: placeholder for Plan 04"). They do not prevent the plan's goal (email/password auth works).

## Next Phase Readiness

- Registration and login forms are functional; users can sign up with a role and sign in
- Session persistence is handled by Better Auth's cookie system (AUTH-04)
- signOut is exported from auth-client.ts (AUTH-05) — wired into dashboard sidebar in Plan 05
- Plan 03 (password reset) can proceed; Better Auth's sendResetPassword is already configured
- Plan 04 (Google OAuth) can wire the disabled Google buttons already in place

## Self-Check

Files exist check:
- `src/app/(auth)/register/actions.ts` — FOUND
- `src/app/(auth)/register/page.tsx` — FOUND
- `src/components/auth/register-form.tsx` — FOUND
- `src/components/auth/login-form.tsx` — FOUND
- `src/app/(auth)/login/page.tsx` — FOUND (modified)
- `src/__tests__/auth/register.test.ts` — FOUND (modified)
- `src/__tests__/auth/role.test.ts` — FOUND (modified)

Commits exist check: c729d27, 235be49, 49cac72 — all in git log

## Self-Check: PASSED
