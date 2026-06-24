---
phase: 09-user-admin
plan: 03
subsystem: admin-mutations
tags: [admin, server-actions, better-auth, alert-dialog, edit-dialog, role-change, suspend, delete]
dependency_graph:
  requires: [09-01, 09-02]
  provides: [admin-mutation-actions, edit-user-dialog, user-table-wired]
  affects:
    - src/app/admin/actions.ts
    - src/components/admin/edit-user-dialog.tsx
    - src/components/admin/user-table.tsx
    - src/components/ui/alert-dialog.tsx
tech_stack:
  added: [alert-dialog (shadcn)]
  patterns: [requireAdmin-guard, server-action-zod-validation, nested-dialog-for-reversible-action, alert-dialog-for-irreversible-action]
key_files:
  created:
    - src/app/admin/actions.ts
    - src/components/admin/edit-user-dialog.tsx
    - src/components/ui/alert-dialog.tsx
  modified:
    - src/components/admin/user-table.tsx
decisions:
  - Better Auth setRole type infers "user"|"admin" when no roles option configured — cast role to any to allow "teacher"/"student"/"admin" values at runtime
  - AlertDialog used for delete (irreversible), Dialog used for suspend (reversible) per UI-SPEC accessibility requirement
  - Save changes only calls updateEmailAction/setRoleAction when values differ from original (avoids unnecessary mutations)
metrics:
  duration: 35
  completed: "2026-06-24"
  tasks: 2
  files: 4
---

# Phase 09 Plan 03: Admin Mutation Actions and Edit User Dialog Summary

All six admin Server Actions with requireAdmin guard and Zod validation; Edit User dialog with role change, email update, password reset, suspend/unsuspend, and AlertDialog-confirmed delete; user table wired to open dialog on "Edit user" click.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Server Actions with requireAdmin guard and Zod validation | 10cd0d7 | src/app/admin/actions.ts |
| 2 | Install AlertDialog, create Edit User dialog, wire to user table | 6c38a00 | src/components/admin/edit-user-dialog.tsx, src/components/admin/user-table.tsx, src/components/ui/alert-dialog.tsx |

## What Was Built

### Server Actions (src/app/admin/actions.ts)

- `"use server"` directive at top
- `requireAdmin()` helper: calls `auth.api.getSession({ headers: await headers() })`, returns `{ error: "Unauthorized" }` if no session or `role !== "admin"`, otherwise returns `{ session }`
- Six exported actions, all returning `Promise<{ error: string } | { success: true }>`:
  1. `setRoleAction(userId, role)` — validates with `setRoleSchema`, calls `auth.api.setRole` (role cast to `any` for Better Auth type inference), revalidates `/admin/users`
  2. `banUserAction(userId, banReason?)` — validates with `banUserSchema`, calls `auth.api.banUser` with default reason "Account suspended by admin", revalidates `/admin/users`
  3. `unbanUserAction(userId)` — validates userId non-empty, calls `auth.api.unbanUser`, revalidates `/admin/users`
  4. `removeUserAction(userId)` — validates with `removeUserSchema`, calls `auth.api.removeUser`, revalidates `/admin/users`
  5. `updateEmailAction(userId, email)` — validates with `updateEmailSchema`, calls `auth.api.adminUpdateUser({ body: { userId, data: { email } } })`, revalidates `/admin/users`
  6. `requestPasswordResetAction(email)` — validates with `passwordResetSchema`, calls `auth.api.requestPasswordReset` with `NEXT_PUBLIC_APP_URL/reset-password` redirectTo, no revalidatePath needed
- All actions wrapped in try/catch; error messages match UI-SPEC copywriting contract (D-08)
- T-09-08 mitigated: `requireAdmin()` at top of every exported action

### Edit User Dialog (src/components/admin/edit-user-dialog.tsx)

