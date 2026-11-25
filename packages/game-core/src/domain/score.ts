import type { PoiContent } from "./content.js";
import { QUIZ_POINTS, STAMP_POINTS, type Progress, type ProgressFact } from "./progress.js";
import { quizWeekStart, WEEK_MS } from "./quiz.js";

/**
 * Scores (ADR 0010). The total is `deriveProgress`'s: 100 points the first time a place is stamped,
 * 50 the first time each of its questions is answered right. The weekly ranking has a rule of its
 * own (`weeklyScore`). Everything that shows points (profile, passport, ranking, on the device and
 * on the server) is computed here from the facts, never with a formula of its own.
 */
export interface Score {
  readonly points: number;
  /** Places stamped for the first time in the period. */
  readonly stamps: number;
  /** Questions answered right for the first time in the period. */
  readonly correctAnswers: number;
  /**
   * When the player reached these points: the time of the last fact that counted. It breaks ties in
   * the ranking (whoever got there first is ahead). Absent with no points.
   */
  readonly reachedAt?: number;
}

/** No points: a player who has not played, or not in this period. */
export const NO_SCORE: Score = { points: 0, stamps: 0, correctAnswers: 0 };

/** The score of these counts, with the time the last of them was earned. */
function scoreOf(stampTimes: readonly number[], answerTimes: readonly number[]): Score {
  const points = stampTimes.length * STAMP_POINTS + answerTimes.length * QUIZ_POINTS;
  if (points === 0) return NO_SCORE;
  return { points, stamps: stampTimes.length, correctAnswers: answerTimes.length, reachedAt: Math.max(...stampTimes, ...answerTimes) };
}

/**
 * The points earned since `since` (or ever, without it). A stamp counts in the period of its first
 * visit and a question in the period of its first right answer, so the total over consecutive
 * periods is the same as `deriveProgress`. As in `deriveProgress`, an answer counts only for a place
 * the player stamped.
 */
export function scoreSince(facts: readonly ProgressFact[], content: ReadonlyMap<string, PoiContent>, since?: Date): Score {
  const seen = new Set<string>();
  const ordered: ProgressFact[] = [];
  for (const f of facts) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    ordered.push(f);
  }
  ordered.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

  const firstVisit = new Map<string, number>();
  for (const f of ordered) if (f.type === "poi:visited" && !firstVisit.has(f.poiId)) firstVisit.set(f.poiId, Date.parse(f.at));

  const firstRight = new Map<string, number>();
  for (const f of ordered) {
    if (f.type !== "quiz:answered" || !firstVisit.has(f.poiId)) continue;
    const question = content.get(f.poiId)?.quiz.find((q) => q.id === f.questionId);
    if (!question || f.choice !== question.answer) continue;
    const key = `${f.poiId}/${question.id}`;
    if (!firstRight.has(key)) firstRight.set(key, Date.parse(f.at));
  }

  const from = since?.getTime() ?? -Infinity;
  return scoreOf(
    [...firstVisit.values()].filter((t) => t >= from),
    [...firstRight.values()].filter((t) => t >= from),
  );
}

/**
 * The points of the week starting at `weekStartMs` (Monday 00:00 UTC, the quiz week), for the weekly
 * ranking (ADR 0010, amendment 2026-11-25). A place counts in the week of its first visit, as in the
 * total. A question counts in every week it is answered right, even if it was right in an earlier
 * week: each week brings two new questions per place, to be answered on site, so a player who has
 * stamped every place still plays for the week by going back to the monuments. Each question counts
 * once a week (the sync accepts one answer per question per week), and only for a place stamped.
 * The weeks do not add up to the total, which counts each question once.
 */
