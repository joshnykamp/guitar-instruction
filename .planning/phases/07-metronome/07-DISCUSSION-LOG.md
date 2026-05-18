# Phase 7: Metronome - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-18
**Phase:** 7-metronome
**Areas discussed:** Sound source, BPM controls, Beat subdivisions, Visual feedback

---

## Sound Source

| Option | Description | Selected |
|--------|-------------|----------|
| Web Audio API | Generate click programmatically via AudioContext oscillator. Zero dependencies, works offline, very low latency. | ✓ |
| Audio file sample | Load a .wav or .mp3 click sound. More realistic but adds file assets and latency. | |
| Both — user can pick | Offer a sound selector. Adds UI complexity. | |

**User's choice:** Web Audio API
**Notes:** Standard approach for web metronomes.

---

## BPM Controls

### Q1: How should the user set the BPM?

| Option | Description | Selected |
|--------|-------------|----------|
| Slider + number input | Range slider for quick scrubbing + numeric input for precision. Range 40–240. | ✓ |
| Number input + +/- buttons | Increment/decrement buttons with typed input. No slider. | |
| Tap tempo + number input | Tap to set BPM by feel, plus number input. | |

**User's choice:** Slider + number input

### Q2: Default BPM

| Option | Description | Selected |
|--------|-------------|----------|
| 80 BPM | Comfortable mid-tempo for chord change practice. | ✓ |
| 60 BPM | One beat per second — quite slow. | |
| 100 BPM | Brisk practice tempo. | |

**User's choice:** 80 BPM

---

## Beat Subdivisions

| Option | Description | Selected |
|--------|-------------|----------|
| Quarter notes only | Simple, focused. Covers chord-change practice needs. | ✓ |
| Quarter + 8th notes | Toggle for 8th note subdivisions. | |
| Full subdivision selector | Quarter, 8th, triplets, 16th notes. Wider scope. | |

**User's choice:** Quarter notes only
**Notes:** Deferred subdivisions to a future enhancement.

---

## Visual Feedback

### Q1: What visual feedback accompanies each beat?

| Option | Description | Selected |
|--------|-------------|----------|
| Flashing indicator | Circle/dot that pulses on each beat. | |
| Beat counter | Number (1, 2, 3, 4) advancing each beat. | |
| Both — flash + counter | Flash indicator plus beat counter showing position in measure. | ✓ |

**User's choice:** Both — flash + counter

### Q2: Time signature for the counter

| Option | Description | Selected |
|--------|-------------|----------|
| 4/4 only | Counter cycles 1-2-3-4 and repeats. | |
| User-selectable (3/4, 4/4, 6/8) | Let the user pick the time signature. | ✓ |

**User's choice:** User-selectable (3/4, 4/4, 6/8)

---

## Claude's Discretion

- Visual design of the flash indicator (color, size, animation style)
- Start/stop button placement and labeling
- Whether BPM persists in local state between tab switches

## Deferred Ideas

- Tap tempo — came up as an option, deferred to future enhancement
- Beat subdivisions (8th notes, triplets, 16th notes) — future phase
- Sound selector (multiple click sounds) — future phase
