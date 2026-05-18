# Phase 7: Metronome - Research

**Researched:** 2026-05-17
**Domain:** Web Audio API, React client components, Next.js dynamic import, shadcn Slider
**Confidence:** HIGH

## Summary

Phase 7 adds a self-contained interactive metronome as a third tab on the existing practice page. The entire feature is client-side with no server persistence, no new database schema, and no new API routes. It is the smallest phase in the project by scope.

The two genuine technical challenges are: (1) implementing a drift-free beat scheduler using the Web Audio API lookahead pattern rather than `setInterval`, and (2) bridging the audio scheduler's timing to React state for visual beat feedback without causing re-renders on every scheduler tick. Both have well-established solutions that map cleanly onto the project's existing patterns.

The shadcn Slider component is the only new component required. Its peer dependency (`@radix-ui/react-slider@1.3.6`) is already present in `node_modules` — the install step is `npx shadcn add slider`, which copies `src/components/ui/slider.tsx` into the codebase.

**Primary recommendation:** Build a single `metronome-client.tsx` with `"use client"`, loaded via `dynamic(..., { ssr: false })` from the practice page. Encapsulate all Web Audio logic in a custom hook (`useMetronome`). Visual beat updates use `useRef` to hold the scheduler's live beat position and `useState` only to flush React renders at beat boundaries.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Web Audio API (AudioContext oscillator) for click sound — zero deps, zero latency.
- **D-02:** BPM control = range slider + numeric input synchronized together.
- **D-03:** BPM range 40–240, default 80.
- **D-04:** Quarter notes only in v1 (no subdivision selector).
- **D-05:** Beat indicator (flashing dot) AND beat counter showing position in measure.
- **D-06:** Time signature selectable: 3/4, 4/4, 6/8. Beat counter cycles accordingly.
- Dynamic import with `ssr: false` required (Web Audio needs `window`).
- shadcn Slider NOT installed — install via `npx shadcn add slider`.

### Claude's Discretion
- Visual design of the flash indicator (color, size, animation style) — should match dark theme and be consistent with Fretboard and Chord Timer tabs.
- Start/stop button placement and labeling.
- BPM persists in local state between tab switches within a session (confirmed as better UX in UI-SPEC).

### Deferred Ideas (OUT OF SCOPE)
- Tap tempo
- Subdivision selector (8th notes, triplets, 16th notes)
- Sound selector (multiple click sounds)

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| METRO-01 | Logged-in user can set a BPM and start/stop a metronome that clicks on each beat | Web Audio API lookahead scheduler (D-01), BPM slider+input (D-02/D-03), start/stop button, beat indicator and counter (D-05), time signature selector (D-06) — all documented in this research |

</phase_requirements>

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Audio click scheduling | Browser / Client | — | Web Audio API is browser-only; requires `window.AudioContext` — cannot exist in SSR or server tier |
| Beat visual feedback | Browser / Client | — | React state update driven by audio scheduler callback; client-only |
| BPM slider + numeric input | Browser / Client | — | Synchronized UI controls; pure local state, no server involvement |
| Time signature selection | Browser / Client | — | Local state only; resets beat counter, no persistence |
| Tab integration | Frontend Server (SSR) | Browser / Client | Practice page.tsx is a Server Component; it imports the dynamic wrapper; metronome itself is client-only |
| No server persistence | — | — | No DB schema, no Server Actions, no API routes needed for this phase |

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Web Audio API | Browser-native | Beat scheduling and oscillator click sound | Zero-dependency; precise AudioContext.currentTime avoids JS timer drift; the only correct tool for drift-free audio scheduling [CITED: developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques] |
| React (useState, useRef, useEffect) | 19.2.4 (already installed) | Component state, scheduler refs, lifecycle cleanup | Standard React hooks for client component [VERIFIED: package.json] |
| Next.js dynamic import (ssr:false) | 16.2.6 (already installed) | Defer component load to browser only | Prevents "window is not defined" SSR error; already used for Konva [VERIFIED: src/components/fretboard/fretboard-client.tsx line 11-14] |

