import { ConflictException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { AuthTokens, JwtPayload } from "./auth.types.js";
import { USER_REPOSITORY } from "./auth.tokens.js";
import type { UserRepository } from "./userRepository.js";

const BCRYPT_ROUNDS = 12;
const ACCESS_TTL = "15m";
const REFRESH_TTL = "7d";

function requireSecret(name: string): string {
  const val = process.env[name];
  if (!val) throw new Error(`Missing env var ${name}`);
  return val;
}

function makeTokens(payload: Omit<JwtPayload, "iat" | "exp">): AuthTokens {
  const accessSecret = requireSecret("JWT_ACCESS_SECRET");
  const refreshSecret = requireSecret("JWT_REFRESH_SECRET");
  const accessToken = jwt.sign(payload, accessSecret, { expiresIn: ACCESS_TTL });
  const refreshToken = jwt.sign({ sub: payload.sub }, refreshSecret, { expiresIn: REFRESH_TTL });
  return {
    accessToken,
    refreshToken,
    player: { id: payload.sub, nickname: payload.nickname, email: payload.email },
  };
}

@Injectable()
export class AuthService {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  async register(nickname: string, email: string, password: string): Promise<AuthTokens> {
    const exists = await this.users.emailExists(email);
    if (exists) throw new ConflictException("Email già registrata");

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    // player id: random uuid-like string; no Date.now() (AGENTS.md rule)
    const id = crypto.randomUUID();
    const player = await this.users.create(id, nickname, email, passwordHash);

    return makeTokens({ sub: player.id, nickname: player.nickname, email: player.email });
  }

  async login(email: string, password: string): Promise<AuthTokens> {
    const player = await this.users.findByEmail(email);
    if (!player) throw new UnauthorizedException("Credenziali non valide");

    const match = await bcrypt.compare(password, player.password_hash);
    if (!match) throw new UnauthorizedException("Credenziali non valide");

    return makeTokens({ sub: player.id, nickname: player.nickname, email: player.email });
  }

  refresh(token: string): AuthTokens {
    let payload: { sub: string };
    try {
      payload = jwt.verify(token, requireSecret("JWT_REFRESH_SECRET")) as { sub: string };
    } catch {
      throw new UnauthorizedException("Token non valido o scaduto");
    }
    // We don't store refresh tokens server-side (stateless): just issue new ones.
    // Revocation (e.g., on logout) is left to a future ADR.
    const accessSecret = requireSecret("JWT_ACCESS_SECRET");
    const refreshSecret = requireSecret("JWT_REFRESH_SECRET");
    const accessToken = jwt.sign({ sub: payload.sub }, accessSecret, { expiresIn: ACCESS_TTL });
    const refreshToken = jwt.sign({ sub: payload.sub }, refreshSecret, { expiresIn: REFRESH_TTL });
    return {
      accessToken,
      refreshToken,
      player: { id: payload.sub, nickname: "", email: "" }, // caller must not rely on nickname/email from refresh
    };
  }
}
