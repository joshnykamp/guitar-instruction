---
phase: 03
slug: roster-and-student-onboarding
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-11
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 3.2.4 |
| **Config file** | `vitest.config.ts` (root) |
| **Quick run command** | `npx vitest run src/__tests__/roster/` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~5 seconds (quick), ~15 seconds (full) |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/__tests__/roster/`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 0 | ROST-01 | — | `generateJoinCode()` uses crypto PRNG, excludes ambiguous chars | unit | `npx vitest run src/__tests__/roster/join-code.test.ts` | Wave 0 | ⬜ pending |
| 03-01-02 | 01 | 0 | ROST-02 | — | `joinCodeSchema` rejects short/ambiguous codes | unit | `npx vitest run src/__tests__/roster/join-code.test.ts` | Wave 0 | ⬜ pending |
| 03-01-03 | 01 | 0 | ROST-01 | — | `generateInviteAction` rejects non-teachers; invalidates prior invite | unit | `npx vitest run src/__tests__/roster/invite-actions.test.ts` | Wave 0 | ⬜ pending |
| 03-01-04 | 01 | 0 | ROST-02 | — | `redeemJoinCodeAction` rejects non-students, expired codes, duplicates | unit | `npx vitest run src/__tests__/roster/redeem-actions.test.ts` | Wave 0 | ⬜ pending |
| 03-01-05 | 01 | 0 | ROST-04 | IDOR | `removeStudentAction` rejects non-teachers; filters by teacherId | unit | `npx vitest run src/__tests__/roster/roster-actions.test.ts` | Wave 0 | ⬜ pending |
| 03-02-01 | 02 | 1 | ROST-01 | — | Invite link block renders with code, expiry, copy button | manual | — | — | ⬜ pending |
| 03-02-02 | 02 | 1 | ROST-03 | — | Roster card grid renders students; empty state shown when none | manual | — | — | ⬜ pending |
| 03-02-03 | 02 | 1 | ROST-04 | — | Remove confirmation dialog renders; cancel does not remove | manual | — | — | ⬜ pending |
| 03-03-01 | 03 | 1 | ROST-02 | — | `/join/[code]` public route: logged-in user redeems; logged-out redirects to register | manual | — | — | ⬜ pending |
| 03-03-02 | 03 | 1 | ROST-02 | — | Registration form accepts optional join code; redeems on success | manual | — | — | ⬜ pending |
| 03-03-03 | 03 | 1 | ROST-02 | — | `/dashboard/join` logged-in join page redeems valid code; shows errors for invalid/expired/duplicate | manual | — | — | ⬜ pending |
| 03-04-01 | 04 | 2 | ROST-05 | IDOR | Student detail page only accessible to teacher with roster relationship | manual | — | — | ⬜ pending |
| 03-04-02 | 04 | 2 | ROST-05 | — | Score history stub renders empty state with correct table columns | manual | — | — | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/roster/join-code.test.ts` — `generateJoinCode()` format + `joinCodeSchema` validation
- [ ] `src/__tests__/roster/invite-actions.test.ts` — `generateInviteAction` role check + invalidation logic (schema-level, no DB mock)
- [ ] `src/__tests__/roster/redeem-actions.test.ts` — `redeemJoinCodeAction` role check, expired code, duplicate detection (schema-level)
- [ ] `src/__tests__/roster/roster-actions.test.ts` — `removeStudentAction` role check + teacher ownership filter (schema-level)

*Test pattern: Like existing `src/__tests__/auth/register.test.ts` — Zod schemas and pure functions in isolation. No DB mocking. Server Action DB logic covered by manual integration testing.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Remove student does not delete assignment history | ROST-04 | Requires DB state inspection — no automated hook | After remove, query `lessonAssignment` table to confirm rows for (teacherId, studentId) still exist |
| `/join/[code]` logged-out redirect preserves code in register URL | ROST-02 | Browser redirect behavior | Open `/join/ABC123` while logged out; confirm redirect to `/register?joinCode=ABC123` |
| Invite link copy button copies full URL to clipboard | ROST-01 | Clipboard API requires browser | Click copy button; paste confirms full URL with code |
| Regenerate invite invalidates previous code | ROST-01 | Requires two-session test | Generate code A; regenerate → get code B; attempt to redeem A → expect "invalid or expired" error |

---

## Security Threat Model

| Threat | STRIDE | Mitigation | Plan |
|--------|--------|------------|------|
| Brute-force join code | Spoofing | 32-char alphabet, 32^6 ≈ 1B combinations; no rate limiting in v1 (acceptable for private teacher context) | 01 |
| IDOR: teacher views/removes student from another teacher's roster | Elevation of Privilege | All actions filter by `session.user.id` as `teacherId`, not just `studentId` | 01, 02 |
| Concurrent redemption → duplicate `teacherStudent` rows | Tampering | `uniqueIndex(teacherStudent, [teacherId, studentId])` + `.onConflictDoNothing()` | 01 |
| Student detail IDOR (accessing another teacher's student) | Elevation of Privilege | Page verifies `teacherStudent` row exists for (session.user.id, params.studentId) before rendering | 04 |
| Zod schema in `"use server"` file breaks client import | Dev error | Schemas in `src/lib/validations/roster.ts`, NOT in actions files — established project rule | 01 |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
