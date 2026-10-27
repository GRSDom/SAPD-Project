import { isInsideGeofence } from "./geo.js";
import { isUsableFix } from "./location.js";
import type { Poi } from "./poi.js";
import type { PoiContent, Question } from "./content.js";
import type { Clock, IdGenerator, LocationFix } from "../ports/index.js";

/**
 * What the player did, recorded as immutable facts (ADR 0005). Scores and unlocks are not
 * stored: they are derived from the accepted facts, so duplicates and retries cannot
 * double-count.
 */
export type ProgressFact =
  | {
      readonly type: "poi:visited";
      readonly id: string;
      readonly poiId: string;
      readonly at: string;
      readonly rulesVersion: number;
    }
  | {
      readonly type: "quiz:answered";
      readonly id: string;
      readonly poiId: string;
      readonly questionId: string;
      readonly choice: number;
      readonly at: string;
      readonly rulesVersion: number;
    };

/**
 * Version of the rules that derive progress from facts. A fact keeps the version it was
 * recorded under, so the server can still derive it correctly after the rules change (ADR 0005).
 */
export const RULES_VERSION = 1;

export const STAMP_POINTS = 100;
export const QUIZ_POINTS = 50;

export interface QuizResult {
  readonly total: number;
  readonly answered: number;
  /** Questions answered correctly at least once: a replay can improve the result, never lower it. */
  readonly correct: number;
}

export interface Progress {
  readonly stamped: ReadonlySet<string>;
  readonly quiz: ReadonlyMap<string, QuizResult>;
  readonly points: number;
}

/** The visit fact, only if the player is inside the place's geofence and the fix is accurate enough. */
export function visitFact(poi: Poi, fix: LocationFix, clock: Clock, ids: IdGenerator, maxAccuracyMeters?: number): ProgressFact | undefined {
  if (!isUsableFix(fix, maxAccuracyMeters) || !isInsideGeofence(fix, poi.geofence)) return undefined;
  return { type: "poi:visited", id: ids.next(), poiId: poi.id, at: clock.now().toISOString(), rulesVersion: RULES_VERSION };
}

export function answerFact(poiId: string, question: Question, choice: number, clock: Clock, ids: IdGenerator): ProgressFact {
  return {
    type: "quiz:answered",
    id: ids.next(),
    poiId,
    questionId: question.id,
    choice,
    at: clock.now().toISOString(),
    rulesVersion: RULES_VERSION,
  };
}

/**
 * Derives the progress from the facts. Rules: a place counts once however many times it was
 * visited; a quiz answer counts only after the place was visited; a question scores once, the
 * first time it is answered correctly; facts with the same id count once.
 */
export function deriveProgress(facts: readonly ProgressFact[], content: ReadonlyMap<string, PoiContent>): Progress {
  const seen = new Set<string>();
  const stamped = new Set<string>();
  for (const f of facts) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    if (f.type === "poi:visited") stamped.add(f.poiId);
  }

  const answered = new Map<string, Set<string>>();
  const correct = new Map<string, Set<string>>();
  const counted = new Set<string>();
  for (const f of facts) {
    if (f.type !== "quiz:answered" || counted.has(f.id)) continue;
    counted.add(f.id);
    if (!stamped.has(f.poiId)) continue;
    const question = content.get(f.poiId)?.quiz.find((q) => q.id === f.questionId);
    if (!question) continue;
    (answered.get(f.poiId) ?? answered.set(f.poiId, new Set()).get(f.poiId)!).add(question.id);
    if (f.choice === question.answer) (correct.get(f.poiId) ?? correct.set(f.poiId, new Set()).get(f.poiId)!).add(question.id);
  }

  const quiz = new Map<string, QuizResult>();
  let points = stamped.size * STAMP_POINTS;
  for (const [poiId, c] of content) {
    if (c.quiz.length === 0) continue;
    const right = correct.get(poiId)?.size ?? 0;
    quiz.set(poiId, { total: c.quiz.length, answered: answered.get(poiId)?.size ?? 0, correct: right });
    points += right * QUIZ_POINTS;
  }
  return { stamped, quiz, points };
}
