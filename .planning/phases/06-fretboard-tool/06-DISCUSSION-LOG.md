# Phase 6: Fretboard Tool - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-14
**Phase:** 6-fretboard-tool
**Areas discussed:** Page integration, Quiz input method, Quiz progression style, Note naming & fretboard scope

---

## Page Integration

| Option | Description | Selected |
|--------|-------------|----------|
| Same page, tabbed | Add a 'Fretboard' tab to /dashboard/practice alongside 'Chord Timer'. Reuses existing Tabs component. | ✓ |
| Same page, stacked | Chord timer above, fretboard below on same scrollable page. | |
| Own route /dashboard/fretboard | Separate page with its own sidebar nav entry. | |

**User's choice:** Same page, tabbed

| Option | Description | Selected |
|--------|-------------|----------|
| Page level — tabs in page.tsx | page.tsx becomes Server Component with tabs; each tab mounts its own Client Component. | ✓ |
| Keep page.tsx simple — one PracticeClient | Single PracticePageClient manages which tool tab is active. | |

**User's choice:** Page level — tabs in page.tsx

**Notes:** Clean separation of concerns — ChordTimerClient and FretboardClient are independent. No sidebar nav changes needed since "Practice Tools" already links to /dashboard/practice.

---

## Quiz Input Method

| Option | Description | Selected |
|--------|-------------|----------|
| Click to reveal — note picker button grid | Click position → popover with 12 note buttons (A–G#). Pick note → right/wrong feedback. Mobile-friendly. | ✓ |
| Type it in | Click position → text input. User types note name. Awkward on mobile. | |
| Select from dropdown | Click position → shadcn Select with 12 note names. Functional but slow. | |

**User's choice:** Click to reveal — note picker button grid

| Option | Description | Selected |
|--------|-------------|----------|
| Note stays colored | Correct = green, wrong = red (showing correct note). Position stays re-clickable. | ✓ |
| Position locks after answer | Once answered, position is locked. Session ends with summary score. | |
| Short flash then reset | Feedback flashes ~1.5s then goes blank again (drill mode). | |

**User's choice:** Note stays colored (green/red persistent coloring)

**Notes:** Same click-to-interact pattern for both modes — explore reveals immediately, quiz shows picker first then reveals with color feedback.

---

## Quiz Progression Style

| Option | Description | Selected |
|--------|-------------|----------|
| Reset button clears the board | "Reset Quiz" button wipes all answered positions back to blank. | ✓ |
| No reset — mode switch to reset | Switch Explore → Quiz already clears answers; keep it simple. | |

**User's choice:** Yes — Reset Quiz button

| Option | Description | Selected |
|--------|-------------|----------|
| No score tracking — visual feedback only | Green/red coloring is the feedback. No counter. Stateless. | ✓ |
| Live score counter | Running tally ("8 correct / 4 wrong") as user fills positions. | |

**User's choice:** No score tracking — visual feedback only

**Notes:** Score tracking (FRET-06/FRET-07) is explicitly v2. Free-form quiz — no guided progression, user clicks any position in any order.

---

## Note Naming & Fretboard Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Sharps only (A#, C#, F#) | 12 canonical names. Simple validation. Common in guitar resources. | ✓ |
| Both (A#/Bb) displayed, sharps for validation | Shows enharmonic pairs in explore mode; accepts either in quiz. | |
| Flats only (Bb, Db, Eb) | Less common in guitar-specific tools. | |

**User's choice:** Sharps only

| Option | Description | Selected |
|--------|-------------|----------|
| Include open strings (fret 0) | 6 open-string positions added (EADGBE). Total: 78 positions. Complete tool. | ✓ |
| Frets 1–12 only | Simpler canvas. 72 positions. | |

**User's choice:** Include open strings — 6 strings × 13 columns (frets 0–12) = 78 positions

| Option | Description | Selected |
|--------|-------------|----------|
| Horizontal scroll | Canvas at full width (~800px), wraps in overflow-x: auto. Common for guitar tabs on mobile. | ✓ |
| Scale to fit viewport | Canvas scales proportionally. Text may become tiny on phones. | |
| Stacked (vertical fretboard) | 90° rotation on mobile. Complex to implement. | |

**User's choice:** Horizontal scroll

**Notes:** Standard EADGBE tuning (E2, A2, D3, G3, B3, E4 for open strings).

---

## Claude's Discretion

- Exact canvas dimensions (width, height, cell size, string/fret spacing)
- Visual fret markers (dots at frets 3, 5, 7, 9, 12), nut rendering (thicker left border), string thickness variation
- Note-picker popover dismissal behavior (click outside, pick a note, Escape key)
- Green/red color values for canvas feedback (dark theme tokens where possible)
- Tab label copy ("Chord Timer" / "Fretboard" vs longer variants)
- Loading/empty state for fretboard tab before canvas mounts (if any)

## Deferred Ideas

- **Score tracking / heat map** (FRET-06, FRET-07) — v2 requirements explicitly deferred
- **Sharps/flats toggle** — User chose sharps-only for v1; enharmonic display could be v2 UX improvement
- **String/position filter** — Quiz on specific strings or fret ranges only — out of scope for v1
