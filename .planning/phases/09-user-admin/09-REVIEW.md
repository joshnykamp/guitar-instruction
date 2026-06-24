---
phase: 09-user-admin
reviewed: 2026-06-24T00:00:00Z
depth: standard
files_reviewed: 17
files_reviewed_list:
  - src/lib/auth.ts
  - src/lib/db/schema.ts
  - src/middleware.ts
  - src/app/(auth)/register/actions.ts
  - src/lib/validations/admin.ts
  - src/__tests__/auth/role.test.ts
  - src/__tests__/admin/admin-actions.test.ts
  - src/__tests__/admin/list-users.test.ts
  - src/app/admin/layout.tsx
  - src/app/admin/page.tsx
  - src/app/admin/users/page.tsx
  - src/components/admin/admin-sidebar.tsx
  - src/components/admin/admin-mobile-nav.tsx
  - src/components/admin/user-table.tsx
  - src/components/admin/pagination.tsx
  - src/app/admin/actions.ts
  - src/components/admin/edit-user-dialog.tsx
  - src/components/ui/alert-dialog.tsx
findings:
  critical: 4
  warning: 5
  info: 3
  total: 12
status: issues_found
---

# Phase 09: Code Review Report

**Reviewed:** 2026-06-24
**Depth:** standard
**Files Reviewed:** 17
**Status:** issues_found

## Summary

This phase implements the admin user management dashboard — user listing with pagination, role editing, ban/unban, account deletion, email update, and password reset trigger. The auth guard pattern (`requireAdmin`) is consistently applied across all server actions, and the Zod validation layer is thorough. The overall architecture is sound, but four blockers require fixes before shipping: a `NaN` propagation bug in page parsing that breaks pagination, an invite code that is never invalidated after use (allowing code reuse until expiry), a missing guard allowing an admin to delete or demote their own account, and a partial-write hazard when both email and role are changed simultaneously. Five additional warnings cover inconsistent redirect targets, a stale role default causing false dirty-state in the edit dialog, an unbounded `lastActive` session query, a dead nav link, and inconsistent validation in `unbanUserAction`.

---

## Critical Issues

### CR-01: `Math.max(1, NaN)` returns `NaN` — pagination breaks on non-numeric `?page=`

**File:** `src/app/admin/users/page.tsx:26`

**Issue:** `parseInt("abc", 10)` returns `NaN`. `Math.max(1, NaN)` also returns `NaN` (JavaScript propagates `NaN` through `Math.max`). The result is `page = NaN`, `offset = NaN`, which is passed to `auth.api.listUsers` as `offset: NaN`. This causes an invalid query or a thrown exception visible to the browser. Verified with `node -e "console.log(Math.max(1, parseInt('abc', 10)))"` → `NaN`.

The test at `src/__tests__/admin/list-users.test.ts:67` explicitly guards with `|| 1` (`parseInt("abc", 10) || 1`), making the correct pattern clear — but the production code omits that fallback.

**Fix:**
```ts
// src/app/admin/users/page.tsx:26
const rawPage = parseInt(pageParam ?? "1", 10);
const page = Math.max(1, Number.isNaN(rawPage) ? 1 : rawPage);
```

---

### CR-02: Invite code is never marked as used — codes are reusable until expiry

**File:** `src/app/(auth)/register/actions.ts:64-70`

**Issue:** After a student redeems an invite code, the `teacherInvite.usedAt` field is never written. The validation check (line 44) only tests `expiresAt > now()`. A valid 7-day invite code can be used by any number of students until it expires. The schema has a `usedAt` column (schema.ts:116) specifically for this purpose, but `registerAction` never sets it. The `teacherStudent.onConflictDoNothing` at line 69 prevents duplicate rows for the same student, but a different student can redeem the same code independently.

**Fix:**
```ts
// After inserting the teacherStudent row, mark the invite as used:
if (invite) {
  await db
    .insert(teacherStudent)
    .values({ id: crypto.randomUUID(), teacherId: invite.teacherId, studentId: result.user.id })
    .onConflictDoNothing();

  // Mark the invite consumed so it cannot be reused
  await db
    .update(teacherInvite)
    .set({ usedAt: new Date() })
    .where(eq(teacherInvite.id, invite.id));
}
```
The validation check should also be updated to include `isNull(teacherInvite.usedAt)` in the WHERE clause.

