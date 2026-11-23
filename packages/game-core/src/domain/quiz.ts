import type { PoiContent, Question } from "./content.js";
import { isInsideGeofence } from "./geo.js";
import { isUsableFix } from "./location.js";
import type { Poi } from "./poi.js";
import type { ProgressFact } from "./progress.js";
import type { LocationFix } from "../ports/index.js";

/**
 * Weekly quiz (ADR 0010, amended). Every week each player gets QUIZ_QUESTIONS_PER_WEEK questions
 * per place, drawn from the place's pool with a seed made of the player, the place and the week,
 * and can answer each of them once. The week starts on Monday at 00:00 UTC, like the month of the
 * ranking, so the device and the server always agree on which week an answer belongs to. The
 * same functions decide on the device (what to show) and on the server (what to accept).
 */
export const QUIZ_QUESTIONS_PER_WEEK = 2;

const DAY_MS = 86_400_000;
export const WEEK_MS = 7 * DAY_MS;

/** Start of the quiz week holding `atMs`: Monday 00:00 UTC. */
export function quizWeekStart(atMs: number): number {
  const day = Math.floor(atMs / DAY_MS);
  // Day 0 (1 January 1970) was a Thursday, so Mondays are the days where (day + 3) % 7 is 0.
  const sinceMonday = (((day + 3) % 7) + 7) % 7;
  return (day - sinceMonday) * DAY_MS;
}

/** FNV-1a hash of a string, as the seed of the draws. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mulberry32: a small deterministic generator, so a seed always gives the same draw everywhere. */
function generator(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The indices 0..length-1 in an order fixed by `seed` (Fisher-Yates). */
function permutation(length: number, seed: string): number[] {
  const next = generator(hash(seed));
  const order = Array.from({ length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

/** The questions of a place that this player gets in the week starting at `weekStartMs`. */
export function weeklyQuestions(playerId: string, content: PoiContent, weekStartMs: number): readonly Question[] {
  const pool = content.quiz;
  if (pool.length <= QUIZ_QUESTIONS_PER_WEEK) return pool;
  return permutation(pool.length, `${playerId}:${content.poiId}:${weekStartMs}`)
    .slice(0, QUIZ_QUESTIONS_PER_WEEK)
    .map((i) => pool[i]!);
}

/**
 * The order in which the options of a question are shown to this player, as indices into
 * `question.options`. The content often lists the right answer first; shuffling per player and
 * question means its position gives nothing away. The answer is still recorded as the index into
 * `question.options`, so the facts do not depend on the order shown.
 */
export function optionOrder(playerId: string, question: Question): readonly number[] {
  return permutation(question.options.length, `${playerId}:${question.id}`);
}

/** One answer as the weekly rule sees it. */
export interface AnswerTime {
  readonly questionId: string;
  readonly atMs: number;
}

/**
 * Whether an answer given at `atMs` can be accepted next to the answers already accepted for the
 * same place: the question must be one of the player's questions for that week, not answered yet
 * in that week.
 */
export function canAnswer(playerId: string, content: PoiContent, accepted: readonly AnswerTime[], atMs: number, questionId: string): boolean {
  const week = quizWeekStart(atMs);
  if (!weeklyQuestions(playerId, content, week).some((q) => q.id === questionId)) return false;
  return !accepted.some((a) => a.questionId === questionId && quizWeekStart(a.atMs) === week);
}

export type QuizState =
  /** This week's questions the player has not answered yet. */
  | { readonly status: "open"; readonly questions: readonly Question[] }
  /** This week's questions are answered: new ones arrive at `nextAt` (next Monday, 00:00 UTC). */
  | { readonly status: "locked"; readonly nextAt: Date }
  /** The place has no quiz. */
  | { readonly status: "none" };

/** What the quiz of a place looks like for this player at `now`. */
export function quizState(playerId: string, facts: readonly ProgressFact[], content: PoiContent | undefined, now: Date): QuizState {
  if (!content || content.quiz.length === 0) return { status: "none" };
  const week = quizWeekStart(now.getTime());
  const answered = new Set<string>();
  for (const f of facts) {
    if (f.type === "quiz:answered" && f.poiId === content.poiId && quizWeekStart(Date.parse(f.at)) === week) answered.add(f.questionId);
  }
  const left = weeklyQuestions(playerId, content, week).filter((q) => !answered.has(q.id));
  return left.length > 0 ? { status: "open", questions: left } : { status: "locked", nextAt: new Date(week + WEEK_MS) };
}

/**
 * Whether the player can take the weekly quiz of a place now: only on site, like the stamp (ADR 0010,
 * amended 2026-11-23). The place must be stamped, its quiz open this week, and the last fix precise
 * enough and inside the place's circle. Like the stamp, it is checked on the device only: facts
 * carry no position (ADR 0005), so the server cannot tell where an answer was given.
 */
export function canTakeQuizHere(poi: Poi, fix: LocationFix | undefined, stamped: boolean, quiz: QuizState, maxAccuracyMeters?: number): boolean {
  return stamped && quiz.status === "open" && fix !== undefined && isUsableFix(fix, maxAccuracyMeters) && isInsideGeofence(fix, poi.geofence);
}
