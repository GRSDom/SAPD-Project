import { describe, expect, it } from "vitest";
import type { ProgressFact } from "../domain/progress.js";
import { memoryLocalStore } from "./memoryLocalStore.js";

const visit = (id: string, poiId: string): ProgressFact => ({ type: "poi:visited", id, poiId, at: "2026-10-27T10:00:00.000Z", rulesVersion: 1 });

describe("memoryLocalStore", () => {
  it("returns the facts in the order they were appended", async () => {
    const store = memoryLocalStore();
    await store.appendFact(visit("a", "castle"));
    await store.appendFact(visit("b", "gate"));
    expect((await store.loadFacts()).map((f) => f.id)).toEqual(["a", "b"]);
  });

  it("ignores a fact whose id is already stored", async () => {
    const store = memoryLocalStore();
    await store.appendFact(visit("a", "castle"));
    await store.appendFact(visit("a", "castle"));
    expect(await store.loadFacts()).toHaveLength(1);
  });

  it("starts from the given facts and can be cleared", async () => {
    const store = memoryLocalStore([visit("a", "castle")]);
    expect(await store.loadFacts()).toHaveLength(1);
    await store.clearFacts();
    expect(await store.loadFacts()).toEqual([]);
  });

  it("does not let callers change the stored facts through the returned array", async () => {
    const store = memoryLocalStore([visit("a", "castle")]);
    const loaded = (await store.loadFacts()) as ProgressFact[];
    loaded.push(visit("b", "gate"));
    expect(await store.loadFacts()).toHaveLength(1);
  });

  it("keeps new facts in the outbox until they are confirmed, and starts with confirmed ones", async () => {
    const store = memoryLocalStore([visit("a", "castle")]);
    expect(await store.loadPending()).toEqual([]);
    await store.appendFact(visit("b", "gate"));
    await store.appendFact(visit("c", "tower"));
    expect((await store.loadPending()).map((e) => [e.seq, e.fact.id])).toEqual([
      [2, "b"],
      [3, "c"],
    ]);
    await store.markSynced(["b"]);
    expect((await store.loadPending()).map((e) => e.fact.id)).toEqual(["c"]);
    expect(await store.loadFacts()).toHaveLength(3);
  });

  it("discards refused facts", async () => {
    const store = memoryLocalStore();
    await store.appendFact(visit("a", "castle"));
    await store.discard(["a"]);
    expect(await store.loadFacts()).toEqual([]);
    expect(await store.loadPending()).toEqual([]);
  });
});
