import type { PoiContent, Question } from "./content.js";
import type { ProgressFact } from "./progress.js";

export const QUIZ_ATTEMPT_MINUTES = 60;
export const QUIZ_COOLDOWN_DAYS = 7;
export const WEEKLY_QUIZ_COUNT = 2;

const COOLDOWN_MS = QUIZ_COOLDOWN_DAYS * 86_400_000;

/**
 * Restituisce il timestamp di inizio della settimana corrente (Lunedì 00:00:00 locale).
 */
export function weekPeriod(date: Date): number {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  const day = monday.getDay(); // Domenica = 0, Lunedì = 1
  const diffToMonday = (day + 6) % 7;
  monday.setDate(monday.getDate() - diffToMonday);
  return monday.getTime();
}

/**
 * Calcola la data e l'ora del prossimo Lunedì 00:00:00.
 */
export function nextMonday(date: Date): Date {
  const currentMondayMs = weekPeriod(date);
  const next = new Date(currentMondayMs);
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

/**
 * Seleziona 2 domande casuali uniche per Utente + Monumento + Settimana corrente.
 */
export function weeklyQuestions(
  playerId: string,
  pool: readonly Question[],
  poiId: string,
  now: Date,
  count = WEEKLY_QUIZ_COUNT
): readonly Question[] {
  if (pool.length <= count) return pool;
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
  return indices.slice(0, count).map((i) => pool[i]!);
}

export interface AnswerTime {
  readonly questionId: string;
  readonly atMs: number;
}

export interface QuizAttempt {
  readonly startMs: number;
  readonly questionIds: ReadonlySet<string>;
}

/**
 * Raggruppa i tentativi per settimana di calendario (Lunedì-Domenica)
 */
export function quizAttempts(answers: readonly AnswerTime[]): QuizAttempt[] {
  const attempts: { startMs: number; questionIds: Set<string> }[] = [];
  for (const a of [...answers].sort((x, y) => x.atMs - y.atMs)) {
    const period = weekPeriod(new Date(a.atMs));
    let found = attempts.find(att => att.startMs === period);
    if (!found) {
      found = { startMs: period, questionIds: new Set() };
      attempts.push(found);
    }
    found.questionIds.add(a.questionId);
  }
  return attempts;
}

/**
 * Validazione Server-Side: Questa funzione autorizza i salvataggi.
 * Ora accetta i punteggi basandosi sulla regola "2 domande a settimana azzerate il Lunedì".
 */
export function canAnswer(accepted: readonly AnswerTime[], atMs: number, questionId: string): boolean {
  const currentWeekStart = weekPeriod(new Date(atMs));
  const currentWeekEnd = currentWeekStart + COOLDOWN_MS; // Lunedì successivo

  let answersInCurrentWeek = 0;

  for (const a of accepted) {
    // Conta solo le risposte date nella settimana in corso
    if (a.atMs >= currentWeekStart && a.atMs < currentWeekEnd) {
      if (a.questionId === questionId) return false; // Evita risposte doppie alla stessa domanda
      answersInCurrentWeek++;
    }
  }

  // Il server accetta la risposta solo se non si è superato il limite di 2 per questa settimana
  return answersInCurrentWeek < WEEKLY_QUIZ_COUNT;
}

export type QuizState =
  | { readonly status: "open"; readonly questions: readonly Question[] }
  | { readonly status: "locked"; readonly nextAt: Date; readonly daysLeft: number }
  | { readonly status: "none" };

export function quizState(
  playerId: string,
  facts: readonly ProgressFact[],
  content: PoiContent | undefined,
  poiId: string,
  now: Date
): QuizState {
  const pool = content?.quiz ?? [];
  if (pool.length === 0) return { status: "none" };

  const selected = weeklyQuestions(playerId, pool, poiId, now);
  const weekStart = weekPeriod(now);

  const answeredIds = new Set<string>();
  let totalAnswersThisWeek = 0;

  for (const fact of facts) {
    const fType = String((fact as any).type || "");
    if (!fType.includes("quiz") && fType !== "answer") continue;

    const fPoiId = (fact as any).poiId || (fact as any).poi || (fact as any).poi_id;
    if (fPoiId !== poiId) continue;

    const rawAt = (fact as any).at ?? (fact as any).atMs ?? (fact as any).timestamp;
    let answeredAt: number;
    if (typeof rawAt === "number") {
      answeredAt = rawAt;
    } else if (typeof rawAt === "string") {
      answeredAt = Date.parse(rawAt);
    } else if (rawAt instanceof Date) {
      answeredAt = rawAt.getTime();
    } else {
      answeredAt = now.getTime();
    }

    // Scarta le risposte date nelle settimane passate
    if (Number.isFinite(answeredAt) && answeredAt < weekStart) continue;

    const qId = (fact as any).questionId || (fact as any).question || (fact as any).id;
    if (qId) {
      answeredIds.add(qId);
    }
    totalAnswersThisWeek++;
  }

  const nextMon = nextMonday(now);
  const diffMs = nextMon.getTime() - now.getTime();
  const daysLeft = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

  // Blocco automatico appena si raggiungono le 2 risposte
  if (
    totalAnswersThisWeek >= WEEKLY_QUIZ_COUNT ||
    answeredIds.size >= WEEKLY_QUIZ_COUNT ||
    (selected.length > 0 && selected.every((q) => answeredIds.has(q.id)))
  ) {
    return { status: "locked", nextAt: nextMon, daysLeft };
  }

  const remaining = selected.filter((q) => !answeredIds.has(q.id));

  if (remaining.length === 0) {
    return { status: "locked", nextAt: nextMon, daysLeft };
  }

  return { status: "open", questions: remaining };
}