### New Installation Required
| Library | Version | Purpose | Install Command |
|---------|---------|---------|-----------------|
| shadcn Slider | CLI-installed | BPM range scrub input | `npx shadcn add slider` |

Note: `@radix-ui/react-slider@1.3.6` is already present in `node_modules` [VERIFIED: node_modules/@radix-ui/react-slider/package.json]. The `npx shadcn add slider` command only copies `src/components/ui/slider.tsx` into the project.

### Already Installed (no new deps)
| Library | Version | Purpose |
|---------|---------|---------|
| `@/components/ui/button` | shadcn | Start/Stop, time signature buttons |
| `@/components/ui/input` | shadcn | BPM numeric precision input |
| `@/components/ui/tabs` | shadcn | Practice page tab (add third tab) |
| `lucide-react` | 1.14.0 | Icons if needed for start/stop |

**Installation (only one new item):**
```bash
npx shadcn add slider
```

---

## Architecture Patterns

### System Architecture Diagram

```
[Practice Page Server Component]
         |
         | dynamic({ ssr: false })
         v
[MetronomeClient "use client"]
    |             |
    v             v
[useMetronome]   [Slider + Input UI]
    |             |
    v             |
[AudioContext]   [BPM state sync]
[Scheduler loop] <-------- BPM change updates nextNoteTime calc
    |
    | scheduleAheadTime = 0.1s buffer
    v
[OscillatorNode.start(absoluteTime)]  ← drift-free click
    |
    | requestAnimationFrame or setTimeout callback
    v
[React setState: currentBeat]  ← visual beat indicator update
```

### Recommended Project Structure
```
src/
├── app/
│   └── dashboard/
│       └── practice/
│           └── page.tsx              # Edit: add third tab + dynamic import
├── components/
│   ├── metronome/
│   │   └── metronome-client.tsx      # New: full metronome UI + audio logic
│   └── ui/
│       └── slider.tsx                # New (via npx shadcn add slider)
└── lib/
    └── (no new files — no server logic)
```

No `src/lib/metronome.ts` utility file is needed. Unlike the chord timer (which has a `saveChordTimerScore` Server Action) or fretboard (which has a `getNoteAt` pure function worth isolating), the metronome has no server-side logic and no pure functions complex enough to warrant extraction. Keep everything in `metronome-client.tsx`.

### Pattern 1: Web Audio Lookahead Scheduler

**What:** A `setTimeout`-based loop that runs every 25ms and schedules oscillator notes at absolute `AudioContext.currentTime` values 100ms ahead. This is the industry-standard approach from Chris Wilson's "A Tale of Two Clocks" (web.dev/articles/audio-scheduling).

**When to use:** Any time you need a JS-driven audio beat that must not drift over time. `setInterval` drifts — the lookahead scheduler does not.

**Why it matters for visual sync:** The scheduler pushes `{ beat, time }` entries into a queue. A `requestAnimationFrame` loop reads this queue and fires React state updates when `audioCtx.currentTime` passes the scheduled beat time. This separates audio precision from React render timing.

