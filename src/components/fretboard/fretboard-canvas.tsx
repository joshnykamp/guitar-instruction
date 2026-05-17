"use client";

import { Stage, Layer, Rect, Line, Circle, Text } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { NoteName } from "@/lib/fretboard";
import { FRETBOARD_NOTES } from "@/lib/fretboard";

// Layout:
// - Open column (fretIndex 0): left of nut, width OPEN_W
// - Nut: thick vertical line at x = OPEN_W
// - Fret columns (fretIndex 1–12): 12 columns to the right of nut, each CELL_W wide
// - Total canvas width = OPEN_W + NUT_W + 12 * CELL_W
export const OPEN_W = 48;          // open-string column width
export const NUT_W = 4;            // nut thickness (visual, not a real column)
export const CELL_W = 64;          // width of each fretted column
export const CELL_H = 32;          // height of each string row
export const CANVAS_HEIGHT = 192;  // 6 strings × 32px
export const CANVAS_WIDTH = OPEN_W + NUT_W + 12 * CELL_W; // 48 + 4 + 768 = 820

// Dark theme colors
const COLOR_BG = "#1a1a1a";
const COLOR_CELL = "#2a2a2a";
const COLOR_BORDER = "rgba(255,255,255,0.1)";
const COLOR_TEXT = "#f5f5f5";
const COLOR_MUTED = "#909090";
const COLOR_CORRECT = "#4ade80";
const COLOR_WRONG = "#f87171";

// x-coordinate of the left edge of a fret column (fretIndex 1–12)
function fretX(fretIndex: number): number {
  return OPEN_W + NUT_W + (fretIndex - 1) * CELL_W;
}

// Center x of a fret column (for markers and cell content)
function fretCenterX(fretIndex: number): number {
  return fretX(fretIndex) + CELL_W / 2;
}

interface PositionState {
  status: "unanswered" | "correct" | "wrong";
  note: NoteName;
}

interface FretboardCanvasProps {
  mode: "explore" | "quiz";
  answerMap: Map<string, PositionState>;
  onCellClick: (stringIndex: number, fretIndex: number, x: number, y: number) => void;
}

// Single-dot markers at frets 3, 5, 7, 9; double-dot at fret 12
const SINGLE_FRET_MARKERS = [3, 5, 7, 9];
const DOUBLE_FRET_MARKER = 12;

// String stroke widths: thicker for lower-pitched strings (index 5 = low E)
const STRING_STROKE_WIDTHS = [1, 1, 1.5, 1.5, 2, 2.5];

