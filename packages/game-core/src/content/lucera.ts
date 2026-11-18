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
  poi("cattedrale", "Cattedrale di Santa Maria Assunta", 41.5080667, 15.3350518),
  poi("porta-troia", "Porta Troia", 41.5057421, 15.3341524),
  poi("teatro-garibaldi", "Teatro Garibaldi", 41.505967, 15.336633),
  poi("porta-foggia", "Porta Foggia", 41.5055605, 15.3382265),
  poi("museo-fiorelli", "Museo civico Giuseppe Fiorelli", 41.507555, 15.336503),
  poi("terme-romane", "Terme Romane", 41.510061, 15.338199),
  // Optional spurs, 600 to 1000 m outside the centre loop
  poi("fortezza", "Fortezza svevo-angioina", 41.509068, 15.323593),
  poi("anfiteatro", "Anfiteatro augusteo", 41.508743, 15.343037),
  poi("villa-comunale", "Villa Comunale", 41.510249, 15.330530),
  poi("vico-ciacianella", "Vico Ciacianella", 41.507291, 15.334336),
  poi("museo-diocesano", "Museo Diocesano", 41.508300, 15.335000),
  poi("biblioteca-comunale", "Biblioteca Comunale", 41.513476, 15.330074),
  poi("piazza-san-giacomo", "Piazza San Giacomo", 41.508245, 15.339162),
  poi("piazza-del-carmine", "Piazza del Carmine", 41.509718, 15.335966),
  poi("piazza-ruggero-bonghi", "Piazza Ruggero Bonghi", 41.507084, 15.332757),
  poi("mosaici", "Mosaici Di San Giusto", 41.513163, 15.330569),
  poi("santa-caterina", "Piazza Santa Caterina", 41.506599, 15.337519),
  poi("sfasani", "Casa natale di San Francesco Antonio Fasani", 41.510550, 15.335837),
  poi("piazza-della-repubblica", "Piazza Della Reppublica", 41.507370, 15.333243),
  poi("san-domenico", "Chiesa di San Domenico", 41.508931, 15.332609),
  poi("madonna-della-pieta", "Chiesa Madonna della Pietà", 41.504835, 15.332506),
  poi("opera-san-giuseppe", "Opera San Giuseppe", 41.508210, 15.328317),
];

/** Every POI of the game, in the order the demo walks them (about 8.4 km in a straight line). */
export const luceraCentreLoop: readonly string[] = [
  "fasani",
  "cattedrale",
  "museo-diocesano",
  "vico-ciacianella",
  "porta-troia",
  "teatro-garibaldi",
  "villa-comunale",
  "porta-foggia",
  "museo-fiorelli",
  "biblioteca-comunale",
  "mosaici",
  "terme-romane",
  "piazza-san-giacomo",
  "piazza-del-carmine",
  "piazza-ruggero-bonghi",
  "fortezza",
  "anfiteatro",
  "santa-caterina",
  "sfasani",
  "piazza-della-repubblica",
  "san-domenico",
  "madonna-della-pieta",
  "opera-san-giuseppe",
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
