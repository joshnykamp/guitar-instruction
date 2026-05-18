// No "use client" — Server Component (pure SVG render from props, no interactivity)

import type { ChordDefinition } from "@/lib/chord-library"

interface ChordDiagramProps {
  chord: ChordDefinition
  // sm: fixed small size for the chord picker grid
  // md: fills container width (responsive) for the display row
  // lg: fixed large size for the modal
  size?: "sm" | "md" | "lg"
}

// SVG coordinate constants (viewBox="0 0 80 96")
// String 6 = low E (leftmost), string 1 = high E (rightmost) — standard guitar diagram orientation
const STRING_X = [12, 23.2, 34.4, 45.6, 56.8, 68] // index 0 = string 6 (low E), index 5 = string 1 (high E)
const FRET_Y = [16, 32, 48, 64, 80]                 // nut (y=16) + 4 fret lines

// Maps 1-based string number to x coordinate with low E on left, high E on right
function stringX(stringNum: number): number {
  // string 6 = index 0 (leftmost), string 1 = index 5 (rightmost)
  return STRING_X[6 - stringNum]
}

export function ChordDiagram({ chord, size = "md" }: ChordDiagramProps) {
  // sm: fixed 64×76. lg: fixed 220×264. md: responsive (fills container via width="100%").
  const fixedWidth = size === "sm" ? 64 : size === "lg" ? 220 : undefined
  const fixedHeight = size === "sm" ? 76 : size === "lg" ? 264 : undefined
  const captionSize = size === "sm" ? "text-[11px]" : size === "lg" ? "text-2xl" : "text-sm"

  return (
    <figure aria-label={`${chord.name} chord diagram`} className="flex flex-col items-center">
      <svg
        viewBox="0 0 80 96"
        width={fixedWidth ?? "100%"}
        height={fixedHeight}
        // height omitted for md so aspect ratio is preserved by viewBox
        aria-hidden="true"
      >
        {/* 6 vertical string lines */}
        {STRING_X.map((x, i) => (
          <line
            key={`string-${i}`}
            x1={x}
            y1={FRET_Y[0]}
            x2={x}
            y2={FRET_Y[FRET_Y.length - 1]}
            stroke="var(--border)"
            strokeWidth={1}
          />
        ))}

        {/* 5 horizontal fret lines */}
        {FRET_Y.map((y, i) => (
          <line
            key={`fret-${i}`}
            x1={STRING_X[0]}
            y1={y}
            x2={STRING_X[STRING_X.length - 1]}
            y2={y}
            stroke="var(--border)"
            strokeWidth={1}
          />
        ))}

        {/* Nut line — heavier stroke at the top fret line */}
        <line
          x1={STRING_X[0]}
          y1={FRET_Y[0]}
          x2={STRING_X[STRING_X.length - 1]}
          y2={FRET_Y[0]}
          stroke="var(--foreground)"
          strokeWidth={2.5}
        />

        {/* Open string O markers above the nut */}
        {chord.openStrings.map((stringNum) => (
          <text
            key={`open-${stringNum}`}
            x={stringX(stringNum)}
            y={5}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10}
            fontWeight={600}
            fill="var(--foreground)"
          >
            O
          </text>
        ))}

        {/* Muted string X markers above the nut */}
        {chord.mutedStrings.map((stringNum) => (
          <text
            key={`muted-${stringNum}`}
            x={stringX(stringNum)}
            y={5}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10}
            fontWeight={600}
            fill="var(--muted-foreground)"
          >
            X
          </text>
        ))}

        {/* Finger position circles */}
        {chord.fingers.map((finger, i) => {
          const cx = stringX(finger.string)
          // Center of fret space: midpoint between fret lines
          // Fret spacing is 16px; cy = fretY[fret-1] + 8 to center in the fret space
          const cy = FRET_Y[finger.fret - 1] + 8
          return (
            <g key={`finger-${i}`}>
              <circle
                cx={cx}
                cy={cy}
                r={7}
                fill="var(--foreground)"
              />
              <text
                x={cx}
                y={cy}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={10}
                fontWeight={600}
                fill="var(--background)"
              >
                {finger.finger}
              </text>
            </g>
          )
        })}
      </svg>

      <figcaption className={`${captionSize} font-semibold text-center mt-1`}>
        {chord.name}
      </figcaption>
    </figure>
  )
}
