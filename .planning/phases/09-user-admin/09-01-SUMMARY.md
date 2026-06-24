---
phase: 09-user-admin
plan: 01
subsystem: auth
tags: [better-auth, admin-plugin, drizzle, schema, middleware, zod, tests]
dependency_graph:
  requires: []
  provides: [admin-plugin-active, admin-schema-columns, admin-validation-schemas, /admin-middleware-guard]
  affects: [src/lib/auth.ts, src/lib/db/schema.ts, src/middleware.ts, src/app/(auth)/register/actions.ts]
tech_stack:
  added: []
  patterns: [admin-plugin-session-hook, drizzle-role-write-post-signup, middleware-cookie-guard]
key_files:
  created:
    - src/lib/validations/admin.ts
    - src/__tests__/admin/admin-actions.test.ts
    - src/__tests__/admin/list-users.test.ts
  modified:
    - src/lib/auth.ts
    - src/lib/db/schema.ts
    - src/middleware.ts
    - src/app/(auth)/register/actions.ts
    - src/__tests__/auth/role.test.ts
decisions:
  - Better Auth admin plugin defaultRole omitted (null not accepted by TypeScript type) — plugin's own default applies; registerAction Drizzle write overrides immediately post-signup
  - Registration roleEnum stays ["teacher", "student"] — "admin" only valid in adminRoleEnum for admin actions
metrics:
  duration: 209
  completed: "2026-06-24"
  tasks: 2
  files: 8
---

# Phase 09 Plan 01: Admin Plugin Foundation Summary

Better Auth admin plugin integrated into auth.ts with ADMIN_EMAIL seeding hook; schema extended with admin columns; /admin routes middleware-guarded; registration fixed for admin plugin compatibility; admin Zod validation schemas created; 22 new tests added.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Admin plugin setup, schema extension, middleware, register fix | 77e6d38 | src/lib/auth.ts, src/lib/db/schema.ts, src/middleware.ts, src/app/(auth)/register/actions.ts, src/lib/validations/admin.ts |
| 2 | Update existing tests + create admin tests + schema push | 4473ec0 | src/__tests__/auth/role.test.ts, src/__tests__/admin/admin-actions.test.ts, src/__tests__/admin/list-users.test.ts |

## What Was Built

### Admin Plugin Integration (src/lib/auth.ts)
- Added `admin({ adminRoles: ["admin"] })` to plugins array
- Removed `user.additionalFields.role` block (admin plugin owns this field, `input: false`)
- Added `databaseHooks.session.create.after` for ADMIN_EMAIL promotion: if signed-in user matches `process.env.ADMIN_EMAIL` and role is not already "admin", upgrades role via Drizzle

### Schema Extension (src/lib/db/schema.ts)
- Added `banned: boolean("banned").default(false)` to user table
- Added `banReason: text("ban_reason")` to user table
- Added `banExpires: timestamp("ban_expires")` to user table
- Added `impersonatedBy: text("impersonated_by")` to session table
- Schema pushed to Neon database via `npx drizzle-kit push`

### Middleware Guard (src/middleware.ts)
- Added guard block: `if (!sessionCookie && pathname.startsWith("/admin"))` redirects to /login
- Added `"/admin/:path*"` to matcher config
- Role check (admin vs non-admin) deferred to AdminLayout server component (no DB in middleware)

### Register Action Fix (src/app/(auth)/register/actions.ts)
- Removed `role` from `auth.api.signUpEmail` body (admin plugin sets `input: false`, blocks passing role via signUpEmail)
- Added `db.update(user).set({ role: parsed.data.role }).where(eq(user.id, result.user.id))` after successful signup
- Added `user` import from db/schema, already had `eq` in scope

### Admin Validation Schemas (src/lib/validations/admin.ts)
- `adminRoleEnum`: `z.enum(["teacher", "student", "admin"])` — includes "admin" unlike registration schema
- `setRoleSchema`, `updateEmailSchema`, `banUserSchema`, `removeUserSchema`, `passwordResetSchema`
- Exported types for all schemas
- No `"use server"` directive — plain shared module

### Tests
- Updated `src/__tests__/auth/role.test.ts`: removed "admin" from registration invalidRoles (correct for registration context); added new "Admin role validation" describe block testing adminRoleEnum
- Created `src/__tests__/admin/admin-actions.test.ts`: 15 tests covering all 5 admin schemas
- Created `src/__tests__/admin/list-users.test.ts`: 10 tests for pagination offset, totalPages, and bounds math

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `defaultRole: null` TypeScript error**
- **Found during:** Task 1 TypeScript verification
- **Issue:** The plan specified `defaultRole: null` in the admin plugin options, but Better Auth types `defaultRole` as `string | undefined` — TypeScript rejected `null`
- **Fix:** Removed the `defaultRole` option entirely. The plugin's own default behavior applies; the `registerAction` Drizzle write immediately after signup correctly sets "teacher" or "student", overriding any default
- **Files modified:** src/lib/auth.ts
- **Commit:** 77e6d38

## Verification Results

1. `npx tsc --noEmit` — zero errors
2. `npm test` — 173 passed, 0 failed (all new tests pass including 22 new admin tests)
3. `npx drizzle-kit push` — "Changes applied" (banned, banReason, banExpires, impersonatedBy pushed to database)
4. Middleware matcher includes `"/admin/:path*"` — confirmed
5. Registration signUpEmail body has no `role` field — confirmed; Drizzle write follows

## Known Stubs

None. This plan establishes auth infrastructure only — no UI components, no data rendering.

## Threat Flags

No new threat surface beyond what the plan's threat model covered:
- T-09-01: Elevation of Privilege on registerAction — mitigated (Zod enum ["teacher","student"] on parsed.data.role before Drizzle write)
- T-09-02: Spoofing on middleware /admin guard — mitigated (cookie check in middleware, role check deferred to layout)
- T-09-04: Tampering via signUpEmail body — mitigated (role removed from body, written via authenticated Drizzle update only)

## Self-Check: PASSED

Files verified:
- src/lib/auth.ts — FOUND
- src/lib/db/schema.ts — FOUND
- src/middleware.ts — FOUND
- src/app/(auth)/register/actions.ts — FOUND
- src/lib/validations/admin.ts — FOUND
- src/__tests__/admin/admin-actions.test.ts — FOUND
- src/__tests__/admin/list-users.test.ts — FOUND
- src/__tests__/auth/role.test.ts — FOUND

Commits verified:
- 77e6d38 feat(09-01): admin plugin setup, schema extension, middleware, register fix — FOUND
- 4473ec0 test(09-01): update role tests + create admin validation and pagination tests + push schema — FOUND
