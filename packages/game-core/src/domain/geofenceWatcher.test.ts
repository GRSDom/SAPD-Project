import { describe, expect, it } from "vitest";
import { watchGeofences, type GeofenceEvent } from "./geofenceWatcher.js";
import type { Poi } from "./poi.js";
import type { LocationProvider, Clock } from "../ports/index.js";
import type { Position } from "./geo.js";

// ---------------------------------------------------------------------------
// Fake adapters (in-process, no browser/GPS needed — ADR 0002)
// ---------------------------------------------------------------------------

/** Pushes positions manually: the test controls every fix. */
function fakeLocationProvider(): {
  push: (p: Position) => void;
  provider: LocationProvider;
} {
  let listener: ((p: Position) => void) | null = null;
  return {
    push(p) {
      listener?.(p);
    },
    provider: {
      watch(onPosition) {
        listener = onPosition;
        return () => { listener = null; };
      },
    },
  };
}

const fixedClock: Clock = { now: () => new Date("2026-01-01T00:00:00Z") };

// ---------------------------------------------------------------------------
// Test data
// ---------------------------------------------------------------------------

const cathedral: Poi = {
  id: "bari-cathedral",
  name: "Bari Cathedral",
  geofence: { center: { lat: 41.1288, lon: 16.8714 }, radiusMeters: 50 },
};

const castello: Poi = {
  id: "castello-svevo",
  name: "Castello Svevo",
  geofence: { center: { lat: 41.1288, lon: 16.8644 }, radiusMeters: 50 },
};

const outside: Position = { lat: 41.1288, lon: 16.8600 }; // well outside both
const insideCathedral: Position = { lat: 41.1288, lon: 16.8714 }; // center
const insideCastello: Position = { lat: 41.1288, lon: 16.8644 };  // center

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("watchGeofences", () => {
  it("emits poi:entered when the player crosses into a geofence", () => {
    const { push, provider } = fakeLocationProvider();
    const events: GeofenceEvent[] = [];

    watchGeofences([cathedral], provider, fixedClock, (e) => events.push(e));

    push(outside);           // starts outside → no event
    push(insideCathedral);   // crosses in → poi:entered

    expect(events).toHaveLength(1);
    expect(events[0]?.type).toBe("poi:entered");
    expect(events[0]?.poi.id).toBe("bari-cathedral");
  });

  it("emits poi:exited when the player leaves a geofence", () => {
    const { push, provider } = fakeLocationProvider();
    const events: GeofenceEvent[] = [];

    watchGeofences([cathedral], provider, fixedClock, (e) => events.push(e));

    push(insideCathedral);   // first fix inside → poi:entered
    push(outside);           // leaves → poi:exited

    expect(events).toHaveLength(2);
    expect(events[1]?.type).toBe("poi:exited");
  });

  it("does not emit duplicate entered events while staying inside", () => {
    const { push, provider } = fakeLocationProvider();
    const events: GeofenceEvent[] = [];

    watchGeofences([cathedral], provider, fixedClock, (e) => events.push(e));

    push(insideCathedral);
    push(insideCathedral); // still inside, no new event
    push(insideCathedral);

    expect(events).toHaveLength(1);
    expect(events[0]?.type).toBe("poi:entered");
  });

  it("does not emit a spurious exited event on the first fix when starting outside", () => {
    const { push, provider } = fakeLocationProvider();
    const events: GeofenceEvent[] = [];

    watchGeofences([cathedral], provider, fixedClock, (e) => events.push(e));

    push(outside); // first fix outside — should be silent

    expect(events).toHaveLength(0);
  });

  it("tracks multiple POIs independently", () => {
    const { push, provider } = fakeLocationProvider();
    const events: GeofenceEvent[] = [];

    watchGeofences([cathedral, castello], provider, fixedClock, (e) => events.push(e));

    push(insideCathedral);  // entered cathedral only
    push(insideCastello);   // exited cathedral, entered castello

    const types = events.map((e) => `${e.type}:${e.poi.id}`);
    expect(types).toContain("poi:entered:bari-cathedral");
    expect(types).toContain("poi:exited:bari-cathedral");
    expect(types).toContain("poi:entered:castello-svevo");
  });

  it("stops receiving updates after the stop function is called", () => {
    const { push, provider } = fakeLocationProvider();
    const events: GeofenceEvent[] = [];

    const stop = watchGeofences([cathedral], provider, fixedClock, (e) => events.push(e));

    push(insideCathedral); // entered
    stop();
    push(outside);         // should be ignored after stop

    expect(events).toHaveLength(1);
  });

  it("attaches the clock timestamp to every event", () => {
    const { push, provider } = fakeLocationProvider();
    const events: GeofenceEvent[] = [];

    watchGeofences([cathedral], provider, fixedClock, (e) => events.push(e));
    push(insideCathedral);

    expect(events[0]?.timestamp).toEqual(new Date("2026-01-01T00:00:00Z"));
  });
});

