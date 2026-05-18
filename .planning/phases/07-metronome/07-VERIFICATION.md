---
phase: 07-metronome
verified: 2026-05-17T19:17:45Z
status: human_needed
score: 11/13 truths verified (2 require human audio verification)
overrides_applied: 0
re_verification: false
human_verification:
  - test: "Navigate to /dashboard/practice, click Metronome tab, then click Start. Listen for audio clicks at 80 BPM."
    expected: "Audible metronome clicks play steadily at 80 BPM. Beat indicator dots advance in sync with clicks."
    why_human: "Web Audio API oscillator output cannot be verified programmatically; AudioContext requires a user gesture to start."
  - test: "While metronome is running, observe beat 1 vs beats 2/3/4. Listen to the downbeat click."
    expected: "Beat 1 (downbeat) has a distinct higher-pitched click (1100Hz vs 880Hz for other beats) and the first dot turns emerald-400 with a scale-110 pulse."
    why_human: "Frequency distinction between 1100Hz and 880Hz must be confirmed by ear. Code paths are verified to implement the conditional, but auditory confirmation required."
---

# Phase 07: Metronome Verification Report

**Phase Goal:** Any logged-in user can use an interactive metronome on the practice page to keep time while practicing
**Verified:** 2026-05-17T19:17:45Z
**Status:** human_needed — all code verified; 2 audio-behavior items require human confirmation
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
|----|-------|--------|----------|
| 1  | ROADMAP SC-1: Logged-in user can set a BPM and start/stop a metronome that clicks on each beat | ? HUMAN | Code paths fully implemented; audio output requires human |
| 2  | D-02: BPM slider and numeric input are synchronized (moving one updates the other) | ✓ VERIFIED | Slider `onValueChange` calls `setBpm` + `setBpmInputRaw`; `commitBpmInput` on blur/Enter calls `setBpm` + `setBpmInputRaw` |
| 3  | D-03: BPM values are clamped to 40-240; default BPM on load is 80 | ✓ VERIFIED | `clampBpm` uses `Math.min(240, Math.max(40, value))`; `useState(80)` sets default; 20 passing unit tests confirm |
| 4  | D-04: No subdivision selector is present in the UI | ✓ VERIFIED | No subdivision control found anywhere in `metronome-client.tsx` |
| 5  | D-05: Beat indicator dots pulse on each beat and beat counter shows position in the measure | ✓ VERIFIED | `draw()` rAF loop calls `setCurrentBeat()` from `notesInQueue`; `{currentBeat+1} / {beatsPerMeasure}` rendered with `aria-live="polite"` |
| 6  | D-06: Time signature buttons allow selection of 3/4, 4/4, 6/8; beat dot count matches | ✓ VERIFIED | `TIME_SIGNATURES.map()` renders three buttons; `getBeatsPerMeasure(timeSig)` drives `Array.from({ length: beatsPerMeasure })` dot render |
| 7  | Metronome tab appears on practice page alongside Chord Timer and Fretboard | ✓ VERIFIED | `TabsTrigger value="metronome"` on line 38 of `practice/page.tsx`; `TabsContent value="metronome"` on line 46 with `<MetronomeWrapper />` |
| 8  | D-01: Downbeat accent — beat 0 uses 1100Hz/gain 0.8, other beats use 880Hz/gain 0.5 | ? HUMAN | `osc.frequency.value = beat === 0 ? 1100 : 880` confirmed in code (line 90); audio output requires ear confirmation |
| 9  | D-05: Visual dots flash in sync with audio (not before or after) | ✓ VERIFIED | rAF `draw()` drains `notesInQueue` only when `notesInQueue[0].time < ctx.currentTime` — visual fires after scheduled audio time |
| 10 | D-06: Time signature change while running resets beat counter to 1 and continues | ✓ VERIFIED | `handleTimeSigChange` sets `currentBeatRef.current = 0` and `setCurrentBeat(0)` without stopping scheduler |
| 11 | BPM change while running takes effect without restart | ✓ VERIFIED | `bpmRef.current` synced via `useEffect([bpm])`; `runScheduler` reads `bpmRef.current` every 25ms loop iteration — no restart needed |
| 12 | Stop silences audio immediately and resets beat indicator | ✓ VERIFIED | `handleStop` calls `clearTimeout(timerIdRef.current)` + `cancelAnimationFrame(rafIdRef.current)` + `setIsRunning(false)` + `setCurrentBeat(0)` |
| 13 | Navigating away stops audio and cleans up resources | ✓ VERIFIED | Cleanup `useEffect([]=>…, [])` calls `clearTimeout` + `cancelAnimationFrame` + `audioCtxRef.current.close()` on unmount; `forceMount` pattern keeps DOM alive but cleanup fires on page unmount |

