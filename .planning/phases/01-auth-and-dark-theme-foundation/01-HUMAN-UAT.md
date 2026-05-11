---
status: partial
phase: 01-auth-and-dark-theme-foundation
source: [01-VERIFICATION.md]
started: 2026-05-11T05:15:00Z
updated: 2026-05-11T05:15:00Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. Google OAuth sign-in flow
expected: Click "Continue with Google" on /login → redirected to Google → sign in with new Google account → /auth/role-select gate appears → select Teacher or Student → redirected to /dashboard with role-contextual content. Requires real GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local.
result: [pending]

### 2. Session persistence across browser refresh
expected: Sign in via email/password → refresh the page → user remains on /dashboard without being redirected to /login. Session cookie persists across page loads.
result: [pending]

### 3. Password reset email delivery
expected: Set real RESEND_API_KEY in .env.local → submit forgot-password form with a real email → email arrives with valid reset link → click link → /reset-password with token → enter new password → success → sign in with new password works.
result: [pending]

### 4. No light-background leakage (visual)
expected: Load all pages (/login, /register, /forgot-password, /reset-password, /dashboard) in a fresh browser (incognito). Confirm dark backgrounds on all surfaces. No white flash on initial load. YouTube embeds (not yet in Phase 1, but verify no CSS light-mode leakage). Toggle theme to light and back to dark.
result: [pending]

### 5. Mobile responsive layout
expected: Resize browser below 768px → sidebar hides → hamburger icon appears in header → click hamburger → Sheet drawer slides in from left with nav items → click a nav item → drawer closes and navigates correctly.
result: [pending]

## Summary

total: 5
passed: 0
issues: 0
pending: 5
skipped: 0
blocked: 0

## Gaps
