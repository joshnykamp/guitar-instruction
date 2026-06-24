---
phase: 9
slug: user-admin
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-24
---

# Phase 9 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 09-01-01 | 01 | 1 | ADMIN-05 | — | Schema extends user with banned/banReason/banExpires | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 09-01-02 | 01 | 1 | ADMIN-05 | — | Admin plugin added to auth.ts without breaking signUpEmail | unit | `npx vitest run` | ❌ W0 | ⬜ pending |
| 09-01-03 | 01 | 1 | ADMIN-05 | — | Middleware redirects non-admin to /dashboard | manual | — | — | ⬜ pending |
| 09-02-01 | 02 | 2 | ADMIN-01 | — | adminListUsers returns paginated user rows | manual | — | — | ⬜ pending |
| 09-02-02 | 02 | 2 | ADMIN-02 | — | Role change reflects immediately on next session load | manual | — | — | ⬜ pending |
| 09-02-03 | 02 | 2 | ADMIN-03 | — | banUser blocks login; deleteUser cascades | manual | — | — | ⬜ pending |
| 09-02-04 | 02 | 2 | ADMIN-04 | — | Password reset email sent via Resend; email update persists | manual | — | — | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/lib/auth.test.ts` — update existing role tests to accept `"admin"` as a valid role value
- [ ] Existing infrastructure covers all other phase requirements.

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Admin dashboard only accessible to admin role | ADMIN-05 | Route gate requires live session | Sign in as teacher/student, attempt /admin — confirm redirect to /dashboard |
| User list paginates correctly | ADMIN-01 | Requires database with multiple users | Create 15+ users, verify page 1 shows 10, page 2 shows remainder |
| Role change takes effect immediately | ADMIN-02 | Requires two browser sessions | Change role in admin, reload student session — verify role-scoped redirect |
| banUser blocks login after suspension | ADMIN-03 | Requires live Better Auth session | Suspend user, attempt login — confirm blocked |
| Cascade delete removes all related data | ADMIN-03 | DB integrity check | Delete user, verify lessons/assignments/sessions rows removed |
| Password reset email delivered | ADMIN-04 | Email delivery | Trigger reset from admin, check inbox for Resend email |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