export function FretboardCanvas({ mode, answerMap, onCellClick }: FretboardCanvasProps) {
  function handleStageClick(e: KonvaEventObject<MouseEvent>) {
    const stage = e.target.getStage();
    if (!stage) return;
    const pos = stage.getPointerPosition();
    if (!pos) return;

    const stringIndex = Math.floor(pos.y / CELL_H);
    if (stringIndex < 0 || stringIndex > 5) return;
    const y = stringIndex * CELL_H;

    if (pos.x < OPEN_W) {
      // Open column (fretIndex 0)
      onCellClick(stringIndex, 0, 0, y);
    } else if (pos.x >= OPEN_W + NUT_W) {
      // Fretted column (fretIndex 1–12)
      const fretIndex = Math.floor((pos.x - OPEN_W - NUT_W) / CELL_W) + 1;
      if (fretIndex < 1 || fretIndex > 12) return;
      onCellClick(stringIndex, fretIndex, fretX(fretIndex), y);
    }
    // clicks on the nut itself are ignored
  }

  return (
    <Stage width={CANVAS_WIDTH} height={CANVAS_HEIGHT} onClick={handleStageClick}>
      <Layer>
        {/* Background */}
        <Rect x={0} y={0} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} fill={COLOR_BG} />

        {/* Open-string column cells (fretIndex 0) */}
        {FRETBOARD_NOTES.map((_, stringIndex) => {
          const key = `${stringIndex}-0`;
          const state = answerMap.get(key);
          let fill = COLOR_CELL;
          if (state?.status === "correct") fill = COLOR_CORRECT;
          else if (state?.status === "wrong") fill = COLOR_WRONG;
          return (
            <Rect
              key={key}
              x={0}
              y={stringIndex * CELL_H}
              width={OPEN_W - 1}
              height={CELL_H - 1}
              fill={fill}
              opacity={0.7}
            />
          );
        })}

        {/* Fretted column cells (fretIndex 1–12) */}
        {FRETBOARD_NOTES.map((_, stringIndex) =>
          Array.from({ length: 12 }, (__, i) => {
            const fretIndex = i + 1;
            const key = `${stringIndex}-${fretIndex}`;
            const state = answerMap.get(key);
            let fill = COLOR_CELL;
            if (state?.status === "correct") fill = COLOR_CORRECT;
            else if (state?.status === "wrong") fill = COLOR_WRONG;
            return (
              <Rect
                key={key}
                x={fretX(fretIndex)}
                y={stringIndex * CELL_H}
                width={CELL_W - 1}
                height={CELL_H - 1}
                fill={fill}
                opacity={0.85}
              />
            );
          })
        )}

        {/* Fret marker dots (behind grid lines) */}
        {SINGLE_FRET_MARKERS.map((fret) => (
          <Circle
            key={`marker-${fret}`}
            x={fretCenterX(fret)}
            y={CANVAS_HEIGHT / 2}
            radius={4}
            fill="#555555"
          />
        ))}
        {/* Double dot at fret 12 — positioned between strings (at row boundaries) */}
        {[2, 4].map((gap, i) => (
          <Circle
            key={`double-${i}`}
            x={fretCenterX(DOUBLE_FRET_MARKER)}
            y={gap * CELL_H}
            radius={4}
            fill="#555555"
          />
        ))}

        {/* Vertical fret lines (frets 1–12, drawn at right edge of each column) */}
        {Array.from({ length: 13 }, (_, i) => (
          <Line
            key={`fret-line-${i}`}
            points={[OPEN_W + NUT_W + i * CELL_W, 0, OPEN_W + NUT_W + i * CELL_W, CANVAS_HEIGHT]}
            stroke={COLOR_BORDER}
            strokeWidth={1}
          />
        ))}

        {/* Nut */}
        <Rect
          x={OPEN_W}
          y={0}
          width={NUT_W}
          height={CANVAS_HEIGHT}
          fill={COLOR_TEXT}
          opacity={0.9}
        />

        {/* Horizontal string lines (span full canvas) */}
        {Array.from({ length: 6 }, (_, stringIndex) => (
          <Line
            key={`string-${stringIndex}`}
            points={[0, stringIndex * CELL_H + CELL_H / 2, CANVAS_WIDTH, stringIndex * CELL_H + CELL_H / 2]}
            stroke={COLOR_MUTED}
            strokeWidth={STRING_STROKE_WIDTHS[stringIndex] ?? 1}
          />
        ))}

        {/* Open-string note labels */}
        {FRETBOARD_NOTES.map((_, stringIndex) => {
          const key = `${stringIndex}-0`;
          const state = answerMap.get(key);
          const showNote = state?.status === "correct" || state?.status === "wrong";
          if (!showNote || !state?.note) return null;
          return (
            <Text
              key={`text-${key}`}
              x={0}
              y={stringIndex * CELL_H}
              width={OPEN_W - 1}
              height={CELL_H - 1}
              text={state.note}
              fontSize={12}
              fontStyle="bold"
              fill={COLOR_TEXT}
              align="center"
              verticalAlign="middle"
            />
          );
        })}

        {/* Fretted note labels (fretIndex 1–12) */}
        {FRETBOARD_NOTES.map((_, stringIndex) =>
          Array.from({ length: 12 }, (__, i) => {
            const fretIndex = i + 1;
            const key = `${stringIndex}-${fretIndex}`;
            const state = answerMap.get(key);
            const showNote = state?.status === "correct" || state?.status === "wrong";
            if (!showNote || !state?.note) return null;
            return (
              <Text
                key={`text-${key}`}
                x={fretX(fretIndex)}
                y={stringIndex * CELL_H}
                width={CELL_W - 1}
                height={CELL_H - 1}
                text={state.note}
                fontSize={12}
                fontStyle="bold"
                fill={COLOR_TEXT}
                align="center"
                verticalAlign="middle"
              />
            );
          })
        )}
      </Layer>
    </Stage>
  );
}
