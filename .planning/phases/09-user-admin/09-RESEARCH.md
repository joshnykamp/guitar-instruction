# Phase 09: User Admin - Research

**Researched:** 2026-06-24
**Domain:** Better Auth admin plugin, Next.js admin routing, Drizzle schema migration
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Admin dashboard at `/admin` — separate route, own layout, not under `/dashboard`. Hard-gates on `role === 'admin'`.
- **D-02:** Admin layout uses minimal sidebar matching DashboardLayout sidebar pattern. Sections: Users, Settings. Dark mode throughout.
- **D-03:** Middleware updated to protect `/admin/:path*` — unauthenticated → `/login`; authenticated non-admin → `/dashboard`.
- **D-04:** Better Auth admin plugin `banUser` / `unbanUser` for suspension. No custom schema column.
- **D-05:** Suspension blocks new logins only — existing sessions remain valid until natural expiry. No immediate session revocation. (NOTE: research found this contradicts actual plugin behavior — see Pitfall 1 below.)
- **D-06:** Cascade delete via user row deletion (all FK tables already have `onDelete: cascade`).
- **D-07:** Admin resets passwords by triggering reset email via existing `sendResetPassword` Resend integration. Admin does NOT set passwords directly.
- **D-08:** Admin CAN update user email via Better Auth admin plugin `adminUpdateUser`.
- **D-09:** First admin seeded via `ADMIN_EMAIL` env var. On every login, if email matches and role ≠ 'admin', set `role = 'admin'`. Runs in `databaseHooks` or post-login hook in `auth.ts`.
- **D-10:** Role dropdown includes `teacher`, `student`, `admin`. Admins can promote any user.

### Claude's Discretion
- User list layout: table vs card grid
- Pagination strategy
- Confirmation dialog design for destructive actions

### Deferred Ideas (OUT OF SCOPE)
None.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ADMIN-01 | Admin can view list of all user accounts with name, email, role, last-active | `auth.api.listUsers` with offset pagination; last-active from `max(session.createdAt)` per userId via Drizzle subquery |
| ADMIN-02 | Admin can change a user's role (teacher ↔ student) | `auth.api.setRole({ body: { userId, role } })` — but conflicts with additionalFields; see Critical Finding below |
| ADMIN-03 | Admin can suspend or permanently delete a user account | `auth.api.banUser` / `auth.api.unbanUser` for suspend; `auth.api.removeUser` for delete |
| ADMIN-04 | Admin can update email or reset password for any user | `auth.api.adminUpdateUser` for email; `auth.api.requestPasswordReset` for password reset email |
| ADMIN-05 | Admin dashboard protected — only admin role accounts can access | Middleware pattern + layout session gate with `role === 'admin'` check |
</phase_requirements>

---

## Summary

Phase 9 adds an admin dashboard at `/admin` secured by Better Auth's admin plugin. The plugin ships inside the existing `better-auth` package (v1.6.20 installed) — no new npm dependencies are needed. The plugin provides `auth.api.listUsers`, `auth.api.banUser`, `auth.api.unbanUser`, `auth.api.setRole`, `auth.api.removeUser`, and `auth.api.adminUpdateUser` as server-side methods. The `shadcn/ui AlertDialog` component needs to be installed before implementation.

The most significant finding is a breaking integration issue: when the admin plugin is added to `auth.ts`, its `role` field definition (`input: false`) overrides the existing `additionalFields.role` definition (`input: true`) in Better Auth's field merge order. This will break the existing `registerAction` which passes `role` during `signUpEmail`. The fix is to remove `additionalFields.role` from `auth.ts` once the admin plugin is added, and instead rely on a `databaseHooks.session.create.after` hook to write the role directly to the database using Drizzle rather than passing it through Better Auth's input pipeline.

Password reset via email uses `auth.api.requestPasswordReset({ body: { email, redirectTo } })` — this triggers the existing `sendResetPassword` Resend callback. There is no `sendUserPasswordResetEmail` method in the admin plugin API surface.

