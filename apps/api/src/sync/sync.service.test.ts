import { describe, expect, it } from "vitest";
import { UnauthorizedException } from "@nestjs/common";
import {
  answerFact,
  luceraContentById,
  luceraPois,
  parseSyncRequest,
  quizWeekStart,
  STAMP_POINTS,
  QUIZ_POINTS,
  visitFact,
  weeklyQuestions,
  type Clock,
  type OutboxEntry,
} from "@sapd/game-core";
import { InMemoryFactRepository } from "./factRepository.js";
import { SyncService } from "./sync.service.js";

const clock: Clock = { now: () => new Date("2026-10-27T10:00:00Z") };
let n = 0;
const ids = { next: () => `id${++n}` };
const poi = luceraPois[0]!;
// One of the questions drawn for player p1 in the week of the clock (ADR 0010).
const question = weeklyQuestions("p1", luceraContentById.get(poi.id)!, quizWeekStart(clock.now().getTime()))[0]!;

const request = (playerId: string, ...facts: OutboxEntry["fact"][]) => ({ playerId, events: facts.map((fact, i) => ({ seq: i + 1, fact })) });

describe("SyncService", () => {
  it("stores accepted facts and answers with the authoritative snapshot", async () => {
    const service = new SyncService(new InMemoryFactRepository(), clock);
    const visit = visitFact(poi, poi.geofence.center, clock, ids)!;
    const right = answerFact(poi.id, question, question.answer, clock, ids);
    const response = await service.sync(request("p1", visit, right));
    expect(response.results.map((r) => r.status)).toEqual(["accepted", "accepted"]);
    expect(response.snapshot).toEqual({ points: STAMP_POINTS + QUIZ_POINTS, stampedPoiIds: [poi.id] });
  });

  it("is idempotent across requests, and players do not see each other", async () => {
    const service = new SyncService(new InMemoryFactRepository(), clock);
    const visit = visitFact(poi, poi.geofence.center, clock, ids)!;
    await service.sync(request("p1", visit));
    const again = await service.sync(request("p1", visit));
    expect(again.results).toEqual([{ id: visit.id, status: "duplicate" }]);
    expect(again.snapshot.points).toBe(STAMP_POINTS);
    const other = await service.sync(request("p2", { ...visit, id: "x" }));
    expect(other.snapshot.points).toBe(STAMP_POINTS);
  });

  it("returns the player's accepted facts for a restore, and the reset erases them", async () => {
    const service = new SyncService(new InMemoryFactRepository(), clock);
    const visit = visitFact(poi, poi.geofence.center, clock, ids)!;
    await service.sync(request("p1", visit));
    await service.sync(request("p2", { ...visit, id: "other" }));
    expect(await service.facts("p1")).toEqual([visit]);
    await service.clear("p1");
    expect(await service.facts("p1")).toEqual([]);
    expect(await service.facts("p2")).toHaveLength(1);
  });

  it("judges two syncs of the same player one after the other: a question is not answered twice in a week", async () => {
    // A repository that yields between reading and writing, as PostgreSQL does.
    const repository = new InMemoryFactRepository();
    const load = repository.load.bind(repository);
    repository.load = async (playerId) => {
      const facts = await load(playerId);
      await new Promise((resolve) => setTimeout(resolve, 5));
      return facts;
    };
    const service = new SyncService(repository, clock);
    const visit = visitFact(poi, poi.geofence.center, clock, ids)!;
    await service.sync(request("p1", visit));
    const wrong = answerFact(poi.id, question, (question.answer + 1) % question.options.length, clock, ids);
    const right = answerFact(poi.id, question, question.answer, clock, ids);
    const [a, b] = await Promise.all([service.sync(request("p1", wrong)), service.sync(request("p1", right))]);
    expect([a.results[0]?.status, b.results[0]?.status]).toEqual(["accepted", "rejected"]);
    expect((await service.facts("p1")).filter((f) => f.type === "quiz:answered")).toHaveLength(1);
  });

  it("works on what came through the JSON body parser", async () => {
    const service = new SyncService(new InMemoryFactRepository(), clock);
    const visit = visitFact(poi, poi.geofence.center, clock, ids)!;
    const parsed = parseSyncRequest(JSON.parse(JSON.stringify(request("p1", visit))));
    if (!("request" in parsed)) throw new Error("should parse");
    expect((await service.sync(parsed.request)).results[0]?.status).toBe("accepted");
  });
});

describe("SyncService and a deleted account", () => {
  it("stores nothing and answers 401 when the account was deleted while a device still synced", async () => {
    // PostgreSQL refuses the insert with a foreign-key violation (facts belong to players, ON DELETE CASCADE).
    const repository = new InMemoryFactRepository();
    repository.save = () => Promise.reject(Object.assign(new Error("insert violates foreign key"), { code: "23503" }));
    const service = new SyncService(repository, clock);
    const visit = visitFact(poi, poi.geofence.center, clock, ids)!;
    await expect(service.sync(request("gone", visit))).rejects.toThrow(UnauthorizedException);
  });
});
