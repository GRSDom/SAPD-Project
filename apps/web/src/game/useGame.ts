import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  answerFact,
  canTakeQuizHere,
  chooseHeading,
  movementBearing,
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
  periodScore,
  periodStart,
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
import { progressStoreName } from "./storeName";

const systemClock: Clock = { now: () => new Date() };

const stores = new Map<string, LocalStore>();
function storeFor(playerId: string): LocalStore {
  const key = progressStoreName(playerId);
  let store = stores.get(key);
  if (!store) {
    store = dexieLocalStore(key);
    stores.set(key, store);
  }
  return store;
}

export interface GameState {
  /** Whether the position is being watched: it starts only when the player agrees (or already did). */
  readonly locating: boolean;
  readonly ready: boolean;
  readonly saveError: boolean;
  /** Erases the player's progress on the server and on this device; rejects, changing nothing, when offline. */
  readonly reset: () => Promise<void>;
  readonly sync: {
    readonly status: "idle" | "syncing" | "offline";
    readonly pending: number;
    /** Facts the server refused since the player last dismissed the notice. */
    readonly refused: number;
    readonly dismissRefused: () => void;
  };
  /** Whether the stamp of a place is still waiting to be sent (saved here, not yet confirmed by the server). */
  readonly stampPending: (poiId: string) => boolean;
  /** Starts watching the position, or tries again after an error. */
  readonly startLocation: () => void;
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
  /** Points, stamps and right answers of this week (from Monday, 00:00 UTC), as the weekly ranking counts them. */
  readonly weekly: Score;
  /** This week's quiz of a place for this player: the questions left, or locked until Monday (ADR 0010). */
  readonly quizFor: (poiId: string) => QuizState;
  readonly canQuiz: (poiId: string) => boolean;
  readonly next: { readonly poi: Poi; readonly meters: number } | undefined;
  readonly metersTo: (poiId: string) => number | undefined;
  readonly canStamp: (poiId: string) => boolean;
  /** The compass gives the direction the player faces; off, the map turns with the direction of travel. */
  readonly compassOn: boolean;
  /** Asks for the compass again (on an iPhone it works only from a tap); resolves whether it is on. */
  readonly enableCompass: () => Promise<boolean>;
  /** The GPS lost the signal after the last fix: the map still shows it, but it does not stamp. */
  readonly signalLost: boolean;
  readonly stamp: (poiId: string) => boolean;
  readonly answer: (poiId: string, question: Question, choice: number) => void;
}

const WATCH_OPTIONS = { maxAccuracyMeters: DEFAULT_MAX_ACCURACY_METERS, exitMarginMeters: DEFAULT_EXIT_MARGIN_METERS } as const;

