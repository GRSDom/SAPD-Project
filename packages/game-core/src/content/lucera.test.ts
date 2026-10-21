import { describe, expect, it } from "vitest";
import { distanceMeters, type Position } from "../domain/geo.js";
import { watchGeofences, type GeofenceEvent } from "../domain/geofenceWatcher.js";
import type { Clock, LocationProvider } from "../ports/index.js";
import { luceraCentreLoop, luceraDemoRoute, luceraPoi, luceraPois } from "./lucera.js";

const clock: Clock = { now: () => new Date("2026-01-01T00:00:00Z") };

/** Replays a route into the watcher synchronously, like the simulated adapter does. */
function replay(route: readonly Position[]): GeofenceEvent[] {
  const events: GeofenceEvent[] = [];
  const provider: LocationProvider = {
    watch(onPosition) {
      for (const p of route) onPosition(p);
      return () => {};
    },
  };
  const stop = watchGeofences(luceraPois, provider, clock, (e) => events.push(e));
  stop();
  return events;
}

describe("Lucera content", () => {
  it("has unique ids and a 50 m geofence for every POI", () => {
    expect(new Set(luceraPois.map((p) => p.id)).size).toBe(luceraPois.length);
    for (const p of luceraPois) expect(p.geofence.radiusMeters).toBe(50);
  });

  it("keeps every geofence apart: no two POIs closer than twice the radius", () => {
    for (const [i, a] of luceraPois.entries()) {
      for (const b of luceraPois.slice(i + 1)) {
        expect(distanceMeters(a.geofence.center, b.geofence.center), `${a.id} / ${b.id}`).toBeGreaterThanOrEqual(100);
      }
    }
  });

  it("refers to known POIs in the centre loop and rejects unknown ids", () => {
    for (const id of luceraCentreLoop) expect(() => luceraPoi(id)).not.toThrow();
    expect(() => luceraPoi("nope")).toThrow(/Unknown Lucera POI/);
  });
});

describe("Lucera demo route", () => {
  it("is about 2 km long (straight-line legs of the centre loop)", () => {
    const route = luceraDemoRoute();
    let length = 0;
    for (let i = 1; i < route.length; i++) length += distanceMeters(route[i - 1]!, route[i]!);
    expect(length).toBeGreaterThan(1900);
    expect(length).toBeLessThan(2300);
  });

  it("enters every centre-loop POI exactly once, in walking order, and no spur", () => {
    const entered = replay(luceraDemoRoute()).filter((e) => e.type === "poi:entered").map((e) => e.poi.id);
    // The loop returns to its start, so the first POI is entered again at the end.
    expect(entered).toEqual([...luceraCentreLoop, luceraCentreLoop[0]]);
  });

  it("leaves each POI before entering the next one", () => {
    const events = replay(luceraDemoRoute()).map((e) => `${e.type}:${e.poi.id}`);
    expect(events.slice(0, 4)).toEqual([
      "poi:entered:fasani",
      "poi:exited:fasani",
      "poi:entered:san-domenico",
      "poi:exited:san-domenico",
    ]);
  });
});
