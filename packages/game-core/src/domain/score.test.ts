import { describe, expect, it } from "vitest";
import type { PoiContent, Question } from "./content.js";
import { deriveProgress, QUIZ_POINTS, STAMP_POINTS, type ProgressFact } from "./progress.js";
import { quizWeekStart } from "./quiz.js";
import { cityKeyEarned, completesLoop, NO_SCORE, periodScore, periodStart, rankPlayers, scoreSince, weeklyScore } from "./score.js";

const q: Question = { id: "castle-1", text: "?", options: ["a", "b"], answer: 1, explanation: "" };
const content = new Map<string, PoiContent>([
  ["castle", { poiId: "castle", subtitle: "", story: "", quiz: [q], verified: false }],
  ["gate", { poiId: "gate", subtitle: "", story: "", quiz: [], verified: false }],
]);
let n = 0;
const visit = (poiId: string, at: string): ProgressFact => ({ type: "poi:visited", id: `v${++n}`, poiId, at, rulesVersion: 1 });
const answer = (choice: number, at: string): ProgressFact => ({
  type: "quiz:answered",
  id: `a${++n}`,
  poiId: "castle",
  questionId: q.id,
  choice,
  at,
  rulesVersion: 1,
});

describe("scoreSince", () => {
  const facts = [
    visit("castle", "2026-10-30T10:00:00Z"),
    answer(0, "2026-10-30T10:01:00Z"),
    visit("castle", "2026-11-02T10:00:00Z"),
    answer(1, "2026-11-07T10:00:00Z"),
    visit("gate", "2026-11-03T10:00:00Z"),
  ];

  it("without a period, gives the same points as deriveProgress", () => {
    expect(scoreSince(facts, content).points).toBe(deriveProgress(facts, content).points);
    expect(scoreSince(facts, content)).toEqual({
      points: 2 * STAMP_POINTS + QUIZ_POINTS,
      stamps: 2,
      correctAnswers: 1,
      reachedAt: Date.parse("2026-11-07T10:00:00Z"),
    });
  });

  it("counts a stamp in the month of its first visit and an answer in the month it was first right", () => {
    expect(scoreSince(facts, content, new Date("2026-11-01T00:00:00Z"))).toEqual({
      points: STAMP_POINTS + QUIZ_POINTS,
      stamps: 1,
      correctAnswers: 1,
      reachedAt: Date.parse("2026-11-07T10:00:00Z"),
    });
  });

  it("ignores duplicates and answers for a place never stamped", () => {
    const right = answer(1, "2026-11-07T10:00:00Z");
    expect(scoreSince([right, right], content)).toEqual({ points: 0, stamps: 0, correctAnswers: 0 });
  });
});

describe("weeklyScore", () => {
  // Monday 2026-11-23, 00:00 UTC: the week of the 25th.
  const week = Date.parse("2026-11-23T00:00:00Z");

  it("counts a place in the week of its first visit only", () => {
    const facts = [visit("castle", "2026-11-17T10:00:00Z"), visit("castle", "2026-11-24T10:00:00Z"), visit("gate", "2026-11-24T11:00:00Z")];
    expect(weeklyScore(facts, content, week)).toEqual({ points: STAMP_POINTS, stamps: 1, correctAnswers: 0, reachedAt: Date.parse("2026-11-24T11:00:00Z") });
  });

  it("counts a question answered right this week even if it was right in an earlier week", () => {
    const facts = [visit("castle", "2026-11-10T10:00:00Z"), answer(1, "2026-11-10T10:01:00Z"), answer(1, "2026-11-24T10:00:00Z")];
    expect(weeklyScore(facts, content, week)).toEqual({ points: QUIZ_POINTS, stamps: 0, correctAnswers: 1, reachedAt: Date.parse("2026-11-24T10:00:00Z") });
    // The total counts the question once.
    expect(scoreSince(facts, content).correctAnswers).toBe(1);
  });

  it("counts a question once a week, and not a wrong answer", () => {
    const twice = [visit("castle", "2026-11-23T09:00:00Z"), answer(1, "2026-11-23T10:00:00Z"), answer(1, "2026-11-25T10:00:00Z")];
    expect(weeklyScore(twice, content, week).correctAnswers).toBe(1);
    expect(weeklyScore([visit("castle", "2026-11-10T10:00:00Z"), answer(0, "2026-11-24T10:00:00Z")], content, week).points).toBe(0);
  });

  it("starts on Monday 00:00 UTC and ends a week later", () => {
    const facts = [visit("castle", "2026-11-22T23:59:59Z"), visit("gate", "2026-11-30T00:00:00Z")];
    expect(weeklyScore(facts, content, week).stamps).toBe(0);
    expect(weeklyScore([visit("castle", "2026-11-23T00:00:00Z")], content, week).stamps).toBe(1);
  });

  it("ignores duplicates and answers for a place never stamped", () => {
    const v = visit("castle", "2026-11-24T10:00:00Z");
    expect(weeklyScore([v, v], content, week).stamps).toBe(1);
    expect(weeklyScore([answer(1, "2026-11-24T10:00:00Z")], content, week).points).toBe(0);
  });
});

