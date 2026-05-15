"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getNoteAt, type NoteName } from "@/lib/fretboard";
import { CELL_W, CELL_H, PAD_LEFT, CANVAS_WIDTH, CANVAS_HEIGHT } from "./fretboard-canvas";
import { NotePicker } from "./note-picker";

const FretboardCanvas = dynamic(
  () => import("./fretboard-canvas").then((m) => ({ default: m.FretboardCanvas })),
  { ssr: false }
);

// Approximate note picker dimensions for overflow correction
const PICKER_WIDTH = 140;
const PICKER_HEIGHT = 120;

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
      const existing = answerMap.get(`${stringIndex}-${fretIndex}`);
      if (existing?.status === "correct") return;
      setPickerState({ stringIndex, fretIndex, x, y });
    }
  }

  function handleNoteSelect(note: NoteName) {
    if (!pickerState) return;
    const { stringIndex, fretIndex } = pickerState;
    const correct = getNoteAt(stringIndex, fretIndex);
    const key = `${stringIndex}-${fretIndex}`;
    setAnswerMap((prev) =>
      new Map(prev).set(key, {
        status: note === correct ? "correct" : "wrong",
        note: correct,
      })
    );
    setPickerState(null);
  }

  // Compute picker position with edge-overflow correction
  function getPickerStyle(): React.CSSProperties | undefined {
    if (!pickerState) return undefined;
    const { stringIndex, fretIndex, x, y } = pickerState;

    // Horizontal overflow: shift left if picker would overflow right edge
    let left = x;
    if (x + PICKER_WIDTH > CANVAS_WIDTH) {
      left = CANVAS_WIDTH - PICKER_WIDTH;
    }

    // Vertical overflow: render above cell if picker would extend beyond canvas bottom
    const top =
      y + CELL_H + PICKER_HEIGHT > CANVAS_HEIGHT
        ? y - PICKER_HEIGHT
        : y + CELL_H;

    return { position: "absolute", left, top };
  }

  const showHint = mode === "explore" || answerMap.size === 0;

  return (
    <div className="space-y-4">
      {/* Mode toggle and reset row */}
      <div className="flex items-center gap-3">
        <Tabs
          value={mode}
          onValueChange={(val) => {
            setMode(val as FretboardMode);
            setAnswerMap(new Map());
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
        {pickerState && (
          <NotePicker
            style={getPickerStyle()}
            onSelect={handleNoteSelect}
            onDismiss={() => setPickerState(null)}
          />
        )}
      </div>

      {/* Hint text — disappears after first answer in quiz mode */}
      {showHint && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {mode === "explore"
            ? "Click any position to reveal the note name."
            : "Click any position to test yourself."}
        </p>
      )}
    </div>
  );
}
