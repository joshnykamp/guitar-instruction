import { describe, it, expect } from "vitest";
import { CHORD_LIBRARY, getChord } from "@/lib/chord-library";
import type { ChordDefinition } from "@/lib/chord-library";

describe("CHORD_LIBRARY", () => {
  it("has exactly 12 entries", () => {
    expect(CHORD_LIBRARY).toHaveLength(12);
  });

  it("each entry has required fields: name, fingers, openStrings, mutedStrings", () => {
    for (const chord of CHORD_LIBRARY) {
      expect(chord).toHaveProperty("name");
      expect(chord).toHaveProperty("fingers");
      expect(chord).toHaveProperty("openStrings");
      expect(chord).toHaveProperty("mutedStrings");
    }
  });

  it("each entry's name is a non-empty string", () => {
    for (const chord of CHORD_LIBRARY) {
      expect(typeof chord.name).toBe("string");
      expect(chord.name.length).toBeGreaterThan(0);
    }
  });

  it("each finger has string, fret, and finger fields with correct types", () => {
    for (const chord of CHORD_LIBRARY) {
      for (const finger of chord.fingers) {
        expect(typeof finger.string).toBe("number");
        expect(typeof finger.fret).toBe("number");
        expect(typeof finger.finger).toBe("number");
      }
    }
  });

  it("each finger string value is between 1 and 6 (inclusive)", () => {
    for (const chord of CHORD_LIBRARY) {
      for (const finger of chord.fingers) {
        expect(finger.string).toBeGreaterThanOrEqual(1);
        expect(finger.string).toBeLessThanOrEqual(6);
      }
    }
  });

  it("each finger fret value is between 1 and 5 (inclusive)", () => {
    for (const chord of CHORD_LIBRARY) {
      for (const finger of chord.fingers) {
        expect(finger.fret).toBeGreaterThanOrEqual(1);
        expect(finger.fret).toBeLessThanOrEqual(5);
      }
    }
  });

  it("each finger finger value is between 1 and 4 (inclusive)", () => {
    for (const chord of CHORD_LIBRARY) {
      for (const finger of chord.fingers) {
        expect(finger.finger).toBeGreaterThanOrEqual(1);
        expect(finger.finger).toBeLessThanOrEqual(4);
      }
    }
  });

  it("no string appears in both openStrings and mutedStrings", () => {
    for (const chord of CHORD_LIBRARY) {
      const open = new Set(chord.openStrings);
      for (const muted of chord.mutedStrings) {
        expect(open.has(muted)).toBe(false);
      }
    }
  });

  it("openStrings and mutedStrings contain only valid string numbers 1-6", () => {
    for (const chord of CHORD_LIBRARY) {
      for (const s of chord.openStrings) {
        expect(s).toBeGreaterThanOrEqual(1);
        expect(s).toBeLessThanOrEqual(6);
      }
      for (const s of chord.mutedStrings) {
        expect(s).toBeGreaterThanOrEqual(1);
        expect(s).toBeLessThanOrEqual(6);
      }
    }
  });
});

describe("getChord", () => {
  it('returns the chord definition for "A"', () => {
    const chord = getChord("A");
    expect(chord).toBeDefined();
    expect(chord?.name).toBe("A");
  });

  it('returns undefined for "ZZZ"', () => {
    const chord = getChord("ZZZ");
    expect(chord).toBeUndefined();
  });

  it("returns undefined for empty string", () => {
    const chord = getChord("");
    expect(chord).toBeUndefined();
  });

  it("is case-sensitive — 'a' does not match 'A'", () => {
    const chord = getChord("a");
    expect(chord).toBeUndefined();
  });
});

describe("chord name completeness", () => {
  const EXPECTED_NAMES = ["A", "Am", "B", "Bm", "C", "D", "Dm", "E", "Em", "F", "G", "Gm"];

  it("all 12 expected chord names are present in CHORD_LIBRARY", () => {
    const names = CHORD_LIBRARY.map((c: ChordDefinition) => c.name);
    for (const name of EXPECTED_NAMES) {
      expect(names).toContain(name);
    }
  });

  it("no extra chord names beyond the expected 12", () => {
    const names = CHORD_LIBRARY.map((c: ChordDefinition) => c.name);
    expect(names).toHaveLength(EXPECTED_NAMES.length);
    for (const name of names) {
      expect(EXPECTED_NAMES).toContain(name);
    }
  });
});
