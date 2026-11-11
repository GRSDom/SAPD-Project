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
  visitFact,
  watchGeofences,
  luceraPois,
  luceraCentreLoop,
  luceraContentById,
  monthStartUtc,
  placeHere,
  resetProgress,
  quizState,
  scoreSince,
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
  type QuizState,
  type Score,
} from "@sapd/game-core";

import { browserIds } from "../adapters/browserIds";
import { dexieLocalStore, requestPersistence } from "../adapters/dexieStore";
import { browserHeading } from "../adapters/browserHeading";
import { browserLocation } from "../adapters/browserLocation";
import { httpApiClient } from "../adapters/httpApiClient";
import { useSync } from "./useSync";

const systemClock: Clock = { now: () => new Date() };

/** One IndexedDB database per account, so two players sharing a device never mix their facts. */
const stores = new Map<string, LocalStore>();
function storeFor(playerId: string): LocalStore {
  const key = `sapd-progress-${playerId}`;
  let store = stores.get(key);
  if (!store) {
    store = dexieLocalStore(key);
    stores.set(key, store);
  }
  return store;
}

export type LocationSource = "gps" | "demo";

export interface GameState {
  readonly source: LocationSource | undefined;
  readonly ready: boolean;
  readonly saveError: boolean;
  /** Erases the player's progress on the server and on this device; rejects, changing nothing, when offline. */
  readonly reset: () => Promise<void>;
  readonly sync: { readonly status: "idle" | "syncing" | "offline"; readonly pending: number; readonly refused: number };
  readonly startLocation: (source?: LocationSource) => void;
  readonly locationError: LocationErrorReason | undefined;
  readonly accuracyMeters: number | undefined;
  readonly uncertain: boolean;
  readonly pois: readonly Poi[];
  readonly loop: readonly string[];
  readonly content: ReadonlyMap<string, PoiContent>;
  readonly position: Position | undefined;
  readonly heading: number;
  readonly inRange: Poi | undefined;
  readonly progress: Progress;
  /** Points, stamps and right answers since the first game (the profile). */
  readonly total: Score;
  /** Points, stamps and right answers earned this calendar month (UTC), as the ranking counts them. */
  readonly monthly: Score;
  /** This week's quiz of a place for this player: the questions left, or locked until Monday (ADR 0010). */
  readonly quizFor: (poiId: string) => QuizState;
  readonly next: { readonly poi: Poi; readonly meters: number } | undefined;
  readonly metersTo: (poiId: string) => number | undefined;
  readonly canStamp: (poiId: string) => boolean;
  readonly stamp: (poiId: string) => boolean;
  readonly answer: (poiId: string, question: Question, choice: number) => void;
}

const WATCH_OPTIONS = { maxAccuracyMeters: DEFAULT_MAX_ACCURACY_METERS, exitMarginMeters: DEFAULT_EXIT_MARGIN_METERS } as const;

