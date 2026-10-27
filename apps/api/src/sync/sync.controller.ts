import { BadRequestException, Body, Controller, HttpCode, Post } from "@nestjs/common";
import { parseSyncRequest, type SyncResponse } from "@sapd/game-core";
import { SyncService } from "./sync.service.js";

@Controller("sync")
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  /** The body is untrusted: game-core checks its shape before anything else touches it. */
  @Post()
  @HttpCode(200)
  async post(@Body() body: unknown): Promise<SyncResponse> {
    const parsed = parseSyncRequest(body);
    if ("error" in parsed) throw new BadRequestException(parsed.error);
    return this.sync.sync(parsed.request);
  }
}