**Primary recommendation:** Add the admin plugin to `auth.ts` as the first step, immediately diagnose and resolve the `additionalFields.role` / admin plugin `role` conflict in the same wave, then build the dashboard UI on top of a stable auth foundation.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Admin route protection | Frontend Server (SSR) | — | Layout server component gates on session role; middleware gates on cookie presence |
| Unauthenticated redirect | CDN / Static (Middleware) | Frontend Server (SSR) | Middleware runs before SSR, handles cookie absence; layout handles role check |
| User list with pagination | API / Backend | Frontend Server (SSR) | `auth.api.listUsers` is a server-side call; result rendered in Server Component |
| Role change, ban, delete | API / Backend | — | Server Actions calling `auth.api.*` methods; no client-side auth.api calls needed |
| Admin seeding (ADMIN_EMAIL) | API / Backend | — | `databaseHooks.session.create.after` — runs server-side on every session creation |
| Last-active timestamp | Database / Storage | API / Backend | SQL `max(session.created_at) GROUP BY user_id` subquery, joined to user list |
| Confirmation dialogs | Browser / Client | — | Client components with `useState`; Server Actions triggered on confirm |
| Pagination state | Browser / Client | Frontend Server (SSR) | `searchParams` passed to Server Component page; no client state needed |

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `better-auth` (admin plugin) | 1.6.20 [VERIFIED: npm registry] | Admin user management API | Already installed; admin plugin is a named export from `"better-auth/plugins"` — zero additional install |
| `better-auth/client` (admin client) | 1.6.20 [VERIFIED: npm registry] | Client-side admin calls (if needed) | Import `adminClient` from `"better-auth/client/plugins"` |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `shadcn/ui AlertDialog` | CLI-installed | Irreversible action confirmation | Delete account confirmation — use AlertDialog (not Dialog) so screen readers announce the alert role |
| `drizzle-orm` `max`, `sql` | already installed | Last-active subquery | Aggregate query for `max(session.created_at)` per userId |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `auth.api.requestPasswordReset` | `auth.api.setUserPassword` | `setUserPassword` directly sets a password server-side — D-07 requires email-based reset, not direct set |
| `databaseHooks.session.create.after` for ADMIN_EMAIL seeding | `adminUserIds` option | `adminUserIds` requires user IDs, not emails; email → ID lookup requires a DB call; hook approach is cleaner |

**Installation:**
```bash
npx shadcn add alert-dialog
```
No `npm install` needed — `better-auth` admin plugin is a named export from the already-installed package.

---

## Package Legitimacy Audit

No new npm packages are installed in this phase. The admin plugin is a named export from `better-auth` (v1.6.20, installed, verified above). `AlertDialog` is installed via the shadcn CLI which copies source into the repo — no registry package involved.

| Package | Registry | Age | Downloads | Source Repo | slopcheck | Disposition |
|---------|----------|-----|-----------|-------------|-----------|-------------|
| `better-auth` (admin plugin) | npm | existing | — | github.com/better-auth/better-auth | N/A (sub-export) | Approved — already installed |