/** The game for the logged-in player `playerId`: the same id the server stores the facts under. */
export function useGame(playerId: string): GameState {
  const [source, setSource] = useState<LocationSource>("gps");
  const [attempt, setAttempt] = useState(0);
  const [fix, setFix] = useState<LocationFix>();
  const [locationError, setLocationError] = useState<LocationErrorReason>();
  const [heading, setHeading] = useState(0);
  const [compassOn, setCompassOn] = useState(false);
  // The places whose circle the player is in (with the watcher's hysteresis); several when circles overlap.
  const [insideIds, setInsideIds] = useState<ReadonlySet<string>>(new Set());
  const [facts, setFacts] = useState<readonly ProgressFact[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    void browserHeading.enable().then(setCompassOn);
  }, []);

  const store = useMemo(() => storeFor(playerId), [playerId]);

  const fixRef = useRef<LocationFix | undefined>(undefined);
  const compassRef = useRef<CompassSample | undefined>(undefined);
  const movementRef = useRef<number | undefined>(undefined);
  const headingRef = useRef(0);
  const showHeading = useCallback((degrees: number) => {
    headingRef.current = degrees;
    setHeading(degrees);
  }, []);

  const startLocation = useCallback((next: LocationSource = "gps") => {
    void browserHeading.enable().then(setCompassOn);
    compassRef.current = undefined;
    movementRef.current = undefined;
    setFix(undefined);
    fixRef.current = undefined;
    setLocationError(undefined);
    setInsideIds(new Set());
    setSource(next);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!source) return;
    // Di default usa esclusivamente la posizione GPS reale.
    // In sviluppo, per riattivare il percorso demo simulato:
    // const base: LocationProvider = source === "demo" ? simulatedLocation(luceraDemoRoute(10), 500) : browserLocation;
    const base: LocationProvider = browserLocation;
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

    const minMove = 4;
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
        setInsideIds((ids) => {
          const next = new Set(ids);
          if (e.type === "poi:entered") next.add(e.poi.id);
          else next.delete(e.poi.id);
          return next;
        });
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

  useEffect(() => {
    let cancelled = false;
    setFacts([]);
    setLoaded(false);
    setSaveError(false);
    // Earlier builds kept a second copy of the facts in localStorage; IndexedDB is the only store now (ADR 0005).
    try {
      localStorage.removeItem(`sapd_facts_backup_${playerId}`);
    } catch {
      // storage blocked: nothing to clean
    }

    store
      .loadFacts()
      .then((saved) => !cancelled && setFacts(saved))
      .catch(() => !cancelled && setSaveError(true))
      .finally(() => !cancelled && setLoaded(true));

    void requestPersistence();
    return () => {
      cancelled = true;
    };
  }, [store, playerId]);

  // The server refused some facts, or the restore changed the confirmed ones: the store is the truth, load it again.
  const reloadFacts = useCallback(() => void store.loadFacts().then(setFacts), [store]);

  const sync = useSync(store, httpApiClient, playerId, loaded, reloadFacts, reloadFacts);
  const requestSync = sync.request;

  const record = useCallback(
    (fact: ProgressFact) => {
      setFacts((f) => (f.some((x) => x.id === fact.id) ? f : [...f, fact]));
      store
        .appendFact(fact)
        .then(requestSync)
        .catch(() => setSaveError(true));
    },
    [store, requestSync],
  );

  const reset = useCallback(async () => {
    await resetProgress(store, httpApiClient, playerId);
    setFacts([]);
  }, [store, playerId]);

  const progress = useMemo(() => deriveProgress(facts, luceraContentById), [facts]);
  // The ranking is monthly (ADR 0010): the same rule the server uses, on this device's facts.
  const total = useMemo(() => scoreSince(facts, luceraContentById), [facts]);
  const monthly = useMemo(() => scoreSince(facts, luceraContentById, monthStartUtc(systemClock.now())), [facts]);
  const quizFor = useCallback((poiId: string) => quizState(playerId, facts, luceraContentById.get(poiId), systemClock.now()), [playerId, facts]);
  const position = useMemo<Position | undefined>(() => (fix ? { lat: fix.lat, lon: fix.lon } : undefined), [fix]);
  // Overlapping circles: the place not stamped yet, then the nearest (game-core, ADR 0003).
  const inRange = useMemo(
    () =>
      placeHere(
        luceraPois.filter((p) => insideIds.has(p.id)),
        position,
        progress.stamped,
      ),
    [insideIds, position, progress.stamped],
  );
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
      if (!poi || progress.stamped.has(poiId) || !loaded) return false;
      return !!fix && isUsableFix(fix) && isInsideGeofence(fix, poi.geofence);
    },
    [loaded, fix, progress],
  );

  const stamp = useCallback(
    (poiId: string) => {
      if (progress.stamped.has(poiId)) return false;

      const poi = luceraPois.find((p) => p.id === poiId);
      if (!poi) return false;

      const here = fixRef.current;
      if (!here || !isUsableFix(here) || !isInsideGeofence(here, poi.geofence)) return false;

      const visit = visitFact(poi, here, systemClock, browserIds);

      if (!visit || !loaded) return false;
      record(visit);
      return true;
    },
    [loaded, progress.stamped, playerId, record],
  );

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
      inRange,
      progress,
      total,
      monthly,
      quizFor,
      next,
      metersTo,
      canStamp,
      stamp,
      answer,
    }),
    [
      source,
      loaded,
      saveError,
      reset,
      sync.status,
      sync.pending,
      sync.refused,
      startLocation,
      locationError,
      fix,
      position,
      uncertain,
      heading,
      inRange,
      progress,
      total,
      monthly,
      quizFor,
      next,
      metersTo,
      canStamp,
      stamp,
      answer,
    ],
  );
}
