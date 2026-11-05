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
  luceraDemoRoute,
  visitFact,
  watchGeofences,
  luceraPois,
  luceraCentreLoop,
  luceraContentById,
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

const IDLE_SYNC: SyncState = { status: "idle", pending: 0, refused: 0, request: () => undefined };

function mergeFacts(existing: readonly ProgressFact[], incoming: readonly ProgressFact[]): ProgressFact[] {
  const map = new Map<string, ProgressFact>();

  const getKey = (f: ProgressFact): string => {
    if (f.type === "poi:visited") return `visit:${f.poiId}`;
    return `answer:${f.poiId}:${f.questionId}`;
  };

  for (const f of existing) {
    map.set(getKey(f), f);
  }
  for (const f of incoming) {
    const key = getKey(f);
    if (!map.has(key)) {
      map.set(key, f);
    }
  }

  return Array.from(map.values());
}

// 1. Cerca il VERO ID Utente dal sistema Auth
function getRealPlayerId(): string {
  try {
    const raw = localStorage.getItem("sapd_player_info");
    if (raw) {
      const player = JSON.parse(raw);
      return player.id;
    }
  } catch {
    // Ignore error
  }
  return "anonimo-" + Math.random().toString(36).substring(7);
}

// 2. Database isolato per ogni Utente (invece di uno globale)
const stores = new Map<string, LocalStore>();
function storeFor(playerId: string | undefined): LocalStore | undefined {
  if (!playerId) return undefined;

  // Il nome del DB locale ora cambia in base all'utente!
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
  readonly reset: () => Promise<void>;
  readonly sync: Pick<SyncState, "status" | "pending" | "refused">;
  readonly startLocation: (source: LocationSource) => void;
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
  readonly next: { readonly poi: Poi; readonly meters: number } | undefined;
  readonly metersTo: (poiId: string) => number | undefined;
  readonly canStamp: (poiId: string) => boolean;
  readonly stamp: (poiId: string) => boolean;
  readonly answer: (poiId: string, question: Question, choice: number) => void;
}

const WATCH_OPTIONS = { maxAccuracyMeters: DEFAULT_MAX_ACCURACY_METERS, exitMarginMeters: DEFAULT_EXIT_MARGIN_METERS } as const;

const initialSource = (): LocationSource | undefined => (new URLSearchParams(window.location.search).has("demo") ? "demo" : undefined);

export function useGame(devOverridePosition?: Position): GameState {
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

  // Ottieni l'ID utente PRIMA di caricare il database
  const playerId = useMemo(() => (source ? getRealPlayerId() : undefined), [source]);
  // A demo walk has its own database, backup and no sync: it must never mix with real progress or reach the ranking.
  const storageId = playerId ? (source === "demo" ? `${playerId}-demo` : playerId) : undefined;
  const store = useMemo(() => storeFor(storageId), [storageId]);

  const fixRef = useRef<LocationFix | undefined>(undefined);
  const compassRef = useRef<CompassSample | undefined>(undefined);
  const movementRef = useRef<number | undefined>(undefined);
  const headingRef = useRef(0);
  const showHeading = useCallback((degrees: number) => {
    headingRef.current = degrees;
    setHeading(degrees);
  }, []);

  const startLocation = useCallback((next: LocationSource) => {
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

  useEffect(() => {
    if (!devOverridePosition) return;
    const fakeFix = {
      lat: devOverridePosition.lat,
      lon: devOverridePosition.lon,
      accuracyMeters: 3,
    } as LocationFix;

    fixRef.current = fakeFix;
    setFix(fakeFix);

    const activePoi = luceraPois.find((poi) => isInsideGeofence(fakeFix, poi.geofence));
    setInRangeId(activePoi?.id);
  }, [devOverridePosition]);

  useEffect(() => {
    let cancelled = false;
    // Svuota temporaneamente lo stato dei fatti quando cambia il database
    setFacts([]);
    setLoaded(false);
    setSaveError(false);

    // Backup isolato per utente
    const backupKey = `sapd_facts_backup_${storageId || "anonimo"}`;
    let localBackupFacts: ProgressFact[] = [];

    try {
      const emergencyBackup = localStorage.getItem(backupKey);
      if (emergencyBackup) {
        const parsed = JSON.parse(emergencyBackup);
        if (Array.isArray(parsed)) {
          localBackupFacts = parsed;
        }
      }
    } catch (e) {
      console.error("Errore lettura backup offline", e);
    }

    if (localBackupFacts.length > 0) {
      setFacts((prev) => mergeFacts(prev, localBackupFacts));
    }

    if (!store) {
      setLoaded(true);
      return;
    }

    store
      .loadFacts()
      .then((saved) => {
        if (cancelled) return;
        setFacts((prev) => {
          const merged = mergeFacts(prev, saved || []);
          localStorage.setItem(backupKey, JSON.stringify(merged));
          return merged;
        });
      })
      .catch(() => !cancelled && setSaveError(true))
      .finally(() => !cancelled && setLoaded(true));

    void requestPersistence();
    return () => {
      cancelled = true;
    };
  }, [store, storageId]);

  const reloadFacts = useCallback(() => void store?.loadFacts().then((loaded) => setFacts((prev) => mergeFacts(prev, loaded))), [store]);

  const syncStore = store;
  const realSync = useSync(source === "demo" ? undefined : syncStore, httpApiClient, playerId, loaded, reloadFacts);
  // A demo walk is never sent, so it never shows pending actions either.
  const sync = source === "demo" ? IDLE_SYNC : realSync;
  const requestSync = sync.request;

  const record = useCallback(
    (fact: ProgressFact) => {
      const backupKey = `sapd_facts_backup_${storageId || "anonimo"}`;

      setFacts((prevFacts) => {
        const updated = mergeFacts(prevFacts, [fact]);
        try {
          localStorage.setItem(backupKey, JSON.stringify(updated));
        } catch (e) {
          console.error("Errore salvataggio backup offline", e);
        }
        return updated;
      });

      store
        ?.appendFact(fact)
        .then(() => {
          requestSync();
        })
        .catch(() => setSaveError(true));
    },
    [store, requestSync, storageId],
  );

  const reset = useCallback(async () => {
    await store?.clearFacts();
    localStorage.removeItem(`sapd_facts_backup_${storageId || "anonimo"}`);
    setFacts([]);
  }, [store, storageId]);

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
      if (!poi || progress.stamped.has(poiId) || !loaded) return false;
      if (import.meta.env.DEV) return true;
      return !!fix && isUsableFix(fix) && isInsideGeofence(fix, poi.geofence);
    },
    [loaded, fix, progress],
  );

  const stamp = useCallback(
    (poiId: string) => {
      if (progress.stamped.has(poiId)) return false;

      const poi = luceraPois.find((p) => p.id === poiId);
      if (!poi) return false;

      let here = fixRef.current;

      if (import.meta.env.DEV) {
        here = {
          lat: poi.geofence.center.lat,
          lon: poi.geofence.center.lon,
          accuracyMeters: 3,
        } as LocationFix;
        fixRef.current = here;
        setFix(here);
        setInRangeId(poi.id);
      }

      if (!here) return false;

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