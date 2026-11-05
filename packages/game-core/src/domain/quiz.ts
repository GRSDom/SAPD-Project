import type { PoiContent, Question } from "./content.js";
import type { ProgressFact } from "./progress.js";

/**
 * Quiz attempts (ADR 0010). A player answers the quiz of a place in one sitting: the first answer
 * opens an attempt that stays open for QUIZ_ATTEMPT_MINUTES, during which each question can be
 * answered once. The next attempt is possible QUIZ_COOLDOWN_DAYS after the start of the previous
 * one, so a replay can improve the score (a question scores once, the first time it is right) but
 * answers cannot be guessed by trying every option. The same functions decide on the device (what
 * to show) and on the server (what to accept), so the two cannot disagree.
 */
export const QUIZ_ATTEMPT_MINUTES = 60;
export const QUIZ_COOLDOWN_DAYS = 7;

const ATTEMPT_MS = QUIZ_ATTEMPT_MINUTES * 60_000;
const COOLDOWN_MS = QUIZ_COOLDOWN_DAYS * 86_400_000;

/** One answer as the attempt rules see it. */
export interface AnswerTime {
  readonly questionId: string;
  readonly atMs: number;
}

export interface QuizAttempt {
  readonly startMs: number;
  readonly questionIds: ReadonlySet<string>;
}

/** Groups answers into attempts, in time order: an answer joins the open attempt, otherwise it starts one. */
export function quizAttempts(answers: readonly AnswerTime[]): QuizAttempt[] {
  const attempts: { startMs: number; questionIds: Set<string> }[] = [];
  for (const a of [...answers].sort((x, y) => x.atMs - y.atMs)) {
    const last = attempts.at(-1);
    if (last && a.atMs < last.startMs + ATTEMPT_MS) last.questionIds.add(a.questionId);
    else attempts.push({ startMs: a.atMs, questionIds: new Set([a.questionId]) });
  }
  return attempts;
}

/**
 * Whether an answer given at `atMs` can be accepted next to the answers already accepted for the
 * same place: inside an open attempt only for a question not answered in it yet; outside any
 * attempt only if no other attempt started less than QUIZ_COOLDOWN_DAYS before or after it.
 */
export function canAnswer(accepted: readonly AnswerTime[], atMs: number, questionId: string): boolean {
  for (const attempt of quizAttempts(accepted)) {
    if (atMs >= attempt.startMs && atMs < attempt.startMs + ATTEMPT_MS) return !attempt.questionIds.has(questionId);
    if (Math.abs(atMs - attempt.startMs) < COOLDOWN_MS) return false;
  }
  return true;
}

export type QuizState =
  /** The questions the player may answer now: all of them, or what is left of the open attempt. */
  | { readonly status: "open"; readonly questions: readonly Question[] }
  /** Already played: the next attempt opens at `nextAt`. */
  | { readonly status: "locked"; readonly nextAt: Date }
  /** The place has no quiz. */
  | { readonly status: "none" };

/** What the quiz of a place looks like for this player at `now`. */
export function quizState(facts: readonly ProgressFact[], content: PoiContent | undefined, poiId: string, now: Date): QuizState {
  const quiz = content?.quiz ?? [];
  if (quiz.length === 0) return { status: "none" };
  const seen = new Set<string>();
  const answers: AnswerTime[] = [];
  for (const f of facts) {
    if (f.type !== "quiz:answered" || f.poiId !== poiId || seen.has(f.id)) continue;
    seen.add(f.id);
    answers.push({ questionId: f.questionId, atMs: Date.parse(f.at) });
  }
  const nowMs = now.getTime();
  const last = quizAttempts(answers).at(-1);
  if (!last || nowMs >= last.startMs + COOLDOWN_MS) return { status: "open", questions: quiz };
  if (nowMs < last.startMs + ATTEMPT_MS) {
    const left = quiz.filter((q) => !last.questionIds.has(q.id));
    if (left.length > 0) return { status: "open", questions: left };
  }
  return { status: "locked", nextAt: new Date(last.startMs + COOLDOWN_MS) };
}
