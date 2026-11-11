import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Post, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { parseSyncRequest, type ProgressFact, type SyncResponse } from "@sapd/game-core";
import { CurrentPlayer, JwtAuthGuard, type AuthenticatedPlayer } from "../auth/jwt-auth.guard.js";
import { SENSITIVE_LIMIT } from "../rate-limits.js";
import { SyncService } from "./sync.service.js";

@Controller("sync")
@UseGuards(JwtAuthGuard)
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  /**
   * The body is untrusted: game-core checks its shape before anything else touches it. The facts
   * are stored for the player of the token, and a body that names another player is refused.
   */
  @Post()
  @HttpCode(200)
  async post(@Body() body: unknown, @CurrentPlayer() player: AuthenticatedPlayer): Promise<SyncResponse> {
    const parsed = parseSyncRequest(body);
    if ("error" in parsed) throw new BadRequestException(parsed.error);
    if (parsed.request.playerId !== player.id) throw new ForbiddenException("playerId non corrisponde all'account");
    return this.sync.sync(parsed.request);
  }

  /** Every fact accepted for the player of the token, so a device can restore the progress (ADR 0005). */
  @Get()
  async facts(@CurrentPlayer() player: AuthenticatedPlayer): Promise<{ readonly facts: readonly ProgressFact[] }> {
    return { facts: await this.sync.facts(player.id) };
  }

  /** The player's reset: erases every fact of the player of the token. */
  @Delete()
  @HttpCode(204)
  @Throttle(SENSITIVE_LIMIT)
  async clear(@CurrentPlayer() player: AuthenticatedPlayer): Promise<void> {
    await this.sync.clear(player.id);
  }
}
