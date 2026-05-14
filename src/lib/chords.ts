// Chord library for the Chord Change Timer (Phase 5)
// No imports needed — pure static data and utility functions

export type Chord = {
  value: string;   // canonical short form for DB storage: "Am", "G", "Bb"
  label: string;   // display name: "A minor", "G major", "B♭ major"
};

export type ChordGroup = {
  group: string;
  chords: Chord[];
};

// 12 chromatic roots in sharp notation (where applicable)
// Using conventional guitar chord names: sharps for majors/dom7s, flats for minors
const ROOTS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// Display labels for roots (using enharmonic flat spellings where conventional)
const ROOT_LABELS: Record<string, string> = {
  "C": "C",
  "C#": "C#/D♭",
  "D": "D",
  "D#": "D#/E♭",
  "E": "E",
  "F": "F",
  "F#": "F#/G♭",
  "G": "G",
  "G#": "G#/A♭",
  "A": "A",
  "A#": "A#/B♭",
  "B": "B",
};

// Group 1: Major chords (12)
const MAJORS: Chord[] = ROOTS.map((root) => ({
  value: root,
  label: `${ROOT_LABELS[root]} major`,
}));

// Group 2: Minor chords (12)
const MINORS: Chord[] = ROOTS.map((root) => ({
  value: `${root}m`,
  label: `${ROOT_LABELS[root]} minor`,
}));

// Group 3: Dominant 7th chords (12)
const DOMINANT_7THS: Chord[] = ROOTS.map((root) => ({
  value: `${root}7`,
  label: `${ROOT_LABELS[root]} dominant 7th`,
}));

// Group 4: Extended chords — 6 qualities x 12 roots = 72 total
// Qualities: maj7, m7, sus2, sus4, add9, dim7
const EXTENDED_QUALITIES = [
  { suffix: "maj7", labelSuffix: "major 7th" },
  { suffix: "m7",   labelSuffix: "minor 7th" },
  { suffix: "sus2", labelSuffix: "sus2" },
  { suffix: "sus4", labelSuffix: "sus4" },
  { suffix: "add9", labelSuffix: "add9" },
  { suffix: "dim7", labelSuffix: "dim7" },
];

const EXTENDED: Chord[] = EXTENDED_QUALITIES.flatMap(({ suffix, labelSuffix }) =>
  ROOTS.map((root) => ({
    value: `${root}${suffix}`,
    label: `${ROOT_LABELS[root]} ${labelSuffix}`,
  }))
);

export const CHORD_GROUPS: ChordGroup[] = [
  { group: "Majors", chords: MAJORS },
  { group: "Minors", chords: MINORS },
  { group: "Dominant 7ths", chords: DOMINANT_7THS },
  { group: "Extended", chords: EXTENDED },
];

/**
 * Build a chord pair string from an array of chord value slots.
 * Filters out empty strings and joins with "-".
 * Example: buildChordPairString(["Am", "G"]) => "Am-G"
 * Example: buildChordPairString(["Am", "", "G"]) => "Am-G"
 */
export function buildChordPairString(slots: string[]): string {
  return slots.filter(Boolean).join("-");
}

/**
 * Format a chord pair string for display, using arrow separators.
 * Example: formatChordPair("Am-G") => "Am → G"
 * Example: formatChordPair("C-G-Am-F") => "C → G → Am → F"
 */
export function formatChordPair(chordPair: string): string {
  return chordPair.split("-").join(" → ");
}

/**
 * Type for a score row (minimum fields needed for grouping).
 */
export type ScoreRow = {
  id: string;
  chordPair: string;
  count: number;
  recordedAt: Date;
};

/**
 * Type for a grouped score entry.
 */
export type GroupedScore = {
  chordPair: string;
  rows: ScoreRow[];
  best: number;   // max count across all rows in the group
  last: number;   // count of the first row (newest-first from DB order)
};

/**
 * Group a flat array of scores by chordPair.
 * Assumes scores are already ordered newest-first (desc recordedAt from DB).
 * Computes best (max count) and last (first element's count) per group.
 */
export function groupByChordPair(scores: ScoreRow[]): GroupedScore[] {
  const map = new Map<string, ScoreRow[]>();

  for (const score of scores) {
    const existing = map.get(score.chordPair);
    if (existing) {
      existing.push(score);
    } else {
      map.set(score.chordPair, [score]);
    }
  }

  const result: GroupedScore[] = [];
  for (const [chordPair, rows] of map.entries()) {
    const counts = rows.map((r) => r.count);
    result.push({
      chordPair,
      rows,
      best: Math.max(...counts),
      last: rows[0]!.count,
    });
  }

  return result;
}
