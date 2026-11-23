import { distanceMeters, type Position } from "./geo.js";
import type { LocationFix } from "../ports/index.js";

/** Degrees in [0, 360). */
export function normalizeDegrees(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

/** Signed shortest turn from `from` to `to`, in (-180, 180]. */
export function angleDifference(from: number, to: number): number {
  const d = normalizeDegrees(to - from);
  return d > 180 ? d - 360 : d;
}

/** Smallest move, in metres, that tells a direction of travel; the GPS error of the two fixes can raise it. */
export const MIN_MOVEMENT_METERS = 8;

/**
 * The direction of travel between two fixes, or `undefined` when the move is within the GPS error.
 * A phone standing still drifts by several metres from one fix to the next (more in narrow streets),
 * and reading that drift as walking turned the map in random directions while the player stood still.
 * Two fixes each within their error radius of the true place can be as far apart as the two radii
 * together, so only a move longer than their sum is a move.
 */
export function movementBearing(from: LocationFix, to: LocationFix, minMeters: number = MIN_MOVEMENT_METERS): number | undefined {
  const threshold = Math.max(minMeters, (from.accuracyMeters ?? 0) + (to.accuracyMeters ?? 0));
  return distanceMeters(from, to) > threshold ? bearingBetween(from, to) : undefined;
}

/** Direction of travel in degrees clockwise from north, from two positions. */
export function bearingBetween(from: Position, to: Position): number {
  const dLon = ((to.lon - from.lon) * Math.PI) / 180;
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return normalizeDegrees((Math.atan2(y, x) * 180) / Math.PI);
}

/**
 * Compass heading, in degrees clockwise from north, of the direction the player faces, from the
 * device orientation angles of the W3C DeviceOrientation event (`alpha`, `beta`, `gamma`, absolute
 * to the Earth frame, portrait). A phone is held anywhere between flat and upright: flat, the top
 * edge points where the player faces; upright, the back of the phone does. Each gives a
 * horizontal vector that is long in its own pose and short in the other, and both point forward
 * in between, so their sum is a continuous heading across the whole range.
 */
export function compassHeading(alpha: number, beta: number, gamma: number): number {
  const rad = Math.PI / 180;
  const [a, b, g] = [alpha * rad, beta * rad, gamma * rad];
  // Top edge of the device, projected on the ground (east, north).
  const topEast = -Math.sin(a) * Math.cos(b);
  const topNorth = Math.cos(a) * Math.cos(b);
  // Back of the device (the rear camera direction), projected on the ground.
  const backEast = -Math.sin(g) * Math.cos(a) - Math.cos(g) * Math.sin(b) * Math.sin(a);
  const backNorth = -Math.sin(g) * Math.sin(a) + Math.cos(g) * Math.sin(b) * Math.cos(a);
  return normalizeDegrees((Math.atan2(topEast + backEast, topNorth + backNorth) * 180) / Math.PI);
}

export interface HeadingFilterOptions {
  /** Share of the new reading taken at each step, in (0, 1]: lower is steadier but slower. */
  readonly smoothing: number;
  /** Changes smaller than this many degrees are not reported, so the map does not tremble. */
  readonly minChangeDegrees: number;
}

export const DEFAULT_HEADING_FILTER: HeadingFilterOptions = { smoothing: 0.3, minChangeDegrees: 2 };

/**
 * Steadies a noisy compass: an exponential moving average that turns the short way round
 * north (350° and 10° average to 0°, not 180°) and stays quiet for tiny changes. Returns the
 * heading to show, or `undefined` when it did not change enough to be worth reporting.
 */
export function createHeadingFilter(options: HeadingFilterOptions = DEFAULT_HEADING_FILTER): (reading: number) => number | undefined {
  let smoothed: number | undefined;
  let reported: number | undefined;
  return (reading) => {
    const raw = normalizeDegrees(reading);
    smoothed = smoothed === undefined ? raw : normalizeDegrees(smoothed + options.smoothing * angleDifference(smoothed, raw));
    if (reported !== undefined && Math.abs(angleDifference(reported, smoothed)) < options.minChangeDegrees) return undefined;
    reported = smoothed;
    return smoothed;
  };
}

export interface CompassSample {
  readonly degrees: number;
  /** Milliseconds since the epoch, from the Clock port. */
  readonly atMs: number;
}

/** A compass reading older than this is not trusted (the sensor stopped or was switched off). */
export const COMPASS_MAX_AGE_MS = 3000;

/**
 * Which direction the map should face: the compass while it is alive, because it works when
 * standing still; otherwise the direction of travel from the last two positions; otherwise
 * keep what was shown.
 */
export function chooseHeading(compass: CompassSample | undefined, movement: number | undefined, nowMs: number, current: number): number {
  if (compass && nowMs - compass.atMs <= COMPASS_MAX_AGE_MS) return compass.degrees;
  return movement ?? current;
}
