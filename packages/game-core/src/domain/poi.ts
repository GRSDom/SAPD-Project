import type { Geofence } from "./geo.js";

/** A real-world location whose geofence, when entered, unlocks game content. */
export interface Poi {
  readonly id: string;
  readonly name: string;
  readonly geofence: Geofence;
}