**Packages removed due to slopcheck [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

*slopcheck was unavailable at research time. No new npm packages are being added — this audit is informational only.*

---

## Architecture Patterns

### System Architecture Diagram

```
Browser Request → /admin/*
        │
        ▼
Middleware (middleware.ts)
  ├─ no session cookie? → redirect /login
  └─ has cookie? → pass through (role check deferred to layout)
        │
        ▼
AdminLayout (src/app/admin/layout.tsx) [Server Component]
  ├─ auth.api.getSession()
  ├─ no session? → redirect /login
  ├─ role !== 'admin'? → redirect /dashboard
  └─ render AdminSidebar + <main>{children}</main>
        │
        ▼
/admin/users page (Server Component)
  ├─ read ?page searchParam for offset
  ├─ auth.api.listUsers({ query: { limit: 20, offset } })
  ├─ Drizzle: max(session.created_at) subquery → lastActive map
  └─ render UserTable + Pagination
        │
        ▼
UserRow → "Edit user" button
        │
        ▼
EditUserDialog (Client Component)
  ├─ email Input
  ├─ role Select
  ├─ "Save changes" → adminUpdateUserAction() + setRoleAction()
  ├─ "Send password reset" → requestPasswordResetAction()
  ├─ "Suspend account" → banUserAction() via Dialog confirm
  ├─ "Unsuspend account" → unbanUserAction()
  └─ "Delete account" → removeUserAction() via AlertDialog confirm
        │
        ▼
Server Actions (src/app/admin/actions.ts)
  ├─ auth.api.getSession() — verify caller is admin
  ├─ auth.api.setRole / banUser / unbanUser / adminUpdateUser / removeUser
  └─ revalidatePath('/admin/users') → page re-renders
```

### Recommended Project Structure
```
src/
├── app/
│   └── admin/
│       ├── layout.tsx          # session gate + role === 'admin' guard
│       ├── page.tsx            # redirect to /admin/users
│       ├── actions.ts          # "use server" — all admin mutations
│       └── users/
│           └── page.tsx        # user list Server Component
├── components/
│   └── admin/
│       ├── admin-sidebar.tsx   # mirrors dashboard/sidebar.tsx pattern
│       ├── admin-mobile-nav.tsx
│       ├── user-table.tsx      # plain <table> pattern (no shadcn Table import)
│       ├── edit-user-dialog.tsx # client component — all user mutations
│       └── pagination.tsx      # offset pagination controls
└── lib/
    └── validations/
        └── admin.ts            # Zod schemas for admin actions
```

### Pattern 1: Admin Plugin Setup in auth.ts
**What:** Add the `admin` plugin to the plugins array and remove `additionalFields.role` (replaced by plugin field)
**When to use:** Wave 0 — must be done before any admin API calls

```typescript
// Source: https://www.better-auth.com/docs/plugins/admin
import { admin } from "better-auth/plugins";

export const auth = betterAuth({
  plugins: [
    admin({
      defaultRole: "user",     // new signups default to "user" — then hook sets actual role
      adminRoles: ["admin"],
    }),
  ],
  // REMOVE the additionalFields.role block — admin plugin owns this field now
  // user: { additionalFields: { role: { ... } } }  ← DELETE THIS
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          // ADMIN_EMAIL seeding: promote matching email to admin role
          const adminEmail = process.env.ADMIN_EMAIL;
          if (!adminEmail) return;
          const sessionUser = await db
            .select({ id: user.id, email: user.email, role: user.role })
            .from(user)
            .where(eq(user.id, session.userId))
            .limit(1);
          const u = sessionUser[0];
          if (u && u.email === adminEmail && u.role !== "admin") {
            await db.update(user).set({ role: "admin" }).where(eq(user.id, u.id));
          }
        },
      },
    },
    user: {
      create: {
        after: async (_user) => {
          // existing hook preserved
        },
      },
    },
  },
});
```

### Pattern 2: Register Action Fix After additionalFields.role Removal
**What:** When admin plugin overrides `additionalFields.role`, `role` passed to `signUpEmail` will throw. Fix by writing role via Drizzle after signup.
**When to use:** Must be patched in the same wave as admin plugin addition.

```typescript
// In registerAction — replace the direct role pass with a post-signup Drizzle write
const result = await auth.api.signUpEmail({
  body: { name, email, password },   // role REMOVED from body
});

if (!result || !result.user) {
  return { error: "Something went wrong. Please try again." };
}

// Write role directly to DB — admin plugin owns the role field, input:false blocks passing via signUpEmail
await db.update(user).set({ role: parsed.data.role }).where(eq(user.id, result.user.id));
```

### Pattern 3: Server Action Guard Pattern (admin-only)
**What:** All admin Server Actions verify caller is admin before executing
**When to use:** Every function in `src/app/admin/actions.ts`

```typescript
// Source: pattern from src/app/dashboard/actions.ts
"use server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }
  return { session };
}

export async function setRoleAction(
  userId: string,
  role: string
): Promise<{ error: string } | { success: true }> {
  const guard = await requireAdmin();
  if ("error" in guard) return guard;

  await auth.api.setRole({
    body: { userId, role },
    headers: await headers(),
  });

  revalidatePath("/admin/users");
  return { success: true };
}
```

### Pattern 4: listUsers with Pagination
**What:** Server Component fetches paginated user list with last-active joined from session table
**When to use:** `src/app/admin/users/page.tsx`

```typescript
// Source: https://www.better-auth.com/docs/plugins/admin#list-users
const PAGE_SIZE = 20;
const offset = (page - 1) * PAGE_SIZE;

const result = await auth.api.listUsers({
  query: {
    limit: PAGE_SIZE,
    offset,
    sortBy: "createdAt",
    sortDirection: "desc",
  },
  headers: await headers(),
});
// result.users: User[], result.total: number

// Last-active: Drizzle max aggregate per userId
import { max, eq } from "drizzle-orm";
const lastActivRows = await db
  .select({
    userId: session.userId,
    lastActive: max(session.createdAt),
  })
  .from(session)
  .groupBy(session.userId);
const lastActiveMap = Object.fromEntries(
  lastActivRows.map((r) => [r.userId, r.lastActive])
);
```

### Pattern 5: Middleware /admin Protection
**What:** Extend existing `middleware.ts` to handle `/admin/:path*`
**When to use:** Wave 0

```typescript
// Source: existing src/middleware.ts pattern
export async function middleware(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  const { pathname } = request.nextUrl;

  if (sessionCookie && ["/login", "/register"].includes(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!sessionCookie && pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // NEW: /admin requires session cookie — role check deferred to layout
  if (!sessionCookie && pathname.startsWith("/admin")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/login", "/register"],
};
```

**Note:** Middleware cannot decode the role from the session cookie efficiently without a DB call. Role-based redirect (non-admin → `/dashboard`) is handled in `AdminLayout`, not middleware. This matches the existing `DashboardLayout` pattern which also performs the role null check server-side.

### Pattern 6: Drizzle Schema Additions for Admin Plugin
**What:** Manually add the 4 user columns and 1 session column that the admin plugin requires
**When to use:** Wave 0, before running `npm run migrate`

```typescript
// Add to user table in src/lib/db/schema.ts:
banned: boolean("banned").default(false),
banReason: text("ban_reason"),
banExpires: timestamp("ban_expires"),
// NOTE: role column already exists — do NOT add it again

// Add to session table:
impersonatedBy: text("impersonated_by"),
```

Run `npx drizzle-kit generate` then `npm run migrate` to apply.

### Anti-Patterns to Avoid
- **Calling auth.api.setRole from the client:** All admin mutations must be in Server Actions. Never expose admin API calls to client code.
- **Passing role in signUpEmail body after admin plugin is added:** The admin plugin sets `role.input = false` which will throw `"role is not allowed to be set"`. Write role via Drizzle after signup instead.
- **Relying on middleware for role-based redirects:** Middleware cannot perform DB lookups efficiently. Use the layout Server Component for role checks.
- **Storing pagination page in useState:** Use URL searchParams (`?page=2`) so the Server Component handles pagination without client hydration.
- **Using `auth.api.setUserPassword` for password reset:** D-07 requires email-based reset. `setUserPassword` sets the password directly server-side. Use `auth.api.requestPasswordReset` instead.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| User ban/unban tracking | Custom `suspended` boolean column | `auth.api.banUser` / `auth.api.unbanUser` | Plugin manages `banned`, `banReason`, `banExpires` columns and session revocation atomically |
| User listing with pagination | Raw Drizzle query on `user` table | `auth.api.listUsers` | Built-in search, filter, sort, total count — avoids reimplementing pagination logic |
| Role assignment | Direct `db.update(user).set({ role })` in admin actions | `auth.api.setRole` | Plugin ensures role is within configured valid roles; provides audit trail |
| User deletion | `db.delete(user)` directly | `auth.api.removeUser` | Plugin handles session cleanup and any plugin-specific teardown before deleting |
| Password reset trigger | Custom email with manual token generation | `auth.api.requestPasswordReset` | Reuses existing `sendResetPassword` callback — no token management needed |

**Key insight:** The Better Auth admin plugin encapsulates the correct behavior for each operation, including edge cases (ban expiry, session revocation, role validation). Using raw Drizzle for these operations bypasses plugin safety checks.

---

## Common Pitfalls

### Pitfall 1: banUser Revokes Existing Sessions (contradicts D-05)
**What goes wrong:** D-05 states "Suspension blocks new logins only — existing sessions remain valid until natural expiry." The actual behavior of `auth.api.banUser` is the opposite: it "prevents sign-in AND revokes all existing sessions immediately."
**Why it happens:** The plugin checks `user.banned` on every session creation AND revokes active sessions on ban.
**How to avoid:** The plan must reconcile D-05 with actual plugin behavior. Two options: (a) update D-05 to accept session revocation (simpler), or (b) avoid `banUser` and implement a custom `banned` flag — but this abandons D-04. **Recommended: accept session revocation and update the suspension confirmation dialog copy accordingly.** The UI-SPEC copy already correctly says "This will block new logins" — just update to also mention existing sessions are terminated.
**Warning signs:** If users report being suddenly logged out after an admin suspends their account.

### Pitfall 2: additionalFields.role Conflict Breaks Registration
**What goes wrong:** After adding the admin plugin, `signUpEmail` calls that pass `role` in the body will throw `"role is not allowed to be set"` because the plugin's `role` field has `input: false`, which overwrites the existing `additionalFields.role` (`input: true`) in Better Auth's field merge order (source: `dist/db/schema.mjs` line ~17: plugin fields spread over additionalFields).
**Why it happens:** Better Auth merges fields in order: coreSchema → additionalFields → plugin.schema. Plugin fields overwrite same-named additionalFields. The admin plugin's `role` has `input: false`.
**How to avoid:** In the same wave as adding the admin plugin: (1) remove `additionalFields.role` from `auth.ts`, (2) update `registerAction` to call `signUpEmail` without `role` in body, then write role via `db.update(user).set({ role })` immediately after successful signup.
**Warning signs:** Registration failures with "role is not allowed to be set" error after adding the admin plugin.

### Pitfall 3: Role String 'admin' vs Role 'user' Default
**What goes wrong:** The admin plugin sets `defaultRole: "user"` by default. All new signups will have `role = "user"` unless overridden. But the existing codebase uses `role = "teacher"` or `role = "student"` — `"user"` would break the dashboard role check (`session.user.role !== "teacher"`).
**Why it happens:** The admin plugin defaults new users to `"user"` role via a `user.create.after` hook. If `defaultRole` is set to `"user"`, it will overwrite the `null` role before the `registerAction` can write the correct teacher/student role.
**How to avoid:** Either set `defaultRole: null` in the admin plugin options (matching existing behavior), or ensure the Drizzle role write in `registerAction` runs after the plugin's default assignment. Setting `defaultRole: null` is the cleanest solution.
**Warning signs:** Existing users with null roles post-registration; dashboard redirecting to role-select for newly registered users who completed registration.

### Pitfall 4: Drizzle Schema Must Be Manually Updated
**What goes wrong:** `npx auth generate` produces SQL, not Drizzle schema — it does not update `src/lib/db/schema.ts`. If the columns are not added manually to the schema and a migration run, `auth.api.banUser` will fail with a column-not-found error.
**Why it happens:** Better Auth's `auth generate` and `auth migrate` commands operate on the DB directly, bypassing Drizzle's schema-as-source-of-truth workflow.
**How to avoid:** Manually add `banned`, `banReason`, `banExpires` to the `user` table and `impersonatedBy` to the `session` table in `schema.ts`, then run `npx drizzle-kit generate && npm run migrate`. Do NOT use `npx auth migrate` — it conflicts with the Drizzle migration workflow.
**Warning signs:** TypeScript errors on `user.banned` access; runtime errors about missing columns.

### Pitfall 5: setRole Accepts Any String Value
**What goes wrong:** `auth.api.setRole` accepts any string for `role`, including invalid values like `"superuser"` or `""`. Without server-side Zod validation in the Server Action, a malformed request could set an invalid role.
**Why it happens:** The admin plugin does not validate role values against an allowlist by default.
**How to avoid:** Validate the role string with Zod before calling `auth.api.setRole`: `z.enum(["teacher", "student", "admin"])`.
**Warning signs:** Users with unexpected role values in the database.

---

## Code Examples

### Ban User (Server Action)
```typescript
// Source: https://www.better-auth.com/docs/plugins/admin#ban-user
await auth.api.banUser({
  body: {
    userId,
    banReason: "Account suspended by admin",
    // banExpiresIn: omit for permanent ban
  },
  headers: await headers(),
});
```

### Unban User
```typescript
// Source: https://www.better-auth.com/docs/plugins/admin#ban-user
await auth.api.unbanUser({
  body: { userId },
  headers: await headers(),
});
```

### Remove User (Hard Delete)
```typescript
// Source: https://www.better-auth.com/docs/plugins/admin
await auth.api.removeUser({
  body: { userId },
  headers: await headers(),
});
```

### Update User Email
```typescript
// Source: https://www.better-auth.com/docs/plugins/admin
await auth.api.adminUpdateUser({
  body: {
    userId,
    data: { email: newEmail },
  },
  headers: await headers(),
});
```

### Request Password Reset Email
```typescript
// Source: https://www.better-auth.com/docs/authentication/email-password#reset-password
await auth.api.requestPasswordReset({
  body: {
    email: user.email,
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/reset-password`,
  },
});
// NOTE: no headers() needed — this endpoint has no session requirement
// This triggers the existing sendResetPassword Resend callback in auth.ts
```

### Set Role
```typescript
// Source: https://www.better-auth.com/docs/plugins/admin
await auth.api.setRole({
  body: { userId, role },  // role: "teacher" | "student" | "admin"
  headers: await headers(),
});
```

### List Users (paginated)
```typescript
// Source: https://www.better-auth.com/docs/plugins/admin#list-users
const { users, total } = await auth.api.listUsers({
  query: {
    limit: 20,
    offset: (page - 1) * 20,
    sortBy: "createdAt",
    sortDirection: "desc",
  },
  headers: await headers(),
});
const totalPages = Math.ceil(total / 20);
```

### Admin Plugin Auth.ts Setup
```typescript
// Source: https://www.better-auth.com/docs/plugins/admin
import { admin } from "better-auth/plugins";

