// No "use client" — Server Component (pure SVG render from props, no interactivity)

import type { ChordDefinition } from "@/lib/chord-library"

interface ChordDiagramProps {
  chord: ChordDefinition
  size?: "sm" | "md"  // sm=64×76 (chord picker), md=80×96 (display row). Default: "md"
}

// SVG coordinate constants (viewBox="0 0 80 96")
// String 1 = high E (leftmost in diagram), string 6 = low E (rightmost)
const STRING_X = [12, 23.2, 34.4, 45.6, 56.8, 68] // string 1 (high E) to string 6 (low E)
const FRET_Y = [16, 32, 48, 64, 80]                 // nut (y=16) + 4 fret lines

export function ChordDiagram({ chord, size = "md" }: ChordDiagramProps) {
  const width = size === "sm" ? 64 : 80
  const height = size === "sm" ? 76 : 96

  return (
    <figure aria-label={`${chord.name} chord diagram`} className="flex flex-col items-center">
      <svg
        viewBox="0 0 80 96"
        width={width}
        height={height}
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
            x={STRING_X[stringNum - 1]}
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
            x={STRING_X[stringNum - 1]}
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
          const cx = STRING_X[finger.string - 1]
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

      <figcaption className="text-[12px] font-semibold text-center mt-1">
        {chord.name}
      </figcaption>
    </figure>
  )
}
