import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  answerFact,
  deriveProgress,
  distanceMeters,
  isInsideGeofence,
  luceraCentreLoop,
  luceraContentById,
  luceraDemoRoute,
  luceraPois,
  visitFact,
  watchGeofences,
  type Clock,
  type GeofenceEvent,
  type LocationProvider,
  type Poi,
  type PoiContent,
  type Position,
  type Progress,
  type ProgressFact,
  type Question,
} from "@sapd/game-core";
import { browserIds } from "../adapters/browserIds";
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
  /** Ids of the centre-loop places, in walking order; the others are optional. */
  readonly loop: readonly string[];
  readonly content: ReadonlyMap<string, PoiContent>;
  readonly position: Position | undefined;
  readonly heading: number;
  /** The POI whose geofence the player is inside, if any. */
  readonly inRange: Poi | undefined;
  readonly progress: Progress;
  /** Closest loop POI not yet stamped, with its distance in metres. */
  readonly next: { readonly poi: Poi; readonly meters: number } | undefined;
  readonly metersTo: (poiId: string) => number | undefined;
  readonly canStamp: (poiId: string) => boolean;
  /** Records a visit if the player is inside the geofence; returns whether it did. */
  readonly stamp: (poiId: string) => boolean;
  readonly answer: (poiId: string, question: Question, choice: number) => void;
}

/**
 * Wires a simulated walk through the game-core geofence watcher and keeps the player's facts.
 * Progress is derived from the facts in game-core; the component tree only renders it (ADR 0002, 0005).
 */
export function useGame(): GameState {
  const [position, setPosition] = useState<Position>();
  const [heading, setHeading] = useState(0);
  const [inRangeId, setInRangeId] = useState<string>();
  const [facts, setFacts] = useState<readonly ProgressFact[]>([]);
  const positionRef = useRef<Position | undefined>(undefined);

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
      positionRef.current = p;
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

  const progress = useMemo(() => deriveProgress(facts, luceraContentById), [facts]);

  const metersTo = useCallback(
    (poiId: string) => {
      const poi = luceraPois.find((p) => p.id === poiId);
      return position && poi ? distanceMeters(position, poi.geofence.center) : undefined;
    },
    [position],
  );

  const canStamp = useCallback(
    (poiId: string) => {
      const poi = luceraPois.find((p) => p.id === poiId);
      return !!position && !!poi && !progress.stamped.has(poiId) && isInsideGeofence(position, poi.geofence);
    },
    [position, progress],
  );

  const stamp = useCallback((poiId: string) => {
    const poi = luceraPois.find((p) => p.id === poiId);
    const here = positionRef.current;
    if (!poi || !here) return false;
    const fact = visitFact(poi, here, systemClock, browserIds);
    if (!fact) return false;
    setFacts((f) => [...f, fact]);
    return true;
  }, []);

  const answer = useCallback((poiId: string, question: Question, choice: number) => {
    setFacts((f) => [...f, answerFact(poiId, question, choice, systemClock, browserIds)]);
  }, []);

  const next = useMemo(() => {
    let best: GameState["next"];
    if (position) {
      for (const poi of luceraPois) {
        if (progress.stamped.has(poi.id) || !luceraCentreLoop.includes(poi.id)) continue;
        const meters = distanceMeters(position, poi.geofence.center);
        if (!best || meters < best.meters) best = { poi, meters };
      }
    }
    return best;
  }, [position, progress]);

  return useMemo(
    () => ({
      pois: luceraPois,
      loop: luceraCentreLoop,
      content: luceraContentById,
      position,
      heading,
      inRange: luceraPois.find((p) => p.id === inRangeId),
      progress,
      next,
      metersTo,
      canStamp,
      stamp,
      answer,
    }),
    [position, heading, inRangeId, progress, next, metersTo, canStamp, stamp, answer],
  );
}
