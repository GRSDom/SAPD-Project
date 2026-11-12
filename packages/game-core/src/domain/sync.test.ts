import { describe, expect, it } from "vitest";
import type { Clock, IdGenerator } from "../ports/index.js";
import type { PoiContent, Question } from "./content.js";
import { answerFact, deriveProgress, QUIZ_POINTS, RULES_VERSION, STAMP_POINTS, visitFact, type ProgressFact } from "./progress.js";
import type { Poi } from "./poi.js";
import {
  MAX_EVENTS_PER_REQUEST,
  parseFactList,
  parseSyncRequest,
  reconcile,
  resetProgress,
  restoreProgress,
  retryDelayMs,
  snapshotOf,
  syncOutbox,
  MAX_CLOCK_AHEAD_MS,
  RETRY_LATER,
  type OutboxEntry,
} from "./sync.js";
import { quizWeekStart, weeklyQuestions } from "./quiz.js";
import { fakeApiClient } from "../testing/fakeApiClient.js";
import { memoryLocalStore } from "../testing/memoryLocalStore.js";

const clock: Clock = { now: () => new Date("2026-10-27T10:00:00Z") };
/** The server's clock in these tests: after every fact, in the quiz week after the earliest answers. */
const NOW = Date.parse("2026-11-04T12:00:00Z");
const ids = (): IdGenerator => {
  let n = 0;
  return { next: () => `f${++n}` };
};
const castle: Poi = { id: "castle", name: "Castle", geofence: { center: { lat: 41.5, lon: 15.33 }, radiusMeters: 50 } };
const question: Question = { id: "castle-1", text: "?", options: ["a", "b", "c"], answer: 1, explanation: "" };
const content = new Map<string, PoiContent>([["castle", { poiId: "castle", subtitle: "", story: "", quiz: [question], verified: false }]]);

const gen = ids();
const visit = (): ProgressFact => visitFact(castle, castle.geofence.center, clock, gen)!;
const answer = (choice: number): ProgressFact => answerFact("castle", question, choice, clock, gen);
const entries = (...facts: ProgressFact[]): OutboxEntry[] => facts.map((fact, i) => ({ seq: i + 1, fact }));
const answerAt = (choice: number, at: string, q: Question = question): ProgressFact => answerFact("castle", q, choice, { now: () => new Date(at) }, gen);

describe("reconcile", () => {
  it("accepts a visit and then a quiz answer", () => {
    const { results, accepted } = reconcile("p1", [], entries(visit(), answer(1)), content, NOW);
    expect(results.map((r) => r.status)).toEqual(["accepted", "accepted"]);
    expect(accepted).toHaveLength(2);
  });

  it("is idempotent: the same fact again is a duplicate and is not stored twice", () => {
    const v = visit();
    const first = reconcile("p1", [], entries(v), content, NOW);
    const second = reconcile(
      "p1",
      first.accepted.map((e) => e.fact),
      entries(v),
      content,
      NOW,
    );
    expect(second.results).toEqual([{ id: v.id, status: "duplicate" }]);
    expect(second.accepted).toEqual([]);
  });

  it("treats a second visit to the same place as a duplicate", () => {
    const { results, accepted } = reconcile("p1", [], entries(visit(), visit()), content, NOW);
    expect(results.map((r) => r.status)).toEqual(["accepted", "duplicate"]);
    expect(accepted).toHaveLength(1);
  });

  it("judges facts in the device's order, however the batch arrives", () => {
    const [v, a] = [visit(), answer(1)];
    const shuffled: OutboxEntry[] = [
      { seq: 2, fact: a },
      { seq: 1, fact: v },
    ];
    expect(reconcile("p1", [], shuffled, content, NOW).results.map((r) => r.status)).toEqual(["accepted", "accepted"]);
  });

  it("rejects what the rules cannot accept", () => {
    const v = visit();
    const reasons = (fact: ProgressFact, held: ProgressFact[] = [v]) => reconcile("p1", held, entries(fact), content, NOW).results[0];
    expect(reasons({ ...answer(1), poiId: "nowhere" })).toMatchObject({ status: "rejected", reason: "unknown-poi" });
    expect(reasons({ ...answer(1), questionId: "nope" } as ProgressFact)).toMatchObject({ reason: "unknown-question" });
    expect(reasons(answer(7))).toMatchObject({ reason: "invalid-choice" });
    expect(reasons({ ...answer(1), at: "yesterday" })).toMatchObject({ reason: "invalid-time" });
    expect(reasons({ ...answer(1), rulesVersion: RULES_VERSION + 1 })).toMatchObject({ reason: "unsupported-rules-version" });
    expect(reasons(answer(1), [])).toMatchObject({ reason: "visit-missing" });
  });

  it("gives the same points as the client derives, from the facts it accepted", () => {
    // A wrong answer, then the right one in the next attempt a week later.
    const facts = [visit(), answerAt(0, "2026-10-27T10:00:00Z"), answerAt(1, "2026-11-04T10:00:00Z")];
    const { accepted } = reconcile("p1", [], entries(...facts), content, NOW);
    const snapshot = snapshotOf(
      accepted.map((e) => e.fact),
      content,
    );
    expect(snapshot).toEqual({ points: STAMP_POINTS + QUIZ_POINTS, stampedPoiIds: ["castle"] });
    expect(snapshot.points).toBe(deriveProgress(facts, content).points);
  });
});

