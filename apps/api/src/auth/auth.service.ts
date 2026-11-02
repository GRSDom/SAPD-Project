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

function makeTokens(payload: Omit<JwtPayload, "iat" | "exp"> & { avatarId?: string }): AuthTokens {
  const accessSecret = requireSecret("JWT_ACCESS_SECRET");
  const refreshSecret = requireSecret("JWT_REFRESH_SECRET");
  const accessToken = jwt.sign(payload, accessSecret, { expiresIn: ACCESS_TTL });
  const refreshToken = jwt.sign({ sub: payload.sub, nickname: payload.nickname, email: payload.email, avatarId: payload.avatarId }, refreshSecret, { expiresIn: REFRESH_TTL });
  return {
    accessToken,
    refreshToken,
    player: { id: payload.sub, nickname: payload.nickname, email: payload.email, avatarId: payload.avatarId },
  };
}

@Injectable()
export class AuthService {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) { }

  async register(nickname: string, email: string, password: string): Promise<AuthTokens> {
    const emailExists = await this.users.emailExists(email);
    if (emailExists) throw new ConflictException("Email già registrata");

    const nickCheck = await this.users["pool"].query(
      "SELECT id FROM players WHERE LOWER(nickname) = LOWER($1)",
      [nickname]
    );
    if (nickCheck.rows.length > 0) {
      throw new ConflictException("Nickname già presente");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const id = crypto.randomUUID();

    try {
      const player = await this.users.create(id, nickname, email, passwordHash);
      return makeTokens({ sub: player.id, nickname: player.nickname, email: player.email, avatarId: player.avatar_id });
    } catch (error: any) {
      if (error.code === "23505") {
        if (error.constraint?.includes("email") || error.detail?.includes("email")) {
          throw new ConflictException("Email già registrata");
        }
        throw new ConflictException("Nickname già presente");
      }
      throw error;
    }
  }

  async login(email: string, password: string): Promise<AuthTokens> {
    const player = await this.users.findByEmail(email);
    if (!player) throw new UnauthorizedException("Credenziali non valide");

    const match = await bcrypt.compare(password, player.password_hash);
    if (!match) throw new UnauthorizedException("Credenziali non valide");

    return makeTokens({ sub: player.id, nickname: player.nickname, email: player.email, avatarId: player.avatar_id });
  }

  async updateProfile(id: string, nickname: string, email: string, avatarId: string): Promise<AuthTokens> {
    const existingEmail = await this.users.findByEmail(email);
    // CORRETTO: ora è existingEmail con la E maiuscola
    if (existingEmail && existingEmail.id !== id) {
      throw new ConflictException("Email già in uso da un altro account");
    }

    const nickCheck = await this.users["pool"].query(
      "SELECT id FROM players WHERE LOWER(nickname) = LOWER($1) AND id != $2",
      [nickname, id]
    );
    if (nickCheck.rows.length > 0) {
      throw new ConflictException("Nickname già presente");
    }

    try {
      const player = await this.users.updateProfile(id, nickname, email, avatarId);
      return makeTokens({ sub: player.id, nickname: player.nickname, email: player.email, avatarId: player.avatar_id });
    } catch (error: any) {
      if (error.code === "23505") {
        if (error.constraint?.includes("email") || error.detail?.includes("email")) {
          throw new ConflictException("Email già in uso da un altro account");
        }
        throw new ConflictException("Nickname già presente");
      }
      throw error;
    }
  }

  async changePassword(id: string, oldPass: string, newPass: string): Promise<void> {
    const res = await this.users["pool"].query("SELECT email FROM players WHERE id = $1", [id]);
    const email = res.rows[0]?.email;
    if (!email) throw new UnauthorizedException("Utente non trovato");

    const player = await this.users.findByEmail(email);
    if (!player || !(await bcrypt.compare(oldPass, player.password_hash))) {
      throw new UnauthorizedException("Password attuale non corretta");
    }
    const newHash = await bcrypt.hash(newPass, BCRYPT_ROUNDS);
    await this.users.updatePassword(id, newHash);
  }

  async deleteAccount(email: string, password: string): Promise<void> {
    const player = await this.users.findByEmail(email);
    if (!player || !(await bcrypt.compare(password, player.password_hash))) {
      throw new UnauthorizedException("Credenziali non valide");
    }
    await this.users.deleteAccount(player.id);
  }

  refresh(token: string): AuthTokens {
    let payload: any;
    try {
      payload = jwt.verify(token, requireSecret("JWT_REFRESH_SECRET"));
    } catch {
      throw new UnauthorizedException("Token non valido o scaduto");
    }
    return makeTokens({
      sub: payload.sub,
      nickname: payload.nickname ?? "",
      email: payload.email ?? "",
      avatarId: payload.avatarId,
    });
  }
}