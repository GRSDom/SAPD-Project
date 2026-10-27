import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  answerFact,
  bearingBetween,
  chooseHeading,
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
  type CompassSample,
  type GeofenceEvent,
  type LocationErrorReason,
  type LocationFix,
  type LocalStore,
  type LocationProvider,
  type Poi,
  type PoiContent,
  type Position,
  type Progress,
  type ProgressFact,
  type Question,
} from "@sapd/game-core";
import { browserIds } from "../adapters/browserIds";
import { dexieLocalStore, requestPersistence } from "../adapters/dexieStore";
import { browserHeading } from "../adapters/browserHeading";
import { browserLocation } from "../adapters/browserLocation";
import { httpApiClient } from "../adapters/httpApiClient";
import { useSync, type SyncState } from "./useSync";
import { simulatedLocation } from "../adapters/simulatedLocation";

const systemClock: Clock = { now: () => new Date() };

/** One database per position source, so the facts of a demo walk never mix with real ones. */
const stores = new Map<LocationSource, LocalStore>();
function storeFor(source: LocationSource): LocalStore {
  let store = stores.get(source);
  if (!store) {
    store = dexieLocalStore(`sapd-progress-${source}`);
    stores.set(source, store);
  }
  return store;
}

/**
 * The anonymous id the server knows this player by, made once per position source and kept on the
 * device. It carries no personal data; real accounts and teams come later (ADR 0005, 0007).
 */
function playerIdFor(source: LocationSource): string {
  const key = `sapd-player-${source}`;
  try {
    const saved = localStorage.getItem(key);
    if (saved) return saved;
    const id = browserIds.next();
    localStorage.setItem(key, id);
    return id;
  } catch {
    return browserIds.next(); // storage blocked: a new id per visit, facts are still safe in the outbox
  }
}

/** Where the position comes from: the device GPS, or a simulated walk for demos. */
export type LocationSource = "gps" | "demo";

export interface GameState {
  readonly source: LocationSource | undefined;
  /** The saved progress has been loaded; until then nothing can be stamped. */
  readonly ready: boolean;
  /** A fact could not be saved on this device (storage full, or blocked by the browser). */
  readonly saveError: boolean;
  /** Deletes the progress saved on this device. */
  readonly reset: () => Promise<void>;
  /** Exchange of the player's facts with the server. */
  readonly sync: Pick<SyncState, "status" | "pending" | "refused">;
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
  const [compassOn, setCompassOn] = useState(false);
  const [inRangeId, setInRangeId] = useState<string>();
  const [facts, setFacts] = useState<readonly ProgressFact[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const store = useMemo(() => (source ? storeFor(source) : undefined), [source]);
  const fixRef = useRef<LocationFix | undefined>(undefined);
  /** What the map should face is decided by game-core: the compass while it is alive, else the direction of travel. */
  const compassRef = useRef<CompassSample | undefined>(undefined);
  const movementRef = useRef<number | undefined>(undefined);
  const headingRef = useRef(0);
  const showHeading = useCallback((degrees: number) => {
    headingRef.current = degrees;
    setHeading(degrees);
  }, []);

  const startLocation = useCallback((next: LocationSource) => {
    // iOS only grants the compass from inside a tap, so ask here, in the same click as the position.
    if (next === "gps") void browserHeading.enable().then(setCompassOn);
    else setCompassOn(false);
    compassRef.current = undefined;
    movementRef.current = undefined;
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
      if (f.heading !== undefined) movementRef.current = f.heading;
      else if (last && distanceMeters(last, f) > minMove) movementRef.current = bearingBetween(last, f);
      showHeading(chooseHeading(compassRef.current, movementRef.current, systemClock.now().getTime(), headingRef.current));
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
  }, [source, attempt, showHeading]);

  useEffect(() => {
    if (!compassOn || source !== "gps") return;
    return browserHeading.watch((degrees) => {
      compassRef.current = { degrees, atMs: systemClock.now().getTime() };
      showHeading(degrees);
    });
  }, [compassOn, source, showHeading]);

  // Loads the saved facts when the source is chosen; the progress is derived from them.
  useEffect(() => {
    if (!store) return;
    let cancelled = false;
    setLoaded(false);
    setSaveError(false);
    store
      .loadFacts()
      .then((saved) => !cancelled && setFacts(saved))
      .catch(() => !cancelled && setSaveError(true))
      .finally(() => !cancelled && setLoaded(true));
    void requestPersistence();
    return () => {
      cancelled = true;
    };
  }, [store]);

  const playerId = useMemo(() => (source ? playerIdFor(source) : undefined), [source]);
  // The server refused some facts: they were removed from the store, so load the facts again.
  const reloadFacts = useCallback(() => void store?.loadFacts().then(setFacts), [store]);
  const sync = useSync(store, httpApiClient, playerId, loaded, reloadFacts);
  const requestSync = sync.request;

  const record = useCallback(
    (fact: ProgressFact) => {
      setFacts((f) => [...f, fact]);
      store
        ?.appendFact(fact)
        .then(requestSync)
        .catch(() => setSaveError(true));
    },
    [store, requestSync],
  );

  const reset = useCallback(async () => {
    await store?.clearFacts();
    setFacts([]);
  }, [store]);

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
      return loaded && !!fix && !!poi && !progress.stamped.has(poiId) && isUsableFix(fix) && isInsideGeofence(fix, poi.geofence);
    },
    [loaded, fix, progress],
  );

  const stamp = useCallback((poiId: string) => {
    const poi = luceraPois.find((p) => p.id === poiId);
    const here = fixRef.current;
    if (!poi || !here) return false;
    const visit = visitFact(poi, here, systemClock, browserIds);
    if (!visit || !loaded) return false;
    record(visit);
    return true;
  }, [loaded, record]);

  const answer = useCallback(
    (poiId: string, question: Question, choice: number) => record(answerFact(poiId, question, choice, systemClock, browserIds)),
    [record],
  );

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
      ready: loaded,
      saveError,
      reset,
      sync: { status: sync.status, pending: sync.pending, refused: sync.refused },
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
    [source, loaded, saveError, reset, sync.status, sync.pending, sync.refused, startLocation, locationError, fix, position, uncertain, heading, inRangeId, progress, next, metersTo, canStamp, stamp, answer],
  );
}
