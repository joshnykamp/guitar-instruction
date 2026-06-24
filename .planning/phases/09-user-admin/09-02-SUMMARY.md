---
phase: 09-user-admin
plan: 02
subsystem: admin-ui
tags: [admin, layout, sidebar, mobile-nav, user-table, pagination, better-auth, drizzle]
dependency_graph:
  requires: [09-01]
  provides: [admin-layout-gate, admin-sidebar, admin-users-page, user-table, pagination]
  affects:
    - src/app/admin/layout.tsx
    - src/app/admin/page.tsx
    - src/app/admin/users/page.tsx
    - src/components/admin/admin-sidebar.tsx
    - src/components/admin/admin-mobile-nav.tsx
    - src/components/admin/user-table.tsx
    - src/components/admin/pagination.tsx
tech_stack:
  added: []
  patterns: [admin-role-gate, listUsers-pagination, lastActive-subquery, href-pagination, plain-table-pattern]
key_files:
  created:
    - src/app/admin/layout.tsx
    - src/app/admin/page.tsx
    - src/app/admin/users/page.tsx
    - src/components/admin/admin-sidebar.tsx
    - src/components/admin/admin-mobile-nav.tsx
    - src/components/admin/user-table.tsx
    - src/components/admin/pagination.tsx
  modified: []
decisions:
  - UserRow interface uses optional fields (role/banned/image as optional) to match Better Auth UserWithRole type where role is string|undefined
  - Pagination uses plain anchor tags with href=?page=N (no client state needed — Server Component handles re-render)
  - lastActiveMap values stored as ISO strings (not Date objects) to safely pass from Server Component to client UserTable
metrics:
  duration: 138
  completed: "2026-06-24"
  tasks: 2
  files: 7
---

# Phase 09 Plan 02: Admin Dashboard UI Summary

Admin dashboard read-only UI with session/role gate layout, Users/Settings sidebar navigation, paginated user list with role badges, ban status, and last-active timestamps derived from session max(createdAt) Drizzle subquery.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Admin layout, sidebar, mobile nav, and root redirect | fe43762 | src/app/admin/layout.tsx, src/app/admin/page.tsx, src/components/admin/admin-sidebar.tsx, src/components/admin/admin-mobile-nav.tsx |
| 2 | Users page with listUsers, last-active query, table, and pagination | 2a442a4 | src/app/admin/users/page.tsx, src/components/admin/user-table.tsx, src/components/admin/pagination.tsx |

## What Was Built

### Admin Layout Gate (src/app/admin/layout.tsx)
- Server Component calls `auth.api.getSession({ headers: await headers() })`
- No session → `redirect("/login")`
- `(session.user.role as string) !== "admin"` → `redirect("/dashboard")` (T-09-05 mitigated)
- Renders AdminSidebar + AdminMobileNav + main content with mobile offset

### Admin Root Redirect (src/app/admin/page.tsx)
- Simple `redirect("/admin/users")` — no logic

### Admin Sidebar (src/components/admin/admin-sidebar.tsx)
- Client component with `adminNavItems`: Users (/admin/users) + Settings (/admin/settings)
- Active state: `border-l-[3px] border-primary bg-primary/10 text-foreground` — matches existing Sidebar exactly
- Bottom block: Avatar + user name + sign out button
- Sign out via `signOut({ fetchOptions: { onSuccess: () => router.push("/login") } })`

### Admin Mobile Nav (src/components/admin/admin-mobile-nav.tsx)
- Client component, Sheet drawer from left
- Fixed header at h-14 with hamburger, "Guitar Instruction" centered
- `aria-label="Open navigation menu"` on trigger button — accessibility compliant
- Same adminNavItems as sidebar, same active state classes
- No theme toggle (admin dark mode is fixed per CLAUDE.md)

### Users Page (src/app/admin/users/page.tsx)
- Server Component — secondary role guard in addition to layout gate
- `auth.api.listUsers({ query: { limit: 20, offset, sortBy: "createdAt", sortDirection: "desc" }, headers })`
- Drizzle `max(session.createdAt)` grouped by `session.userId` for last-active timestamps
- `lastActiveMap` built as `Record<string, string | null>` (ISO strings for client component safety)
- EmptyState shown when `users.length === 0`

### User Table (src/components/admin/user-table.tsx)
- Client component with plain `<table>` (not shadcn Table import)
- Role badge mapping: admin → `variant="default"`, teacher → `variant="secondary"`, student → `variant="outline"`
- Banned status: `<Badge variant="destructive">Banned</Badge>` or plain "Active" text
- `data-user-id` attribute per row for future dialog wiring (Plan 03)
- "Edit user" button per row (variant="outline") — wired to dialog in Plan 03

### Pagination (src/components/admin/pagination.tsx)
- No "use client" — pure Server-compatible component using anchor tags
- Previous: `href="?page=${page-1}"`, disabled (pointer-events-none opacity-50) when page <= 1
- Next: `href="?page=${page+1}"`, disabled when page >= totalPages
- "Page X of Y" counter between buttons

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] TypeScript type mismatch: UserWithRole role field**
- **Found during:** Task 2 TypeScript verification
- **Issue:** Better Auth `listUsers` returns `UserWithRole[]` where `role` is `string | undefined`. Plan specified `role: string | null` in UserRow interface. TypeScript rejected the assignment.
- **Fix:** Changed UserRow interface fields `role`, `banned`, `image` to optional (`role?: string | null`) to match the Better Auth `UserWithRole` type shape. Also updated `getRoleBadge` parameter to accept `string | null | undefined`.
- **Files modified:** src/components/admin/user-table.tsx
- **Commit:** 2a442a4 (fixed inline before commit)

## Verification Results

1. `npx tsc --noEmit` — zero errors
2. `npm test` — 173 passed, 0 failed (all existing tests continue to pass)
3. All 7 plan artifacts created at correct paths
4. T-09-05: `(session.user.role as string) !== "admin"` check confirmed in layout.tsx
5. T-09-06: `auth.api.listUsers` server-side call with headers confirmed in users/page.tsx

## Known Stubs

None. The "Edit user" button in UserTable is intentionally unconnected — it is a layout placeholder for Plan 03 (edit-user-dialog). The button renders correctly and is documented for Plan 03 wiring via `data-user-id` attribute.

## Threat Flags

No new threat surface beyond the plan's threat model:
- T-09-05: AdminLayout role gate — mitigated (`(session.user.role as string) !== "admin"` redirects to /dashboard)
- T-09-06: listUsers data exposure — mitigated (server-side call with admin session headers)
- T-09-07: lastActive query DoS — accepted (simple GROUP BY on indexed session.userId)

## Self-Check: PASSED

Files verified:
- src/app/admin/layout.tsx — FOUND
- src/app/admin/page.tsx — FOUND
- src/app/admin/users/page.tsx — FOUND
- src/components/admin/admin-sidebar.tsx — FOUND
- src/components/admin/admin-mobile-nav.tsx — FOUND
- src/components/admin/user-table.tsx — FOUND
- src/components/admin/pagination.tsx — FOUND

Commits verified:
- fe43762 feat(09-02): admin layout, sidebar, mobile nav, and root redirect — FOUND
- 2a442a4 feat(09-02): users page with listUsers, last-active query, table, and pagination — FOUND
