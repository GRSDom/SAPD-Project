import { createParamDecorator, Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from "@nestjs/common";
import jwt from "jsonwebtoken";

/** The player a request was made by, taken from a verified access token (ADR 0008). */
export interface AuthenticatedPlayer {
  readonly id: string;
}

interface RequestWithPlayer {
  readonly headers: Record<string, string | string[] | undefined>;
  player?: AuthenticatedPlayer;
}

/**
 * Checks `Authorization: Bearer <access token>` and returns the player it names. Only the
 * access secret is accepted, so a refresh token cannot be used as an access token, and only
 * HS256, the algorithm the tokens are signed with.
 */
export function verifyAccessToken(header: string | string[] | undefined): AuthenticatedPlayer {
  const value = Array.isArray(header) ? header[0] : header;
  const token = value?.startsWith("Bearer ") ? value.slice("Bearer ".length).trim() : "";
  const secret = process.env["JWT_ACCESS_SECRET"];
  if (!token || !secret) throw new UnauthorizedException("Accesso richiesto");
  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (typeof payload === "string" || typeof payload.sub !== "string" || payload.sub === "") throw new Error("no subject");
    return { id: payload.sub };
  } catch {
    throw new UnauthorizedException("Sessione scaduta. Accedi di nuovo.");
  }
}

/** Protects a route: the identity of the player is the token's subject, never a field of the body. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithPlayer>();
    request.player = verifyAccessToken(request.headers["authorization"]);
    return true;
  }
}

/** The authenticated player, in a route protected by `JwtAuthGuard`. */
export const CurrentPlayer = createParamDecorator((_data: unknown, context: ExecutionContext): AuthenticatedPlayer => {
  const player = context.switchToHttp().getRequest<RequestWithPlayer>().player;
  if (!player) throw new UnauthorizedException("Accesso richiesto");
  return player;
});
