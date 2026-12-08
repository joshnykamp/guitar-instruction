---
status: partial
phase: 09-user-admin
source: [09-VERIFICATION.md]
started: 2026-06-24T15:25:00Z
updated: 2026-12-08T00:00:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Role change takes effect immediately
expected: After changing a user's role in the Edit User dialog and clicking Save, the role badge in the user table updates to the new role without a full page reload (Next.js revalidatePath triggers re-render)
result: pass

### 2. Suspended user cannot log in
expected: After clicking "Suspend account" and confirming, the user cannot successfully log in — Better Auth enforces the ban at the auth layer
result: pass

### 3. Delete account cascade
expected: After confirming account deletion via AlertDialog, the user row disappears from the table and all related data (lessons, assignments, scores) is removed by Postgres FK cascade
result: issue
reported: "deleting account works but the button is white on white so you cannot read it"
severity: cosmetic
fix: "AlertDialogAction passed its className to the inner primitive, so Button's bg-primary (near white in dark mode) won over bg-destructive, and text-destructive-foreground is not a defined token. Now uses variant=\"destructive\". Re-check visually."

### 4. Password reset email delivery
expected: After clicking "Send password reset" in the dialog, the user receives a password reset email sent via the Resend sendResetPassword callback
result: blocked
blocked_by: release-build
reason: "Cannot send email from dev — will test once pushed to prod"

### 5. ADMIN_EMAIL auto-promotion on first login
expected: When ADMIN_EMAIL env var is set and the matching user signs out and back in, the databaseHooks.session.create.after fires and updates their role to "admin" in the database
result: issue
reported: "Hook did not fire for existing sessions — had to manually update role in DB to become admin. Hook only triggers on new session creation, not when env var is added after account already exists."
severity: major
fix: "Hook fires on every new session (each sign-in), not on an existing session. Comparison is now case-insensitive, since Better Auth stores emails lowercase. Re-test on prod: set ADMIN_EMAIL, sign out, sign back in."

### 6. Non-admin redirect to /dashboard
expected: When a teacher or student navigates to /admin/users, the AdminLayout server-side role check redirects them to /dashboard before any admin content renders
result: pass

## Summary

total: 6
passed: 3
issues: 2
pending: 0
skipped: 0
blocked: 1

## Gaps

- truth: "Delete account button text is readable (dark text on colored background)"
  status: failed
  reason: "User reported: deleting account works but the button is white on white so you cannot read it"
  severity: cosmetic
  test: 3
  artifacts: []
  missing: []

- truth: "When ADMIN_EMAIL env var is set and the matching user logs in, they are promoted to admin"
  status: failed
  reason: "User reported: Hook did not fire for existing sessions — had to manually update role in DB. Hook only triggers on new session creation, not when env var is added after account already exists."
  severity: major
  test: 5
  artifacts: []
  missing: []
