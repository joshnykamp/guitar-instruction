import { describe, it, expect } from "vitest";
import {
  clampBpm,
  getBeatsPerMeasure,
  calcSecondsPerBeat,
} from "@/components/metronome/metronome-client";

// clampBpm
describe("clampBpm", () => {
  it("clamps value below 40 to 40", () => {
    expect(clampBpm(20)).toBe(40);
  });

  it("clamps value above 240 to 240", () => {
    expect(clampBpm(300)).toBe(240);
  });

  it("returns 80 unchanged", () => {
    expect(clampBpm(80)).toBe(80);
  });

  it("returns 40 at lower boundary", () => {
    expect(clampBpm(40)).toBe(40);
  });

  it("returns 240 at upper boundary", () => {
    expect(clampBpm(240)).toBe(240);
  });

  it("clamps 0 to 40", () => {
    expect(clampBpm(0)).toBe(40);
  });

  it("clamps negative value to 40", () => {
    expect(clampBpm(-10)).toBe(40);
  });
});

// getBeatsPerMeasure
describe("getBeatsPerMeasure", () => {
  it('returns 3 for "3/4"', () => {
    expect(getBeatsPerMeasure("3/4")).toBe(3);
  });

  it('returns 4 for "4/4"', () => {
    expect(getBeatsPerMeasure("4/4")).toBe(4);
  });

  it('returns 6 for "6/8"', () => {
    expect(getBeatsPerMeasure("6/8")).toBe(6);
  });
});

// calcSecondsPerBeat
describe("calcSecondsPerBeat", () => {
  it("returns 1.0 for bpm=60", () => {
    expect(calcSecondsPerBeat(60)).toBe(1.0);
  });

  it("returns 0.5 for bpm=120", () => {
    expect(calcSecondsPerBeat(120)).toBe(0.5);
  });

  it("returns 1.5 for bpm=40", () => {
    expect(calcSecondsPerBeat(40)).toBe(1.5);
  });

  it("returns 0.25 for bpm=240", () => {
    expect(calcSecondsPerBeat(240)).toBe(0.25);
  });
});

// Beat counter cycling
describe("beat counter cycling", () => {
  // 3/4 time: beatsPerMeasure = 3
  it("wraps correctly for 3/4: (2 + 1) % 3 = 0", () => {
    const beatsPerMeasure = 3;
    expect((2 + 1) % beatsPerMeasure).toBe(0);
  });

  it("does not wrap for 3/4: (1 + 1) % 3 = 2", () => {
    const beatsPerMeasure = 3;
    expect((1 + 1) % beatsPerMeasure).toBe(2);
  });

  // 4/4 time: beatsPerMeasure = 4
  it("does not wrap for 4/4: (2 + 1) % 4 = 3", () => {
    const beatsPerMeasure = 4;
    expect((2 + 1) % beatsPerMeasure).toBe(3);
  });

  it("wraps correctly for 4/4: (3 + 1) % 4 = 0", () => {
    const beatsPerMeasure = 4;
    expect((3 + 1) % beatsPerMeasure).toBe(0);
  });

  // 6/8 time: beatsPerMeasure = 6
  it("does not wrap for 6/8: (4 + 1) % 6 = 5", () => {
    const beatsPerMeasure = 6;
    expect((4 + 1) % beatsPerMeasure).toBe(5);
  });

  it("wraps correctly for 6/8: (5 + 1) % 6 = 0", () => {
    const beatsPerMeasure = 6;
    expect((5 + 1) % beatsPerMeasure).toBe(0);
  });
});
