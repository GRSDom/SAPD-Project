import { describe, expect, it } from "vitest";
import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { InMemoryFactRepository } from "./factRepository.js";
import { SyncController } from "./sync.controller.js";
import { SyncService } from "./sync.service.js";

const visit = { type: "poi:visited", id: "v1", poiId: "fasani", at: "2026-11-05T10:00:00.000Z", rulesVersion: 1 };
const body = (playerId: string) => ({ playerId, events: [{ seq: 1, fact: visit }] });

describe("SyncController", () => {
  const setup = () => {
    const facts = new InMemoryFactRepository();
    return { facts, controller: new SyncController(new SyncService(facts)) };
  };

  it("stores the facts of the player of the token", async () => {
    const { facts, controller } = setup();
    const response = await controller.post(body("me"), { id: "me" });
    expect(response.results[0]?.status).toBe("accepted");
    expect(await facts.load("me")).toHaveLength(1);
  });

  it("refuses a body that names another player and stores nothing", async () => {
    const { facts, controller } = setup();
    await expect(controller.post(body("someone-else"), { id: "me" })).rejects.toThrow(ForbiddenException);
    expect(await facts.load("someone-else")).toEqual([]);
    expect(await facts.load("me")).toEqual([]);
  });

  it("refuses a malformed body", async () => {
    const { controller } = setup();
    await expect(controller.post({ playerId: "me" }, { id: "me" })).rejects.toThrow(BadRequestException);
  });
});
