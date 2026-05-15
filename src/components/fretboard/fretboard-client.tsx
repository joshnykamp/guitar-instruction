"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getNoteAt, type NoteName } from "@/lib/fretboard";
import { CELL_H } from "./fretboard-canvas";

const FretboardCanvas = dynamic(
  () => import("./fretboard-canvas").then((m) => ({ default: m.FretboardCanvas })),
  { ssr: false }
);

type FretboardMode = "explore" | "quiz";
type PositionStatus = "unanswered" | "correct" | "wrong";
type PositionState = { status: PositionStatus; note: NoteName };
type PickerState = {
  stringIndex: number;
  fretIndex: number;
  x: number;
  y: number;
} | null;

export function FretboardClient() {
  const [mode, setMode] = useState<FretboardMode>("explore");
  const [answerMap, setAnswerMap] = useState<Map<string, PositionState>>(new Map());
  const [pickerState, setPickerState] = useState<PickerState>(null);

  function handleCellClick(
    stringIndex: number,
    fretIndex: number,
    x: number,
    y: number
  ) {
    if (mode === "explore") {
      const key = `${stringIndex}-${fretIndex}`;
      setAnswerMap(
        (prev) =>
          new Map(prev).set(key, {
            status: "correct",
            note: getNoteAt(stringIndex, fretIndex),
          })
      );
    } else {
      setPickerState({ stringIndex, fretIndex, x, y });
    }
  }

  return (
    <div className="space-y-4">
      {/* Mode toggle and reset row */}
      <div className="flex items-center gap-3">
        <Tabs
          value={mode}
          onValueChange={(val) => {
            setMode(val as FretboardMode);
            setPickerState(null);
          }}
        >
          <TabsList>
            <TabsTrigger value="explore">Explore</TabsTrigger>
            <TabsTrigger value="quiz">Quiz</TabsTrigger>
          </TabsList>
        </Tabs>

        {mode === "quiz" && (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              setAnswerMap(new Map());
              setPickerState(null);
            }}
          >
            Reset Quiz
          </Button>
        )}
      </div>

      {/* Canvas wrapper: relative for overlay positioning, overflow-x auto for mobile */}
      <div style={{ position: "relative", overflowX: "auto" }}>
        <FretboardCanvas
          mode={mode}
          answerMap={answerMap}
          onCellClick={handleCellClick}
        />
        {/* NotePicker will be wired in Plan 02 */}
        {pickerState && (
          <div
            style={{
              position: "absolute",
              left: pickerState.x,
              top: pickerState.y + CELL_H,
            }}
            className="z-20 rounded-lg border border-border bg-card p-2 shadow-lg"
          >
            <p className="text-xs text-muted-foreground px-1 pb-1">
              Note picker (Plan 02)
            </p>
          </div>
        )}
      </div>

      {/* Hint text */}
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {mode === "explore"
          ? "Click any position to reveal the note name."
          : "Click any position to test yourself."}
      </p>
    </div>
  );
}
