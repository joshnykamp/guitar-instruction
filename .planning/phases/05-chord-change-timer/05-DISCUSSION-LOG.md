# Phase 5: Chord Change Timer - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-14
**Phase:** 5-chord-change-timer
**Areas discussed:** Chord picker UX, Timer UI & flow, Score history display, State management & page structure

---

## Chord Picker UX

### Q1: How should users select chords?

| Option | Description | Selected |
|--------|-------------|----------|
| Dropdown selects | Shadcn Select component per slot. Fast, no typing, familiar. Existing Select component already in codebase. | ✓ |
| Searchable combobox | Type to filter chord list. Good for users who know chord names but more complex — needs custom combobox not in shadcn. | |
| Categorized grid/buttons | Chords laid out by category, click to select. More visual but takes up more screen space. | |

**User's choice:** Dropdown selects

---

### Q2: How does the user switch between pair and sequence?

| Option | Description | Selected |
|--------|-------------|----------|
| Segmented control / tabs | "Pair" / "Sequence" toggle using existing Tabs component. Pair = 2 dropdowns, Sequence = 3 + optional 4th. | ✓ |
| Dynamically add slots | Start with 2, add button adds up to 4. Less clear UI distinction. | |
| Always show 4 slots | Show 4 slots, extras optional. Simplest but visually noisy for pair sessions. | |

**User's choice:** Segmented control / tabs (Tabs component)

---

### Q3: What's in the chord library?

| Option | Description | Selected |
|--------|-------------|----------|
| Major chords (12 total) | All 12 root notes with major quality | ✓ |
| Minor chords (12 total) | All 12 root notes with minor quality | ✓ |
| Dominant 7ths (12 total) | All 12 roots with dominant 7th quality | ✓ |
| Common extras: maj7, m7, sus2, sus4, aug, dim | 6 qualities × 12 roots = 72 more chords. Comprehensive for intermediate/advanced players. | ✓ |

**User's choice:** All four groups — full library (~108 chords)

---

## Timer UI & Flow

### Q4: What should the countdown look like?

| Option | Description | Selected |
|--------|-------------|----------|
| Large countdown number, centered | Big "60...59..." display, high-contrast. Readable at a glance while playing. | ✓ |
| Countdown + circular progress ring | Number inside a depleting ring. More polished but adds complexity. | |
| Progress bar + countdown number | Horizontal bar depleting + number. Bar adds little info over number alone. | |

**User's choice:** Large countdown number, centered

---

### Q5: Can the user cancel or restart during the session?

| Option | Description | Selected |
|--------|-------------|----------|
| Cancel/restart button visible during timer | Cancel aborts without saving. Restart resets to 60. No confirmation needed (nothing saved yet). | ✓ |
| No cancel — must wait for timer to end | Simpler state but frustrating if wrong chords selected. | |

**User's choice:** Cancel/restart visible during timer

---

### Q6: After timer ends, how does the user enter their count?

| Option | Description | Selected |
|--------|-------------|----------|
| Inline input appears when timer hits 0 | Timer area transitions to count entry UI in-place. No modal/navigation. | ✓ |
| Modal/dialog pops up | Dialog opens for count entry. Breaks flow — user is mid-thought. | |
| Separate results screen | Navigate to results page. Most implementation work. | |

**User's choice:** Inline input appears when timer hits 0

---

## Score History Display

### Q7: What does "grouped by chord combination" look like?

| Option | Description | Selected |
|--------|-------------|----------|
| Accordion / collapsible sections | Each chord combo is a collapsible row. Collapsed = best/latest. Expanded = all scores in mini-table. | ✓ |
| Flat table sorted by combo then date | All scores in one table. Gets unwieldy with many sessions. | |
| Tabbed by combination | Each combo gets a tab. Breaks down with many combos. | |

**User's choice:** Accordion with collapsible sections per combination

---

### Q8: What improvement signals show?

| Option | Description | Selected |
|--------|-------------|----------|
| Best score + recent trend | Accordion header: combo name, personal best, last score. Expanded: all scores with date. No charts. | ✓ |
| Raw scores list only | Dates and counts per combo. No summary stats. User must compute improvement mentally. | |
| Chart per combination | Line/bar chart per combo. Most polished but needs charting library not yet installed. | |

**User's choice:** Best score + last score in header; raw score list in expanded body

---

### Q9: Where does the user's score history live?

| Option | Description | Selected |
|--------|-------------|----------|
| Dedicated /dashboard/practice page | Timer + full history both at /dashboard/practice. Sidebar "Practice Tools" link already points there. Dashboard stays clean. | ✓ |
| Expand the existing dashboard section | Build out Practice Tools section on main dashboard. Timer UI on main dashboard is odd. | |
| Two pages: /dashboard/practice + /dashboard/practice/history | Separates concerns but adds navigation overhead for a small feature. | |

**User's choice:** Dedicated /dashboard/practice page (timer + history on same page)

---

## State Management & Page Structure

### Q10: Timer state management — Zustand or React state?

| Option | Description | Selected |
|--------|-------------|----------|
| React state in a single client component | useState + useEffect. No Zustand needed — state is purely local and ephemeral. Avoids new dependency. | ✓ |
| Install Zustand as planned | Add zustand, create chord-timer store. More structured but overkill for local timer state. | |

**User's choice:** React state only — no Zustand

---

### Q11: After saving a score, how does the user start another session?

| Option | Description | Selected |
|--------|-------------|----------|
| 'Run again' resets to picker, history updates below | Save shows confirmation + "Run another session" button. History refreshes with new entry. | ✓ |
| Page reloads after save | router.refresh() after Server Action. Simple, zero complexity. | |
| Automatic redirect to history after save | Navigate to history section. Interrupts flow for next session. | |

**User's choice:** "Run another session" button resets component to picker state

---

### Q12: Should teachers have a Practice Tools sidebar link?

| Option | Description | Selected |
|--------|-------------|----------|
| Add 'Practice Tools' to teacher sidebar | Both teacher and student sidebars get the link. Requirements say any logged-in user can use the timer. | ✓ |
| Teachers access via URL only (no sidebar link) | Teachers aren't primary users. Skip the sidebar link. | |
| You decide | Claude picks most consistent approach. | |

**User's choice:** Add Practice Tools to teacher sidebar too

---

## Claude's Discretion

- Chord library file structure and chord naming format within static array
- Accordion expand/collapse mechanism (CSS height transition vs. conditional render)
- Empty state copy for no-history state on practice page
- Visual layout details (spacing, card borders) for practice page
- Numeric count input: plain `<input type="number">` vs. +/- buttons
- Mobile nav: whether to add Practice Tools link to mobile nav (mirror sidebar)

## Deferred Ideas

- Zustand store for chord timer state — not needed for v1's local ephemeral state
- Improvement chart (line/bar) per chord combination — no charting library installed; deferred to v2
- Mobile nav Practice Tools link — left to Claude's discretion
