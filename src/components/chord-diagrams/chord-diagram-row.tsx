"use client"

import { ChordDiagramModal } from "@/components/chord-diagrams/chord-diagram-modal"
import { getChord } from "@/lib/chord-library"

interface ChordDiagramRowProps {
  chordNames: string[]
}

export function ChordDiagramRow({ chordNames }: ChordDiagramRowProps) {
  const chords = chordNames.map(getChord).filter(Boolean)

  if (chords.length === 0) return null

  return (
    <section aria-label="Chord diagrams">
      <h2 className="text-base font-semibold mb-3">Chords</h2>
      <div
        className="flex gap-4 overflow-x-auto pb-2"
        style={{ scrollSnapType: "x mandatory" }}
        role="region"
        aria-label="Chord diagrams, scroll horizontally"
      >
        {chords.map((chord, index) => (
          // Responsive width: ~140px on mobile, ~180px on md+, ~200px on lg+
          <div
            key={chord!.name}
            className="w-[140px] md:w-[180px] lg:w-[200px] shrink-0"
            style={{ scrollSnapAlign: "start" }}
          >
            <ChordDiagramModal chord={chord!} allChords={chords.map(c => c!)} initialIndex={index} />
          </div>
        ))}
      </div>
    </section>
  )
}
