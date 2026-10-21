import { distanceMeters, type Position } from "./geo.js";

/**
 * Densifies a polyline of waypoints into a walk: consecutive positions are at most
 * `stepMeters` apart (straight lines in latitude/longitude, fine at town scale).
 * Used for demo and test routes; a recorded GPS trace can replace it later.
 */
export function interpolateRoute(waypoints: readonly Position[], stepMeters: number): Position[] {
  if (!(stepMeters > 0)) throw new RangeError("stepMeters must be positive");
  const [first, ...rest] = waypoints;
  if (!first) return [];
  const walk: Position[] = [first];
  let from = first;
  for (const to of rest) {
    const steps = Math.max(1, Math.ceil(distanceMeters(from, to) / stepMeters));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      walk.push({ lat: from.lat + (to.lat - from.lat) * t, lon: from.lon + (to.lon - from.lon) * t });
    }
    from = to;
  }
  return walk;
}