**Score:** 11/13 (2 require human audio verification)

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/components/ui/slider.tsx` | shadcn Slider component for BPM control | ✓ VERIFIED | 63 lines; uses `radix-ui` SliderPrimitive; exports `Slider`; imports used in `metronome-client.tsx` line 6 |
| `src/components/metronome/metronome-client.tsx` | Full metronome UI + Web Audio scheduler | ✓ VERIFIED | 302 lines; `"use client"` on line 1; exports `MetronomeClient`, `clampBpm`, `getBeatsPerMeasure`, `calcSecondsPerBeat`, `TIME_SIGNATURES`, `TimeSignature` |
| `src/components/metronome/metronome-wrapper.tsx` | Client wrapper for ssr:false dynamic import | ✓ VERIFIED | 19 lines; holds `dynamic(..., { ssr: false })`; exports `MetronomeWrapper`; imported and used by `practice/page.tsx` |
| `src/app/dashboard/practice/page.tsx` | Practice page with third Metronome tab | ✓ VERIFIED | Contains `TabsTrigger value="metronome"`, `TabsContent value="metronome" forceMount`, `<MetronomeWrapper />` |
| `src/__tests__/metronome/metronome.test.ts` | Unit tests for pure logic functions | ✓ VERIFIED | 20 tests, 20 passing (confirmed via `npm test` run) |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `practice/page.tsx` | `metronome-wrapper.tsx` | `import { MetronomeWrapper }` | ✓ WIRED | Line 11: `import { MetronomeWrapper } from "@/components/metronome/metronome-wrapper"`; used on line 47 |
| `metronome-wrapper.tsx` | `metronome-client.tsx` | `dynamic(..., { ssr: false })` | ✓ WIRED | Lines 9-15: `dynamic(() => import("@/components/metronome/metronome-client").then(m => ({default: m.MetronomeClient})), { ssr: false })` |
| `metronome-client.tsx` | `src/components/ui/slider.tsx` | `import { Slider }` | ✓ WIRED | Line 6: import; line 205: `<Slider value={[bpm]} onValueChange=... min={40} max={240} .../>` |
| `metronome-client.tsx` | `AudioContext` | lazy creation on first Start, resume for suspended | ✓ WIRED | Line 138: `new AudioContext()`; line 142: `await audioCtxRef.current.resume()` |
| `scheduler setTimeout loop` | `React setState currentBeat` | `requestAnimationFrame draw()` draining `notesInQueue` | ✓ WIRED | Lines 117-133: `draw()` loop; `notesInQueueRef.current[0].time < ctx.currentTime` gates `setCurrentBeat()` |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `metronome-client.tsx` — beat dots render | `currentBeat` (state) | `setCurrentBeat()` called from `draw()` rAF loop, fed by `notesInQueue` which is populated by `scheduleClick()` | Yes — driven by `AudioContext.currentTime` comparisons | ✓ FLOWING |
| `metronome-client.tsx` — BPM display `{bpm}` | `bpm` (state) | `setState(80)` default; updated by slider `onValueChange` and `commitBpmInput()` | Yes — user-driven input | ✓ FLOWING |
| `metronome-client.tsx` — beat dots count | `beatsPerMeasure` | `getBeatsPerMeasure(timeSig)` called synchronously; `timeSig` from user button click | Yes — deterministic calculation | ✓ FLOWING |

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Unit tests pass (clampBpm, getBeatsPerMeasure, calcSecondsPerBeat, beat cycling) | `npm test -- src/__tests__/metronome/metronome.test.ts` | 20/20 tests pass, 0 failures | ✓ PASS |
| Next.js build compiles without errors | `npx next build` | `✓ Compiled successfully in 3.5s`; `/dashboard/practice` route present in build output | ✓ PASS |
| `clampBpm` exported function works | verified via test run | `clampBpm(20)=40`, `clampBpm(300)=240`, `clampBpm(80)=80` | ✓ PASS |
| Audio oscillator generation (Web Audio API) | Cannot test without browser + user gesture | Requires running browser | ? SKIP |

---

### Probe Execution

No `scripts/*/tests/probe-*.sh` files declared or found for this phase.

Step 7c: SKIPPED (no conventional probe files for a UI-only phase with Web Audio).

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| METRO-01 | 07-01-PLAN.md, 07-02-PLAN.md | Metronome feature requirement | ⚠️ ORPHANED in REQUIREMENTS.md | `METRO-01` referenced in both plans and in `ROADMAP.md` Phase 7 entry, but the ID is **not defined** anywhere in `.planning/REQUIREMENTS.md`. The metronome feature has no formal requirement entry in the requirements document. Implementation is fully present; only the traceability record is missing. |

**Note on METRO-01 orphan:** REQUIREMENTS.md was last updated 2026-05-10 (before Phase 7 was planned). The ROADMAP.md Phase 7 entry lists `Requirements: METRO-01` but REQUIREMENTS.md has no such entry — no metronome section exists. This is a documentation gap: the requirement ID was allocated in planning without being written into the requirements register. The implementation fully satisfies the ROADMAP success criterion regardless.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `src/app/dashboard/practice/page.tsx` | 4 | `import dynamic from "next/dynamic"` — imported but never called in this file; the `dynamic()` call lives in `metronome-wrapper.tsx` | ℹ️ Info | No functional impact; build passes, TS passes (not configured to error on unused imports). Cosmetic dead import. |

No `TBD`, `FIXME`, `XXX`, `TODO`, `HACK`, or `PLACEHOLDER` markers found in any phase-modified files.

---

### Human Verification Required

#### 1. Audio Output — Metronome Clicks

**Test:** Log in, navigate to `/dashboard/practice`, click the "Metronome" tab, then click "Start".
**Expected:** Audible metronome clicks play at approximately 80 BPM. Beat indicator dots advance sequentially in sync with each click. Beat counter text shows `1 / 4`, `2 / 4`, `3 / 4`, `4 / 4`, then cycles back.
**Why human:** Web Audio API `OscillatorNode` output cannot be captured programmatically in a server-side test runner. `AudioContext` requires a user gesture (click) to start — cannot be invoked in CI.

#### 2. Downbeat Accent — Pitch Distinction

**Test:** While metronome is running, listen specifically to beat 1 vs beats 2, 3, 4.
**Expected:** Beat 1 (downbeat) has a noticeably higher-pitched click (1100Hz) compared to other beats (880Hz). The first dot pulses emerald-green and slightly scales up (`scale-110`). Other active dots pulse white.
**Why human:** Frequency discrimination between 1100Hz and 880Hz requires auditory confirmation. The code conditionals are verified, but whether the difference is perceptible at the configured gain levels requires a human listener.

---

### Gaps Summary

No code gaps blocking phase goal achievement. All implementation artifacts are present, substantive, and wired. The two human verification items (audio output, downbeat accent) are the only unconfirmed truths.

**Documentation gap (non-blocking):** `METRO-01` requirement ID is referenced in both plans and ROADMAP.md but is absent from `REQUIREMENTS.md`. The REQUIREMENTS.md traceability table also does not list Phase 7. This does not affect functionality but leaves the requirements register incomplete.

---

_Verified: 2026-05-17T19:17:45Z_
_Verifier: Claude (gsd-verifier)_
