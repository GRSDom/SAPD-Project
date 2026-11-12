import { compassHeading, createHeadingFilter, type HeadingProvider } from "@sapd/game-core";

/** Safari's extra fields: a ready-made compass heading, and the permission request iOS requires. */
type OrientationEvent = DeviceOrientationEvent & { webkitCompassHeading?: number };
type PermissionRequester = { requestPermission?: () => Promise<"granted" | "denied"> };

/** The compass is read this often at most: the sensor fires far faster than the map needs. */
const MIN_INTERVAL_MS = 100;

/**
 * Browser adapter for the HeadingProvider port (ADR 0002): the device compass through the
 * DeviceOrientation events. Android and Chrome give an absolute orientation (north-referenced);
 * Safari gives `webkitCompassHeading` and asks permission, which is only possible from a tap, so
 * `enable()` must be called from a click handler. Magnetic north is used as is: in Lucera it is
 * a few degrees off true north, which does not matter for orienting a map. Nothing is stored.
 */
export const browserHeading: HeadingProvider = {
  async enable() {
    if (!("DeviceOrientationEvent" in window)) return false;
    const requester = DeviceOrientationEvent as unknown as PermissionRequester;
    if (typeof requester.requestPermission !== "function") return true;
    try {
      return (await requester.requestPermission()) === "granted";
    } catch {
      return false;
    }
  },

  watch(onHeading) {
    const filter = createHeadingFilter();
    let lastAt = 0;
    let shown: number | undefined;
    const handle = (event: Event) => {
      const e = event as OrientationEvent;
      let degrees: number | undefined;
      if (typeof e.webkitCompassHeading === "number" && Number.isFinite(e.webkitCompassHeading)) degrees = e.webkitCompassHeading;
      else if (e.absolute && e.alpha !== null && e.beta !== null && e.gamma !== null) degrees = compassHeading(e.alpha, e.beta, e.gamma);
      if (degrees === undefined) return; // a relative orientation has no north: ignore it
      const now = performance.now();
      if (now - lastAt < MIN_INTERVAL_MS) return;
      lastAt = now;
      const steady = filter(degrees);
      if (steady !== undefined) shown = steady;
      // Every reading is passed on, even when the filter keeps the heading still: it is also the
      // sign that the compass is alive (COMPASS_MAX_AGE_MS). Reported only on changes, a phone held
      // steady looked like a dead compass after 3 s and the map swung back to the direction of the
      // last walk. The same value again does not re-render anything.
      if (shown !== undefined) onHeading(shown);
    };
    // Chrome sends the absolute orientation on its own event; Safari and Firefox on the usual one.
    window.addEventListener("deviceorientationabsolute", handle);
    window.addEventListener("deviceorientation", handle);
    return () => {
      window.removeEventListener("deviceorientationabsolute", handle);
      window.removeEventListener("deviceorientation", handle);
    };
  },
};
