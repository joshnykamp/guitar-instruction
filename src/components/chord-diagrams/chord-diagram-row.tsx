// No "use client" — Server Component

import { ChordDiagram } from "@/components/chord-diagrams/chord-diagram"
import { getChord } from "@/lib/chord-library"

interface ChordDiagramRowProps {
  chordNames: string[]
}

export function ChordDiagramRow({ chordNames }: ChordDiagramRowProps) {
  // Map chord names to definitions, gracefully drop unknown names (T-08-02 mitigation)
  const chords = chordNames.map(getChord).filter(Boolean)

  if (chords.length === 0) return null

  return (
    <section aria-label="Chord diagrams">
      <h2 className="text-base font-semibold mb-3">Chords</h2>
      <div
        className="flex gap-6 overflow-x-auto pb-2"
        style={{ scrollSnapType: "x mandatory" }}
        role="region"
        aria-label="Chord diagrams, scroll horizontally"
      >
        {chords.map((chord) => (
          <div key={chord!.name} style={{ scrollSnapAlign: "start" }}>
            <ChordDiagram chord={chord!} size="md" />
          </div>
        ))}
      </div>
    </section>
  )
}
