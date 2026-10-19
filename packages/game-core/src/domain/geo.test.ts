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

  it("is symmetric: d(a,b) === d(b,a)", () => {
    const castello = { lat: 41.1288, lon: 16.8644 };
    expect(distanceMeters(bariCathedral, castello)).toBe(distanceMeters(castello, bariCathedral));
  });

  it("does not return NaN for antipodal points", () => {
    const north = { lat: 0, lon: 0 };
    const south = { lat: 0, lon: 180 };
    const d = distanceMeters(north, south);
    expect(d).not.toBeNaN();
    // Half the Earth's circumference ≈ 20 015 km
    expect(d).toBeGreaterThan(20_000_000);
    expect(d).toBeLessThan(20_100_000);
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

  it("accepts a position exactly at the boundary", () => {
    // Craft a position whose distance from the center equals the radius.
    // 50 m north of bariCathedral ≈ +0.00045° latitude.
    const edge = { lat: bariCathedral.lat + 0.00045, lon: bariCathedral.lon };
    const d = distanceMeters(bariCathedral, edge);
    const boundaryFence = { center: bariCathedral, radiusMeters: d };
    expect(isInsideGeofence(edge, boundaryFence)).toBe(true);
  });
});
