---
phase: 01-auth-and-dark-theme-foundation
plan: 03
subsystem: auth
tags: [better-auth, zod, react-hook-form, lucide-react, shadcn, vitest, next-js, password-reset]

# Dependency graph
requires:
  - phase: 01-auth-and-dark-theme-foundation plan 01
    provides: "Better Auth server config with sendResetPassword callback, Drizzle schema, Vitest stubs"
provides:
  - "ForgotPasswordForm client component: email input, forgetPassword call, always-success state (T-03-01)"
  - "ForgotPasswordPage at /forgot-password: Card layout, email form, MailCheck success state"
  - "ResetPasswordForm client component: useSearchParams for token, three states (form/success/expired)"
  - "ResetPasswordPage at /reset-password: Suspense-wrapped, Card layout"
  - "3 passing Vitest tests replacing all it.todo() stubs in password-reset.test.ts"
affects: [login, user-recovery]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "forgetPassword always-success pattern: void authClient.requestPasswordReset(); setFormState('success') — never awaited, never conditional"
    - "useSearchParams for URL token: required by Next.js App Router; wrap page in Suspense"
    - "Three-state form pattern: 'form' | 'success' | 'expired' managed by useState"
    - "authClient.requestPasswordReset() maps to POST /request-password-reset (Better Auth v1.6)"
    - "authClient.resetPassword() maps to POST /reset-password with { newPassword, token }"

key-files:
  created:
    - "src/app/(auth)/forgot-password/page.tsx — /forgot-password page with Card layout"
    - "src/components/auth/forgot-password-form.tsx — ForgotPasswordForm: RHF+Zod, always-success state"
    - "src/app/(auth)/reset-password/page.tsx — /reset-password page wrapped in Suspense"
    - "src/components/auth/reset-password-form.tsx — ResetPasswordForm: three states, token from URL"
  modified:
    - "src/__tests__/auth/password-reset.test.ts — replaced 3 it.todo() with real assertions"

key-decisions:
  - "authClient.requestPasswordReset() is the correct Better Auth v1.6 API for requesting a reset email (plan referenced old 'forgetPassword' name)"
  - "Zod .refine() on confirmPassword field for password match validation — path: ['confirmPassword'] targets inline error"
  - "Link2Off icon (not LinkOff) is the correct lucide-react icon name for broken link state"
  - "Suspense boundary on /reset-password required by Next.js App Router when child component calls useSearchParams"

patterns-established:
  - "Pattern: Always-success forgot-password — call requestPasswordReset with void, immediately setFormState('success'); no conditional branching on API response"
  - "Pattern: Token from URL — useSearchParams().get('token') in client component, Suspense in page"

requirements-completed: [AUTH-03]

# Metrics
duration: 6min
completed: 2026-05-11
---

# Phase 01 Plan 03: Password Reset Vertical Summary

**Complete forgot-password and reset-password flows with email enumeration prevention, token-based reset, and three-state form (form/success/expired). AUTH-03 fully implemented.**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-05-11T05:04:06Z
- **Completed:** 2026-05-11T05:09:43Z
- **Tasks:** 2 completed
- **Files modified:** 5

## Accomplishments

- ForgotPasswordForm with email enumeration prevention: always transitions to "success" state after submit regardless of API response (T-03-01 mitigation)
- ResetPasswordForm with three states: form (password fields + show/hide toggles), success (CheckCircle2 + Sign in link), expired (Link2Off + request new link)
- Token read from URL via useSearchParams; page wrapped in Suspense (required by Next.js App Router)
- 3 Vitest tests replacing all it.todo() stubs: callback shape, token expiry + Zod schema, enumeration prevention contract

## Task Commits

1. **TDD RED — password-reset tests** - `ffc45b9` (test) — replaced all it.todo() with real assertions
2. **Task 1: ForgotPasswordForm and /forgot-password page** - `d9d872f` (feat)
3. **Task 2: ResetPasswordForm and /reset-password page** - `9dc037e` (feat)

## Files Created/Modified

