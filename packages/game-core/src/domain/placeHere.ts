import { distanceMeters, type Position } from "./geo.js";
import type { Poi } from "./poi.js";

/**
 * The place the game offers now, among the places whose circle the player is in (ADR 0003).
 * Circles can overlap: the cathedral and the diocesan museum are about 26 m apart with 50 m radii,
 * so "the last circle entered" would keep offering the museum to a player standing at the
 * cathedral. A place not stamped yet comes first, then the one whose centre is nearest; without a
 * position the order of `inside` decides.
 */
export function placeHere(inside: readonly Poi[], position: Position | undefined, stamped: ReadonlySet<string>): Poi | undefined {
  const distance = (poi: Poi) => (position ? distanceMeters(position, poi.geofence.center) : 0);
  let best: Poi | undefined;
  for (const poi of inside) {
    if (!best) {
      best = poi;
      continue;
    }
    const open = !stamped.has(poi.id);
    const bestOpen = !stamped.has(best.id);
    if (open !== bestOpen ? open : distance(poi) < distance(best)) best = poi;
  }
  return best;
}
