import { describe, expect, it } from "vitest";
import type { PoiContent, Question } from "./content.js";
import type { ProgressFact } from "./progress.js";
import { canAnswer, quizAttempts, quizState, QUIZ_COOLDOWN_DAYS } from "./quiz.js";

const q1: Question = { id: "castle-1", text: "?", options: ["a", "b"], answer: 0, explanation: "" };
const q2: Question = { id: "castle-2", text: "?", options: ["a", "b"], answer: 1, explanation: "" };
const content: PoiContent = { poiId: "castle", subtitle: "", story: "", quiz: [q1, q2], verified: false };
const ms = (iso: string) => Date.parse(iso);
let n = 0;
const answered = (questionId: string, at: string): ProgressFact => ({ type: "quiz:answered", id: `a${++n}`, poiId: "castle", questionId, choice: 0, at, rulesVersion: 1 });

describe("quizAttempts", () => {
  it("groups answers given in one sitting and starts a new attempt after the hour", () => {
    const attempts = quizAttempts([
      { questionId: "castle-2", atMs: ms("2026-10-27T10:10:00Z") },
      { questionId: "castle-1", atMs: ms("2026-10-27T10:00:00Z") },
      { questionId: "castle-1", atMs: ms("2026-11-05T10:00:00Z") },
    ]);
    expect(attempts.map((a) => [new Date(a.startMs).toISOString(), [...a.questionIds].sort()])).toEqual([
      ["2026-10-27T10:00:00.000Z", ["castle-1", "castle-2"]],
      ["2026-11-05T10:00:00.000Z", ["castle-1"]],
    ]);
  });
});

describe("canAnswer", () => {
  const held = [{ questionId: "castle-1", atMs: ms("2026-10-27T10:00:00Z") }];
  it("allows the other questions of the open attempt, once", () => {
    expect(canAnswer(held, ms("2026-10-27T10:20:00Z"), "castle-2")).toBe(true);
    expect(canAnswer(held, ms("2026-10-27T10:20:00Z"), "castle-1")).toBe(false);
  });
  it("refuses any answer during the cooldown, before or after an attempt, and allows it afterwards", () => {
    expect(canAnswer(held, ms("2026-10-30T10:00:00Z"), "castle-2")).toBe(false);
    expect(canAnswer(held, ms("2026-10-25T10:00:00Z"), "castle-2")).toBe(false);
    expect(canAnswer(held, ms("2026-10-27T10:00:00Z") + QUIZ_COOLDOWN_DAYS * 86_400_000, "castle-1")).toBe(true);
  });
});

describe("quizState", () => {
  it("offers the whole quiz when never played", () => {
    expect(quizState([], content, "castle", new Date("2026-10-27T10:00:00Z"))).toEqual({ status: "open", questions: [q1, q2] });
  });
  it("offers what is left of the open attempt", () => {
    const facts = [answered("castle-1", "2026-10-27T10:00:00Z")];
    expect(quizState(facts, content, "castle", new Date("2026-10-27T10:30:00Z"))).toEqual({ status: "open", questions: [q2] });
  });
  it("is locked until a week after the start of the attempt, then open again", () => {
    const facts = [answered("castle-1", "2026-10-27T10:00:00Z"), answered("castle-2", "2026-10-27T10:01:00Z")];
    expect(quizState(facts, content, "castle", new Date("2026-10-27T10:02:00Z"))).toEqual({ status: "locked", nextAt: new Date("2026-11-03T10:00:00Z") });
    expect(quizState(facts, content, "castle", new Date("2026-11-03T10:00:00Z"))).toEqual({ status: "open", questions: [q1, q2] });
  });
  it("says so when the place has no quiz", () => {
    expect(quizState([], undefined, "gate", new Date())).toEqual({ status: "none" });
  });
});
