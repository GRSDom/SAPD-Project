import { describe, expect, it } from "vitest";
import type { Clock, IdGenerator } from "../ports/index.js";
import type { PoiContent, Question } from "./content.js";
import { answerFact, deriveProgress, QUIZ_POINTS, STAMP_POINTS, visitFact, type ProgressFact } from "./progress.js";
import type { Poi } from "./poi.js";

const clock: Clock = { now: () => new Date("2026-10-27T10:00:00Z") };
const ids = (): IdGenerator => {
  let n = 0;
  return { next: () => `f${++n}` };
};

const castle: Poi = { id: "castle", name: "Castle", geofence: { center: { lat: 41.5, lon: 15.33 }, radiusMeters: 50 } };
const questions: Question[] = [
  { id: "castle-1", text: "?", options: ["a", "b", "c"], answer: 1, explanation: "" },
  { id: "castle-2", text: "?", options: ["a", "b", "c"], answer: 2, explanation: "" },
];
const content = new Map<string, PoiContent>([
  ["castle", { poiId: "castle", subtitle: "", story: "", quiz: questions, verified: false }],
  ["gate", { poiId: "gate", subtitle: "", story: "", quiz: [], verified: false }],
]);

describe("visitFact", () => {
  it("only exists inside the geofence", () => {
    expect(visitFact(castle, { lat: 41.5, lon: 15.33 }, clock, ids())).toMatchObject({ type: "poi:visited", poiId: "castle", at: "2026-10-27T10:00:00.000Z" });
    expect(visitFact(castle, { lat: 41.51, lon: 15.33 }, clock, ids())).toBeUndefined();
  });
});

describe("deriveProgress", () => {
  const gen = ids();
  const visit = visitFact(castle, castle.geofence.center, clock, gen)!;

  it("starts empty", () => {
    expect(deriveProgress([], content)).toEqual({ stamped: new Set(), quiz: new Map([["castle", { total: 2, answered: 0, correct: 0 }]]), points: 0 });
  });

  it("counts a place once however many visits and duplicates", () => {
    const again: ProgressFact = { ...visit, id: "another" };
    const p = deriveProgress([visit, visit, again], content);
    expect(p.stamped).toEqual(new Set(["castle"]));
    expect(p.points).toBe(STAMP_POINTS);
  });

  it("scores a question once, the first time it is answered correctly, and replays never lower it", () => {
    const wrong = answerFact("castle", questions[0]!, 0, clock, gen);
    const right = answerFact("castle", questions[0]!, 1, clock, gen);
    const rightAgain = answerFact("castle", questions[0]!, 1, clock, gen);
    const wrongLater = answerFact("castle", questions[0]!, 2, clock, gen);
    const p = deriveProgress([visit, wrong, right, rightAgain, wrongLater], content);
    expect(p.quiz.get("castle")).toEqual({ total: 2, answered: 1, correct: 1 });
    expect(p.points).toBe(STAMP_POINTS + QUIZ_POINTS);
  });

  it("ignores quiz answers for a place that was not visited", () => {
    const answer = answerFact("castle", questions[1]!, 2, clock, gen);
    const p = deriveProgress([answer], content);
    expect(p.points).toBe(0);
    expect(p.quiz.get("castle")?.answered).toBe(0);
  });

  it("does not list a quiz for places without questions", () => {
    expect(deriveProgress([], content).quiz.has("gate")).toBe(false);
  });

  it("does not depend on the order of the facts", () => {
    const a = answerFact("castle", questions[0]!, 1, clock, gen);
    expect(deriveProgress([visit, a], content)).toEqual(deriveProgress([a, visit], content));
  });
});

describe("visitFact with the quality of the fix", () => {
  const inside = { ...castle.geofence.center };
  it("refuses a fix that is too uncertain, even inside the geofence", () => {
    expect(visitFact(castle, { ...inside, accuracyMeters: 80 }, clock, ids())).toBeUndefined();
    expect(visitFact(castle, { ...inside, accuracyMeters: 12 }, clock, ids())).toBeDefined();
  });
  it("accepts a fix of unknown accuracy (simulated route)", () => {
    expect(visitFact(castle, inside, clock, ids())).toBeDefined();
  });
  it("lets the caller choose the limit", () => {
    expect(visitFact(castle, { ...inside, accuracyMeters: 60 }, clock, ids(), 100)).toBeDefined();
  });
});
