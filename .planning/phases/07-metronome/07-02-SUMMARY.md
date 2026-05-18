---
plan: 07-02
phase: 07-metronome
status: complete
completed: 2026-05-18
commits:
  - f5561b3
  - 1b375b2
key-files:
  created: []
  modified:
    - src/components/metronome/metronome-client.tsx
    - src/app/dashboard/practice/page.tsx
---

## Summary

Implemented the Web Audio API lookahead scheduler, oscillator click generation, requestAnimationFrame visual sync, and AudioContext lifecycle management — making the metronome fully functional with drift-free audio and synchronized visual feedback. Fixed a tab persistence bug discovered during human verification.

## What Was Built

### Web Audio Scheduler (`src/components/metronome/metronome-client.tsx`)
- Lookahead scheduler: `runScheduler()` fires every 25ms (`LOOKAHEAD_MS`), scheduling `OscillatorNode` clicks 100ms ahead (`SCHEDULE_AHEAD_S = 0.1`) using `AudioContext.currentTime` for drift-free timing
- Downbeat accent: beat 0 uses 1100Hz at gain 0.8; other beats use 880Hz at gain 0.5 with 5ms attack envelope (`linearRampToValueAtTime`)
- Visual sync: `draw()` runs in a `requestAnimationFrame` loop, draining `notesInQueue` and calling `setCurrentBeat()` only when each note's scheduled time has passed
- Lazy `AudioContext` creation on first Start click + `audioCtx.resume()` for iOS/Chrome autoplay policy
- Ref-based mutable state (`bpmRef`, `beatsPerMeasureRef`, `isRunningRef`) so BPM and time signature changes take effect without restarting the scheduler
- Cleanup `useEffect` with empty deps: `clearTimeout` + `cancelAnimationFrame` + `audioCtx.close()` on unmount

### Tab Persistence Fix (`src/app/dashboard/practice/page.tsx`)
- Added `forceMount` + `data-[state=inactive]:hidden` to the Metronome `TabsContent`
- Radix UI unmounts inactive tab content by default; `forceMount` keeps the component in the DOM so BPM and time signature state persist across tab switches

## Deviations

- **Tab persistence bug (fix applied):** Human verification revealed BPM reset to 80 when switching tabs. Root cause: Radix UI `TabsContent` unmounts inactive content. Fixed with `forceMount` + CSS hide pattern. One-line change; no architectural impact.

## Verification

Human-verified in browser (all 10 checklist items passed after fix):
- Audio clicks audible and steady at configured BPM
- Downbeat (beat 1) has distinct higher-pitched accent (1100Hz vs 880Hz)
- Beat indicator dots flash in sync with audio
- BPM change while running is smooth (no gap or restart)
- Time signature change resets beat counter and continues
- Stop silences immediately and resets visual state
- BPM persists across tab switches (after forceMount fix)
- Restart after Stop works without console errors

## Self-Check: PASSED