describe("reconcile and the weekly quiz (ADR 0010)", () => {
  const outcome = (r: { status: string; reason?: string }) => (r.status === "rejected" ? r.reason : r.status);

  it("accepts each question once per week, the week starting on Monday 00:00 UTC", () => {
    const v = visit();
    const tuesday = answerAt(0, "2026-10-27T10:00:00Z");
    const sunday = answerAt(1, "2026-11-01T10:00:00Z");
    // Already Monday in Italy, still Sunday in UTC: the same week for the device and the server.
    const sundayNightUtc = answerAt(1, "2026-11-01T23:30:00Z");
    const monday = answerAt(1, "2026-11-02T00:00:01Z");
    const { results } = reconcile("p1", [], entries(v, tuesday, sunday, sundayNightUtc, monday), content, NOW);
    expect(results.map(outcome)).toEqual(["accepted", "accepted", "quiz-locked", "quiz-locked", "accepted"]);
  });

  it("applies the rule to facts already held, whatever the batches", () => {
    const v = visit();
    const held = [v, answerAt(0, "2026-10-27T10:00:00Z")];
    const late = answerAt(1, "2026-10-29T10:00:00Z");
    expect(reconcile("p1", held, entries(late), content, NOW).results[0]).toMatchObject({ status: "rejected", reason: "quiz-locked" });
  });

  it("refuses a question that was not drawn for the player that week", () => {
    const pool = Array.from({ length: 10 }, (_, i): Question => ({ id: `castle-${i + 1}`, text: "?", options: ["a", "b"], answer: 0, explanation: "" }));
    const big = new Map<string, PoiContent>([["castle", { poiId: "castle", subtitle: "", story: "", quiz: pool, verified: false }]]);
    const at = "2026-10-27T10:00:00Z";
    const drawn = weeklyQuestions("p1", big.get("castle")!, quizWeekStart(Date.parse(at)));
    const other = pool.find((q) => !drawn.includes(q))!;
    const facts = [visit(), answerAt(0, at, drawn[0]), answerAt(0, at, other)];
    expect(reconcile("p1", [], entries(...facts), big, NOW).results.map(outcome)).toEqual(["accepted", "accepted", "quiz-locked"]);
  });
});