---

### CR-03: Admin can delete or demote their own account — no self-protection guard

**File:** `src/app/admin/actions.ts:101-123` and `:24-48`

**Issue:** `removeUserAction` and `setRoleAction` have no check preventing an admin from targeting their own `userId`. An admin who passes their own ID to `removeUserAction` deletes their own account. An admin who passes their own ID with `role: "student"` to `setRoleAction` strips their own admin privileges. Both leave the system in a degraded state — if the only admin deletes themselves, the `ADMIN_EMAIL` seeding in the session hook would re-promote on next login, but only if that env var is set.

The `requireAdmin` helper (lines 14-22) returns the session but none of the action handlers compare `parsed.data.userId` against `guard.session.user.id`.

**Fix:**
```ts
// In removeUserAction, setRoleAction, banUserAction — add after guard check:
if (parsed.data.userId === guard.session?.user.id) {
  return { error: "You cannot perform this action on your own account." };
}
```

---

### CR-04: Partial write hazard — email saved even when subsequent role update fails

**File:** `src/components/admin/edit-user-dialog.tsx:67-98`

**Issue:** `handleSave` performs two sequential server actions when both email and role have changed. If `updateEmailAction` succeeds (line 80-84) and `setRoleAction` then fails (line 88-92), `handleSave` returns early with `setError(result.error)`. The email change has already been committed to the database, but the dialog still shows the old email in `user.email` (the prop) while `email` state holds the new value. On the next save attempt, `emailChanged` will be `false` (new state matches committed DB value) — role change would retry successfully — but the user sees a confusing error state with no indication that the email was already saved.

More importantly, if the admin is changing email to correct an error and the role change fails, the email is now permanently updated with no rollback path visible in the UI.

**Fix:** Reverse the operation order (role first, then email) so the less-risky operation goes second, or show a more specific error indicating partial success:
```ts
// Option A: role change first (less likely to conflict)
if (roleChanged) {
  const result = await setRoleAction(user.id, role);
  if ("error" in result) { setError(result.error); return; }
}
if (emailChanged) {
  const result = await updateEmailAction(user.id, email);
  if ("error" in result) { setError(result.error); return; }
}

// Option B: indicate partial success in the error message
if ("error" in result) {
  setError(`Role update failed: ${result.error} (email was saved successfully)`);
  return;
}
```

---

## Warnings

### WR-01: Inconsistent redirect targets for non-admin users in admin routes

**File:** `src/app/admin/layout.tsx:20` vs `src/app/admin/users/page.tsx:21`

**Issue:** `AdminLayout` redirects non-admin authenticated users to `/dashboard` (line 20). `AdminUsersPage` redirects the same case to `/login` (line 21). A non-admin authenticated user hitting `/admin/users` directly (bypassing layout, e.g., via a cached navigation) will be redirected to `/login` rather than `/dashboard`, which is confusing. The layout is the authoritative guard; the page-level guard should match.

**Fix:**
```ts
// src/app/admin/users/page.tsx:21
if (!s?.user || (s.user.role as string) !== "admin") {
  redirect("/dashboard"); // was "/login"
}
```

---

### WR-02: Null-role users trigger false `roleChanged` in `EditUserDialog`

**File:** `src/components/admin/edit-user-dialog.tsx:58` and `72`

**Issue:** When `user.role` is `null` (OAuth user mid-onboarding), `useState(user.role ?? "student")` initializes `role` to `"student"`. The dirty-check on line 72 computes `roleChanged = role !== user.role` → `"student" !== null` → `true`. This means opening the edit dialog for any null-role user and clicking "Save changes" without touching the role dropdown will fire `setRoleAction`, silently assigning them the `student` role. The admin did not intend this change.

**Fix:**
```ts
// Track the initial value accurately, and normalize comparison:
const [role, setRole] = useState(user.role ?? "student");

// In dirty check, compare against normalized initial value:
const normalizedInitialRole = user.role ?? "student";
const roleChanged = role !== normalizedInitialRole;
```
Or store `user.role` as-is and only normalize for display.

---

### WR-03: `lastActive` query fetches all sessions for all users — unbounded scan

**File:** `src/app/admin/users/page.tsx:41-44`