```typescript
// Source: MDN Web Audio API Advanced Techniques + verified against Chris Wilson pattern
// [CITED: developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques]

const LOOKAHEAD_MS = 25;       // setTimeout interval — how often scheduler runs
const SCHEDULE_AHEAD_S = 0.1;  // seconds ahead to schedule oscillator events

// Inside useMetronome hook:
const audioCtxRef = useRef<AudioContext | null>(null);
const timerIdRef = useRef<ReturnType<typeof setTimeout> | null>(null);
const nextNoteTimeRef = useRef(0);
const currentBeatRef = useRef(0);
const notesInQueueRef = useRef<Array<{ beat: number; time: number }>>([]);

function scheduleClick(beat: number, time: number) {
  notesInQueueRef.current.push({ beat, time });

  const ctx = audioCtxRef.current!;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  // Accent beat 1 (downbeat): higher pitch + louder
  osc.frequency.value = beat === 0 ? 1100 : 880;
  osc.type = "sine";

  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(beat === 0 ? 0.8 : 0.5, time + 0.005); // 5ms attack
  gain.gain.linearRampToValueAtTime(0, time + 0.08);  // 80ms total

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.1);
}

function nextBeat(bpm: number, beatsPerMeasure: number) {
  const secondsPerBeat = 60.0 / bpm;
  nextNoteTimeRef.current += secondsPerBeat;
  currentBeatRef.current = (currentBeatRef.current + 1) % beatsPerMeasure;
}

function scheduler(bpm: number, beatsPerMeasure: number) {
  const ctx = audioCtxRef.current!;
  while (nextNoteTimeRef.current < ctx.currentTime + SCHEDULE_AHEAD_S) {
    scheduleClick(currentBeatRef.current, nextNoteTimeRef.current);
    nextBeat(bpm, beatsPerMeasure);
  }
  timerIdRef.current = setTimeout(
    () => scheduler(bpm, beatsPerMeasure),
    LOOKAHEAD_MS
  );
}
```

### Pattern 2: AudioContext Lazy Creation + iOS Resume

**What:** Create `AudioContext` only on first "Start" click (user gesture). On subsequent starts, call `audioCtx.resume()` instead of creating a new context. This satisfies browser autoplay policy (Chrome, Safari, iOS Safari).

**Critical iOS pitfall:** iOS Safari suspends `AudioContext` when the page loses focus and does NOT automatically resume on next user gesture. You must call `ctx.resume()` and await it before starting the scheduler.

```typescript
// Source: MDN Web Audio API [CITED: developer.mozilla.org/en-US/docs/Web/API/AudioContext/resume]
// [ASSUMED] iOS Safari behavior confirmed by multiple developer reports, not directly tested

async function handleStart() {
  if (!audioCtxRef.current) {
    audioCtxRef.current = new AudioContext();
  }
  // Resume suspended context (iOS Safari, Chrome autoplay policy)
  if (audioCtxRef.current.state === "suspended") {
    await audioCtxRef.current.resume();
  }
  currentBeatRef.current = 0;
  nextNoteTimeRef.current = audioCtxRef.current.currentTime;
  scheduler(bpm, beatsPerMeasure);
}
```

### Pattern 3: Visual Beat Sync via requestAnimationFrame

**What:** A `requestAnimationFrame` loop checks the `notesInQueue` against `audioCtx.currentTime` and fires `setCurrentBeat` when a scheduled beat is "now". This decouples audio precision from React render timing.

**When to use:** Any time the audio scheduler needs to update React visual state. Never call `setState` directly from inside the scheduler loop — that runs in a `setTimeout` callback, which can be batched unpredictably.

```typescript
// [ASSUMED] — rAF-based draw loop for beat indicator; pattern from MDN example adapted for React

const rafIdRef = useRef<number | null>(null);
const [currentBeat, setCurrentBeat] = useState(0);

function draw() {
  const ctx = audioCtxRef.current;
  if (!ctx) return;

  // Drain notes that have passed
  while (
    notesInQueueRef.current.length > 0 &&
    notesInQueueRef.current[0]!.time < ctx.currentTime
  ) {
    setCurrentBeat(notesInQueueRef.current[0]!.beat);
    notesInQueueRef.current.shift();
  }
  rafIdRef.current = requestAnimationFrame(draw);
}
```

### Pattern 4: Dynamic Import (matching existing Konva pattern)

**What:** Wrap the metronome client in `dynamic(..., { ssr: false })` to prevent SSR errors. This is the exact same pattern already used for `FretboardCanvas`.