describe("parseSyncRequest", () => {
  const good = { playerId: "p1", events: [{ seq: 1, fact: visit() }] };

  it("accepts a well-formed request", () => {
    expect(parseSyncRequest(JSON.parse(JSON.stringify(good)))).toEqual({ request: good });
  });

  it("refuses anything else", () => {
    for (const bad of [
      null,
      "x",
      {},
      { playerId: "p" },
      { ...good, playerId: "" },
      { ...good, events: [{ seq: 0, fact: visit() }] },
      { ...good, events: [{ seq: 1, fact: { type: "gift" } }] },
      { ...good, events: [{ seq: 1, fact: { ...visit(), rulesVersion: "1" } }] },
    ]) {
      expect(parseSyncRequest(bad)).toHaveProperty("error");
    }
  });

  it("refuses an oversized request", () => {
    const events = Array.from({ length: MAX_EVENTS_PER_REQUEST + 1 }, (_, i) => ({ seq: i + 1, fact: visit() }));
    expect(parseSyncRequest({ playerId: "p1", events })).toHaveProperty("error");
  });

  it("drops fields it does not know, so nothing unexpected is stored", () => {
    const parsed = parseSyncRequest({ playerId: "p1", events: [{ seq: 1, fact: { ...visit(), lat: 41.5, lon: 15.3 } }] });
    expect(JSON.stringify(parsed)).not.toContain("lat");
  });
});

describe("reconcile and the device's clock (ADR 0010, amended 2026-11-12)", () => {
  const outcome = (r: { status: string; reason?: string } | undefined) => (r?.status === "rejected" ? r.reason : r?.status);

  it("refuses a fact dated after the server's clock, beyond a few minutes of drift", () => {
    const v = visit();
    const drift = { ...v, id: "drift", at: new Date(NOW + MAX_CLOCK_AHEAD_MS - 1000).toISOString() };
    const future = { ...v, id: "future", at: "2030-01-01T00:00:00Z" };
    expect(outcome(reconcile("p1", [], entries(drift), content, NOW).results[0])).toBe("accepted");
    expect(outcome(reconcile("p1", [], entries(future), content, NOW).results[0])).toBe("future-time");
  });

  it("does not open next week's questions to a phone set one week ahead", () => {
    const v = visit();
    const nextWeek = answerAt(1, new Date(NOW + 7 * 24 * 3600_000).toISOString());
    expect(outcome(reconcile("p1", [v], entries(nextWeek), content, NOW).results[0])).toBe("future-time");
  });

  it("accepts answers of the current and the previous quiz week, not older ones", () => {
    const v = visit();
    // NOW is Wednesday 4 November: the current week starts on 2 November, the previous on 26 October.
    const previousWeek = answerAt(1, "2026-10-27T10:00:00Z");
    const twoWeeksAgo = answerAt(1, "2026-10-20T10:00:00Z");
    expect(outcome(reconcile("p1", [v], entries(previousWeek), content, NOW).results[0])).toBe("accepted");
    expect(outcome(reconcile("p1", [v], entries(twoWeeksAgo), content, NOW).results[0])).toBe("answer-too-old");
  });

  it("keeps old visits: a stamp sent after a long time offline still counts", () => {
    const old = { ...visit(), at: "2026-09-01T10:00:00Z" };
    expect(outcome(reconcile("p1", [], entries(old), content, NOW).results[0])).toBe("accepted");
  });
});

