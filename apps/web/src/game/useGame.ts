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

/**
 * Unisce due liste di fatti garantendo che nessun timbro o risposta vada mai perso.
 */
function mergeFacts(existing: readonly ProgressFact[], incoming: readonly ProgressFact[]): ProgressFact[] {
  const map = new Map<string, ProgressFact>();

  const getKey = (f: ProgressFact): string => {
    if (f.type === "poi:visited") return `visit:${f.poiId}`;
    const anyF = f as any;
    return `answer:${anyF.poiId}:${anyF.questionId || anyF.atMs}`;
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

const stores = new Map<string, LocalStore>();
function storeFor(_source: LocationSource | undefined): LocalStore {
  const key = "sapd-progress-lucera-unified";
  let store = stores.get(key);
  if (!store) {
    store = dexieLocalStore(key);
    stores.set(key, store);
  }
  return store;
}

function getRealPlayerId(): string {
  try {
    // Legge i dati utente salvati da authClient al momento del login
    const raw = localStorage.getItem("sapd_player_info");
    if (raw) {
      const player = JSON.parse(raw);
      return player.id; // Usa il VERO id dell'account
    }
  } catch {
    // Fallback sicuro se qualcosa va storto
  }
  return "anonimo-" + Math.random().toString(36).substring(7);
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

  const store = useMemo(() => storeFor(source), [source]);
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

  // Supporto per la posizione di sviluppo (tastiera/teletrasporto)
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

  // Caricamento offline additivo (unisce i dati di IndexedDB con il salvataggio locale)
  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    setSaveError(false);

    let localBackupFacts: ProgressFact[] = [];
    try {
      const emergencyBackup = localStorage.getItem("sapd_facts_offline_backup");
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
          localStorage.setItem("sapd_facts_offline_backup", JSON.stringify(merged));
          return merged;
        });
      })
      .catch(() => !cancelled && setSaveError(true))
      .finally(() => !cancelled && setLoaded(true));

    void requestPersistence();
    return () => {
      cancelled = true;
    };
  }, [store]);

  const playerId = useMemo(() => (source ? getRealPlayerId() : undefined), [source]);
  const reloadFacts = useCallback(() => void store?.loadFacts().then((loaded) => setFacts((prev) => mergeFacts(prev, loaded))), [store]);

  // FORZATURA SYNC: Disabilitato il controllo import.meta.env.DEV, ora invia i dati anche in locale!
  const syncStore = store;
  const realSync = useSync(syncStore, httpApiClient, playerId, loaded, reloadFacts);
  const sync = realSync;
  const requestSync = sync.request;

  // Registrazione cumulativa dei fatti (impossibile sovrascrivere o eliminare fatti precedenti)
  const record = useCallback(
    (fact: ProgressFact) => {
      setFacts((prevFacts) => {
        const updated = mergeFacts(prevFacts, [fact]);
        try {
          localStorage.setItem("sapd_facts_offline_backup", JSON.stringify(updated));
        } catch (e) {
          console.error("Errore salvataggio backup offline", e);
        }
        return updated;
      });

      store
        ?.appendFact(fact)
        .then(() => {
          // Invia la richiesta di sincronizzazione ad ogni salvataggio!
          requestSync();
        })
        .catch(() => setSaveError(true));
    },
    [store, requestSync],
  );

  const reset = useCallback(async () => {
    await store?.clearFacts();
    localStorage.removeItem("sapd_facts_offline_backup");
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
      if (!poi || progress.stamped.has(poiId) || !loaded) return false;
      if (import.meta.env.DEV) return true;
      return !!fix && isUsableFix(fix) && isInsideGeofence(fix, poi.geofence);
    },
    [loaded, fix, progress],
  );

  const stamp = useCallback(
    (poiId: string) => {
      // Blocco assoluto: se è già stato timbrato, non fa nulla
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

      let visit = visitFact(poi, here, systemClock, browserIds);

      // Fallback sicuro con id univoco garantito per evitare errori di indicizzazione in Dexie
      if (!visit && import.meta.env.DEV) {
        visit = {
          id: browserIds.next(),
          type: "visit",
          poiId: poi.id,
          deviceId: playerId || browserIds.next(),
          atMs: systemClock.now().getTime(),
        } as any as ProgressFact;
      }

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