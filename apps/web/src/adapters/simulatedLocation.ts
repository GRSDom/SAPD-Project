import type { LocationProvider, Position } from "@sapd/game-core";

/** Replays a fixed route: used for demos and tests instead of walking around the city. */
export function simulatedLocation(route: readonly Position[], intervalMs = 1000): LocationProvider {
  if (route.length === 0) throw new Error("simulatedLocation requires at least one position");
  return {
    watch(onPosition) {
      let i = 0;
      const timer = setInterval(() => {
        const next = route[i++ % route.length];
        if (next) onPosition(next);
      }, intervalMs);
      return () => clearInterval(timer);
    },
  };
}
