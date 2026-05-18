"use client";

import { useState } from "react";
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

// MetronomeClient component

export function MetronomeClient() {
  const [bpm, setBpm] = useState(80);
  const [bpmInputRaw, setBpmInputRaw] = useState("80");
  const [timeSig, setTimeSig] = useState<TimeSignature>("4/4");
  const [isRunning, setIsRunning] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);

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
    setCurrentBeat(0);
  }

  function handleStart() {
    setIsRunning(true);
    setCurrentBeat(0);
  }

  function handleStop() {
    setIsRunning(false);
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
