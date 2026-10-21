import { describe, expect, it } from "vitest";
import { distanceMeters, type Position } from "./geo.js";
import { interpolateRoute } from "./route.js";

const a: Position = { lat: 41.5, lon: 15.33 };
const b: Position = { lat: 41.5, lon: 15.335 };
const c: Position = { lat: 41.504, lon: 15.335 };

describe("interpolateRoute", () => {
  it("returns an empty walk for no waypoints and a single point for one", () => {
    expect(interpolateRoute([], 10)).toEqual([]);
    expect(interpolateRoute([a], 10)).toEqual([a]);
  });

  it("keeps the endpoints and every intermediate waypoint", () => {
    const walk = interpolateRoute([a, b, c], 25);
    expect(walk[0]).toEqual(a);
    expect(walk.at(-1)).toEqual(c);
    expect(walk).toContainEqual(b);
  });

  it("never lets two consecutive positions be further apart than the step", () => {
    const walk = interpolateRoute([a, b, c], 25);
    for (let i = 1; i < walk.length; i++) {
      expect(distanceMeters(walk[i - 1]!, walk[i]!)).toBeLessThanOrEqual(25 + 0.5);
    }
  });

  it("rejects a non-positive step", () => {
    expect(() => interpolateRoute([a, b], 0)).toThrow(RangeError);
  });
});
