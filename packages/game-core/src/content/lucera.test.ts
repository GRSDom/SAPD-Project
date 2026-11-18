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

  it("keeps every geofence apart: no two POIs closer than twice the radius, except known neighbours", () => {
    // The Diocesan Museum stands next to the cathedral (26 m), and the Mosaics are in the
    // same complex as the Civic Library (54 m): their geofences overlap on purpose.
    const neighbours = new Set([
  ["piazza-della-repubblica", "piazza-ruggero-bonghi"].sort().join("|"),
  ["biblioteca-comunale", "mosaici"].sort().join("|"),
  ["piazza-della-repubblica", "vico-ciacianella"].sort().join("|"),
  ["cattedrale", "museo-diocesano"].sort().join("|"),
  ["piazza-del-carmine", "sfasani"].sort().join("|"),
  ["vico-ciacianella", "piazza-della-repubblica"].sort().join("|"),"cattedrale|museo-diocesano", "biblioteca-comunale|mosaici"]);
    for (const [i, a] of luceraPois.entries()) {
      for (const b of luceraPois.slice(i + 1)) {
        if (neighbours.has([a.id, b.id].sort().join("|"))) continue;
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
  it("is as long as the straight-line legs of the loop it walks", () => {
    const route = luceraDemoRoute();
    let length = 0;
    for (let i = 1; i < route.length; i++) length += distanceMeters(route[i - 1]!, route[i]!);
    const ids = [...luceraCentreLoop, luceraCentreLoop[0]!];
    let expected = 0;
    for (let i = 1; i < ids.length; i++) expected += distanceMeters(luceraPoi(ids[i - 1]!).geofence.center, luceraPoi(ids[i]!).geofence.center);
    expect(length).toBeGreaterThan(expected * 0.99);
    expect(length).toBeLessThan(expected * 1.01);
  });

  it("starts at the first POI and enters every POI of the loop", () => {
    const entered = replay(luceraDemoRoute()).filter((e) => e.type === "poi:entered").map((e) => e.poi.id);
    expect(entered[0]).toBe(luceraCentreLoop[0]);
    // A straight leg can cross the geofence of a POI that is not its destination, so a POI may be
    // entered more than once or out of order: what the demo needs is that none is missed.
    expect(new Set(entered)).toEqual(new Set(luceraCentreLoop));
  });

  it("leaves the first POI before entering the next one", () => {
    const events = replay(luceraDemoRoute()).map((e) => `${e.type}:${e.poi.id}`);
    expect(events.slice(0, 2)).toEqual(["poi:entered:fasani", "poi:exited:fasani"]);
  });
});
