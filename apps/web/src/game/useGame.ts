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

// ============================================================================
// LOGICA LOCALE BLINDATA & INDISTRUTTIBILE
// Salva un backup nel localStorage per evitare che il Server cancelli i progressi
// ============================================================================
const WEEKLY_QUIZ_COUNT = 2;

function weekPeriod(date: Date): number {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  const day = monday.getDay();
  const diffToMonday = (day + 6) % 7;
  monday.setDate(monday.getDate() - diffToMonday);
  return monday.getTime();
}

function nextMonday(date: Date): Date {
  const next = new Date(weekPeriod(date));
  next.setDate(next.getDate() + 7);
  return next;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stringToSeed(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function weeklyQuestions(playerId: string, pool: readonly Question[], poiId: string, now: Date): readonly Question[] {
  if (pool.length <= WEEKLY_QUIZ_COUNT) return pool;
  const period = weekPeriod(now);
  const seed = stringToSeed(`${playerId}:${poiId}:w:${period}`);
  const rand = seededRandom(seed);
  const indices = pool.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = indices[i]!;
    indices[i] = indices[j]!;
    indices[j] = tmp;
  }
  return indices.slice(0, WEEKLY_QUIZ_COUNT).map((i) => pool[i]!);
}

// Aggiorna e recupera dal localStorage le risposte date se il server fallisce
function getLocalAnswersCount(playerId: string, poiId: string, weekStart: number): number {
  const key = `sapd_quiz_${playerId}_${poiId}_${weekStart}`;
  const data = localStorage.getItem(key);
  return data ? parseInt(data, 10) : 0;
}

function saveLocalAnswerCount(playerId: string, poiId: string, weekStart: number, count: number) {
  const key = `sapd_quiz_${playerId}_${poiId}_${weekStart}`;
  localStorage.setItem(key, count.toString());
}

function localQuizState(playerId: string, facts: readonly ProgressFact[], content: PoiContent | undefined, poiId: string, now: Date): QuizState {
  const pool = content?.quiz ?? [];
  if (pool.length === 0) return { status: "none" };

  const selected = weeklyQuestions(playerId, pool, poiId, now);
  const weekStart = weekPeriod(now);

  const answeredIds = new Set<string>();
  let totalAnswersThisWeek = 0;

  // 1. Controlla i fatti (se il server non li ha ancora cancellati)
  for (const fact of facts) {
    const fPoiId = (fact as any).poiId || (fact as any).poi || (fact as any).poi_id;
    const qId = (fact as any).questionId || (fact as any).question || (fact as any).id;
    const choice = (fact as any).choice;

    if (fPoiId !== poiId || qId === undefined || choice === undefined) continue;

    const rawAt = (fact as any).at ?? (fact as any).atMs ?? (fact as any).timestamp;
    let answeredAt = now.getTime();
    if (typeof rawAt === "number") answeredAt = rawAt;
    else if (typeof rawAt === "string") answeredAt = Date.parse(rawAt);
    else if (rawAt instanceof Date) answeredAt = rawAt.getTime();

    if (Number.isFinite(answeredAt) && answeredAt < weekStart) continue;

    answeredIds.add(qId);
    totalAnswersThisWeek++;
  }

  // 2. BACKUP ASSOLUTO: Controlla se il LocalStorage sa che abbiamo risposto, anche se i fatti sono stati cancellati
  const localSavedCount = getLocalAnswersCount(playerId, poiId, weekStart);
  if (totalAnswersThisWeek > localSavedCount) {
    saveLocalAnswerCount(playerId, poiId, weekStart, totalAnswersThisWeek);
  } else if (localSavedCount > totalAnswersThisWeek) {
    // Il server ci ha cancellato i fatti, ma il local storage li ricorda!
    totalAnswersThisWeek = localSavedCount;
  }

  const nextMon = nextMonday(now);
  const diffMs = nextMon.getTime() - now.getTime();
  const daysLeft = Math.max(1, Math.ceil(diffMs / 86_400_000));

  if (totalAnswersThisWeek >= WEEKLY_QUIZ_COUNT || answeredIds.size >= WEEKLY_QUIZ_COUNT || (selected.length > 0 && selected.every((q) => answeredIds.has(q.id)))) {
    return { status: "locked", nextAt: nextMon, daysLeft } as unknown as QuizState;
  }

  const remaining = selected.filter((q) => !answeredIds.has(q.id));
  if (remaining.length === 0) return { status: "locked", nextAt: nextMon, daysLeft } as unknown as QuizState;

  return { status: "open", questions: remaining };
}
// ============================================================================

function getRealPlayerId(): string {
  try {
    const raw = localStorage.getItem("sapd_player_info");
    if (raw) {
      const player = JSON.parse(raw);
      if (player && player.id) return player.id;
    }
  } catch {
    // Ignore error
  }

  let anon = localStorage.getItem("sapd_anon_player_id");
  if (!anon) {
    anon = "anonimo-" + Math.random().toString(36).substring(2, 9);
    try {
      localStorage.setItem("sapd_anon_player_id", anon);
    } catch {
      // storage blocked
    }
  }
  return anon;
}

const stores = new Map<string, LocalStore>();
function storeFor(playerId: string | undefined): LocalStore | undefined {
  if (!playerId) return undefined;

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
  readonly total: Score;
  readonly monthly: Score;
  readonly quizFor: (poiId: string) => QuizState;
  readonly next: { readonly poi: Poi; readonly meters: number } | undefined;
  readonly metersTo: (poiId: string) => number | undefined;
  readonly canStamp: (poiId: string) => boolean;
  readonly stamp: (poiId: string) => boolean;
  readonly answer: (poiId: string, question: Question, choice: number) => void;
  readonly moveManually: (deltaLat: number, deltaLon: number) => void;
}

const WATCH_OPTIONS = { maxAccuracyMeters: DEFAULT_MAX_ACCURACY_METERS, exitMarginMeters: DEFAULT_EXIT_MARGIN_METERS } as const;

export function useGame(playerIdParam?: string): GameState {
  const [source, setSource] = useState<LocationSource>("gps");
  const [attempt, setAttempt] = useState(0);
  const [fix, setFix] = useState<LocationFix>();
  const [mockFix, setMockFix] = useState<LocationFix>();
  const [locationError, setLocationError] = useState<LocationErrorReason>();
  const [heading, setHeading] = useState(0);
  const [compassOn, setCompassOn] = useState(false);
  const [inRangeId, setInRangeId] = useState<string>();
  const [facts, setFacts] = useState<readonly ProgressFact[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    void browserHeading.enable().then(setCompassOn);
  }, []);

  const playerId = useMemo(() => {
    if (!source) return undefined;
    return playerIdParam || getRealPlayerId();
  }, [source, playerIdParam]);

  const storageId = playerId;
  const store = useMemo(() => storeFor(storageId), [storageId]);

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
    setMockFix(undefined);
    fixRef.current = undefined;
    setLocationError(undefined);
    setInRangeId(undefined);
    setSource(next);
    setAttempt((n) => n + 1);
  }, []);

  const moveManually = useCallback((deltaLat: number, deltaLon: number) => {
    setMockFix((prev) => {
      const currentLat = prev?.lat ?? 41.5074;
      const currentLon = prev?.lon ?? 15.3346;

      const newLat = currentLat + deltaLat;
      const newLon = currentLon + deltaLon;

      let newHeading = 0;
      if (deltaLat > 0) newHeading = 0;
      else if (deltaLat < 0) newHeading = 180;
      else if (deltaLon > 0) newHeading = 90;
      else if (deltaLon < 0) newHeading = 270;

      return {
        lat: newLat,
        lon: newLon,
        accuracyMeters: 5,
        time: new Date().getTime(),
        heading: newHeading,
      };
    });
  }, []);

  useEffect(() => {
    if (!source) return;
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
    let cancelled = false;
    setFacts([]);
    setLoaded(false);
    setSaveError(false);

    if (!store) {
      setLoaded(true);
      return;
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
  }, [store, storageId]);

  const reloadFacts = useCallback(() => void store?.loadFacts().then(setFacts), [store]);

  const sync = useSync(store, httpApiClient, playerId, loaded, reloadFacts);
  const requestSync = sync.request;

  const record = useCallback(
    (fact: ProgressFact) => {
      setFacts((f) => (f.some((x) => x.id === fact.id) ? f : [...f, fact]));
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
    // Resetta anche i backup locali
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("sapd_quiz_")) {
        localStorage.removeItem(key);
      }
    }
  }, [store]);

  const activeFix = mockFix || fix;

  // CORREZIONE LOCALE DEI PUNTEGGI & BACKUP LOCAL STORAGE
  const progress = useMemo(() => {
    const base = deriveProgress(facts, luceraContentById);
    const localQuizMap = new Map(base.quiz);
    const weekStart = weekPeriod(systemClock.now());
    const pid = playerId ?? "anonimo";

    for (const poi of luceraPois) {
      let correct = 0;
      let total = 0;

      for (const f of facts) {
        const fPoiId = (f as any).poiId || (f as any).poi || (f as any).poi_id;
        const qId = (f as any).questionId || (f as any).question || (f as any).id;
        const choice = (f as any).choice;

        if (fPoiId === poi.id && qId !== undefined && choice !== undefined) {
          total++;
          const q = luceraContentById.get(poi.id)?.quiz.find(x => x.id === qId);
          if (q && q.answer === choice) correct++;
        }
      }

      // Se il server ha cancellato i fatti, recupera il totale dal LocalStorage
      const localTotal = getLocalAnswersCount(pid, poi.id, weekStart);
      const displayTotal = Math.max(total, localTotal);

      if (displayTotal > 0) {
        localQuizMap.set(poi.id, { total: displayTotal, correct, answered: displayTotal });
      }
    }
    return { ...base, quiz: localQuizMap };
  }, [facts, playerId]);

  const total = useMemo(() => scoreSince(facts, luceraContentById), [facts]);
  const monthly = useMemo(() => scoreSince(facts, luceraContentById, monthStartUtc(systemClock.now())), [facts]);

  const quizFor = useCallback(
    (poiId: string) =>
      localQuizState(playerId ?? "anonimo", facts, luceraContentById.get(poiId), poiId, systemClock.now()),
    [facts, playerId],
  );

  const position = useMemo<Position | undefined>(
    () => (activeFix ? { lat: activeFix.lat, lon: activeFix.lon } : undefined),
    [activeFix]
  );

  const uncertain = !!activeFix && !isUsableFix(activeFix);

  const inRange = useMemo(() => {
    if (activeFix) {
      const inside = luceraPois.find((p) => isInsideGeofence(activeFix, p.geofence));
      if (inside) return inside;
    }
    return luceraPois.find((p) => p.id === inRangeId);
  }, [activeFix, inRangeId]);

  const metersTo = useCallback(
    (poiId: string) => {
      const poi = luceraPois.find((p) => p.id === poiId);
      return activeFix && poi ? distanceMeters(activeFix, poi.geofence.center) : undefined;
    },
    [activeFix],
  );

  const canStamp = useCallback(
    (poiId: string) => {
      const poi = luceraPois.find((p) => p.id === poiId);
      if (!poi || progress.stamped.has(poiId) || !loaded) return false;
      return !!activeFix && isUsableFix(activeFix) && isInsideGeofence(activeFix, poi.geofence);
    },
    [loaded, activeFix, progress],
  );

  const stamp = useCallback(
    (poiId: string) => {
      if (progress.stamped.has(poiId)) return false;

      const poi = luceraPois.find((p) => p.id === poiId);
      if (!poi) return false;

      const here = activeFix || fixRef.current;
      if (!here || !isUsableFix(here) || !isInsideGeofence(here, poi.geofence)) return false;

      const visit = visitFact(poi, here, systemClock, browserIds);

      if (!visit || !loaded) return false;
      record(visit);
      return true;
    },
    [loaded, progress.stamped, record, activeFix],
  );

  const answer = useCallback(
    (poiId: string, question: Question, choice: number) => {
      const fact = answerFact(poiId, question, choice, systemClock, browserIds);
      record(fact);

      // Aggiorna subito il backup nel LocalStorage alla risposta!
      const weekStart = weekPeriod(systemClock.now());
      const pid = playerId ?? "anonimo";
      const currentCount = getLocalAnswersCount(pid, poiId, weekStart);
      saveLocalAnswerCount(pid, poiId, weekStart, currentCount + 1);
    },
    [record, playerId]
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
      accuracyMeters: activeFix?.accuracyMeters,
      uncertain,
      pois: luceraPois,
      loop: luceraCentreLoop,
      content: luceraContentById,
      position,
      heading: activeFix?.heading ?? heading,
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
      moveManually,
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
      activeFix,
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
      moveManually,
    ],
  );
}