import { describe, it, expect } from "vitest";
import { saveChordTimerScoreSchema } from "@/lib/validations/chord-timer";
import {
  CHORD_GROUPS,
  buildChordPairString,
  formatChordPair,
  groupByChordPair,
} from "@/lib/chords";

// CHOR-03: saveChordTimerScoreSchema validation
describe("saveChordTimerScoreSchema", () => {
  it("accepts valid chordPair and count in range", () => {
    const result = saveChordTimerScoreSchema.safeParse({
      chordPair: "Am-G",
      count: 42,
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty chordPair", () => {
    const result = saveChordTimerScoreSchema.safeParse({
      chordPair: "",
      count: 42,
    });
    expect(result.success).toBe(false);
  });

  it("rejects count > 999", () => {
    const result = saveChordTimerScoreSchema.safeParse({
      chordPair: "Am-G",
      count: 1000,
    });
    expect(result.success).toBe(false);
  });

  it("rejects count < 0", () => {
    const result = saveChordTimerScoreSchema.safeParse({
      chordPair: "Am-G",
      count: -1,
    });
    expect(result.success).toBe(false);
  });

  it("coerces string count to number", () => {
    const result = saveChordTimerScoreSchema.safeParse({
      chordPair: "Am-G",
      count: "42",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.count).toBe(42);
    }
  });

  it("accepts count of 0 (boundary)", () => {
    const result = saveChordTimerScoreSchema.safeParse({
      chordPair: "Am-G",
      count: 0,
    });
    expect(result.success).toBe(true);
  });

  it("accepts count of 999 (boundary)", () => {
    const result = saveChordTimerScoreSchema.safeParse({
      chordPair: "Am-G",
      count: 999,
    });
    expect(result.success).toBe(true);
  });
});

// buildChordPairString
describe("buildChordPairString", () => {
  it("joins chord values with dash", () => {
    expect(buildChordPairString(["Am", "G"])).toBe("Am-G");
  });

  it("joins more than 2 chords", () => {
    expect(buildChordPairString(["C", "G", "Am", "F"])).toBe("C-G-Am-F");
  });

  it("filters empty slots", () => {
    expect(buildChordPairString(["Am", "", "G"])).toBe("Am-G");
  });

  it("returns single chord when only one slot filled", () => {
    expect(buildChordPairString(["Am", ""])).toBe("Am");
  });
});

// formatChordPair
describe("formatChordPair", () => {
  it('converts "Am-G" to "Am -> G" with arrow', () => {
    expect(formatChordPair("Am-G")).toBe("Am → G");
  });

  it('converts "C-G-Am-F" to "C -> G -> Am -> F" with arrows', () => {
    expect(formatChordPair("C-G-Am-F")).toBe("C → G → Am → F");
  });
});

// CHORD_GROUPS structure
describe("CHORD_GROUPS", () => {
  it("contains exactly 4 groups", () => {
    expect(CHORD_GROUPS).toHaveLength(4);
  });

  it('Majors group has 12 chords', () => {
    const majors = CHORD_GROUPS.find((g) => g.group === "Majors");
    expect(majors).toBeDefined();
    expect(majors!.chords).toHaveLength(12);
  });

  it('Minors group has 12 chords', () => {
    const minors = CHORD_GROUPS.find((g) => g.group === "Minors");
    expect(minors).toBeDefined();
    expect(minors!.chords).toHaveLength(12);
  });

  it('Dominant 7ths group has 12 chords', () => {
    const dom7s = CHORD_GROUPS.find((g) => g.group === "Dominant 7ths");
    expect(dom7s).toBeDefined();
    expect(dom7s!.chords).toHaveLength(12);
  });

  it('Extended group has 72 chords (6 qualities x 12 roots)', () => {
    const extended = CHORD_GROUPS.find((g) => g.group === "Extended");
    expect(extended).toBeDefined();
    expect(extended!.chords).toHaveLength(72);
  });

  it("each chord has value and label fields", () => {
    for (const group of CHORD_GROUPS) {
      for (const chord of group.chords) {
        expect(chord).toHaveProperty("value");
        expect(chord).toHaveProperty("label");
        expect(typeof chord.value).toBe("string");
        expect(typeof chord.label).toBe("string");
      }
    }
  });
});

// groupByChordPair
describe("groupByChordPair", () => {
  const scores = [
    { id: "1", chordPair: "Am-G", count: 30, recordedAt: new Date("2026-01-03") },
    { id: "2", chordPair: "Am-G", count: 50, recordedAt: new Date("2026-01-02") },
    { id: "3", chordPair: "Am-G", count: 40, recordedAt: new Date("2026-01-01") },
    { id: "4", chordPair: "C-G", count: 25, recordedAt: new Date("2026-01-01") },
  ];

  it("groups flat scores array by chordPair key", () => {
    const grouped = groupByChordPair(scores);
    expect(grouped).toHaveLength(2);
    const amG = grouped.find((g) => g.chordPair === "Am-G");
    expect(amG).toBeDefined();
    expect(amG!.rows).toHaveLength(3);
  });

  it("computes best as max count per group", () => {
    const grouped = groupByChordPair(scores);
    const amG = grouped.find((g) => g.chordPair === "Am-G");
    expect(amG!.best).toBe(50);
  });

  it("last is first element (newest-first from DB order)", () => {
    const grouped = groupByChordPair(scores);
    const amG = grouped.find((g) => g.chordPair === "Am-G");
    // First row in the group is the most recent (index 0), so last = count of first row
    expect(amG!.last).toBe(30);
  });

  it("returns empty array for empty input", () => {
    const grouped = groupByChordPair([]);
    expect(grouped).toHaveLength(0);
  });
});