```typescript
// Source: src/components/fretboard/fretboard-client.tsx lines 11-14 [VERIFIED]
// In: src/app/dashboard/practice/page.tsx (or a thin wrapper)

import dynamic from "next/dynamic";

const MetronomeClient = dynamic(
  () => import("@/components/metronome/metronome-client").then((m) => ({ default: m.MetronomeClient })),
  { ssr: false }
);
```

Two valid approaches for where to put the `dynamic()` call:

**Option A (simpler, recommended):** Put `dynamic()` directly in `practice/page.tsx`, mirroring how `FretboardClient` is currently imported (the `FretboardClient` itself calls `dynamic` for the canvas sub-component). The component file exports a named export `MetronomeClient`; the dynamic wrapper lives in the page.

**Option B:** Create a thin `metronome-loader.tsx` wrapper. Not needed here — Option A keeps the file count minimal.

### Pattern 5: Synchronized Slider + Numeric Input

**What:** A single `bpm` state drives both controls. Slider `onValueChange` sets BPM immediately. Input `onChange` stores a raw string; `onBlur` (or `onKeyDown` Enter) clamps to 40–240 and commits.

```typescript
// [ASSUMED] — standard React synchronized input pattern; no library-specific source needed

const [bpm, setBpm] = useState(80);
const [bpmInputRaw, setBpmInputRaw] = useState("80");

function handleSliderChange(value: number[]) {
  const next = value[0]!;
  setBpm(next);
  setBpmInputRaw(String(next));
}

function commitBpmInput() {
  const parsed = parseInt(bpmInputRaw, 10);
  if (!isNaN(parsed)) {
    const clamped = Math.max(40, Math.min(240, parsed));
    setBpm(clamped);
    setBpmInputRaw(String(clamped));
  } else {
    setBpmInputRaw(String(bpm)); // Revert to last valid
  }
}
```

**BPM change while running:** When BPM changes mid-session, the scheduler picks up the new value automatically on its next tick because the `scheduler` function closes over the current BPM from React state via a `useRef` that is updated in a `useEffect`. No restart is required.

### Anti-Patterns to Avoid

- **Using `setInterval` for beat timing:** Causes drift over time as JS timer jitter accumulates. Always use the AudioContext.currentTime lookahead scheduler.
- **Calling `setState` inside the scheduler `setTimeout` callback:** Creates unpredictable React batching; use the `requestAnimationFrame` draw loop instead.
- **Creating a new `AudioContext` on every Start click:** Browsers have a limit on concurrent AudioContexts (~6 on Chrome). Reuse the context; call `.resume()` instead.
- **Not calling `oscillator.stop()`:** Orphaned oscillator nodes accumulate in the audio graph and cause memory leaks and audio glitches. Always call `osc.stop(time + duration)`.
- **Putting `dynamic()` inside the component render:** Must be at module level (top of file), not inside a function or useEffect.
- **Exporting Zod schemas from `"use server"` files:** Not applicable here (no server files), but project has a standing constraint [VERIFIED: memory/feedback_use_server_exports.md — schemas must stay in plain shared files].

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| BPM slider | Custom CSS range input | shadcn Slider (`npx shadcn add slider`) | Radix-based, dark-theme-aware, accessible keyboard navigation, consistent with all other shadcn controls in the project |
| Audio click sound | `<audio>` element + mp3 file | AudioContext OscillatorNode | Zero file assets, zero latency, works offline, programmatically adjustable pitch for downbeat accent |
| Beat drift prevention | `setInterval` | AudioContext.currentTime lookahead scheduler | setInterval jitter is audible after ~10 seconds; lookahead scheduler maintains microsecond accuracy |
| Oscillator envelope | Raw `osc.start()` only | GainNode with `setValueAtTime` + `linearRampToValueAtTime` | Raw start produces click artifacts; envelope prevents them |

**Key insight:** The Web Audio API is a complete timing system. React's `useState`/`useEffect` timer tools are for UI state, not audio scheduling. These two systems need to coexist, not merge — the scheduler owns time, React owns visual state, `requestAnimationFrame` bridges them.

---

