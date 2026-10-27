import { useCallback, useEffect, useMemo, useState } from "react";
import {
  distanceMeters,
  luceraCentreLoop,
  luceraDemoRoute,
  luceraPois,
  watchGeofences,
  type Clock,
  type GeofenceEvent,
  type LocationProvider,
  type Poi,
  type Position,
} from "@sapd/game-core";
import { simulatedLocation } from "../adapters/simulatedLocation";

const systemClock: Clock = { now: () => new Date() };

/** Direction of travel in degrees clockwise from north, from two positions. */
function bearing(from: Position, to: Position): number {
  const dLon = ((to.lon - from.lon) * Math.PI) / 180;
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export interface GameState {
  readonly pois: readonly Poi[];
  readonly position: Position | undefined;
  readonly heading: number;
  /** The POI whose geofence the player is inside, if any. */
  readonly inRange: Poi | undefined;
  /** POIs stamped on this device; with no server yet they all count as pending. */
  readonly stamped: ReadonlySet<string>;
  readonly total: number;
  /** Closest POI not yet stamped, with its distance in metres. */
  readonly next: { readonly poi: Poi; readonly meters: number } | undefined;
  readonly stamp: () => void;
}

/**
 * Wires a simulated walk through the game-core geofence watcher. The component tree only
 * renders this state; every rule lives in game-core (ADR 0002).
 */
export function useGame(): GameState {
  const [position, setPosition] = useState<Position>();
  const [heading, setHeading] = useState(0);
  const [inRangeId, setInRangeId] = useState<string>();
  const [stamped, setStamped] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    const base = simulatedLocation(luceraDemoRoute(10), 500);
    const listeners = new Set<(p: Position) => void>();
    const stopBase = base.watch((p) => listeners.forEach((l) => l(p)));
    const shared: LocationProvider = {
      watch(onPosition) {
        listeners.add(onPosition);
        return () => listeners.delete(onPosition);
      },
    };

    let last: Position | undefined;
    const stopView = shared.watch((p) => {
      if (last && distanceMeters(last, p) > 0.5) setHeading(bearing(last, p));
      last = p;
      setPosition(p);
    });
    const stopGeofences = watchGeofences(luceraPois, shared, systemClock, (e: GeofenceEvent) => {
      if (e.type === "poi:entered") setInRangeId(e.poi.id);
      else setInRangeId((id) => (id === e.poi.id ? undefined : id));
    });

    return () => {
      stopGeofences();
      stopView();
      stopBase();
    };
  }, []);

  const stamp = useCallback(() => {
    if (inRangeId) setStamped((s) => new Set(s).add(inRangeId));
  }, [inRangeId]);

  return useMemo(() => {
    const inRange = luceraPois.find((p) => p.id === inRangeId);
    let next: GameState["next"];
    if (position) {
      for (const poi of luceraPois) {
        if (stamped.has(poi.id) || !luceraCentreLoop.includes(poi.id)) continue;
        const meters = distanceMeters(position, poi.geofence.center);
        if (!next || meters < next.meters) next = { poi, meters };
      }
    }
    return { pois: luceraPois, position, heading, inRange, stamped, total: luceraCentreLoop.length, next, stamp };
  }, [position, heading, inRangeId, stamped, stamp]);
}
