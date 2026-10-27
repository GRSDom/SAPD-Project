import { distanceMeters, type Position } from "./geo.js";
import { isUsableFix } from "./location.js";
import type { Poi } from "./poi.js";
import type { Clock, LocationFix, LocationProvider } from "../ports/index.js";

// ---------------------------------------------------------------------------
// Domain event types
// ---------------------------------------------------------------------------

export type GeofenceEventType = "poi:entered" | "poi:exited";

export interface GeofenceEvent {
  readonly type: GeofenceEventType;
  readonly poi: Poi;
  readonly position: Position;
  readonly timestamp: Date;
}

// ---------------------------------------------------------------------------
// Use case
// ---------------------------------------------------------------------------

/**
 * Watches the player's position against a fixed list of POIs and calls
 * `onEvent` whenever the player crosses a geofence boundary.
 *
 * Patterns applied:
 *   - Hexagonal / Ports & Adapters: position comes in via `LocationProvider`;
 *     state machine is pure, testable without GPS or a browser.
 *   - State machine: per-POI boolean tracks inside/outside to emit each
 *     transition exactly once (no repeated "entered" while staying inside).
 *
 * @returns A stop function that unsubscribes from location updates.
 */
export interface WatchOptions {
  /** Fixes less accurate than this are ignored. Default: no limit. */
  readonly maxAccuracyMeters?: number;
  /** The player leaves a place only beyond its radius plus this margin. Default: 0. */
  readonly exitMarginMeters?: number;
}

export function watchGeofences(
  pois: readonly Poi[],
  locationProvider: LocationProvider,
  clock: Clock,
  onEvent: (event: GeofenceEvent) => void,
  options: WatchOptions = {},
): () => void {
  const maxAccuracy = options.maxAccuracyMeters ?? Number.POSITIVE_INFINITY;
  const exitMargin = options.exitMarginMeters ?? 0;
  // Per-POI state: undefined = never seen, true = inside, false = outside.
  const inside = new Map<string, boolean>();

  const stop = locationProvider.watch((fix: LocationFix) => {
    if (!isUsableFix(fix, maxAccuracy)) return; // too uncertain to decide anything
    const position: Position = { lat: fix.lat, lon: fix.lon };
    for (const poi of pois) {
      const wasInside = inside.get(poi.id);
      const distance = distanceMeters(position, poi.geofence.center);
      // Hysteresis: entering needs the radius, leaving needs the radius plus the margin.
      const nowInside = distance <= poi.geofence.radiusMeters + (wasInside ? exitMargin : 0);

      if (wasInside === nowInside) continue; // no boundary crossing, skip

      inside.set(poi.id, nowInside);

      // Suppress the synthetic "exited" on first fix if player started outside.
      if (wasInside === undefined && !nowInside) continue;

      onEvent({
        type: nowInside ? "poi:entered" : "poi:exited",
        poi,
        position,
        timestamp: clock.now(),
      });
    }
  });

  return stop;
}
