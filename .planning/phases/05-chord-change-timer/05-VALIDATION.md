---
phase: 5
slug: chord-change-timer
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-14
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 3.2.4 |
| **Config file** | `vitest.config.ts` (root) |
| **Quick run command** | `npm test` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 05-W0-01 | W0 | 0 | CHOR-03 | — | Chord pair string builder joins values not labels | unit | `npm test -- chord-timer` | ❌ W0 | ⬜ pending |
| 05-W0-02 | W0 | 0 | CHOR-07 | — | Chord library covers all 4 groups with correct count | unit | `npm test -- chord-timer` | ❌ W0 | ⬜ pending |
| 05-W0-03 | W0 | 0 | CHOR-04,05 | — | saveChordTimerScoreSchema validates count 0–999 | unit | `npm test -- chord-timer` | ❌ W0 | ⬜ pending |
| 05-W0-04 | W0 | 0 | CHOR-04,05 | — | Schema rejects count > 999, count < 0, empty chordPair | unit | `npm test -- chord-timer` | ❌ W0 | ⬜ pending |
| 05-W0-05 | W0 | 0 | CHOR-06 | — | groupByChordPair groups correctly; computes best/last | unit | `npm test -- chord-timer` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/chord-timer/chord-timer.test.ts` — stubs for CHOR-03, CHOR-04, CHOR-05, CHOR-06, CHOR-07

*Existing Vitest infrastructure covers all phase requirements — no framework install needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Timer countdown displays 60→0 and transitions to count-entry state | CHOR-02 | Browser DOM timing; no headless test harness in project | Start a session, watch countdown hit 0, verify count-entry input appears |
| Cancel aborts session, returns to picker without saving | CHOR-02 | Interactive UI state machine | Start session, click Cancel, verify no DB insert |
| "Run another session" resets to picker | CHOR-05 | Interactive UI reset flow | Save a score, click "Run another session", verify picker is shown |
| Teacher sidebar shows Practice Tools link | CHOR-01 | Navigation item visibility | Log in as teacher, verify sidebar link present |
| Score history accordion expand/collapse | CHOR-06 | Interactive accordion UI | Save multiple scores, verify accordion headers show best/last, expand to see table |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
