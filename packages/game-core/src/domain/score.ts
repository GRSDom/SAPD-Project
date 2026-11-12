import type { PoiContent } from "./content.js";
import { QUIZ_POINTS, STAMP_POINTS, type Progress, type ProgressFact } from "./progress.js";

/**
 * Scores (ADR 0010). There is one scoring rule, `deriveProgress`: 100 points the first time a place
 * is stamped, 50 the first time each of its questions is answered right. Everything that shows
 * points (profile, passport, ranking, on the device and on the server) is computed here from the
 * facts, never with a formula of its own.
 */
export interface Score {
  readonly points: number;
  /** Places stamped for the first time in the period. */
  readonly stamps: number;
  /** Questions answered right for the first time in the period. */
  readonly correctAnswers: number;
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
  const stamps = [...firstVisit.values()].filter((t) => t >= from).length;
  const correctAnswers = [...firstRight.values()].filter((t) => t >= from).length;
  return { points: stamps * STAMP_POINTS + correctAnswers * QUIZ_POINTS, stamps, correctAnswers };
}

/** Start of the calendar month of `now`, in UTC: the monthly ranking restarts there. */
export function monthStartUtc(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export interface RankedPlayer extends Score {
  readonly playerId: string;
  /** 1 for the best; players with the same points and stamps share a rank (1, 1, 3). */
  readonly rank: number;
}

/** The ranking of a period: players with at least one point, best first (points, then stamps). */
export function rankPlayers(
  factsByPlayer: ReadonlyMap<string, readonly ProgressFact[]>,
  content: ReadonlyMap<string, PoiContent>,
  since?: Date,
): RankedPlayer[] {
  const scored = [...factsByPlayer]
    .map(([playerId, facts]) => ({ playerId, ...scoreSince(facts, content, since) }))
    .filter((s) => s.points > 0)
    .sort((a, b) => b.points - a.points || b.stamps - a.stamps || a.playerId.localeCompare(b.playerId));
  const ranked: RankedPlayer[] = [];
  scored.forEach((s, i) => {
    const previous = ranked[i - 1];
    const tie = previous && previous.points === s.points && previous.stamps === s.stamps;
    ranked.push({ ...s, rank: tie ? previous.rank : i + 1 });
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