describe("periodScore", () => {
  const facts = [visit("castle", "2026-11-10T10:00:00Z"), answer(1, "2026-11-10T10:01:00Z"), answer(1, "2026-11-24T10:00:00Z")];
  const now = Date.parse("2026-11-25T12:00:00Z");

  it("is this week's score for the weekly ranking", () => {
    expect(periodScore("weekly", facts, content, now)).toEqual(weeklyScore(facts, content, quizWeekStart(now)));
  });

  it("starts on this week's Monday, or at the beginning of time for the global ranking", () => {
    expect(new Date(periodStart("weekly", now)).toISOString()).toBe("2026-11-23T00:00:00.000Z");
    expect(periodStart("global", now)).toBe(0);
  });

  it("is the total for the global ranking", () => {
    expect(periodScore("global", facts, content, now)).toEqual({
      points: STAMP_POINTS + QUIZ_POINTS,
      stamps: 1,
      correctAnswers: 1,
      reachedAt: Date.parse("2026-11-10T10:01:00Z"),
    });
  });
});

describe("rankPlayers", () => {
  const score = (points: number, reachedAt?: string) => ({ points, stamps: 0, correctAnswers: 0, ...(reachedAt ? { reachedAt: Date.parse(reachedAt) } : {}) });
  const joined = (at: string) => Date.parse(at);

  it("ranks by points, then whoever reached them first", () => {
    const ranking = rankPlayers([
      { playerId: "late", score: score(150, "2026-11-24T12:00:00Z"), joinedAt: joined("2026-11-01T00:00:00Z") },
      { playerId: "best", score: score(300, "2026-11-25T09:00:00Z"), joinedAt: joined("2026-11-20T00:00:00Z") },
      { playerId: "early", score: score(150, "2026-11-23T08:00:00Z"), joinedAt: joined("2026-11-10T00:00:00Z") },
    ]);
    expect(ranking.map((r) => [r.playerId, r.rank])).toEqual([
      ["best", 1],
      ["early", 2],
      ["late", 3],
    ]);
  });

  it("lists players with no points too, in the order they joined, so the podium is never empty", () => {
    const ranking = rankPlayers([
      { playerId: "newest", score: NO_SCORE, joinedAt: joined("2026-11-20T00:00:00Z") },
      { playerId: "scored", score: score(100, "2026-11-24T10:00:00Z"), joinedAt: joined("2026-11-22T00:00:00Z") },
      { playerId: "oldest", score: NO_SCORE, joinedAt: joined("2026-11-01T00:00:00Z") },
    ]);
    expect(ranking.map((r) => [r.playerId, r.rank, r.points])).toEqual([
      ["scored", 1, 100],
      ["oldest", 2, 0],
      ["newest", 3, 0],
    ]);
  });

  it("shares a position only when the points were reached at the same moment", () => {
    const same = "2026-11-24T10:00:00Z";
    const ranking = rankPlayers([
      { playerId: "a", score: score(100, same), joinedAt: 0 },
      { playerId: "b", score: score(100, same), joinedAt: 0 },
      { playerId: "c", score: score(50, same), joinedAt: 0 },
    ]);
    expect(ranking.map((r) => r.rank)).toEqual([1, 1, 3]);
  });
});

describe("cityKeyEarned", () => {
  it("needs every place of the loop", () => {
    const progress = deriveProgress([visit("castle", "2026-11-02T10:00:00Z")], content);
    expect(cityKeyEarned(progress, ["castle", "gate"])).toBe(false);
    expect(cityKeyEarned(progress, ["castle"])).toBe(true);
    expect(cityKeyEarned(progress, [])).toBe(false);
  });
});

describe("completesLoop", () => {
  const loop = ["castle", "gate"];
  const castleOnly = deriveProgress([visit("castle", "2026-11-02T10:00:00Z")], content);

  it("is the stamp of the last missing place of the loop", () => {
    expect(completesLoop(castleOnly, loop, "gate")).toBe(true);
  });

  it("is not a stamp that leaves a place of the loop missing", () => {
    const none = deriveProgress([], content);
    expect(completesLoop(none, loop, "gate")).toBe(false);
  });

  it("happens once: with the loop already complete no stamp completes it again", () => {
    const both = deriveProgress([visit("castle", "2026-11-02T10:00:00Z"), visit("gate", "2026-11-02T11:00:00Z")], content);
    expect(completesLoop(both, loop, "gate")).toBe(false);
    expect(completesLoop(both, loop, "castle")).toBe(false);
  });

  it("ignores places outside the loop and an empty loop", () => {
    expect(completesLoop(castleOnly, ["castle"], "gate")).toBe(false);
    expect(completesLoop(deriveProgress([], content), [], "gate")).toBe(false);
  });
});