export const auth = betterAuth({
  plugins: [
    admin({
      defaultRole: null,      // preserve existing null-role behavior for new signups
      adminRoles: ["admin"],
    }),
  ],
  // Remove additionalFields.role — admin plugin owns this field
  emailAndPassword: { /* unchanged */ },
  // ... rest of config unchanged
});
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Custom `suspended` boolean column | `banUser` / `unbanUser` from `better-auth/plugins/admin` | better-auth 1.x | No schema column needed for the ban status concept |
| Manual admin route protection via middleware role decode | Layout Server Component role gate + middleware cookie check | Next.js 13+ App Router | Middleware stays lightweight (cookie check only); full session decode happens in layout RSC |

**Deprecated/outdated:**
- `additionalFields.role` with `input: true`: Will break when admin plugin is added. Replace with post-signup Drizzle write.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `defaultRole: null` in admin plugin options preserves the existing null-role behavior for new signups | Architecture Patterns — Pattern 1 | If null is not a valid value, new signups may get `role = "user"` which breaks the dashboard teacher/student check |
| A2 | `auth.api.requestPasswordReset` does not require session headers (admin can call it for any user) | Code Examples | If headers are required, the admin password reset action must pass headers() and the session must match the target user |
| A3 | `auth.api.adminUpdateUser` with `data: { email }` correctly updates the email field via the admin plugin | Code Examples | If `email` is not in the allowed data fields, email update will silently fail or throw |

