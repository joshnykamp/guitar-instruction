import { describe, it, expect } from "vitest";
import {
  FRETBOARD_NOTES,
  CHROMATIC_NOTES,
  getNoteAt,
  OPEN_STRINGS,
} from "@/lib/fretboard";

// CHROMATIC_NOTES structure
describe("CHROMATIC_NOTES", () => {
  it("has exactly 12 entries", () => {
    expect(CHROMATIC_NOTES).toHaveLength(12);
  });

  it("starts with 'A' and ends with 'G#'", () => {
    expect(CHROMATIC_NOTES[0]).toBe("A");
    expect(CHROMATIC_NOTES[11]).toBe("G#");
  });

  it("contains all chromatic note names (sharps only)", () => {
    const expected = ["A", "A#", "B", "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#"];
    expect([...CHROMATIC_NOTES]).toEqual(expected);
  });
});

// FRETBOARD_NOTES structure
describe("FRETBOARD_NOTES", () => {
  it("has exactly 6 strings", () => {
    expect(FRETBOARD_NOTES).toHaveLength(6);
  });

  it("each string has exactly 13 frets (frets 0-12)", () => {
    for (const string of FRETBOARD_NOTES) {
      expect(string).toHaveLength(13);
    }
  });

  it("all 78 note values are members of CHROMATIC_NOTES", () => {
    const chromaticSet = new Set<string>(CHROMATIC_NOTES);
    for (const string of FRETBOARD_NOTES) {
      for (const note of string) {
        expect(chromaticSet.has(note)).toBe(true);
      }
    }
  });

  it("string 0 open is 'E' (high E)", () => {
    expect(FRETBOARD_NOTES[0]![0]).toBe("E");
  });

  it("string 1 open is 'B'", () => {
    expect(FRETBOARD_NOTES[1]![0]).toBe("B");
  });

  it("string 2 open is 'G'", () => {
    expect(FRETBOARD_NOTES[2]![0]).toBe("G");
  });

  it("string 3 open is 'D'", () => {
    expect(FRETBOARD_NOTES[3]![0]).toBe("D");
  });

  it("string 4 open is 'A'", () => {
    expect(FRETBOARD_NOTES[4]![0]).toBe("A");
  });

  it("string 5 open is 'E' (low E)", () => {
    expect(FRETBOARD_NOTES[5]![0]).toBe("E");
  });
});

// getNoteAt
describe("getNoteAt", () => {
  it("getNoteAt(0, 0) returns 'E' (high E open string)", () => {
    expect(getNoteAt(0, 0)).toBe("E");
  });

  it("getNoteAt(5, 0) returns 'E' (low E open string)", () => {
    expect(getNoteAt(5, 0)).toBe("E");
  });

  it("getNoteAt(4, 0) returns 'A' (A string open)", () => {
    expect(getNoteAt(4, 0)).toBe("A");
  });

  it("getNoteAt(3, 0) returns 'D' (D string open)", () => {
    expect(getNoteAt(3, 0)).toBe("D");
  });

  it("getNoteAt(2, 0) returns 'G' (G string open)", () => {
    expect(getNoteAt(2, 0)).toBe("G");
  });

  it("getNoteAt(1, 0) returns 'B' (B string open)", () => {
    expect(getNoteAt(1, 0)).toBe("B");
  });

  it("getNoteAt(2, 5) returns 'C' (G string fret 5)", () => {
    expect(getNoteAt(2, 5)).toBe("C");
  });

  it("getNoteAt(0, 12) returns 'E' (high E octave at fret 12)", () => {
    expect(getNoteAt(0, 12)).toBe("E");
  });

  it("getNoteAt(5, 12) returns 'E' (low E octave at fret 12)", () => {
    expect(getNoteAt(5, 12)).toBe("E");
  });

  it("fret 0 is open string (boundary)", () => {
    expect(getNoteAt(0, 0)).toBe("E");
    expect(getNoteAt(4, 0)).toBe("A");
  });

  it("fret 12 returns correct octave note (boundary)", () => {
    expect(getNoteAt(0, 12)).toBe("E");
    expect(getNoteAt(5, 12)).toBe("E");
  });

  it("all getNoteAt values for 78 positions are valid note names", () => {
    const chromaticSet = new Set<string>(CHROMATIC_NOTES);
    for (let s = 0; s < 6; s++) {
      for (let f = 0; f < 13; f++) {
        const note = getNoteAt(s, f);
        expect(chromaticSet.has(note)).toBe(true);
      }
    }
  });
});