describe("syncOutbox", () => {
  const setup = async () => {
    const store = memoryLocalStore();
    const api = fakeApiClient(content);
    await store.appendFact(visit());
    await store.appendFact(answer(1));
    return { store, api };
  };

  it("sends the outbox and empties it", async () => {
    const { store, api } = await setup();
    const outcome = await syncOutbox(store, api, "p1");
    expect(outcome).toMatchObject({ sent: 2, rejected: [], remaining: 0, snapshot: { points: STAMP_POINTS + QUIZ_POINTS } });
    expect(await store.loadPending()).toEqual([]);
    expect(await store.loadFacts()).toHaveLength(2);
    expect(await syncOutbox(store, api, "p1")).toBeUndefined();
  });

  it("keeps a fact refused for now (phone clock ahead) and delivers it once the server's clock catches up", async () => {
    const store = memoryLocalStore();
    let serverNow = Date.parse("2026-10-27T09:00:00Z"); // an hour behind the phone that recorded the visit at 10:00
    const api = fakeApiClient(content, { now: () => new Date(serverNow) });
    await store.appendFact(visit());
    const first = await syncOutbox(store, api, "p1");
    expect(first).toMatchObject({ sent: 1, deferred: 1, rejected: [] });
    expect(await store.loadPending()).toHaveLength(1);
    expect(await store.loadFacts()).toHaveLength(1);
    serverNow = Date.parse("2026-10-27T10:30:00Z");
    expect(await syncOutbox(store, api, "p1")).toMatchObject({ sent: 1, deferred: 0, rejected: [] });
    expect(await store.loadPending()).toEqual([]);
    expect(RETRY_LATER.has("unsupported-rules-version")).toBe(true);
  });

  it("keeps the outbox when the server cannot be reached, and delivers later", async () => {
    const { store, api } = await setup();
    api.faults.failBeforeServer = 2;
    await expect(syncOutbox(store, api, "p1")).rejects.toThrow();
    await expect(syncOutbox(store, api, "p1")).rejects.toThrow();
    expect(await store.loadPending()).toHaveLength(2);
    await syncOutbox(store, api, "p1");
    expect(await store.loadPending()).toEqual([]);
    expect(api.held("p1")).toHaveLength(2);
  });

  it("a lost answer does not double-count: the retry is a duplicate", async () => {
    const { store, api } = await setup();
    api.faults.failAfterServer = 1;
    await expect(syncOutbox(store, api, "p1")).rejects.toThrow();
    expect(api.held("p1")).toHaveLength(2);
    await syncOutbox(store, api, "p1");
    expect(api.held("p1")).toHaveLength(2);
    expect(await store.loadPending()).toEqual([]);
    expect(snapshotOf(api.held("p1"), content).points).toBe(STAMP_POINTS + QUIZ_POINTS);
  });

  it("discards a fact the server refused, and reports it", async () => {
    const store = memoryLocalStore();
    await store.appendFact(visit());
    const refused = { ...answer(1), questionId: "nope" } as ProgressFact;
    await store.appendFact(refused);
    const outcome = await syncOutbox(store, fakeApiClient(content), "p1");
    expect(outcome?.rejected).toEqual([{ id: refused.id, reason: "unknown-question" }]);
    expect(await store.loadPending()).toEqual([]);
    expect(await store.loadFacts()).toHaveLength(1);
  });

  it("sends a long backlog in several batches", async () => {
    const store = memoryLocalStore();
    const api = fakeApiClient(content);
    await store.appendFact(visit());
    for (let i = 0; i < MAX_EVENTS_PER_REQUEST + 20; i++) await store.appendFact(answer(1));
    const first = await syncOutbox(store, api, "p1");
    expect(first).toMatchObject({ sent: MAX_EVENTS_PER_REQUEST, remaining: 21 });
    await syncOutbox(store, api, "p1");
    expect(await store.loadPending()).toEqual([]);
  });
});

