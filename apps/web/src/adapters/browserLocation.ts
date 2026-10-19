import type { LocationProvider } from "@sapd/game-core";

/** Browser adapter for the LocationProvider port (ADR 0002). */
export const browserLocation: LocationProvider = {
  watch(onPosition) {
    const id = navigator.geolocation.watchPosition(
      (p) => onPosition({ lat: p.coords.latitude, lon: p.coords.longitude }),
      undefined,
      { enableHighAccuracy: true },
    );
    return () => navigator.geolocation.clearWatch(id);
  },
};