/** The game for the logged-in player `playerId`: the same id the server stores the facts under. */
export function useGame(playerId: string): GameState {
  const [locating, setLocating] = useState(false);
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

  // The compass is switched on, never off: on an iPhone the permission can be asked only from a tap,
  // so the attempt on mount fails there while a later one from a tap succeeds, and whichever answered
  // last used to decide.
  const enableCompass = useCallback(
    () =>
      browserHeading.enable().then((ok) => {
        if (ok) setCompassOn(true);
        return ok;
      }),
    [],
  );

  useEffect(() => {
    void enableCompass();
  }, [enableCompass]);

  const store = useMemo(() => storeFor(playerId), [playerId]);

  const fixRef = useRef<LocationFix | undefined>(undefined);
  // The GPS reported a timeout or no signal after the last fix: that fix may be far from where the
  // player is now, so it does not stamp until the next one arrives (it still shows on the map).
  const signalLostRef = useRef(false);
  const compassRef = useRef<CompassSample | undefined>(undefined);
  const movementRef = useRef<number | undefined>(undefined);
  const headingRef = useRef(0);
  const showHeading = useCallback((degrees: number) => {
    headingRef.current = degrees;
    setHeading(degrees);
  }, []);

  // Development only (npm run dev): move the player across Lucera with the arrow keys, Shift for longer
  // steps, to try places without walking. The production build has no such code: Vite replaces
  // import.meta.env.DEV with false and the minifier drops the branch, so the game there uses the real
  // GPS only (PR #50). DevTools > Sensors still works as well (docs/development.md).
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const BASE_STEP_LAT = 0.00012; // ~13 metres
    const BASE_STEP_LON = 0.00015; // ~13 metres at Lucera latitude

    const onKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when user is typing in form inputs or taking a quiz
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
        return;
      }
      if (document.querySelector(".quiz")) return;

      let dLat = 0;
      let dLon = 0;
      let newHeading: number | undefined;

      switch (e.key) {
        case "ArrowUp":
          dLat = BASE_STEP_LAT;
          newHeading = 0;
          break;
        case "ArrowDown":
          dLat = -BASE_STEP_LAT;
          newHeading = 180;
          break;
        case "ArrowLeft":
          dLon = -BASE_STEP_LON;
          newHeading = 270;
          break;
        case "ArrowRight":
          dLon = BASE_STEP_LON;
          newHeading = 90;
          break;
        default:
          return;
      }

      e.preventDefault();

      // Faster sprint with Shift key (5x step)
      const multiplier = e.shiftKey ? 5 : 1;
      dLat *= multiplier;
      dLon *= multiplier;

      // Start at Piazza Duomo (Lucera centre) if no fix is available yet
      const current = fixRef.current ?? {
        lat: luceraPois[0]?.geofence.center.lat ?? 41.5079,
        lon: luceraPois[0]?.geofence.center.lon ?? 15.3346,
      };

      const newFix: LocationFix = {
        lat: current.lat + dLat,
        lon: current.lon + dLon,
        accuracyMeters: 5,
        heading: newHeading,
      };

      signalLostRef.current = false;
      setLocationError(undefined);
      fixRef.current = newFix;
      setFix(newFix);

      if (newHeading !== undefined) {
        showHeading(newHeading);
      }

      const nextInside = new Set(luceraPois.filter((p) => isInsideGeofence(newFix, p.geofence)).map((p) => p.id));
      setInsideIds(nextInside);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showHeading]);
  const startLocation = useCallback(() => {
    void enableCompass();
    compassRef.current = undefined;
    movementRef.current = undefined;
    setFix(undefined);
    fixRef.current = undefined;
    setLocationError(undefined);
    setInsideIds(new Set());
    setLocating(true);
    setAttempt((n) => n + 1);
  }, [enableCompass]);

  useEffect(() => {
    if (!locating) return;
    const base: LocationProvider = browserLocation;
    const fixListeners = new Set<(f: LocationFix) => void>();
    const stopBase = base.watch(
      (f) => {
        signalLostRef.current = false;
        fixListeners.forEach((l) => l(f));
      },
      (reason) => {
        signalLostRef.current = true;
        setLocationError(reason);
      },
    );
    const shared: LocationProvider = {
      watch(onFix) {
        fixListeners.add(onFix);
        return () => fixListeners.delete(onFix);
      },
    };

    // The last fix a direction of travel was measured from: it moves on only with a real move, so
    // the drift of a phone standing still never turns the map (movementBearing, game-core).
    let last: LocationFix | undefined;
    const stopView = shared.watch((f) => {
      setLocationError(undefined);
      const walked = last ? movementBearing(last, f) : undefined;
      if (f.heading !== undefined) movementRef.current = f.heading;
      else if (walked !== undefined) movementRef.current = walked;
      showHeading(chooseHeading(compassRef.current, movementRef.current, systemClock.now().getTime(), headingRef.current));
      if (!last || f.heading !== undefined || walked !== undefined) last = f;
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
  }, [locating, attempt, showHeading]);

  useEffect(() => {
    if (!compassOn || !locating) return;
    return browserHeading.watch((degrees) => {
      compassRef.current = { degrees, atMs: systemClock.now().getTime() };
      showHeading(degrees);
    });
  }, [compassOn, locating, showHeading]);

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
  const reloadFacts = useCallback(
    () =>
      void store
        .loadFacts()
        .then(setFacts)
        .catch(() => setSaveError(true)),
    [store],
  );

  const sync = useSync(store, httpApiClient, playerId, loaded, reloadFacts, reloadFacts);
  const requestSync = sync.request;

  // Other tabs of this player, on the same device: told when this one changes the progress, so they
  // load it again instead of showing (and answering from) an old copy until the next restore.
  // The channel lives with the effect that opens it (in development React runs effects twice).
  const otherTabs = useRef<BroadcastChannel | undefined>(undefined);
  useEffect(() => {
    if (typeof BroadcastChannel !== "function") return;
    const channel = new BroadcastChannel(`sapd-progress-${playerId}`);
    channel.onmessage = () => reloadFacts();
    otherTabs.current = channel;
    return () => {
      otherTabs.current = undefined;
      channel.close();
    };
  }, [playerId, reloadFacts]);
  // A tab coming back to the front loads the progress too: the other tab may have played meanwhile.
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && reloadFacts();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reloadFacts]);
  const tellOtherTabs = useCallback(() => otherTabs.current?.postMessage("changed"), []);

  const record = useCallback(
    (fact: ProgressFact) => {
      setFacts((f) => (f.some((x) => x.id === fact.id) ? f : [...f, fact]));
      store
        .appendFact(fact)
        .then(() => {
          tellOtherTabs();
          requestSync();
        })
        .catch(() => setSaveError(true));
    },
    [store, requestSync, tellOtherTabs],
  );

  const syncExclusive = sync.exclusive;
  const syncWake = sync.wake;
  const reset = useCallback(async () => {
    // Not while a sync round runs: a restore read before the reset would write the facts back.
    await syncExclusive(() => resetProgress(store, httpApiClient, playerId));
    setFacts([]);
    tellOtherTabs();
    syncWake();
  }, [store, playerId, syncExclusive, syncWake, tellOtherTabs]);

  const progress = useMemo(() => deriveProgress(facts, luceraContentById), [facts]);
  // A place is confirmed once one of its visit facts has left the outbox (ADR 0005).
  const pendingIds = sync.pendingIds;
  const stampPending = useCallback(
    (poiId: string) => {
      const visits = facts.filter((f) => f.type === "poi:visited" && f.poiId === poiId);
      return visits.length > 0 && visits.every((f) => pendingIds.has(f.id));
    },
    [facts, pendingIds],
  );
  // The two rankings (ADR 0010): the same rules the server uses, on this device's facts.
  const total = useMemo(() => scoreSince(facts, luceraContentById), [facts]);
  // Keyed on the week too: an app left open across Monday would show last week's points next to the
  // server's new ranking until the next stamp. The component re-renders often (every GPS fix).
  const weekStart = periodStart("weekly", systemClock.now().getTime());
  const weekly = useMemo(() => periodScore("weekly", facts, luceraContentById, weekStart), [facts, weekStart]);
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
  // A fix is there but the GPS has since lost the signal (the error is cleared by the next fix).
  const signalLost = !!fix && (locationError === "timeout" || locationError === "unavailable");
  const uncertain = !!fix && (!isUsableFix(fix) || signalLost);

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
      if (!poi || progress.stamped.has(poiId) || !loaded || signalLost) return false;
      return !!fix && isUsableFix(fix) && isInsideGeofence(fix, poi.geofence);
    },
    [loaded, fix, progress, signalLost],
  );
  // The quiz of a place is taken on site, like the stamp: the rule is game-core's (ADR 0010, amended).
  const canQuiz = useCallback(
    (poiId: string) => {
      const poi = luceraPois.find((p) => p.id === poiId);
      if (!poi || !loaded || signalLost) return false;
      return canTakeQuizHere(poi, fix, progress.stamped.has(poiId), quizFor(poiId));
    },
    [loaded, fix, progress, signalLost, quizFor],
  );

  const stamp = useCallback(
    (poiId: string) => {
      if (progress.stamped.has(poiId)) return false;

      const poi = luceraPois.find((p) => p.id === poiId);
      if (!poi) return false;

      const here = fixRef.current;
      if (!here || signalLostRef.current || !isUsableFix(here) || !isInsideGeofence(here, poi.geofence)) return false;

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
      locating,
      ready: loaded,
      saveError,
      reset,
      sync: { status: sync.status, pending: sync.pending, refused: sync.refused, dismissRefused: sync.dismissRefused },
      stampPending,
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
      weekly,
      quizFor,
      canQuiz,
      next,
      metersTo,
      canStamp,
      compassOn,
      enableCompass,
      signalLost,
      stamp,
      answer,
    }),
    [
      locating,
      loaded,
      saveError,
      reset,
      sync.status,
      sync.pending,
      sync.refused,
      sync.dismissRefused,
      stampPending,
      startLocation,
      locationError,
      fix,
      position,
      uncertain,
      heading,
      inRange,
      progress,
      total,
      weekly,
      quizFor,
      canQuiz,
      next,
      metersTo,
      canStamp,
      compassOn,
      enableCompass,
      signalLost,
      stamp,
      answer,
    ],
  );
}