---

## Open Questions

1. **defaultRole: null behavior**
   - What we know: Admin plugin accepts `defaultRole` option; default documented as `"user"`
   - What's unclear: Whether `null` is a valid value for `defaultRole` or whether it's typed as `string`
   - Recommendation: Set `defaultRole: null` and test the registration flow in Wave 0 before proceeding. If `null` is rejected, the alternative is to not set `defaultRole` and patch the `registerAction` to overwrite any default role immediately after signup.

2. **banUser and D-05 conflict**
   - What we know: `banUser` revokes all existing sessions immediately (confirmed from source code and docs)
   - What's unclear: Whether the product decision (D-05: no immediate session revocation) should be updated or whether a custom ban approach should be used
   - Recommendation: Update D-05 to accept immediate session revocation — this is the safer behavior and consistent with what most users would expect from "suspend account."

3. **role test update (auth/role.test.ts)**
   - What we know: Existing test asserts `"admin"` role fails `roleEnum.safeParse` (`expect(roleEnum.safeParse("admin").success).toBe(false)`)
   - What's unclear: Whether this test should be updated to a broader valid-roles enum including "admin" or replaced with a different assertion
   - Recommendation: Update the Zod role enum in validations to include `"admin"` and update the test accordingly.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js + Vitest | ✓ | v23.10.0 | — |
