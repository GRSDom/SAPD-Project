import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  answerFact,
  DEFAULT_EXIT_MARGIN_METERS,
  DEFAULT_MAX_ACCURACY_METERS,
  deriveProgress,
  distanceMeters,
  isInsideGeofence,
  isUsableFix,
  luceraCentreLoop,
  luceraContentById,
  luceraDemoRoute,
  luceraPois,
  visitFact,
  watchGeofences,
  type Clock,
  type GeofenceEvent,
  type LocationErrorReason,
  type LocationFix,
  type LocationProvider,
  type Poi,
  type PoiContent,
  type Position,
  type Progress,
  type ProgressFact,
  type Question,
} from "@sapd/game-core";
import { browserIds } from "../adapters/browserIds";
import { browserLocation } from "../adapters/browserLocation";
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

/** Where the position comes from: the device GPS, or a simulated walk for demos. */
export type LocationSource = "gps" | "demo";

export interface GameState {
  readonly source: LocationSource | undefined;
  /** Starts (or restarts, after an error) the position source; the player chooses it explicitly. */
  readonly startLocation: (source: LocationSource) => void;
  readonly locationError: LocationErrorReason | undefined;
  /** Estimated error of the current fix in metres, if the device reports one. */
  readonly accuracyMeters: number | undefined;
  /** The current fix is too inaccurate to enter or stamp a place. */
  readonly uncertain: boolean;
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

const WATCH_OPTIONS = { maxAccuracyMeters: DEFAULT_MAX_ACCURACY_METERS, exitMarginMeters: DEFAULT_EXIT_MARGIN_METERS } as const;

/** `?demo` in the address starts the simulated walk without asking (handy for demos and tests). */
const initialSource = (): LocationSource | undefined => (new URLSearchParams(window.location.search).has("demo") ? "demo" : undefined);

/**
 * Wires a position source (device GPS or a simulated walk) through the game-core geofence
 * watcher and keeps the player's facts. Progress is derived from the facts in game-core; the
 * component tree only renders it (ADR 0002, 0005).
 */
export function useGame(): GameState {
  const [source, setSource] = useState<LocationSource | undefined>(initialSource);
  const [attempt, setAttempt] = useState(0);
  const [fix, setFix] = useState<LocationFix>();
  const [locationError, setLocationError] = useState<LocationErrorReason>();
  const [heading, setHeading] = useState(0);
  const [inRangeId, setInRangeId] = useState<string>();
  const [facts, setFacts] = useState<readonly ProgressFact[]>([]);
  const fixRef = useRef<LocationFix | undefined>(undefined);

  const startLocation = useCallback((next: LocationSource) => {
    setFix(undefined);
    fixRef.current = undefined;
    setLocationError(undefined);
    setInRangeId(undefined);
    setSource(next);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!source) return;
    const base: LocationProvider = source === "gps" ? browserLocation : simulatedLocation(luceraDemoRoute(10), 500);
    const fixListeners = new Set<(f: LocationFix) => void>();
    const stopBase = base.watch(
      (f) => fixListeners.forEach((l) => l(f)),
      (reason) => setLocationError(reason),
    );
    const shared: LocationProvider = {
      watch(onFix) {
        fixListeners.add(onFix);
        return () => fixListeners.delete(onFix);
      },
    };

    // A real GPS wobbles by a few metres even when standing still: only turn the heading after a real move.
    const minMove = source === "gps" ? 4 : 0.5;
    let last: Position | undefined;
    const stopView = shared.watch((f) => {
      setLocationError(undefined);
      if (f.heading !== undefined) setHeading(f.heading);
      else if (last && distanceMeters(last, f) > minMove) setHeading(bearing(last, f));
      if (!last || f.heading !== undefined || distanceMeters(last, f) > minMove) last = f;
      fixRef.current = f;
      setFix(f);
    });
    const stopGeofences = watchGeofences(
      luceraPois,
      shared,
      systemClock,
      (e: GeofenceEvent) => {
        if (e.type === "poi:entered") setInRangeId(e.poi.id);
        else setInRangeId((id) => (id === e.poi.id ? undefined : id));
      },
      WATCH_OPTIONS,
    );

    return () => {
      stopGeofences();
      stopView();
      stopBase();
    };
  }, [source, attempt]);

  const progress = useMemo(() => deriveProgress(facts, luceraContentById), [facts]);
  const position = useMemo<Position | undefined>(() => (fix ? { lat: fix.lat, lon: fix.lon } : undefined), [fix]);
  const uncertain = !!fix && !isUsableFix(fix);

  const metersTo = useCallback(
    (poiId: string) => {
      const poi = luceraPois.find((p) => p.id === poiId);
      return fix && poi ? distanceMeters(fix, poi.geofence.center) : undefined;
    },
    [fix],
  );

  const canStamp = useCallback(
    (poiId: string) => {
      const poi = luceraPois.find((p) => p.id === poiId);
      return !!fix && !!poi && !progress.stamped.has(poiId) && isUsableFix(fix) && isInsideGeofence(fix, poi.geofence);
    },
    [fix, progress],
  );

  const stamp = useCallback((poiId: string) => {
    const poi = luceraPois.find((p) => p.id === poiId);
    const here = fixRef.current;
    if (!poi || !here) return false;
    const visit = visitFact(poi, here, systemClock, browserIds);
    if (!visit) return false;
    setFacts((f) => [...f, visit]);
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
      source,
      startLocation,
      locationError,
      accuracyMeters: fix?.accuracyMeters,
      uncertain,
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
    [source, startLocation, locationError, fix, position, uncertain, heading, inRangeId, progress, next, metersTo, canStamp, stamp, answer],
  );
}