// ---------------------------------------------------------------------------
// Accuracy limit and hysteresis (ADR 0003, amendment of 2026-10-27)
// ---------------------------------------------------------------------------

/** A position `meters` east of the cathedral centre. */
function eastOfCathedral(meters: number, accuracyMeters?: number): Position & { accuracyMeters?: number } {
  const lon = cathedral.geofence.center.lon + meters / (111_320 * Math.cos((cathedral.geofence.center.lat * Math.PI) / 180));
  return { lat: cathedral.geofence.center.lat, lon, ...(accuracyMeters !== undefined ? { accuracyMeters } : {}) };
}

describe("watchGeofences with options", () => {
  it("ignores fixes less accurate than the limit and accepts the others", () => {
    const events: GeofenceEvent[] = [];
    const { push, provider } = fakeLocationProvider();
    watchGeofences([cathedral], provider, fixedClock, (e) => events.push(e), { maxAccuracyMeters: 35 });

    push(eastOfCathedral(0, 80)); // inside but far too uncertain
    expect(events).toHaveLength(0);
    push(eastOfCathedral(0, 12)); // inside and precise
    expect(events.map((e) => e.type)).toEqual(["poi:entered"]);
  });

  it("accepts fixes of unknown accuracy (simulated routes)", () => {
    const events: GeofenceEvent[] = [];
    const { push, provider } = fakeLocationProvider();
    watchGeofences([cathedral], provider, fixedClock, (e) => events.push(e), { maxAccuracyMeters: 35 });
    push(eastOfCathedral(0));
    expect(events).toHaveLength(1);
  });

  it("does not flip at the edge: leaving needs the radius plus the margin", () => {
    const events: GeofenceEvent[] = [];
    const { push, provider } = fakeLocationProvider();
    watchGeofences([cathedral], provider, fixedClock, (e) => events.push(e), { exitMarginMeters: 15 });

    push(eastOfCathedral(40)); // inside
    push(eastOfCathedral(58)); // beyond the radius but within the margin: still inside
    push(eastOfCathedral(46)); // noise back and forth
    push(eastOfCathedral(60)); // still within 50 + 15
    expect(events.map((e) => e.type)).toEqual(["poi:entered"]);
    push(eastOfCathedral(70)); // beyond radius + margin
    expect(events.map((e) => e.type)).toEqual(["poi:entered", "poi:exited"]);
  });

  it("needs the plain radius to enter, whatever the margin", () => {
    const events: GeofenceEvent[] = [];
    const { push, provider } = fakeLocationProvider();
    watchGeofences([cathedral], provider, fixedClock, (e) => events.push(e), { exitMarginMeters: 15 });
    push(eastOfCathedral(58)); // inside the margin band but never entered
    expect(events).toHaveLength(0);
    push(eastOfCathedral(49));
    expect(events.map((e) => e.type)).toEqual(["poi:entered"]);
  });
});