| npm | Package management | ✓ | 10.9.2 | — |
| `better-auth` admin plugin | All admin API calls | ✓ | 1.6.20 (sub-export) | — |
| `shadcn/ui AlertDialog` | Delete confirmation UI | ✗ (not in `/components/ui/`) | — | Install: `npx shadcn add alert-dialog` |

**Missing dependencies with no fallback:**
- AlertDialog component must be installed before delete confirmation UI is built.

**Missing dependencies with fallback:**
- None.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 3.2.4 |
| Config file | `vitest.config.ts` (project root) |
| Quick run command | `npm test` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ADMIN-01 | `listUsers` returns paginated results with correct shape | unit | `npm test -- --reporter=verbose src/__tests__/admin/list-users.test.ts` | ❌ Wave 0 |
| ADMIN-02 | `setRoleAction` validates role enum and rejects non-admin callers | unit | `npm test -- --reporter=verbose src/__tests__/admin/admin-actions.test.ts` | ❌ Wave 0 |
| ADMIN-03 | `banUserAction` / `removeUserAction` reject non-admin callers | unit | `npm test -- --reporter=verbose src/__tests__/admin/admin-actions.test.ts` | ❌ Wave 0 |
| ADMIN-04 | `requestPasswordResetAction` / `updateEmailAction` validate inputs | unit | `npm test -- --reporter=verbose src/__tests__/admin/admin-actions.test.ts` | ❌ Wave 0 |
| ADMIN-05 | Admin layout redirects non-admin to `/dashboard` | manual | — | manual-only — layout redirect requires full session mock |
| (regression) | Registration still assigns correct role after admin plugin addition | unit | `npm test -- --reporter=verbose src/__tests__/auth/register.test.ts` | ✅ exists (update needed) |
| (regression) | Role enum now includes "admin" | unit | `npm test -- --reporter=verbose src/__tests__/auth/role.test.ts` | ✅ exists (update needed) |

