import { describe, expect, it } from "vitest";
import type { PoiContent, Question } from "./content.js";
import type { ProgressFact } from "./progress.js";
import { canAnswer, canTakeQuizHere, optionOrder, quizState, quizWeekStart, QUIZ_QUESTIONS_PER_WEEK, weeklyQuestions, type QuizState } from "./quiz.js";
import type { Poi } from "./poi.js";

const question = (n: number): Question => ({ id: `castle-${n}`, text: "?", options: ["a", "b", "c", "d"], answer: 0, explanation: "" });
const pool = Array.from({ length: 10 }, (_, i) => question(i + 1));
const content: PoiContent = { poiId: "castle", subtitle: "", story: "", quiz: pool, verified: false };
const ms = (iso: string) => Date.parse(iso);
let n = 0;
const answered = (questionId: string, at: string): ProgressFact => ({
  type: "quiz:answered",
  id: `a${++n}`,
  poiId: "castle",
  questionId,
  choice: 0,
  at,
  rulesVersion: 1,
});

describe("quizWeekStart", () => {
  it("is Monday 00:00 UTC for any time of that week", () => {
    const monday = ms("2026-11-02T00:00:00Z");
    for (const at of ["2026-11-02T00:00:00Z", "2026-11-04T13:00:00Z", "2026-11-08T23:59:59Z"]) expect(quizWeekStart(ms(at))).toBe(monday);
    expect(quizWeekStart(ms("2026-11-01T23:59:59Z"))).toBe(ms("2026-10-26T00:00:00Z"));
  });
});

describe("weeklyQuestions", () => {
  const week = quizWeekStart(ms("2026-11-04T10:00:00Z"));

  it("draws the same questions for the same player, place and week, wherever it runs", () => {
    const drawn = weeklyQuestions("p1", content, week);
    expect(drawn).toHaveLength(QUIZ_QUESTIONS_PER_WEEK);
    expect(new Set(drawn).size).toBe(QUIZ_QUESTIONS_PER_WEEK);
    expect(weeklyQuestions("p1", content, week)).toEqual(drawn);
  });

  it("changes with the week and with the player", () => {
    const ids = (player: string, w: number) =>
      weeklyQuestions(player, content, w)
        .map((q) => q.id)
        .join();
    const weeks = Array.from({ length: 8 }, (_, i) => ids("p1", week + i * 7 * 86_400_000));
    expect(new Set(weeks).size).toBeGreaterThan(1);
    const players = Array.from({ length: 8 }, (_, i) => ids(`p${i}`, week));
    expect(new Set(players).size).toBeGreaterThan(1);
  });

  it("gives the whole pool when it is not larger than the weekly number", () => {
    const small = { ...content, quiz: pool.slice(0, 2) };
    expect(weeklyQuestions("p1", small, week)).toEqual(pool.slice(0, 2));
  });
});

describe("optionOrder", () => {
  it("is a stable permutation of the options", () => {
    const order = optionOrder("p1", pool[0]!);
    expect([...order].sort()).toEqual([0, 1, 2, 3]);
    expect(optionOrder("p1", pool[0]!)).toEqual(order);
  });

  it("does not always put the first option first", () => {
    const firsts = pool.map((q) => optionOrder("p1", q)[0]);
    expect(firsts.some((i) => i !== 0)).toBe(true);
  });
});

describe("canAnswer", () => {
  const at = ms("2026-11-04T10:00:00Z");
  const [q1, q2] = weeklyQuestions("p1", content, quizWeekStart(at));
  const notDrawn = pool.find((q) => q !== q1 && q !== q2)!;

  it("accepts the player's questions of the week, once each", () => {
    expect(canAnswer("p1", content, [], at, q1!.id)).toBe(true);
    const held = [{ questionId: q1!.id, atMs: at }];
    expect(canAnswer("p1", content, held, at + 60_000, q1!.id)).toBe(false);
    expect(canAnswer("p1", content, held, at + 60_000, q2!.id)).toBe(true);
  });

  it("refuses a question that was not drawn for the player", () => {
    expect(canAnswer("p1", content, [], at, notDrawn.id)).toBe(false);
  });

  it("forgets the answers of past weeks", () => {
    const lastWeek = [{ questionId: q1!.id, atMs: at - 7 * 86_400_000 }];
    expect(canAnswer("p1", content, lastWeek, at, q1!.id)).toBe(true);
  });
});

describe("quizState", () => {
  const now = new Date("2026-11-04T10:00:00Z");
  const drawn = weeklyQuestions("p1", content, quizWeekStart(now.getTime()));

  it("offers the questions of the week when none was answered", () => {
    expect(quizState("p1", [], content, now)).toEqual({ status: "open", questions: drawn });
  });

  it("offers what is left of the week", () => {
    const facts = [answered(drawn[0]!.id, "2026-11-03T09:00:00Z")];
    expect(quizState("p1", facts, content, now)).toEqual({ status: "open", questions: [drawn[1]] });
  });

  it("is locked until next Monday 00:00 UTC once the week's questions are answered", () => {
    const facts = drawn.map((q) => answered(q.id, "2026-11-03T09:00:00Z"));
    expect(quizState("p1", facts, content, now)).toEqual({ status: "locked", nextAt: new Date("2026-11-09T00:00:00Z") });
    expect(quizState("p1", facts, content, new Date("2026-11-09T00:00:00Z")).status).toBe("open");
  });

  it("ignores answers given in other weeks and at other places", () => {
    const facts = [answered(drawn[0]!.id, "2026-10-28T09:00:00Z"), { ...answered(drawn[1]!.id, "2026-11-03T09:00:00Z"), poiId: "gate" }];
    expect(quizState("p1", facts, content, now)).toEqual({ status: "open", questions: drawn });
  });

  it("says so when the place has no quiz", () => {
    expect(quizState("p1", [], undefined, now)).toEqual({ status: "none" });
    expect(quizState("p1", [], { ...content, quiz: [] }, now)).toEqual({ status: "none" });
  });
});

describe("canTakeQuizHere (ADR 0010, amended 2026-11-23)", () => {
  const place: Poi = { id: "castle", name: "Castle", geofence: { center: { lat: 41.5, lon: 15.33 }, radiusMeters: 50 } };
  const open: QuizState = { status: "open", questions: [] };
  const locked: QuizState = { status: "locked", nextAt: new Date("2026-11-30T00:00:00Z") };
  const here = { lat: 41.5, lon: 15.33, accuracyMeters: 5 };
  const farAway = { lat: 41.51, lon: 15.33, accuracyMeters: 5 }; // about 1.1 km north

  it("opens the quiz on site, for a stamped place with questions left this week", () => {
    expect(canTakeQuizHere(place, here, true, open)).toBe(true);
  });

  it("keeps it closed away from the place, without a fix, or with a vague one", () => {
    expect(canTakeQuizHere(place, farAway, true, open)).toBe(false);
    expect(canTakeQuizHere(place, undefined, true, open)).toBe(false);
    expect(canTakeQuizHere(place, { ...here, accuracyMeters: 80 }, true, open)).toBe(false);
  });

  it("needs the stamp first, and a quiz still open this week", () => {
    expect(canTakeQuizHere(place, here, false, open)).toBe(false);
    expect(canTakeQuizHere(place, here, true, locked)).toBe(false);
  });
});