## Common Pitfalls

### Pitfall 1: AudioContext Suspended on iOS Safari
**What goes wrong:** `audioCtx.state` is `"suspended"` after page returns from background or after first creation before a user gesture. Oscillators scheduled while suspended produce no sound.
**Why it happens:** iOS Safari's autoplay policy suspends any AudioContext not created inside a trusted user gesture. The context can also be suspended again when the app is backgrounded.
**How to avoid:** Always check `audioCtx.state === "suspended"` and call `await audioCtx.resume()` before starting the scheduler. Do this on every "Start" click, not just the first.
**Warning signs:** "Start" button appears to work (no errors), beat indicator flashes, but no sound on iPhone.

### Pitfall 2: Scheduler Continues After Component Unmount
**What goes wrong:** The `setTimeout`-based scheduler loop holds a closure over the AudioContext and continues firing after the component is unmounted (e.g., user navigates away from the practice page).
**Why it happens:** `setTimeout` callbacks are not automatically cancelled when React components unmount.
**How to avoid:** Return a cleanup function from `useEffect` that calls `clearTimeout(timerIdRef.current)` and cancels the `requestAnimationFrame` loop.
**Warning signs:** Console errors about setState on unmounted component; audio continues playing after navigation.

### Pitfall 3: BPM Change Causes Scheduler Restart Glitch
**What goes wrong:** When BPM changes while running, the scheduler is stopped and restarted, causing an audible gap or double-click at the transition.
**Why it happens:** Naive implementation: `useEffect([bpm])` calls `stop()` then `start()` when BPM changes.
**How to avoid:** Store the live BPM in a `useRef` that is readable by the scheduler closure. The scheduler reads `bpmRef.current` on each tick — no restart required. Update `bpmRef.current` on every `setBpm` call.
**Warning signs:** Audible stutter or silence when dragging the BPM slider rapidly.

### Pitfall 4: Visual Beat Indicator Lags Behind Audio
**What goes wrong:** The beat dot flashes 100ms late, making the visual feel disconnected from the audio.
**Why it happens:** If `setState` is called from inside the scheduler `setTimeout` callback at the moment the note is scheduled (ahead of playback), the visual update fires immediately while the audio fires 100ms later.
**How to avoid:** Use the `notesInQueue` pattern: push `{ beat, scheduledTime }` when scheduling audio; the `requestAnimationFrame` draw loop triggers `setState` only when `audioCtx.currentTime >= scheduledTime`. This fires the visual update at actual playback time.
**Warning signs:** Visual beat fires noticeably before or after the audio click.

### Pitfall 5: shadcn Slider defaultValue vs value Mismatch
**What goes wrong:** Slider appears uncontrolled or shows stale position after BPM state changes.
**Why it happens:** Mixing `defaultValue` (uncontrolled) with external state changes; the shadcn Slider component expects either fully controlled (`value` + `onValueChange`) or fully uncontrolled (`defaultValue`).
**How to avoid:** Use the controlled pattern: `<Slider value={[bpm]} onValueChange={handleSliderChange} min={40} max={240} />`. Never use `defaultValue` when the slider must stay in sync with an external state.
**Warning signs:** Slider thumb visually resets to `defaultValue` position when BPM is changed from the numeric input.

### Pitfall 6: `window.AudioContext` Not Found in SSR
**What goes wrong:** Next.js server renders the component and throws `ReferenceError: window is not defined`.
**Why it happens:** `AudioContext` is a browser-only API.
**How to avoid:** Load `MetronomeClient` with `dynamic(..., { ssr: false })`. Never reference `window.AudioContext` at module scope — always inside a function that runs client-side.
**Warning signs:** Build-time error or hydration mismatch in Next.js dev mode.

---

## Code Examples

