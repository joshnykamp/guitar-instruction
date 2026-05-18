---
phase: 8
slug: chord-diagrams
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-18
---

# Phase 8 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 3.2.4 |
| **Config file** | `vitest.config.ts` (root, environment: node) |
| **Quick run command** | `npx vitest run src/__tests__/chord-diagrams/ src/__tests__/lessons/lesson-schema.test.ts --reporter=verbose` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/__tests__/chord-diagrams/ src/__tests__/lessons/lesson-schema.test.ts --reporter=verbose`
- **After every plan wave:** Run `npm test`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** ~10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 08-01-01 | 01 | 1 | CHORD-DIAG-01 | — | N/A | unit | `npx vitest run src/__tests__/chord-diagrams/chord-library.test.ts -x` | ❌ W0 | ⬜ pending |
| 08-01-02 | 01 | 1 | CHORD-DIAG-01 | — | N/A | unit | `npx vitest run src/__tests__/chord-diagrams/chord-library.test.ts -x` | ❌ W0 | ⬜ pending |
| 08-01-03 | 01 | 1 | CHORD-DIAG-02 | T-V5 | Zod rejects empty chords content | unit | `npx vitest run src/__tests__/lessons/lesson-schema.test.ts -x` | ✅ extend | ⬜ pending |
| 08-02-01 | 02 | 2 | CHORD-DIAG-01 | — | N/A | manual | Visual inspection of chord picker in builder | — | ⬜ pending |
| 08-02-02 | 02 | 2 | CHORD-DIAG-02 | — | N/A | manual | Save lesson with chords, verify DB and display | — | ⬜ pending |
| 08-02-03 | 02 | 2 | CHORD-DIAG-03 | — | N/A | manual | Verify mobile layout no overflow at 320px | — | ⬜ pending |
| 08-02-04 | 02 | 2 | CHORD-DIAG-04 | — | N/A | manual | Remove chord from lesson builder, verify save | — | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/__tests__/chord-diagrams/chord-library.test.ts` — stubs for CHORD-DIAG-01: `CHORD_LIBRARY` has 12 entries, `getChord("A")` returns chord with correct name, `getChord("ZZZ")` returns undefined, toggle selection logic
- [ ] Extend `src/__tests__/lessons/lesson-schema.test.ts` — add `'chords'` arm tests: `sectionSchema` accepts `{ type: "chords", content: '["D","A"]' }`, rejects `{ type: "chords", content: "" }`

*All other test infrastructure exists — no new vitest config, no conftest needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Chord diagrams render correctly on mobile without overflow | CHORD-DIAG-03 | Visual layout — cannot be automated with vitest/node environment | Open lesson detail on 320px viewport (Chrome DevTools); verify all diagrams fit without horizontal page overflow; verify scroll-snap works |
| Chord picker grid appears in lesson builder with all 12 chords visible | CHORD-DIAG-01 | DOM rendering requires browser | Open lesson edit page; click "Chord Diagrams" section type button; verify 4-column grid with 12 chord cards appears |
| Chord diagrams display above tabs in both teacher and student views | CHORD-DIAG-02 | Integration test requiring seeded lesson data | Create lesson with chords; view as teacher and student; verify ChordDiagramRow renders above Tabs component with correct chord names |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
