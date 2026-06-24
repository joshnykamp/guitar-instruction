---
status: partial
phase: 09-user-admin
source: [09-VERIFICATION.md]
started: 2026-06-24T15:25:00Z
updated: 2026-06-24T15:25:00Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. Role change takes effect immediately
expected: After changing a user's role in the Edit User dialog and clicking Save, the role badge in the user table updates to the new role without a full page reload (Next.js revalidatePath triggers re-render)
result: [pending]

### 2. Suspended user cannot log in
expected: After clicking "Suspend account" and confirming, the user cannot successfully log in — Better Auth enforces the ban at the auth layer
result: [pending]

### 3. Delete account cascade
expected: After confirming account deletion via AlertDialog, the user row disappears from the table and all related data (lessons, assignments, scores) is removed by Postgres FK cascade
result: [pending]

### 4. Password reset email delivery
expected: After clicking "Send password reset" in the dialog, the user receives a password reset email sent via the Resend sendResetPassword callback
result: [pending]

### 5. ADMIN_EMAIL auto-promotion on first login
expected: When ADMIN_EMAIL env var is set and the matching user logs in, the databaseHooks.session.create.after fires and updates their role to "admin" in the database
result: [pending]

### 6. Non-admin redirect to /dashboard
expected: When a teacher or student navigates to /admin/users, the AdminLayout server-side role check redirects them to /dashboard before any admin content renders
result: [pending]

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0
blocked: 0

## Gaps
