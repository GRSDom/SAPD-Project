import { describe, expect, it } from "vitest";
import {
  angleDifference,
  bearingBetween,
  chooseHeading,
  compassHeading,
  COMPASS_MAX_AGE_MS,
  createHeadingFilter,
  movementBearing,
  normalizeDegrees,
} from "./heading.js";

const close = (actual: number, expected: number) => expect(Math.abs(angleDifference(actual, expected))).toBeLessThan(0.5);

describe("angles", () => {
  it("normalises and measures the short way round", () => {
    expect(normalizeDegrees(-90)).toBe(270);
    expect(normalizeDegrees(720)).toBe(0);
    expect(angleDifference(350, 10)).toBe(20);
    expect(angleDifference(10, 350)).toBe(-20);
    expect(Math.abs(angleDifference(0, 180))).toBe(180);
  });

  it("gives the bearing between two positions", () => {
    const here = { lat: 41.5, lon: 15.33 };
    close(bearingBetween(here, { lat: 41.51, lon: 15.33 }), 0);
    close(bearingBetween(here, { lat: 41.5, lon: 15.34 }), 90);
    close(bearingBetween(here, { lat: 41.49, lon: 15.33 }), 180);
    close(bearingBetween(here, { lat: 41.5, lon: 15.32 }), 270);
  });
});

describe("compassHeading", () => {
  it("flat on a table, the top edge gives the heading (alpha counts anticlockwise)", () => {
    close(compassHeading(0, 0, 0), 0);
    close(compassHeading(90, 0, 0), 270);
    close(compassHeading(180, 0, 0), 180);
    close(compassHeading(270, 0, 0), 90);
  });

  it("held upright, the back of the phone gives the heading", () => {
    close(compassHeading(0, 90, 0), 0);
    close(compassHeading(90, 90, 0), 270);
    close(compassHeading(180, 90, 0), 180);
  });

  it("agrees across the poses a player really holds the phone in", () => {
    for (const beta of [0, 20, 45, 70, 90]) close(compassHeading(300, beta, 0), 60);
  });
});

describe("createHeadingFilter", () => {
  it("starts at the first reading and then follows it gradually", () => {
    const filter = createHeadingFilter({ smoothing: 0.5, minChangeDegrees: 1 });
    expect(filter(100)).toBe(100);
    expect(filter(120)).toBe(110);
  });

  it("turns the short way round north", () => {
    const filter = createHeadingFilter({ smoothing: 0.5, minChangeDegrees: 1 });
    filter(350);
    close(filter(10)!, 0);
  });

  it("stays quiet for changes below the threshold", () => {
    const filter = createHeadingFilter({ smoothing: 1, minChangeDegrees: 3 });
    expect(filter(90)).toBe(90);
    expect(filter(91)).toBeUndefined();
    expect(filter(92.5)).toBeUndefined();
    expect(filter(94)).toBe(94);
  });
});

describe("chooseHeading", () => {
  it("prefers a fresh compass, then the movement, then what it had", () => {
    const compass = { degrees: 200, atMs: 10_000 };
    expect(chooseHeading(compass, 45, 10_500, 0)).toBe(200);
    expect(chooseHeading(compass, 45, 10_000 + COMPASS_MAX_AGE_MS + 1, 0)).toBe(45);
    expect(chooseHeading(undefined, 45, 0, 0)).toBe(45);
    expect(chooseHeading(undefined, undefined, 0, 77)).toBe(77);
  });
});

describe("movementBearing", () => {
  // About 1.11 m of latitude per 0.00001 degrees.
  const at = (northMeters: number, accuracyMeters: number) => ({ lat: 41.5 + northMeters / 111_195, lon: 15.33, accuracyMeters });

  it("gives the direction of a real walk", () => {
    expect(movementBearing(at(0, 5), at(15, 5))).toBeCloseTo(0, 0);
    expect(movementBearing(at(15, 5), at(0, 5))).toBeCloseTo(180, 0);
  });

  it("ignores the drift of a phone standing still, up to the two errors together", () => {
    expect(movementBearing(at(0, 5), at(6, 5))).toBeUndefined();
    expect(movementBearing(at(0, 5), at(9.5, 5))).toBeUndefined();
  });

  it("needs a move larger than the GPS errors of the two fixes together", () => {
    expect(movementBearing(at(0, 25), at(30, 10))).toBeUndefined();
    expect(movementBearing(at(0, 25), at(40, 10))).toBeCloseTo(0, 0);
  });
});
