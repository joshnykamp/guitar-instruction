# Phase 9: User Admin - Context

**Gathered:** 2026-06-24
**Status:** Ready for planning

<domain>
## Phase Boundary

An admin dashboard at `/admin` where a user with `role = 'admin'` can view all user accounts, change roles, suspend accounts, delete accounts (cascade), send password reset emails, and update email addresses. The admin role is seeded via `ADMIN_EMAIL` env var (auto-promoted on first login). Admin can also promote other users to admin from the dashboard.

</domain>

<decisions>
## Implementation Decisions

### Admin Routing + Layout
- **D-01:** Admin dashboard lives at `/admin` — a separate route with its own layout, not under `/dashboard`. The new layout hard-gates on `role === 'admin'` and redirects all others away.
- **D-02:** Admin layout uses a minimal sidebar (matches existing DashboardLayout sidebar pattern) with sections: Users and Settings. Dark mode throughout.
- **D-03:** Middleware updated to protect `/admin/:path*` — unauthenticated users redirected to `/login`; authenticated non-admins redirected to `/dashboard`.

### Account Suspension
- **D-04:** Use Better Auth's admin plugin `banUser` / `unbanUser` for suspension. No custom schema column needed — the admin plugin extends the `user` table automatically.
- **D-05:** Suspension blocks new logins only — existing sessions remain valid until natural expiry. No immediate session revocation.
- **D-06:** Account deletion uses cascade delete — deleting the `user` row removes lessons, assignments, scores, sessions, and all related data automatically (all foreign keys already have `onDelete: cascade`).

### Password + Email Management
- **D-07:** Admin resets passwords by triggering a reset email to the user via the existing `sendResetPassword` Resend integration. Admin does NOT set passwords directly.
- **D-08:** Admin CAN update a user's email address in-place via Better Auth admin plugin `updateUser`.

### Admin Role Seeding
- **D-09:** First admin is seeded via `ADMIN_EMAIL` env var. On every login, if `session.user.email === process.env.ADMIN_EMAIL` and their role is not already `'admin'`, the app sets `role = 'admin'`. This runs in a `databaseHooks.user` or post-login hook in `auth.ts`.
- **D-10:** The role dropdown in the admin UI includes `teacher`, `student`, and `admin` — admins can promote any user to admin from the dashboard.

### Claude's Discretion
- User list layout: table vs card grid — Claude picks whatever fits the existing shadcn Table component pattern
- Pagination strategy for user list — Claude decides (offset pagination vs cursor)
- Confirmation dialog design for destructive actions (delete, ban) — Claude uses the existing Dialog/AlertDialog shadcn pattern

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Auth Configuration
- `src/lib/auth.ts` — Better Auth setup; role is an `additionalFields` string; `sendResetPassword` callback wired to Resend; hooks for post-login logic go here
- `src/middleware.ts` — Route protection logic; needs `/admin/:path*` added alongside `/dashboard/:path*`

### Schema
- `src/lib/db/schema.ts` — `user` table has `role: text` (`"teacher" | "student" | null`); adding `"admin"` is the same pattern; all FK tables already have `onDelete: cascade`

### Layout Pattern
- `src/app/dashboard/layout.tsx` — Reference implementation for protected layout with session gate and sidebar; admin layout mirrors this structure

### Requirements
- `.planning/REQUIREMENTS.md` §User Admin — ADMIN-01 through ADMIN-05

No additional external specs — all decisions captured above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `shadcn/ui Table` — used in lesson assignments and student detail pages; directly reusable for the user list
- `shadcn/ui Dialog / AlertDialog` — used for delete confirmations throughout the app; use for ban/delete confirmations
- `shadcn/ui Badge` — used for role display on roster page; reuse for role chips in user list
- `shadcn/ui Sidebar` — existing Sidebar component in `src/components/dashboard/sidebar.tsx`; admin sidebar is a simpler variant

### Established Patterns
- Server Components + Server Actions for all data fetching and mutations (no TanStack Query for admin pages — no real-time needed)
- `auth.api.getSession({ headers: await headers() })` in layouts for session checking
- Role check pattern: `session.user.role as string` then compare

### Integration Points
- `src/lib/auth.ts` — Better Auth admin plugin is added here; `auth.api.adminListUsers`, `auth.api.banUser`, `auth.api.setRole`, `auth.api.removeUser`, `auth.api.sendUserPasswordResetEmail` (verify actual API surface during research)
- `src/middleware.ts` — Add `/admin/:path*` to the matcher and role-guard logic
- `src/app/dashboard/layout.tsx` — Reference layout for the new `src/app/admin/layout.tsx`

</code_context>

<specifics>
## Specific Ideas

- Admin seeding: `ADMIN_EMAIL` env var checked on every login — if email matches and role ≠ 'admin', auto-promote. Simple, no scripts.
- User list should show: name, email, role (badge), banned status, last session timestamp (from `session` table — most recent `createdAt` per userId)
- Role dropdown in edit dialog: teacher / student / admin

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 9-user-admin*
*Context gathered: 2026-06-24*
