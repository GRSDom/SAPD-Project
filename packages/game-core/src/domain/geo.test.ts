import { describe, expect, it } from "vitest";
import { distanceMeters, isInsideGeofence } from "./geo.js";

const bariCathedral = { lat: 41.1288, lon: 16.8714 };

describe("distanceMeters", () => {
  it("is zero for the same position", () => {
    expect(distanceMeters(bariCathedral, bariCathedral)).toBe(0);
  });

  it("matches a known distance (Bari cathedral to Castello Svevo, ~600 m)", () => {
    const castello = { lat: 41.1288, lon: 16.8644 };
    expect(distanceMeters(bariCathedral, castello)).toBeGreaterThan(500);
    expect(distanceMeters(bariCathedral, castello)).toBeLessThan(700);
  });
});

describe("isInsideGeofence", () => {
  const fence = { center: bariCathedral, radiusMeters: 50 };

  it("accepts a position at the center", () => {
    expect(isInsideGeofence(bariCathedral, fence)).toBe(true);
  });

  it("rejects a position outside the radius", () => {
    expect(isInsideGeofence({ lat: 41.13, lon: 16.8714 }, fence)).toBe(false);
  });
});
