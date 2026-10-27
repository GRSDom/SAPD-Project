import { type Position } from "../domain/geo.js";
import type { Poi } from "../domain/poi.js";
import { interpolateRoute } from "../domain/route.js";

/**
 * Candidate points of interest of Lucera, taken from `docs/city/lucera/map-and-data.md`.
 * PROVISIONAL: coordinates come from OpenStreetMap (the museum from Wikidata) and sources
 * disagree by tens of metres; every geofence centre must be surveyed on site before release.
 * Stories and quizzes are not here: they have to be verified by the team first.
 */
const radiusMeters = 50;
const poi = (id: string, name: string, lat: number, lon: number): Poi => ({
  id,
  name,
  geofence: { center: { lat, lon }, radiusMeters },
});

export const luceraPois: readonly Poi[] = [
  poi("fasani", "Basilica di San Francesco Antonio Fasani", 41.5106103, 15.333683),
  poi("san-domenico", "Chiesa di San Domenico", 41.508845, 15.3323577),
  poi("cattedrale", "Cattedrale di Santa Maria Assunta", 41.5080667, 15.3350518),
  poi("porta-troia", "Porta Troia", 41.5057421, 15.3341524),
  poi("teatro-garibaldi", "Teatro Garibaldi", 41.5058823, 15.336525),
  poi("porta-foggia", "Porta Foggia", 41.5055605, 15.3382265),
  poi("museo-fiorelli", "Museo civico Giuseppe Fiorelli", 41.50759, 15.33625),
  poi("terme-romane", "Terme Romane", 41.5101825, 15.3381894),
  // Optional spurs, 600 to 1000 m outside the centre loop
  poi("fortezza", "Fortezza svevo-angioina", 41.5092678, 15.3230753),
  poi("anfiteatro", "Anfiteatro augusteo", 41.5082428, 15.3450353),
];

/** The compact centre loop, in walking order (about 2.1 km in a straight line). */
export const luceraCentreLoop: readonly string[] = [
  "fasani",
  "san-domenico",
  "cattedrale",
  "porta-troia",
  "teatro-garibaldi",
  "porta-foggia",
  "museo-fiorelli",
  "terme-romane",
];

const byId = new Map(luceraPois.map((p) => [p.id, p]));

export function luceraPoi(id: string): Poi {
  const found = byId.get(id);
  if (!found) throw new Error(`Unknown Lucera POI: ${id}`);
  return found;
}

/** Simulated walk along the centre loop, back to the start, for demos and tests. */
export function luceraDemoRoute(stepMeters = 15): Position[] {
  const waypoints = [...luceraCentreLoop, luceraCentreLoop[0]!].map((id) => luceraPoi(id).geofence.center);
  return interpolateRoute(waypoints, stepMeters);
}
