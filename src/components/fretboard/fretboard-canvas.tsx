"use client";

import { Stage, Layer, Rect, Line, Circle, Text } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { NoteName } from "@/lib/fretboard";
import { FRETBOARD_NOTES } from "@/lib/fretboard";

// Canvas dimensions
export const CANVAS_HEIGHT = 192; // 6 strings × 32px
export const CELL_W = 64;
export const CELL_H = 32;
export const PAD_LEFT = 24; // nut area
export const CANVAS_WIDTH = PAD_LEFT + 13 * CELL_W; // 24 + 13×64 = 856

// Dark theme colors (from src/app/globals.css .dark variables)
const COLOR_BG = "#1a1a1a";                   // --background
const COLOR_CELL = "#2a2a2a";                 // --card
const COLOR_BORDER = "rgba(255,255,255,0.1)"; // --border
const COLOR_TEXT = "#f5f5f5";                 // --foreground
const COLOR_MUTED = "#909090";                // --muted-foreground
const COLOR_CORRECT = "#4ade80";              // emerald-400 (matches chord-timer)
const COLOR_WRONG = "#f87171";                // red-400

interface PositionState {
  status: "unanswered" | "correct" | "wrong";
  note: NoteName;
}

interface FretboardCanvasProps {
  mode: "explore" | "quiz";
  answerMap: Map<string, PositionState>;
  onCellClick: (stringIndex: number, fretIndex: number, x: number, y: number) => void;
}

// Fret markers: single dots at frets 3, 5, 7, 9; double dot at fret 12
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
    const fretIndex = Math.floor((pos.x - PAD_LEFT) / CELL_W);
    const stringIndex = Math.floor(pos.y / CELL_H);
    if (fretIndex < 0 || fretIndex > 12) return;
    if (stringIndex < 0 || stringIndex > 5) return;
    const x = PAD_LEFT + fretIndex * CELL_W;
    const y = stringIndex * CELL_H;
    onCellClick(stringIndex, fretIndex, x, y);
  }

  return (
    <Stage width={CANVAS_WIDTH} height={CANVAS_HEIGHT} onClick={handleStageClick}>
      <Layer>
        {/* Background */}
        <Rect
          x={0}
          y={0}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          fill={COLOR_BG}
        />

        {/* Cell backgrounds (78 cells) */}
        {FRETBOARD_NOTES.map((_, stringIndex) =>
          Array.from({ length: 13 }, (__, fretIndex) => {
            const key = `${stringIndex}-${fretIndex}`;
            const state = answerMap.get(key);
            let fill = COLOR_CELL;
            if (state?.status === "correct") fill = COLOR_CORRECT;
            else if (state?.status === "wrong") fill = COLOR_WRONG;

            return (
              <Rect
                key={key}
                x={PAD_LEFT + fretIndex * CELL_W}
                y={stringIndex * CELL_H}
                width={CELL_W - 1}
                height={CELL_H - 1}
                fill={fill}
                opacity={0.85}
              />
            );
          })
        )}

        {/* Fret marker dots — rendered before grid lines so they appear behind */}
        {SINGLE_FRET_MARKERS.map((fret) => (
          <Circle
            key={`marker-${fret}`}
            x={PAD_LEFT + fret * CELL_W - CELL_W / 2}
            y={CANVAS_HEIGHT / 2}
            radius={4}
            fill="#555555"
          />
        ))}
        {/* Double dot at fret 12 */}
        {[1.5, 3.5].map((position, i) => (
          <Circle
            key={`double-${i}`}
            x={PAD_LEFT + DOUBLE_FRET_MARKER * CELL_W - CELL_W / 2}
            y={position * CELL_H}
            radius={4}
            fill="#555555"
          />
        ))}

        {/* Vertical fret lines (13 frets: 0 through 12) */}
        {Array.from({ length: 14 }, (_, i) => (
          <Line
            key={`fret-${i}`}
            points={[PAD_LEFT + i * CELL_W, 0, PAD_LEFT + i * CELL_W, CANVAS_HEIGHT]}
            stroke={COLOR_BORDER}
            strokeWidth={1}
          />
        ))}

        {/* Nut line (left edge of string area, thicker) */}
        <Line
          points={[PAD_LEFT, 0, PAD_LEFT, CANVAS_HEIGHT]}
          stroke={COLOR_TEXT}
          strokeWidth={3}
        />

        {/* Horizontal string lines (6 strings) */}
        {Array.from({ length: 6 }, (_, stringIndex) => (
          <Line
            key={`string-${stringIndex}`}
            points={[
              0,
              stringIndex * CELL_H + CELL_H / 2,
              CANVAS_WIDTH,
              stringIndex * CELL_H + CELL_H / 2,
            ]}
            stroke={COLOR_MUTED}
            strokeWidth={STRING_STROKE_WIDTHS[stringIndex] ?? 1}
          />
        ))}

        {/* Note name text labels */}
        {FRETBOARD_NOTES.map((_, stringIndex) =>
          Array.from({ length: 13 }, (__, fretIndex) => {
            const key = `${stringIndex}-${fretIndex}`;
            const state = answerMap.get(key);
            const showNote =
              (mode === "explore" && state?.status === "correct") ||
              (state?.status === "correct") ||
              (state?.status === "wrong");

            if (!showNote || !state?.note) return null;

            return (
              <Text
                key={`text-${key}`}
                x={PAD_LEFT + fretIndex * CELL_W}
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
