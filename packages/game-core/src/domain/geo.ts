export interface Position {
  readonly lat: number;
  readonly lon: number;
}

export interface Geofence {
  readonly center: Position;
  readonly radiusMeters: number;
}

const EARTH_RADIUS_METERS = 6_371_000;
const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Great-circle distance between two positions (haversine formula). */
export function distanceMeters(a: Position, b: Position): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isInsideGeofence(position: Position, geofence: Geofence): boolean {
  return distanceMeters(position, geofence.center) <= geofence.radiusMeters;
}