describe("restoreProgress (ADR 0005)", () => {
  /** A player who played on another phone: the server holds a visit and a right answer. */
  const playedElsewhere = async () => {
    const api = fakeApiClient(content);
    const other = memoryLocalStore();
    await other.appendFact(visit());
    await other.appendFact(answer(1));
    await syncOutbox(other, api, "p1");
    return api;
  };

  it("brings the server's facts to a new device, confirmed, so the progress matches the server", async () => {
    const api = await playedElsewhere();
    const phone = memoryLocalStore();
    expect(await restoreProgress(phone, api, "p1")).toBe(2);
    expect(await phone.loadPending()).toEqual([]);
    expect(deriveProgress(await phone.loadFacts(), content).points).toBe(snapshotOf(api.held("p1"), content).points);
  });

  it("keeps the facts still in the outbox, which are sent afterwards", async () => {
    const api = await playedElsewhere();
    const phone = memoryLocalStore();
    const local = visit();
    await phone.appendFact(local);
    await restoreProgress(phone, api, "p1");
    expect((await phone.loadFacts()).map((f) => f.id)).toEqual(expect.arrayContaining([local.id, ...api.held("p1").map((f) => f.id)]));
    expect((await phone.loadPending()).map((e) => e.fact.id)).toEqual([local.id]);
    // The second visit to the same place is a duplicate for the server: confirmed, counted once.
    expect(await syncOutbox(phone, api, "p1")).toMatchObject({ rejected: [], remaining: 0 });
    expect(deriveProgress(await phone.loadFacts(), content).stamped.size).toBe(1);
  });

  it("takes a fact out of the outbox when the server already has it (the answer to the sync was lost)", async () => {
    const api = fakeApiClient(content);
    const phone = memoryLocalStore();
    await phone.appendFact(visit());
    api.faults.failAfterServer = 1;
    await expect(syncOutbox(phone, api, "p1")).rejects.toThrow();
    expect(await phone.loadPending()).toHaveLength(1);
    expect(await restoreProgress(phone, api, "p1")).toBe(0);
    expect(await phone.loadPending()).toEqual([]);
  });

  it("follows a reset made on another device: confirmed facts go, unsent ones stay", async () => {
    const api = await playedElsewhere();
    const phone = memoryLocalStore();
    await restoreProgress(phone, api, "p1");
    const unsent = answer(2);
    await phone.appendFact(unsent);
    await resetProgress(memoryLocalStore(), api, "p1");
    expect(await restoreProgress(phone, api, "p1")).toBe(2);
    expect((await phone.loadFacts()).map((f) => f.id)).toEqual([unsent.id]);
    expect(await phone.loadPending()).toHaveLength(1);
  });

  it("changes nothing when run again, and leaves the device as it was when the server is unreachable", async () => {
    const api = await playedElsewhere();
    const phone = memoryLocalStore();
    await restoreProgress(phone, api, "p1");
    expect(await restoreProgress(phone, api, "p1")).toBe(0);
    expect(await phone.loadFacts()).toHaveLength(2);
    api.faults.failBeforeServer = 1;
    const offline = memoryLocalStore();
    await expect(restoreProgress(offline, api, "p1")).rejects.toThrow();
    expect(await offline.loadFacts()).toEqual([]);
  });
});

describe("resetProgress", () => {
  it("erases the server's copy and then the device's", async () => {
    const api = fakeApiClient(content);
    const phone = memoryLocalStore();
    await phone.appendFact(visit());
    await syncOutbox(phone, api, "p1");
    await resetProgress(phone, api, "p1");
    expect(api.held("p1")).toEqual([]);
    expect(await phone.loadFacts()).toEqual([]);
    expect(await restoreProgress(phone, api, "p1")).toBe(0);
  });

  it("changes nothing when the server cannot be reached", async () => {
    const api = fakeApiClient(content);
    const phone = memoryLocalStore();
    await phone.appendFact(visit());
    await syncOutbox(phone, api, "p1");
    api.faults.failBeforeServer = 1;
    await expect(resetProgress(phone, api, "p1")).rejects.toThrow();
    expect(await phone.loadFacts()).toHaveLength(1);
    expect(api.held("p1")).toHaveLength(1);
  });
});

describe("parseFactList", () => {
  it("keeps the well-formed facts and drops the rest", () => {
    const v = visit();
    expect(parseFactList(JSON.parse(JSON.stringify({ facts: [v, { type: "gift" }, null] })))).toEqual([v]);
    expect(parseFactList([v])).toBeUndefined();
    expect(parseFactList({ facts: "x" })).toBeUndefined();
  });
});

describe("retryDelayMs", () => {
  it("doubles from 2 seconds and stops at 5 minutes", () => {
    expect([0, 1, 2, 3].map(retryDelayMs)).toEqual([2000, 4000, 8000, 16000]);
    expect(retryDelayMs(50)).toBe(300000);
  });
});