export function weeklyScore(facts: readonly ProgressFact[], content: ReadonlyMap<string, PoiContent>, weekStartMs: number): Score {
  const weekEndMs = weekStartMs + WEEK_MS;
  const inWeek = (t: number) => t >= weekStartMs && t < weekEndMs;
  const seen = new Set<string>();
  const firstVisit = new Map<string, number>();
  const answers: Extract<ProgressFact, { type: "quiz:answered" }>[] = [];
  for (const f of facts) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    const t = Date.parse(f.at);
    if (f.type === "poi:visited") firstVisit.set(f.poiId, Math.min(t, firstVisit.get(f.poiId) ?? Infinity));
    else answers.push(f);
  }

  // Each question once: its first right answer of the week.
  const right = new Map<string, number>();
  for (const f of answers) {
    const t = Date.parse(f.at);
    if (!firstVisit.has(f.poiId) || !inWeek(t)) continue;
    const question = content.get(f.poiId)?.quiz.find((q) => q.id === f.questionId);
    if (!question || f.choice !== question.answer) continue;
    const key = `${f.poiId}/${question.id}`;
    right.set(key, Math.min(t, right.get(key) ?? Infinity));
  }

  return scoreOf([...firstVisit.values()].filter(inWeek), [...right.values()]);
}

/** The two rankings: this week's (it restarts every Monday, 00:00 UTC) and the global one. */
export type RankingPeriod = "weekly" | "global";

export const RANKING_PERIODS: readonly RankingPeriod[] = ["weekly", "global"];

/** When a ranking started, at `nowMs`: this week's Monday, or the beginning of time for the global one. */
export function periodStart(period: RankingPeriod, nowMs: number): number {
  return period === "weekly" ? quizWeekStart(nowMs) : 0;
}

/** A player's score in a ranking at `nowMs`: the same on the device (the banner) and on the server. */
export function periodScore(period: RankingPeriod, facts: readonly ProgressFact[], content: ReadonlyMap<string, PoiContent>, nowMs: number): Score {
  return period === "weekly" ? weeklyScore(facts, content, periodStart(period, nowMs)) : scoreSince(facts, content);
}

/** A player to rank: their score in the period and when their account was created. */
export interface RankingEntry {
  readonly playerId: string;
  readonly score: Score;
  readonly joinedAt: number;
}

export interface RankedPlayer extends Score {
  readonly playerId: string;
  /** The position, from 1. Two players share it only if they reached the same points at the same moment. */
  readonly rank: number;
}

/**
 * A ranking of every player (ADR 0010, amendment 2026-11-25), best first: more points, then whoever
 * reached their points first. A player with no points reached them when they signed up, so players
 * with no points follow in the order they joined, and the podium is never empty. Each player has a
 * position of their own.
 */
export function rankPlayers(entries: Iterable<RankingEntry>): RankedPlayer[] {
  const reached = (e: RankingEntry) => e.score.reachedAt ?? e.joinedAt;
  const sorted = [...entries].sort((a, b) => b.score.points - a.score.points || reached(a) - reached(b) || a.playerId.localeCompare(b.playerId));
  const ranked: RankedPlayer[] = [];
  sorted.forEach((e, i) => {
    const previous = sorted[i - 1];
    const tie = previous && previous.score.points === e.score.points && reached(previous) === reached(e);
    ranked.push({ playerId: e.playerId, ...e.score, rank: tie ? ranked[i - 1]!.rank : i + 1 });
  });
  return ranked;
}

/** The reward for stamping every place of the loop (the "key of the city"). */
export function cityKeyEarned(progress: Progress, loop: readonly string[]): boolean {
  return loop.length > 0 && loop.every((id) => progress.stamped.has(id));
}

/**
 * Whether stamping this place completes the loop: the moment the keys of the city are handed over.
 * It is an event, not a state, so the celebration happens once, where the player stamps the last
 * place; a device that downloads progress that is already complete does not celebrate it again.
 */
export function completesLoop(progress: Progress, loop: readonly string[], poiId: string): boolean {
  return loop.includes(poiId) && !progress.stamped.has(poiId) && loop.every((id) => id === poiId || progress.stamped.has(id));
}