### Complete Oscillator Click (verified MDN pattern)
```typescript
// Source: MDN Web Audio API Advanced Techniques
// [CITED: developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques]

function scheduleClick(ctx: AudioContext, beat: number, time: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  // Downbeat (beat index 0): higher pitch + louder for accent
  osc.frequency.value = beat === 0 ? 1100 : 880;
  osc.type = "sine";

  // Envelope: short attack (5ms), release to 80ms total
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(beat === 0 ? 0.8 : 0.5, time + 0.005);
  gain.gain.linearRampToValueAtTime(0, time + 0.08);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.1); // Always stop to prevent node accumulation
}
```

### Scheduler Loop
```typescript
// [CITED: developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques]
// Adapted for React useRef pattern

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.1;

function runScheduler() {
  const ctx = audioCtxRef.current!;
  while (nextNoteTimeRef.current < ctx.currentTime + SCHEDULE_AHEAD_S) {
    scheduleClick(ctx, currentBeatRef.current, nextNoteTimeRef.current);
    const secondsPerBeat = 60.0 / bpmRef.current;
    nextNoteTimeRef.current += secondsPerBeat;
    currentBeatRef.current =
      (currentBeatRef.current + 1) % beatsPerMeasureRef.current;
  }
  timerIdRef.current = setTimeout(runScheduler, LOOKAHEAD_MS);
}
```

### Practice Page Tab Integration
```typescript
// Source: src/app/dashboard/practice/page.tsx [VERIFIED]
// Pattern matches existing FretboardClient dynamic import

import dynamic from "next/dynamic";

const MetronomeClient = dynamic(
  () =>
    import("@/components/metronome/metronome-client").then((m) => ({
      default: m.MetronomeClient,
    })),
  { ssr: false }
);

// In JSX:
<TabsList>
  <TabsTrigger value="chord-timer">Chord Timer</TabsTrigger>
  <TabsTrigger value="fretboard">Fretboard</TabsTrigger>
  <TabsTrigger value="metronome">Metronome</TabsTrigger>
</TabsList>
<TabsContent value="metronome">
  <MetronomeClient />
</TabsContent>
```

