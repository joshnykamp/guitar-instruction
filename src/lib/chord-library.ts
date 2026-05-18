// Chord library for the Chord Diagrams feature (Phase 8)
// No imports needed — pure static data and utility functions

export interface ChordDefinition {
  name: string
  fingers: Array<{ string: number; fret: number; finger: number }>
  openStrings: number[]   // string numbers that ring open (no finger placed)
  mutedStrings: number[]  // string numbers marked X (do not play)
}
// string 1 = high E, string 6 = low E (standard chord diagram convention)

export const CHORD_LIBRARY: ChordDefinition[] = [
  {
    name: "A",
    // Fingers at strings 2, 3, 4 all at fret 2
    fingers: [
      { string: 2, fret: 2, finger: 1 },
      { string: 3, fret: 2, finger: 2 },
      { string: 4, fret: 2, finger: 3 },
    ],
    openStrings: [1, 5],
    mutedStrings: [6],
  },
  {
    name: "Am",
    // Fingers: string 2 fret 1 (finger 1), strings 3/4 fret 2 (fingers 2/3)
    fingers: [
      { string: 2, fret: 1, finger: 1 },
      { string: 3, fret: 2, finger: 2 },
      { string: 4, fret: 2, finger: 3 },
    ],
    openStrings: [1, 5],
    mutedStrings: [6],
  },
  {
    name: "B",
    // Open B chord: partial barre at fret 2 covering strings 1-5
    // strings 1, 5 at fret 2 (barre, finger 1), strings 2/3/4 at fret 4 (fingers 2/3/4)
    fingers: [
      { string: 1, fret: 2, finger: 1 },
      { string: 2, fret: 4, finger: 2 },
      { string: 3, fret: 4, finger: 3 },
      { string: 4, fret: 4, finger: 4 },
      { string: 5, fret: 2, finger: 1 },
    ],
    openStrings: [],
    mutedStrings: [6],
  },
  {
    name: "Bm",
    // Bm open voicing: barre at fret 2 covering strings 1/5 (finger 1), string 2 fret 3 (finger 2), strings 3/4 fret 4 (fingers 3/4)
    fingers: [
      { string: 1, fret: 2, finger: 1 },
      { string: 2, fret: 3, finger: 2 },
      { string: 3, fret: 4, finger: 3 },
      { string: 4, fret: 4, finger: 4 },
      { string: 5, fret: 2, finger: 1 },
    ],
    openStrings: [],
    mutedStrings: [6],
  },
  {
    name: "C",
    // C chord: string 2 fret 1 (finger 1), string 4 fret 2 (finger 2), string 5 fret 3 (finger 3)
    fingers: [
      { string: 2, fret: 1, finger: 1 },
      { string: 4, fret: 2, finger: 2 },
      { string: 5, fret: 3, finger: 3 },
    ],
    openStrings: [1, 3],
    mutedStrings: [6],
  },
  {
    name: "D",
    // D chord: string 1 fret 2 (finger 1), string 2 fret 3 (finger 3), string 3 fret 2 (finger 2)
    fingers: [
      { string: 1, fret: 2, finger: 1 },
      { string: 2, fret: 3, finger: 3 },
      { string: 3, fret: 2, finger: 2 },
    ],
    openStrings: [4],
    mutedStrings: [5, 6],
  },
  {
    name: "Dm",
    // Dm chord: string 1 fret 1 (finger 1), string 2 fret 3 (finger 3), string 3 fret 2 (finger 2)
    fingers: [
      { string: 1, fret: 1, finger: 1 },
      { string: 2, fret: 3, finger: 3 },
      { string: 3, fret: 2, finger: 2 },
    ],
    openStrings: [4],
    mutedStrings: [5, 6],
  },
  {
    name: "E",
    // E chord: string 3 fret 1 (finger 1), strings 4/5 fret 2 (fingers 2/3)
    fingers: [
      { string: 3, fret: 1, finger: 1 },
      { string: 4, fret: 2, finger: 2 },
      { string: 5, fret: 2, finger: 3 },
    ],
    openStrings: [1, 2, 6],
    mutedStrings: [],
  },
  {
    name: "Em",
    // Em chord: strings 4/5 fret 2 (fingers 2/3)
    fingers: [
      { string: 4, fret: 2, finger: 2 },
      { string: 5, fret: 2, finger: 3 },
    ],
    openStrings: [1, 2, 3, 6],
    mutedStrings: [],
  },
  {
    name: "F",
    // F chord open position: strings 1/2 fret 1 (barre, finger 1), string 3 fret 2 (finger 2), string 4 fret 3 (finger 3)
    fingers: [
      { string: 1, fret: 1, finger: 1 },
      { string: 2, fret: 1, finger: 1 },
      { string: 3, fret: 2, finger: 2 },
      { string: 4, fret: 3, finger: 3 },
    ],
    openStrings: [],
    mutedStrings: [5, 6],
  },
  {
    name: "G",
    // G chord: string 1 fret 3 (finger 3), string 5 fret 2 (finger 1), string 6 fret 3 (finger 2)
    fingers: [
      { string: 1, fret: 3, finger: 3 },
      { string: 5, fret: 2, finger: 1 },
      { string: 6, fret: 3, finger: 2 },
    ],
    openStrings: [2, 3, 4],
    mutedStrings: [],
  },
  {
    name: "Gm",
    // Gm simplified open voicing: strings 1/2/3 at fret 3 (fingers 3/4/4), string 4 fret 5 (finger 4), string 5 fret 1 (finger 1)
    // Simplified to fit within fret 1-5 range: use common 3-fret open Gm voicing
    // string 1 fret 3 (finger 3), string 2 fret 3 (finger 4), string 3 fret 3 (finger 4), string 5 fret 1 (finger 1)
    fingers: [
      { string: 1, fret: 3, finger: 4 },
      { string: 2, fret: 3, finger: 3 },
      { string: 3, fret: 3, finger: 2 },
      { string: 5, fret: 1, finger: 1 },
    ],
    openStrings: [4],
    mutedStrings: [6],
  },
]

export function getChord(name: string): ChordDefinition | undefined {
  return CHORD_LIBRARY.find((c) => c.name === name)
}
