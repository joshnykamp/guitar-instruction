// Fretboard lookup table for the Fretboard Tool (Phase 6)
// No imports needed — pure static data and utility functions

export const CHROMATIC_NOTES = [
  "A", "A#", "B", "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#",
] as const;

export type NoteName = typeof CHROMATIC_NOTES[number];

// Open string pitches (fret 0) for each string, display order (high E first):
// string 0: high E (string 1 on guitar)
// string 1: B   (string 2)
// string 2: G   (string 3)
// string 3: D   (string 4)
// string 4: A   (string 5)
// string 5: low E (string 6)
export const OPEN_STRINGS: NoteName[] = ["E", "B", "G", "D", "A", "E"];

function buildStringNotes(openNote: NoteName): NoteName[] {
  const startIdx = CHROMATIC_NOTES.indexOf(openNote);
  return Array.from({ length: 13 }, (_, fret) =>
    CHROMATIC_NOTES[(startIdx + fret) % 12]!
  );
}

export const FRETBOARD_NOTES: NoteName[][] = OPEN_STRINGS.map(buildStringNotes);

/**
 * Return the note name at a given string and fret position.
 * stringIndex 0 = high E, stringIndex 5 = low E (display order, top to bottom).
 * fretIndex 0 = open string, fretIndex 12 = 12th fret.
 */
export function getNoteAt(stringIndex: number, fretIndex: number): NoteName {
  const string = FRETBOARD_NOTES[stringIndex];
  const note = string?.[fretIndex];
  if (!note) {
    throw new RangeError(`Invalid position: string ${stringIndex}, fret ${fretIndex}`);
  }
  return note;
}
