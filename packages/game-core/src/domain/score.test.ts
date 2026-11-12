import { describe, expect, it } from "vitest";
import type { PoiContent, Question } from "./content.js";
import { deriveProgress, QUIZ_POINTS, STAMP_POINTS, type ProgressFact } from "./progress.js";
import { cityKeyEarned, completesLoop, monthStartUtc, rankPlayers, scoreSince } from "./score.js";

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
    expect(scoreSince(facts, content)).toEqual({ points: 2 * STAMP_POINTS + QUIZ_POINTS, stamps: 2, correctAnswers: 1 });
  });

  it("counts a stamp in the month of its first visit and an answer in the month it was first right", () => {
    expect(scoreSince(facts, content, new Date("2026-11-01T00:00:00Z"))).toEqual({ points: STAMP_POINTS + QUIZ_POINTS, stamps: 1, correctAnswers: 1 });
  });

  it("ignores duplicates and answers for a place never stamped", () => {
    const right = answer(1, "2026-11-07T10:00:00Z");
    expect(scoreSince([right, right], content)).toEqual({ points: 0, stamps: 0, correctAnswers: 0 });
  });
});

describe("monthStartUtc", () => {
  it("is midnight UTC of the first day of the month", () => {
    expect(monthStartUtc(new Date("2026-11-05T23:59:00Z")).toISOString()).toBe("2026-11-01T00:00:00.000Z");
  });
});

describe("rankPlayers", () => {
  it("ranks by points then stamps, shares the rank on a tie and leaves out players with no points", () => {
    const ranking = rankPlayers(
      new Map([
        ["a", [visit("castle", "2026-11-02T10:00:00Z")]],
        ["b", [visit("castle", "2026-11-02T10:00:00Z"), answer(1, "2026-11-02T10:01:00Z")]],
        ["c", [visit("gate", "2026-11-02T10:00:00Z")]],
        ["d", [answer(1, "2026-11-02T10:00:00Z")]],
      ]),
      content,
      new Date("2026-11-01T00:00:00Z"),
    );
    expect(ranking.map((r) => [r.playerId, r.rank, r.points])).toEqual([
      ["b", 1, 150],
      ["a", 2, 100],
      ["c", 2, 100],
    ]);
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
