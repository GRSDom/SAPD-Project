import type { Position } from "@sapd/game-core";

const EARTH_RADIUS_METERS = 6_371_008.8;

/** A GeoJSON polygon approximating the circle of `radiusMeters` around `center`. */
export function circlePolygon(center: Position, radiusMeters: number, steps = 64) {
  const dLat = (radiusMeters / EARTH_RADIUS_METERS) * (180 / Math.PI);
  const dLon = dLat / Math.cos((center.lat * Math.PI) / 180);
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI;
    ring.push([center.lon + dLon * Math.cos(angle), center.lat + dLat * Math.sin(angle)]);
  }
  return { type: "Polygon" as const, coordinates: [ring] };
}
