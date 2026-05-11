---
phase: 1
slug: auth-and-dark-theme-foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-10
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest (not yet installed — greenfield; Wave 0 installs) |
| **Config file** | none — Wave 0 creates `vitest.config.ts` |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd-verify-work`:** Full suite must be green + manual smoke test of registration, login, OAuth flow, password reset, dark theme
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 01-01 | 01 | 0 | AUTH-01, AUTH-06 | T-role-escalation | Server Action validates `z.enum(["teacher","student"])` before DB write | unit | `npx vitest run src/__tests__/auth/register.test.ts` | ❌ W0 | ⬜ pending |
| 01-02 | 01 | 0 | AUTH-03 | T-reset-oracle | Same success response regardless of whether email exists | unit | `npx vitest run src/__tests__/auth/password-reset.test.ts` | ❌ W0 | ⬜ pending |
| 01-03 | 01 | 0 | AUTH-06 | T-role-escalation | Role field validated at schema level | unit | `npx vitest run src/__tests__/auth/role.test.ts` | ❌ W0 | ⬜ pending |
| 01-04 | — | — | AUTH-02 | T-oauth-takeover | newUserCallbackURL routes new OAuth users to /auth/role-select | manual-only | n/a | n/a | ⬜ pending |
| 01-05 | — | — | AUTH-04 | — | Session persists across browser refresh | manual-only | n/a | n/a | ⬜ pending |
| 01-06 | — | — | AUTH-05 | — | signOut() clears session and redirects to /login | manual-only | n/a | n/a | ⬜ pending |
| 01-07 | — | — | UI-01 | — | dark class on html; color-scheme: dark; no light leakage in iframes/inputs | manual-only | n/a | n/a | ⬜ pending |
| 01-08 | — | — | UI-02 | — | Sidebar collapses to hamburger drawer at 768px | manual-only | n/a | n/a | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/auth/register.test.ts` — stubs for AUTH-01, AUTH-06 (email/password signup + role capture)
- [ ] `src/__tests__/auth/password-reset.test.ts` — stubs for AUTH-03 (sendResetPassword callback fires)
- [ ] `src/__tests__/auth/role.test.ts` — stubs for AUTH-06 (role field enum validation)
- [ ] `vitest.config.ts` — Vitest config for Next.js (requires `@vitejs/plugin-react`)
- [ ] Framework install: `npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/user-event`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Google OAuth new user routes to /auth/role-select | AUTH-02 | OAuth requires real browser + Google credentials | Sign in with Google (new account) → assert redirect to /auth/role-select |
| Google OAuth returning user skips role-select | AUTH-02 | OAuth requires real browser + Google credentials | Sign in with Google (existing account with role) → assert redirect to /dashboard |
| Session persists across browser refresh | AUTH-04 | Requires live browser session cookie | Log in → refresh page → assert still authenticated on /dashboard |
| Sign out from sidebar | AUTH-05 | Requires live session | Click Sign out → assert redirect to /login, session cookie cleared |
| Dark theme on all pages | UI-01 | Visual inspection required | Load /login, /register, /dashboard → check no light backgrounds, YouTube iframe (if present) dark, file inputs dark |
| Responsive layout breakpoint | UI-02 | Resize/device emulation required | Resize browser below 768px → assert sidebar hidden, hamburger appears; above 768px → sidebar visible |
