import type { LocationFix } from "../ports/index.js";

/**
 * A fix worse than this is shown on the map but never used to enter a place or to stamp it.
 * Below the 50 m geofence radius with a margin; a starting value to tune in field tests
 * (ADR 0003, amendment of 2026-10-27).
 */
export const DEFAULT_MAX_ACCURACY_METERS = 35;

/**
 * Once inside a place, the player leaves it only beyond the radius plus this margin, so the
 * noise of the GPS at the edge does not flip the state (ADR 0003, amendment of 2026-10-27).
 */
export const DEFAULT_EXIT_MARGIN_METERS = 15;

/** Whether a fix is accurate enough to decide anything; fixes of unknown accuracy (simulated) are accepted. */
export function isUsableFix(fix: LocationFix, maxAccuracyMeters = DEFAULT_MAX_ACCURACY_METERS): boolean {
  return fix.accuracyMeters === undefined || fix.accuracyMeters <= maxAccuracyMeters;
}
