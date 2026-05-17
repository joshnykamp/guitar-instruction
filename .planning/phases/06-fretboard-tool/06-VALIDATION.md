---
phase: 06
slug: fretboard-tool
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-14
---

# Phase 06 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 3.2.4 |
| **Config file** | `vitest.config.ts` (exists, `environment: "node"`) |
| **Quick run command** | `npm test -- --reporter=verbose src/__tests__/fretboard/` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test -- src/__tests__/fretboard/fretboard.test.ts`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 06-01-01 | 01 | 0 | FRET-01 | — | N/A | unit | `npm test -- src/__tests__/fretboard/fretboard.test.ts` | ❌ W0 | ⬜ pending |
| 06-01-02 | 01 | 1 | FRET-01 | — | N/A | unit | `npm test -- src/__tests__/fretboard/fretboard.test.ts` | ❌ W0 | ⬜ pending |
| 06-02-01 | 02 | 1 | FRET-02 | — | N/A | unit | `npm test -- src/__tests__/fretboard/fretboard.test.ts` | ❌ W0 | ⬜ pending |
| 06-02-02 | 02 | 1 | FRET-03 | — | N/A | manual | Visual: click fret in quiz mode, picker appears | — | ⬜ pending |
| 06-02-03 | 02 | 1 | FRET-04 | — | N/A | manual | Visual: correct=green, wrong=red after note selection | — | ⬜ pending |
| 06-02-04 | 02 | 1 | FRET-05 | — | N/A | manual | Visual: mode switch preserves board state | — | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/fretboard/fretboard.test.ts` — covers FRET-01 through FRET-04 (note lookup table completeness and correctness): `FRETBOARD_NOTES` has 6 strings × 13 frets, `getNoteAt(0, 0)` returns `"E"`, `getNoteAt(5, 0)` returns `"E"`, `getNoteAt(2, 5)` returns `"C"`, all 78 positions are valid `CHROMATIC_NOTES` members

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Click fret in explore mode → note name appears | FRET-02 | Konva canvas events; vitest env is node-only | Load /dashboard/practice, switch to Fretboard tab, click any cell, verify note name renders |
| Click fret in quiz mode → picker appears | FRET-03 | DOM interaction over canvas overlay | Load quiz mode, click any blank cell, verify 12 note buttons appear in picker |
| Select correct note → cell turns green | FRET-04 | Visual canvas fill color | Quiz mode, click a cell, select the correct note, verify green fill renders |
| Select wrong note → cell turns red with correct note | FRET-04 | Visual canvas fill and text | Quiz mode, click a cell, select wrong note, verify red fill and correct note name shows |
| Mode switch explore→quiz→explore | FRET-05 | UI state transition | Switch modes back and forth, verify canvas updates appropriately |
| Reset Quiz clears all answered cells | FRET-03 | UI state reset | Answer a few positions in quiz mode, click Reset Quiz, verify all cells go blank |
| Mobile scroll behavior | FRET-01 | Device/viewport test | Narrow viewport, verify horizontal scroll on fretboard container, no overflow |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