- `"use client"` directive
- Props: `{ user: { id, name, email, role, banned }, open, onOpenChange }`
- State: `email`, `role`, `isSubmitting`, `isBanning`, `isDeleting`, `isResetting`, `error`, `resetSuccess`, `suspendDialogOpen`
- Section 1: Email `<Input>` with Label "Email address"
- Section 2: Role `<Select>` with Label "Role" — items: Teacher, Student, Admin
- `<Separator>` between fields and account actions
- Section 3: "Send password reset" `Button variant="outline"` — Loader2 while `isResetting`, inline "Password reset email sent." on success
- Section 4: Suspend/Unsuspend — if `user.banned`, shows "Unsuspend account" button (direct action); if not banned, shows "Suspend account" (`text-destructive`) which opens a nested `Dialog` confirmation (title: "Suspend {name}?", description: reversible warning, confirm: `variant="destructive"` "Suspend Account")
- Section 5: Delete — `AlertDialogTrigger` wrapping `Button variant="ghost" text-destructive`; `AlertDialogContent` with "Delete {name}'s account?" title, permanent data warning, Loader2 on confirm button
- Footer: "Discard Changes" (closes dialog) + "Save changes" (calls updateEmail and/or setRole only when changed, Loader2 while submitting)
- Error display: `<p className="text-sm text-destructive" role="alert">` below relevant section
- All successful mutations call `onOpenChange(false)`; `revalidatePath` in server actions handles re-render

### User Table Update (src/components/admin/user-table.tsx)

- Added `import { useState } from "react"` and `EditUserDialog` import
- Added `const [editingUser, setEditingUser] = useState<UserRow | null>(null)`
- "Edit user" button `onClick={() => setEditingUser(u)}` — wires each row to the dialog
- `<EditUserDialog>` rendered at bottom with `user={editingUser}`, `open={!!editingUser}`, `onOpenChange={(open) => { if (!open) setEditingUser(null); }}`
- Table wrapped in fragment `<>` to accommodate dialog sibling

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Better Auth setRole TypeScript type mismatch**
- **Found during:** Task 1 TypeScript verification
- **Issue:** Better Auth's `auth.api.setRole` body type infers `role` as `"user" | "admin"` when no `roles` configuration object is provided. Our Zod-validated values ("teacher", "student", "admin") caused TS2769 overload error.
- **Fix:** Cast `parsed.data.role as any` at the call site. Runtime behavior is correct — Better Auth admin plugin accepts any string role; the type inference just defaults to `"user" | "admin"` when `roles` option is not configured with a custom permissions map.
- **Files modified:** src/app/admin/actions.ts
- **Commit:** 10cd0d7 (fixed inline before commit)

## Verification Results

1. `npx tsc --noEmit` — zero errors (after type cast fix)
2. `npm test` — 173 passed, 0 failed (all existing tests continue to pass)
3. All 4 plan artifacts created/modified at correct paths
4. T-09-08: `requireAdmin()` check present in all 6 exported actions — confirmed
5. T-09-09: `setRoleSchema.safeParse` with `adminRoleEnum` validates role before `auth.api.setRole` — confirmed
6. T-09-10: `updateEmailSchema.safeParse` with `z.string().email()` validates email before `auth.api.adminUpdateUser` — confirmed
7. AlertDialog used for delete, Dialog used for suspend — confirmed per accessibility requirement

## Known Stubs

None. All admin mutation actions are fully wired end-to-end. The "Edit user" button in `UserTable` now opens `EditUserDialog` which executes real server mutations.

## Threat Flags

No new threat surface beyond the plan's threat model:
- T-09-08: requireAdmin() elevation-of-privilege guard — mitigated (every action checks session.user.role === "admin")
- T-09-09: setRole input tampering — mitigated (Zod adminRoleEnum validation before auth.api call)
- T-09-10: updateEmail input tampering — mitigated (Zod z.string().email() validation before auth.api call)

## Self-Check: PASSED

Files verified:
- src/app/admin/actions.ts — FOUND
- src/components/admin/edit-user-dialog.tsx — FOUND
- src/components/admin/user-table.tsx — FOUND
- src/components/ui/alert-dialog.tsx — FOUND

Commits verified:
- 10cd0d7 feat(09-03): admin server actions with requireAdmin guard and Zod validation — FOUND
- 6c38a00 feat(09-03): Edit User dialog with all admin actions and AlertDialog confirmation — FOUND
