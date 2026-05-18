"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";

// Pure utility functions — exported for unit testing

export const TIME_SIGNATURES = ["3/4", "4/4", "6/8"] as const;
export type TimeSignature = (typeof TIME_SIGNATURES)[number];

export function clampBpm(value: number): number {
  return Math.min(240, Math.max(40, value));
}

export function getBeatsPerMeasure(timeSig: TimeSignature): number {
  switch (timeSig) {
    case "3/4":
      return 3;
    case "4/4":
      return 4;
    case "6/8":
      return 6;
  }
}

export function calcSecondsPerBeat(bpm: number): number {
  return 60 / bpm;
}

// Web Audio scheduler constants
const LOOKAHEAD_MS = 25;      // setTimeout interval — how often scheduler runs
const SCHEDULE_AHEAD_S = 0.1; // seconds ahead to schedule oscillator events

// MetronomeClient component

export function MetronomeClient() {
  const [bpm, setBpm] = useState(80);
  const [bpmInputRaw, setBpmInputRaw] = useState("80");
  const [timeSig, setTimeSig] = useState<TimeSignature>("4/4");
  const [isRunning, setIsRunning] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);

  // Audio + scheduler refs (mutable, do not trigger re-renders)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerIdRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const nextNoteTimeRef = useRef(0);
  const currentBeatRef = useRef(0);
  const bpmRef = useRef(80);
  const beatsPerMeasureRef = useRef(4); // matches default "4/4"
  const notesInQueueRef = useRef<Array<{ beat: number; time: number }>>([]);
  const isRunningRef = useRef(false); // prevents stale closure in scheduler

  // Keep refs in sync with state
  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  useEffect(() => {
    beatsPerMeasureRef.current = getBeatsPerMeasure(timeSig);
  }, [timeSig]);

  // Cleanup on unmount: stop scheduler and close AudioContext
  useEffect(() => {
    return () => {
      if (timerIdRef.current !== null) {
        clearTimeout(timerIdRef.current);
        timerIdRef.current = null;
      }
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      isRunningRef.current = false;
      notesInQueueRef.current = [];
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  function scheduleClick(beat: number, time: number) {
    const ctx = audioCtxRef.current!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Accent downbeat (beat index 0): higher pitch + louder
    osc.frequency.value = beat === 0 ? 1100 : 880;
    osc.type = "sine";

    // Envelope: 5ms attack, 80ms total fade, stop at 100ms
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(beat === 0 ? 0.8 : 0.5, time + 0.005);
    gain.gain.linearRampToValueAtTime(0, time + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.1);

    notesInQueueRef.current.push({ beat, time });
  }

  function runScheduler() {
    const ctx = audioCtxRef.current!;
    while (nextNoteTimeRef.current < ctx.currentTime + SCHEDULE_AHEAD_S) {
      scheduleClick(currentBeatRef.current, nextNoteTimeRef.current);
      nextNoteTimeRef.current += calcSecondsPerBeat(bpmRef.current);
      currentBeatRef.current =
        (currentBeatRef.current + 1) % beatsPerMeasureRef.current;
    }
    timerIdRef.current = setTimeout(runScheduler, LOOKAHEAD_MS);
  }

  function draw() {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    // Drain notes whose scheduled time has passed — track last beat only
    let lastBeat: number | null = null;
    while (
      notesInQueueRef.current.length > 0 &&
      notesInQueueRef.current[0]!.time < ctx.currentTime
    ) {
      lastBeat = notesInQueueRef.current[0]!.beat;
      notesInQueueRef.current.shift();
    }
    if (lastBeat !== null) {
      setCurrentBeat(lastBeat);
    }

    if (isRunningRef.current) {
      rafIdRef.current = requestAnimationFrame(draw);
    }
  }

  async function handleStart() {
    if (isRunningRef.current) return;   // guard against double-start
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      if (audioCtxRef.current.state === "suspended") {
        await audioCtxRef.current.resume();
      }
    } catch {
      // AudioContext could not be resumed (autoplay policy, etc.)
      // Remain stopped — do not set isRunning
      return;
    }
    // Reset and start scheduler...
    currentBeatRef.current = 0;
    nextNoteTimeRef.current = audioCtxRef.current.currentTime;
    notesInQueueRef.current = [];
    isRunningRef.current = true;
    setIsRunning(true);
    setCurrentBeat(0);
    runScheduler();
    rafIdRef.current = requestAnimationFrame(draw);
  }

  function handleStop() {
    if (timerIdRef.current !== null) {
      clearTimeout(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    isRunningRef.current = false;
    setIsRunning(false);
    setCurrentBeat(0);
    notesInQueueRef.current = [];
  }

  const beatsPerMeasure = getBeatsPerMeasure(timeSig);

  function commitBpmInput() {
    const parsed = parseInt(bpmInputRaw, 10);
    if (!isNaN(parsed)) {
      const clamped = clampBpm(parsed);
      setBpm(clamped);
      setBpmInputRaw(String(clamped));
    } else {
      setBpmInputRaw(String(bpm));
    }
  }

  function handleTimeSigChange(sig: TimeSignature) {
    setTimeSig(sig);
    beatsPerMeasureRef.current = getBeatsPerMeasure(sig);
    currentBeatRef.current = 0;
    setCurrentBeat(0);
  }

  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <h2 className="mb-6 text-base font-semibold text-foreground">
        Metronome
      </h2>

      {/* BPM Control */}
      <div className="space-y-4">
        <span className="text-sm text-foreground">BPM</span>
        <p className="text-5xl font-semibold font-mono tabular-nums text-foreground text-center">
          {bpm}
        </p>
        <Slider
          value={[bpm]}
          onValueChange={(vals) => {
            const v = vals[0];
            if (v === undefined) return;
            setBpm(v);
            setBpmInputRaw(String(v));
          }}
          min={40}
          max={240}
          step={1}
          aria-label="BPM slider, 40 to 240"
          className="w-full"
        />
        <div className="flex items-center gap-2">
          <Input
            type="text"
            className="w-20"
            value={bpmInputRaw}
            onChange={(e) => setBpmInputRaw(e.target.value)}
            onBlur={commitBpmInput}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitBpmInput();
            }}
            aria-label="BPM value"
          />
          <span className="text-xs text-muted-foreground">40 - 240</span>
        </div>
      </div>

      {/* Time Signature */}
      <div className="space-y-2 mt-6">
        <span className="text-sm text-foreground">Time signature</span>
        <div className="flex gap-2">
          {TIME_SIGNATURES.map((sig) => (
            <Button
              key={sig}
              variant={timeSig === sig ? "default" : "outline"}
              onClick={() => handleTimeSigChange(sig)}
            >
              {sig}
            </Button>
          ))}
        </div>
      </div>

      {/* Beat Indicator */}
      <div className="space-y-2 mt-6">
        <div className="flex gap-2 justify-center">
          {Array.from({ length: beatsPerMeasure }, (_, index) => {
            const isActive = index === currentBeat && isRunning;
            const isDownbeat = isActive && index === 0;
            let dotClass =
              "w-10 h-10 rounded-full border border-border";
            if (isDownbeat) {
              dotClass +=
                " bg-emerald-400 scale-110 transition-transform duration-100";
            } else if (isActive) {
              dotClass += " bg-primary";
            } else {
              dotClass += " bg-muted";
            }
            return <div key={index} className={dotClass} />;
          })}
        </div>
        <p
          className="text-sm text-muted-foreground text-center"
          aria-live="polite"
        >
          {isRunning
            ? `${currentBeat + 1} / ${beatsPerMeasure}`
            : `- / ${beatsPerMeasure}`}
        </p>
      </div>

      {/* Start/Stop Button */}
      <div className="mt-6">
        {isRunning ? (
          <Button
            variant="destructive"
            onClick={handleStop}
            className="w-full sm:w-auto min-h-[44px]"
            aria-label="Stop metronome"
          >
            Stop
          </Button>
        ) : (
          <Button
            onClick={handleStart}
            className="w-full sm:w-auto min-h-[44px]"
            aria-label="Start metronome"
          >
            Start
          </Button>
        )}
      </div>
    </div>
  );
}