- `src/__tests__/auth/password-reset.test.ts` — 3 real assertions replacing it.todo() stubs
- `src/components/auth/forgot-password-form.tsx` — ForgotPasswordForm: RHF+Zod, requestPasswordReset (void), always-success state, MailCheck icon, ChevronLeft back link
- `src/app/(auth)/forgot-password/page.tsx` — ForgotPasswordPage: Card layout with "Reset your password" heading
- `src/components/auth/reset-password-form.tsx` — ResetPasswordForm: useSearchParams for token, Zod .refine() for match, three states
- `src/app/(auth)/reset-password/page.tsx` — ResetPasswordPage: "Set a new password" heading, Suspense boundary

## Decisions Made

- **Use authClient.requestPasswordReset() not forgetPassword:** The plan referenced `forgetPassword` which was a previous Better Auth API name. Better Auth v1.6 uses `requestPasswordReset` (maps to POST `/request-password-reset`). TypeScript confirmed this — `forgetPassword` does not exist on the client type.
- **Link2Off instead of LinkOff:** lucide-react does not export `LinkOff`. The correct icon for a broken link is `Link2Off`.
- **Zod .refine() with path targeting:** `.refine()` uses `path: ['confirmPassword']` so the "Passwords don't match" error appears inline under the confirm field (not as a form-level error).
- **Suspense required for useSearchParams:** Next.js App Router requires a Suspense boundary around any component that calls `useSearchParams()`. The page wraps `<ResetPasswordForm />` in `<Suspense>`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] authClient.forgetPassword does not exist — used requestPasswordReset**
- **Found during:** Task 1 (TypeScript check)
- **Issue:** Plan specified `authClient.forgetPassword()` but Better Auth v1.6 client exposes `authClient.requestPasswordReset()`. TypeScript error: `Property 'forgetPassword' does not exist... Did you mean 'resetPassword'?`
- **Fix:** Used `authClient.requestPasswordReset({ email, redirectTo })` — this maps to the server's `/request-password-reset` endpoint which calls `sendResetPassword` callback
- **Files modified:** `src/components/auth/forgot-password-form.tsx`
- **Commit:** `9dc037e`

**2. [Rule 1 - Bug] lucide-react exports Link2Off not LinkOff**
- **Found during:** Task 2 (TypeScript check)
- **Issue:** Plan specified `LinkOff` icon but lucide-react exports `Link2Off` for a broken link icon
- **Fix:** Imported and used `Link2Off` instead
- **Files modified:** `src/components/auth/reset-password-form.tsx`
- **Commit:** `9dc037e`

## Known Stubs

None — all components are fully wired with real Better Auth client calls. The forgot-password flow sends actual reset emails via Resend (or logs URL in dev with placeholder RESEND_API_KEY). The reset-password flow calls `authClient.resetPassword()` with the token from the URL.

## TDD Gate Compliance

- RED gate commit: `ffc45b9` (test(01-03): add real assertions...)
- GREEN gate commit: `d9d872f` (feat(01-03): implement forgot-password...)
- Additional GREEN commit: `9dc037e` (feat(01-03): implement reset-password...)

All gate commits present and in correct order.

## Threat Flags

No new security surface beyond what the plan's threat model covers. All T-03-01 through T-03-05 mitigations are implemented:
- T-03-01: Always-success state in ForgotPasswordForm
- T-03-02: Better Auth generates cryptographically secure token with 1-hour expiry
- T-03-03: Better Auth invalidates token after use (expired state shown)
- T-03-04: `void authClient.requestPasswordReset()` (fire-and-forget, no timing leak)
- T-03-05: Zod min 8 chars; Better Auth handles hashing

## Build Status

- TypeScript (`npx tsc --noEmit`): PASS — exits 0, no errors
- `npm run build`: fails at page data collection (same pre-existing DATABASE_URL placeholder issue documented in Plans 01 and 02)
- All 12 Vitest tests pass across 3 test files

## Self-Check: PASSED

Files exist:
- `src/__tests__/auth/password-reset.test.ts` — FOUND
- `src/components/auth/forgot-password-form.tsx` — FOUND
- `src/app/(auth)/forgot-password/page.tsx` — FOUND
- `src/components/auth/reset-password-form.tsx` — FOUND
- `src/app/(auth)/reset-password/page.tsx` — FOUND

Commits in git log: ffc45b9, d9d872f, 9dc037e — all confirmed present
