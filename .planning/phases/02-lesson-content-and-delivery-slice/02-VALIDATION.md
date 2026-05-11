---
phase: 2
slug: lesson-content-and-delivery-slice
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-11
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | `vitest.config.ts` (installed in Phase 1) |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 20 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01-00 | 01 | 1 | — | — | Wave 0 stubs exist for all downstream plans | stub | `npx vitest run src/__tests__/lessons/ --reporter=verbose` | Plan 01 Task 0 creates | ⬜ pending |
| 02-01-01 | 01 | 1 | LESS-01/LESS-02/LESS-03/LESS-04/LESS-05 | — | Schema foreign keys enforce teacher ownership | unit | `npx vitest run src/__tests__/lessons/lesson-schema.test.ts --reporter=verbose` | Plan 01 Task 1 creates | ⬜ pending |
| 02-01-02 | 01 | 1 | LESS-01 | — | createLesson rejects empty title | unit | `npx vitest run src/__tests__/lessons/lesson-schema.test.ts --reporter=verbose` | Plan 01 Task 1 creates | ⬜ pending |
| 02-02-01 | 02 | 2 | LESS-01/LESS-06 | — | Teacher can only edit/delete own lessons | unit | `npx vitest run src/__tests__/lessons/actions.test.ts --reporter=verbose` | Plan 01 Task 0 creates stub | ⬜ pending |
| 02-02-02 | 02 | 2 | LESS-03 | — | YouTube URL parser extracts video IDs correctly | unit | `npx vitest run src/__tests__/lessons/youtube.test.ts --reporter=verbose` | Plan 01 Task 1 creates | ⬜ pending |
| 02-03-01 | 03 | 2 | LESS-07/LESS-08 | — | Assignment only allows teacher's own roster students | unit | `npx vitest run src/__tests__/lessons/assignment-actions.test.ts --reporter=verbose` | Plan 01 Task 0 creates stub | ⬜ pending |
| 02-04-01 | 04 | 3 | STUD-01/STUD-02 | — | Student can only read lessons assigned to them | unit | `npx vitest run src/__tests__/lessons/student.test.ts --reporter=verbose` | Plan 01 Task 0 creates stub | ⬜ pending |
| 02-04-02 | 04 | 3 | STUD-03 | — | markComplete is idempotent (onConflictDoNothing) | unit | `npx vitest run src/__tests__/lessons/student.test.ts --reporter=verbose` | Plan 01 Task 0 creates stub | ⬜ pending |
| 02-05-01 | 05 | 4 | STUD-04 | — | chordTimerScore query scoped to current user | unit | `npx vitest run src/__tests__/lessons/chord-history.test.ts --reporter=verbose` | Plan 01 Task 0 creates stub | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

All Wave 0 stubs are created by Plan 02-01, Task 0. Convention: all test files live under `src/__tests__/lessons/`.

- [ ] `src/__tests__/lessons/lesson-schema.test.ts` — real tests for lesson/section Zod schema validation (created by Plan 01 Task 1)
- [ ] `src/__tests__/lessons/youtube.test.ts` — real tests for YouTube URL parser (created by Plan 01 Task 1)
- [ ] `src/__tests__/lessons/actions.test.ts` — stubs for lesson CRUD Server Action tests (LESS-01, LESS-06)
- [ ] `src/__tests__/lessons/assignment-actions.test.ts` — stubs for assignment Server Action tests (LESS-07, LESS-08)
- [ ] `src/__tests__/lessons/student.test.ts` — stubs for student view + mark-complete tests (STUD-01, STUD-02, STUD-03)
- [ ] `src/__tests__/lessons/chord-history.test.ts` — stubs for chord timer score history query (STUD-04)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| UploadThing .gp/.gpx file upload completes and URL is stored | LESS-04 | Requires real UploadThing credentials + network | 1. Open lesson builder, add Tab section, select Guitar Pro. 2. Upload a .gp file. 3. Save lesson. 4. Verify fileUrl is populated in DB and download link renders on lesson detail page. |
| YouTube thumbnail preview appears in lesson builder on valid URL | LESS-03 | Requires network to img.youtube.com | 1. Open lesson builder, add YouTube section. 2. Paste a valid YouTube URL. 3. Verify thumbnail appears below the input field. |
| Delete lesson confirmation dialog prevents accidental deletion | LESS-06 | UI interaction flow — dialog + cancel + confirm | 1. Open lesson detail page. 2. Click "Delete lesson". 3. Verify dialog appears. 4. Click "Keep lesson" — lesson still exists. 5. Click "Delete lesson" again, confirm — lesson removed. |
| Mark-complete button state updates optimistically | STUD-03 | Requires real browser interaction to verify optimistic update | 1. Log in as student. 2. Open lesson detail page. 3. Click "Mark complete". 4. Verify button immediately changes to "Completed" badge before server response. |
| Student can only see their own assigned lessons | STUD-01 | Cross-user isolation — requires two test accounts | 1. Assign lesson to Student A. 2. Log in as Student B. 3. Verify Student B does not see Student A's lesson. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 20s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
