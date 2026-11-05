import { BadRequestException, Body, Controller, ForbiddenException, HttpCode, Post, UseGuards } from "@nestjs/common";
import { parseSyncRequest, type SyncResponse } from "@sapd/game-core";
import { CurrentPlayer, JwtAuthGuard, type AuthenticatedPlayer } from "../auth/jwt-auth.guard.js";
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
}