### shadcn Slider Controlled Pattern
```typescript
// Source: shadcn/ui Slider docs [ASSUMED — based on Radix UI controlled pattern]
// @radix-ui/react-slider@1.3.6 already installed [VERIFIED: node_modules]

<Slider
  value={[bpm]}
  onValueChange={(vals) => {
    const next = vals[0]!;
    setBpm(next);
    setBpmInputRaw(String(next));
  }}
  min={40}
  max={240}
  step={1}
  aria-label="BPM slider, 40 to 240"
  className="w-full"
/>
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `setInterval` metronome | Web Audio API lookahead scheduler | ~2013 (Chris Wilson article) | Eliminates accumulated timing drift; audio stays in sync indefinitely |
| `new AudioContext()` on each start | Lazy create once, `resume()` on subsequent starts | Chrome autoplay policy 2018+ | Prevents "AudioContext not allowed to start" error and context limit issues |
| Global `window.AudioContext` check | TypeScript-safe lazy `new AudioContext()` inside user gesture handler | TypeScript ecosystem ~2020 | `window.AudioContext || window.webkitAudioContext` pattern no longer needed in modern browsers |

**Deprecated/outdated:**
- `window.webkitAudioContext`: iOS Safari has supported the unprefixed `AudioContext` since iOS 14.5 (2021). The webkit prefix fallback is not needed for this project's browser targets.
- `ScriptProcessorNode` for beat generation: Deprecated in favor of `AudioWorkletNode` for custom DSP, but oscillator nodes are correct for simple click sounds — no worklet needed here.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | iOS Safari suspends AudioContext on page background; `audioCtx.resume()` is required on re-focus | Pitfall 1, Pattern 2 | Metronome produces no sound on iOS after tab switch or screen lock; medium severity |
| A2 | `requestAnimationFrame` draw loop for visual sync fires at ~16ms intervals (60fps), giving acceptable beat indicator latency | Pattern 3 | If device runs at < 30fps, visual beat may lag noticeably; low risk on modern hardware |
| A3 | shadcn Slider uses `value` (array) + `onValueChange` for controlled mode | Pattern 5, Code Examples | Incorrect prop name causes uncontrolled warning; easily caught at dev time |
| A4 | BPM change mid-session via `bpmRef.current` (no restart) produces clean tempo change without audible artifact | Pattern 3 | Rapid slider drag could cause timing irregularities; acceptable for v1 |
| A5 | `npx shadcn add slider` will use the already-installed `@radix-ui/react-slider@1.3.6` peer dep | Standard Stack | Wrong version mismatch could require peer dep upgrade; low risk given current install |

**If any A1–A5 assumption is wrong:** A1 is the highest risk for real users on iOS. A3–A5 are immediately visible in development and have quick fixes.

---

## Open Questions

1. **Where exactly does `dynamic()` live in the practice page?**
   - What we know: `FretboardClient` itself calls `dynamic()` internally (for `FretboardCanvas`). The `FretboardClient` export is imported normally in `practice/page.tsx`.
   - What's unclear: Should `MetronomeClient` follow the same internal pattern (component uses dynamic internally) or should `practice/page.tsx` wrap it with dynamic?
   - Recommendation: Since `MetronomeClient` IS the top-level client component (not a canvas sub-component), put `dynamic()` in `practice/page.tsx` as a named export wrapper. This is the simplest approach and makes the SSR boundary explicit at the page level.

2. **Cleanup on time signature change while running**
   - What we know: UI-SPEC says time signature change resets beat counter to 1 immediately.
   - What's unclear: Does this require stopping/restarting the scheduler, or just updating `beatsPerMeasureRef.current` and resetting `currentBeatRef.current = 0`?
   - Recommendation: Update refs only (no scheduler restart). The scheduler naturally picks up the new `beatsPerMeasure` on its next pass. Reset `currentBeatRef.current = 0` synchronously.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| `@radix-ui/react-slider` | shadcn Slider component | Yes | 1.3.6 | — |
| Web Audio API | AudioContext, OscillatorNode | Browser-native (no install) | — | — |
| `npx shadcn` CLI | Installing slider component | Yes (node/npm available) | — | Manual copy from shadcn registry |
| `next/dynamic` | SSR guard for MetronomeClient | Yes (Next.js 16.2.6 installed) | 16.2.6 | — |

**Missing dependencies with no fallback:** None — all dependencies are either installed or browser-native.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 3.2.4 |
| Config file | `vitest.config.ts` (project root) |
| Quick run command | `npm test -- --reporter=verbose src/__tests__/metronome/` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| METRO-01 | BPM clamping: values outside 40–240 are clamped | unit | `npm test -- src/__tests__/metronome/metronome.test.ts -t "BPM"` | Wave 0 |
| METRO-01 | BPM parse: non-numeric input reverts to last valid | unit | `npm test -- src/__tests__/metronome/metronome.test.ts -t "input"` | Wave 0 |
| METRO-01 | Beat counter: cycles correctly for each time signature | unit | `npm test -- src/__tests__/metronome/metronome.test.ts -t "beat counter"` | Wave 0 |
| METRO-01 | Time signature beats per measure mapping | unit | `npm test -- src/__tests__/metronome/metronome.test.ts -t "time signature"` | Wave 0 |
| METRO-01 | Scheduler math: secondsPerBeat at boundary BPMs | unit | `npm test -- src/__tests__/metronome/metronome.test.ts -t "scheduler"` | Wave 0 |
| METRO-01 | Audio/visual sync and AudioContext interaction | manual-only | N/A — Web Audio API requires browser environment | N/A |

**Note:** AudioContext cannot be meaningfully unit-tested in a Node.js Vitest environment (`vitest.config.ts` uses `environment: "node"`). The audio scheduler, oscillator creation, and iOS resume behavior require manual browser testing. Test coverage focuses on the pure utility functions: BPM clamping, beat counter math, and time signature definitions.

### Sampling Rate
- **Per task commit:** `npm test -- src/__tests__/metronome/metronome.test.ts`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `src/__tests__/metronome/metronome.test.ts` — covers BPM clamping, beat counter cycling, time signature beats-per-measure, scheduler secondsPerBeat math

*(Existing test infrastructure: vitest.config.ts + all other test files already in place. Only the new test file needs to be created.)*

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | Not applicable — no server endpoints in this phase |
| V3 Session Management | No | No new session handling |
| V4 Access Control | No | Practice page already auth-gated (existing `session` check in page.tsx) |
| V5 Input Validation | Yes | BPM input: clamp to 40–240, parseInt, reject non-numeric — pure client-side, no server surface |
| V6 Cryptography | No | No cryptographic operations |

**Security posture:** This phase introduces zero server-side attack surface. The only input is the BPM number field, which is validated client-side by clamping. There are no new API routes, no new database queries, and no user data is persisted.

---

## Project Constraints (from CLAUDE.md)

| Directive | Impact on Phase |
|-----------|----------------|
| Dark mode is a hard requirement (not a preference) | All metronome UI uses dark-mode-only CSS tokens; no `light:` variants; dark theme colors from globals.css `.dark` block |
| Platform: Browser-only in v1 | Reinforces `dynamic({ ssr: false })` requirement for Web Audio API |
| No video hosting | Not applicable to this phase |
| Stack: Next.js, React, TypeScript, Tailwind CSS 4, shadcn/ui | No new runtime dependencies permitted; shadcn Slider is the only addition |
| Simpler is better | Single component file (`metronome-client.tsx`), no separate lib utility file for this phase |
| Always run tests | Wave 0 must create `src/__tests__/metronome/metronome.test.ts` before implementation |
| Concise README, no emojis | Not applicable to this phase |
| GSD workflow enforcement | All file changes through GSD execution workflow |

---

## Sources

### Primary (HIGH confidence)
- [CITED: developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques] — Lookahead scheduler pattern, oscillator API, GainNode envelope, notesInQueue pattern with requestAnimationFrame draw loop
- [VERIFIED: src/components/fretboard/fretboard-client.tsx] — `dynamic(..., { ssr: false })` exact import pattern used in project
- [VERIFIED: src/components/chord-timer/chord-timer-client.tsx] — Card layout (`rounded-lg border border-border bg-card p-6`), heading pattern (`text-base font-semibold`), destructive button variant, emerald accent
- [VERIFIED: src/app/dashboard/practice/page.tsx] — Tab structure; third tab insertion point
- [VERIFIED: node_modules/@radix-ui/react-slider/package.json] — Slider peer dep version 1.3.6 present
- [VERIFIED: package.json] — All installed dependency versions
- [VERIFIED: next.config.ts] — Turbopack resolveAlias for canvas; no changes needed for Web Audio (browser-only APIs don't need server shimming)
- [VERIFIED: vitest.config.ts] — Test environment is `node`; Web Audio API requires manual browser testing

### Secondary (MEDIUM confidence)
- [CITED: web.dev/articles/audio-scheduling] — Chris Wilson "A Tale of Two Clocks" — original source of the lookahead scheduler pattern; highly influential, widely cited by MDN

### Tertiary (LOW confidence)
- iOS Safari AudioContext suspend/resume behavior on backgrounding [ASSUMED] — based on training knowledge, widely reported by developers; not directly verified via tool call in this session

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages verified against node_modules and package.json
- Architecture: HIGH — lookahead scheduler cited from MDN; integration patterns verified from actual codebase files
- Pitfalls: MEDIUM-HIGH — audio scheduling pitfalls cited from MDN; iOS Safari pitfall is ASSUMED
- Test coverage: HIGH — vitest config and existing test patterns verified

**Research date:** 2026-05-17
**Valid until:** 2026-06-17 (stable APIs; Web Audio API and Next.js dynamic import are not fast-moving)
