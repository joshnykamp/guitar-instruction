# Phase 9: User Admin - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-24
**Phase:** 09-user-admin
**Areas discussed:** Admin routing + layout, Account suspension model, Password + email management, Admin role seeding

---

## Admin Routing + Layout

| Option | Description | Selected |
|--------|-------------|----------|
| /admin — separate route + layout | Clean separation: /admin has its own layout that hard-gates on role === 'admin'. Middleware updated to redirect non-admins away. No sidebar reuse — admin gets its own minimal layout. | ✓ |
| /dashboard/admin — reuse DashboardLayout | Admin pages appear inside the existing teacher/student sidebar. Simpler but the sidebar shows teacher/student nav to an admin. | |

**User's choice:** `/admin` separate route + layout

| Option | Description | Selected |
|--------|-------------|----------|
| Minimal sidebar — Users, Settings | Thin left sidebar consistent with the existing DashboardLayout sidebar pattern. | ✓ |
| Top nav bar only | Horizontal top nav instead of sidebar. | |
| You decide | Claude picks a layout fitting dark theme and shadcn patterns. | |

**User's choice:** Minimal sidebar with Users and Settings sections

---

## Account Suspension Model

| Option | Description | Selected |
|--------|-------------|----------|
| Better Auth admin plugin banUser | Built-in banUser / unbanUser. Sets a 'banned' flag, blocks session creation. No custom schema needed. | ✓ |
| Custom 'suspended' boolean on user table | Add a suspended column, check it in middleware/layout. More visible but requires custom enforcement. | |

**User's choice:** Better Auth admin plugin `banUser`

| Option | Description | Selected |
|--------|-------------|----------|
| Cascade delete | Deleting user row removes all related data via existing onDelete: cascade FK constraints. | ✓ |
| Soft delete — keep data | Add deletedAt timestamp, keep data visible. Adds query complexity throughout. | |

**User's choice:** Cascade delete

| Option | Description | Selected |
|--------|-------------|----------|
| Block new logins only | banUser default — existing sessions valid until natural expiry. | ✓ |
| Revoke all active sessions immediately | Call banUser + revokeUserSessions together. | |

**User's choice:** Block new logins only

---

## Password + Email Management

| Option | Description | Selected |
|--------|-------------|----------|
| Trigger a reset email to the user | Admin sends reset email via existing Resend integration. Admin never sees plaintext passwords. | ✓ |
| Admin sets a temporary password directly | Admin sets password via Better Auth admin plugin setPassword. | |
| Both options available | Dashboard shows both: 'Send reset email' + 'Set password'. | |

**User's choice:** Trigger reset email only

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — admin can update email in-place | Admin edits email field via Better Auth admin plugin updateUser. | ✓ |
| No — email is read-only | User manages their own email via settings. | |

**User's choice:** Admin can update email in-place

---

## Admin Role Seeding

| Option | Description | Selected |
|--------|-------------|----------|
| ADMIN_EMAIL env var — auto-promote on first login | Set ADMIN_EMAIL in .env. On login, if email matches, role is set to 'admin'. No scripts needed. | ✓ |
| Manual DB update — run SQL once | UPDATE "user" SET role = 'admin' WHERE email = '...'. No code needed. | |
| Seed script — npm run seed:admin | One-time script reads ADMIN_EMAIL from env and updates DB. | |

**User's choice:** ADMIN_EMAIL env var auto-promotion on login

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — role dropdown includes 'admin' | Admin can set any user's role to teacher, student, or admin. | ✓ |
| No — admin role is env-var/DB-only | Role dropdown shows only teacher/student. | |

**User's choice:** Role dropdown includes 'admin'

---

## Claude's Discretion

- User list layout (table vs card grid) — Claude picks based on existing shadcn Table pattern
- Pagination strategy for user list — Claude decides
- Confirmation dialog design for destructive actions — Claude uses existing Dialog/AlertDialog pattern

## Deferred Ideas

None — discussion stayed within phase scope.