### Sampling Rate
- **Per task commit:** `npm test`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/admin/admin-actions.test.ts` — covers ADMIN-02, ADMIN-03, ADMIN-04 (role validation, non-admin rejection)
- [ ] `src/__tests__/admin/list-users.test.ts` — covers ADMIN-01 (pagination math, last-active query shape)
- [ ] Update `src/__tests__/auth/role.test.ts` — add `"admin"` to valid roles, update the assertion on line 32
- [ ] Update `src/__tests__/auth/register.test.ts` — verify registration still works after `additionalFields.role` removal

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Admin layout SSR session gate; middleware cookie check |
| V3 Session Management | yes | `banUser` revokes sessions immediately; layout checks session on every request |
| V4 Access Control | yes | `requireAdmin()` helper in every Server Action; `role === 'admin'` check in layout |
| V5 Input Validation | yes | Zod schema validates all admin action inputs (userId, email, role) |
| V6 Cryptography | no | No new crypto operations — password reset uses existing token flow |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Privilege escalation (non-admin calling admin actions) | Elevation of Privilege | `requireAdmin()` helper at the top of every Server Action; returns 401 error without executing |
| IDOR — admin operating on wrong user | Tampering | `userId` validated as non-empty string; actions scoped to provided userId; Better Auth admin plugin validates user existence |
| Admin session fixation / impersonation abuse | Spoofing | Impersonation feature not enabled by default; `adminClient` not exposed to students/teachers |
| Role injection during registration | Tampering | After admin plugin addition, `role` cannot be passed via `signUpEmail` body (`input: false`); role written via authenticated Drizzle update post-signup |
| Accidental self-demotion | Elevation of Privilege | Consider: block admin from changing their own role via UI check (`userId !== session.user.id`) |

---

## Sources

### Primary (HIGH confidence)
- `node_modules/better-auth/dist/plugins/admin/schema.mjs` — exact schema fields added by admin plugin (verified in codebase)
- `node_modules/better-auth/dist/db/schema.mjs` — field merge order: coreSchema → additionalFields → plugin fields (verified in codebase)
- `node_modules/better-auth/dist/plugins/admin/admin.mjs` — banUser behavior, defaultRole, session revocation (verified in codebase)
- `https://www.better-auth.com/docs/plugins/admin` — listUsers API, method signatures, role system
- `https://www.better-auth.com/docs/authentication/email-password#reset-password` — `auth.api.requestPasswordReset` signature
- `https://www.better-auth.com/docs/concepts/database` — databaseHooks shape (session.create.after)

### Secondary (MEDIUM confidence)
- `https://www.better-auth.com/docs/plugins/admin` — banUser session revocation behavior (confirmed via admin.mjs source)

### Tertiary (LOW confidence)
- None.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — admin plugin is installed, API verified from source
- Architecture: HIGH — all patterns derived from existing codebase + verified docs
- Pitfalls: HIGH — Pitfall 1 and 2 verified directly from compiled plugin source

**Research date:** 2026-06-24
**Valid until:** 2026-07-24 (better-auth releases frequently; re-verify if upgrading beyond 1.6.20)
