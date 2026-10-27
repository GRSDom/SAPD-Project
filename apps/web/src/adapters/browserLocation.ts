import type { LocationErrorReason, LocationFix, LocationProvider } from "@sapd/game-core";

const reasonFor = (code: number): LocationErrorReason => (code === 1 ? "denied" : code === 3 ? "timeout" : "unavailable");

/**
 * Browser adapter for the LocationProvider port (ADR 0002): the device GPS through the
 * Geolocation API. It needs a secure context (HTTPS or localhost); positions are passed on in
 * memory only, never stored or logged.
 */
export const browserLocation: LocationProvider = {
  watch(onFix, onError) {
    if (!window.isSecureContext || !("geolocation" in navigator)) {
      const timer = setTimeout(() => onError?.("unsupported"), 0);
      return () => clearTimeout(timer);
    }
    const id = navigator.geolocation.watchPosition(
      (p) => {
        const { latitude, longitude, accuracy, heading } = p.coords;
        const fix: LocationFix = {
          lat: latitude,
          lon: longitude,
          accuracyMeters: accuracy,
          // The device only knows its heading while moving; otherwise it reports null or NaN.
          ...(typeof heading === "number" && Number.isFinite(heading) ? { heading } : {}),
        };
        onFix(fix);
      },
      (e) => onError?.(reasonFor(e.code)),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 20_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  },
};