**Issue:** The `lastActive` query selects `MAX(session.createdAt)` grouped by `userId` across the entire `session` table with no `WHERE` clause filtering to only the users on the current page. For a system with many users and a large session history, this is a full table aggregate on every page load. The comment "bounded by GROUP BY on indexed column" (line 40) is technically true about the GROUP BY, but the underlying scan is unbounded — every session row is visited.

**Fix:** Filter sessions to only the users returned from `listUsers`:
```ts
const userIds = users.map((u) => u.id);

const lastActiveRows = userIds.length > 0
  ? await db
      .select({ userId: session.userId, lastActive: max(session.createdAt) })
      .from(session)
      .where(inArray(session.userId, userIds))
      .groupBy(session.userId)
  : [];
```

---

### WR-04: `unbanUserAction` uses ad-hoc string validation instead of Zod schema

**File:** `src/app/admin/actions.ts:84`

**Issue:** `unbanUserAction` validates `userId` with a manual `!userId || userId.trim() === ""` check (line 84) while every other action uses a Zod schema (`removeUserSchema`, `banUserSchema`, etc.). This is an inconsistency that could allow whitespace-only strings to pass validation if the trim check is ever accidentally removed. It also diverges from the established pattern.

**Fix:**
```ts
// Reuse the existing removeUserSchema (both require only a non-empty userId)
const parsed = removeUserSchema.safeParse({ userId });
if (!parsed.success) {
  return { error: "Failed to unsuspend account. Try again." };
}
// Use parsed.data.userId below
await auth.api.unbanUser({ body: { userId: parsed.data.userId }, ... });
```

---

### WR-05: "Settings" nav item links to `/admin/settings` which does not exist

**File:** `src/components/admin/admin-sidebar.tsx:17` and `src/components/admin/admin-mobile-nav.tsx:22`

**Issue:** Both nav components define `{ label: "Settings", icon: Settings, href: "/admin/settings" }`. The `/admin/settings` route does not exist in the file tree (`src/app/admin/` contains only `actions.ts`, `layout.tsx`, `page.tsx`, and `users/page.tsx`). Clicking Settings leads to a Next.js 404, which is confusing for an admin. This is a dead nav link.

**Fix:** Either implement `/admin/settings/page.tsx` or remove the Settings item from `adminNavItems` until the page exists.

---

## Info

### IN-01: Self-referential test assertion provides zero coverage

**File:** `src/__tests__/admin/list-users.test.ts:22-25`

**Issue:** The test "calculates offset as (page - 1) * PAGE_SIZE" asserts `expect((page - 1) * PAGE_SIZE).toBe((page - 1) * PAGE_SIZE)` — the expected and actual values are the same expression. This test will always pass regardless of any logic change. It tests nothing meaningful.

**Fix:** Assert against a known-correct expected value, or remove the test:
```ts
it("calculates correct offset for pages 1-10", () => {
  const expected = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180];
  for (let page = 1; page <= 10; page++) {
    expect((page - 1) * PAGE_SIZE).toBe(expected[page - 1]);
  }
});
```

---

### IN-02: `session.createdAt` used for last-active instead of `session.updatedAt`

**File:** `src/app/admin/users/page.tsx:42`

**Issue:** The last-active timestamp uses `max(session.createdAt)` — the timestamp when the session row was first created. Better Auth updates `session.updatedAt` on activity (the `$onUpdate` hook in schema.ts:32-34 updates it whenever the row is mutated). Using `updatedAt` would more accurately reflect the last time the session was active. A long-lived session that was used yesterday would show the original creation date, not yesterday.

**Fix:**
```ts
.select({ userId: session.userId, lastActive: max(session.updatedAt) })
```

---

### IN-03: `handlePasswordReset` sends reset to `email` state, not `user.email`

**File:** `src/components/admin/edit-user-dialog.tsx:106`

**Issue:** `requestPasswordResetAction(email)` uses the local `email` state, which reflects what the admin has typed into the input field — not necessarily the user's current email address. If an admin edits the email input (intending to update it), then clicks "Send password reset" before saving, the reset email goes to the new (unsaved) address. This is a minor UI footgun: the password reset confirmation message says "Password reset email sent" with no indication of which address received it.

**Fix:** Either pass `user.email` (the committed address) explicitly, or add a note in the UI that the reset will go to the address currently shown in the email field.

---

_Reviewed: 2026-06-24_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
