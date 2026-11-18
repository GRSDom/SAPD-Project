import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import type { AuthTokens, GoogleLinkNeeded, GoogleProfileNeeded, JwtPayload } from "./auth.types.js";
import { USER_REPOSITORY } from "./auth.tokens.js";
import type { PlayerRow, UserRepository } from "./userRepository.js";
import { GOOGLE_VERIFIER, type GoogleTokenVerifier } from "./googleIdentity.js";
import { FACT_REPOSITORY, type FactRepository } from "../sync/factRepository.js";
import { MAILER, type Mailer, type MailMessage } from "../mail/mailer.js";
import { googleAccountEmail, resetEmail } from "../mail/messages.js";
import { createHash, randomBytes } from "node:crypto";

/** Injection token of the app's public address, used in the links of the emails. */
export const APP_URL = "APP_URL";

/** How long the link in a reset email works. */
export const RESET_TOKEN_TTL_MS = 30 * 60_000;
/** At most one reset email per account in this time, whatever the rate limit per address allows. */
export const RESET_EMAIL_EVERY_MS = 2 * 60_000;

const hashToken = (token: string) => createHash("sha256").update(token, "utf8").digest("hex");

/** 32 random bytes for the link (base64url), and the hash the database keeps instead. */
function randomToken(): { value: string; hash: string } {
  const value = randomBytes(32).toString("base64url");
  return { value, hash: hashToken(value) };
}

/** The fields of a PostgreSQL error that this service reads (unique-violation handling). */
interface PgError {
  code?: string;
  constraint?: string;
  detail?: string;
}

const BCRYPT_ROUNDS = 12;

/**
 * A wrong password inside a signed-in session (change password, change email, delete account) is
 * 403, not 401: the client reads 401 as "the access token expired", refreshes and sends the request
 * again, so one typo cost two attempts against the rate limit and could even end the session.
 */
/** The fields of a profile save; the ones left out keep their stored value. */
export interface ProfileChanges {
  readonly nickname?: string;
  readonly email?: string;
  readonly avatarId?: string;
  readonly introSeen?: boolean;
  readonly currentPassword?: string;
}

const wrongPassword = () => new ForbiddenException("Password attuale non corretta");
const ACCESS_TTL = "15m";
const REFRESH_TTL = "7d";

function requireSecret(name: string): string {
  const val = process.env[name];

  if (!val) {
    throw new Error(`Missing env var ${name}`);
  }

  return val;
}

function makeTokens(payload: Omit<JwtPayload, "iat" | "exp">): AuthTokens {
  const accessSecret = requireSecret("JWT_ACCESS_SECRET");
  const refreshSecret = requireSecret("JWT_REFRESH_SECRET");

  const accessToken = jwt.sign(payload, accessSecret, { expiresIn: ACCESS_TTL });

  const refreshToken = jwt.sign(payload, refreshSecret, { expiresIn: REFRESH_TTL });

  return {
    accessToken,
    refreshToken,
    player: {
      id: payload.sub,
      nickname: payload.nickname,
      email: payload.email,
      avatarId: payload.avatarId,
      introSeen: payload.introSeen,
      hasPassword: payload.hasPassword ?? true,
    },
  };
}

/** The tokens of a player, whatever the way they signed in (password or Google). */
function tokensFor(player: PlayerRow): AuthTokens {
  return makeTokens({
    sub: player.id,
    nickname: player.nickname,
    email: player.email,
    avatarId: player.avatar_id,
    introSeen: player.intro_seen,
    hasPassword: player.password_hash !== null,
  });
}

/** A nickname proposal from the Google name: letters, digits and spaces, at most 20 characters. */
function nicknameFrom(name: string | undefined, email: string): string {
  const base = (name ?? email.split("@")[0] ?? "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .trim();
  return base.slice(0, 20) || "Esploratore";
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly users: UserRepository,
    @Inject(FACT_REPOSITORY)
    private readonly facts: FactRepository,
    @Inject(GOOGLE_VERIFIER)
    private readonly google: GoogleTokenVerifier | null = null,
    /** Null when no email service is configured: the email reset then answers 503. */
    @Optional()
    @Inject(MAILER)
    private readonly mailer: Mailer | null = null,
    /** Where the links in the emails point: the app's public address, from configuration (APP_URL). */
    @Optional()
    @Inject(APP_URL)
    private readonly appUrl: string = "http://localhost:5173",
  ) {}

  /**
   * Starts a password reset by email (ADR 0012). The answer is the same whether the email has an
   * account or not, and the email is sent without waiting for it, so neither the answer nor its
   * timing tells who plays. One email every RESET_EMAIL_EVERY_MS per account at most.
   */
  async requestPasswordReset(email: string): Promise<void> {
    if (!this.mailer) throw new ServiceUnavailableException("Il recupero della password via email non è attivo");
    const player = await this.users.findByEmail(email);
    if (!player) return;
    const last = await this.users.lastPasswordResetAt(player.id);
    if (last && Date.now() - last.getTime() < RESET_EMAIL_EVERY_MS) return;

    let message: MailMessage;
    if (player.password_hash === null) {
      // Nothing to reset: say how this account signs in. Recorded too, for the one-email-every-few-minutes rule.
      await this.users.createPasswordReset(player.id, randomToken().hash, new Date());
      message = googleAccountEmail(player.email, this.appUrl);
    } else {
      const token = randomToken();
      await this.users.createPasswordReset(player.id, token.hash, new Date(Date.now() + RESET_TOKEN_TTL_MS));
      message = resetEmail(player.email, `${this.appUrl}/?reset=${token.value}`);
    }
    // Not awaited: a slow mail service must not make a known address answer later than an unknown one.
    this.mailer.send(message).catch((error: unknown) => {
      console.error(`[mail] reset email not sent: ${error instanceof Error ? error.message : "unknown error"}`);
    });
  }

  /** Sets a new password with the token of a reset email; the token works once and for RESET_TOKEN_TTL_MS. */
  async resetPassword(token: string, newPass: string): Promise<void> {
    const playerId = await this.users.consumePasswordReset(hashToken(token));
    if (!playerId) throw new BadRequestException("Il link non è valido o è scaduto: chiedine uno nuovo");
    await this.users.updatePassword(playerId, await bcrypt.hash(newPass, BCRYPT_ROUNDS));
  }

  /** `privacyVersion` is the notice the player accepted; it is stored with the time of acceptance. */
  async register(
    nickname: string,
    email: string,
    password: string,
    /** Only from clients older than the email reset (ADR 0012); new accounts recover by email. */
    security: { readonly question: string; readonly answer: string } | null,
    privacyVersion: string,
  ): Promise<AuthTokens> {
    const emailExists = await this.users.emailExists(email);

    if (emailExists) {
      throw new ConflictException("Email già registrata");
    }

    if (await this.users.nicknameTaken(nickname)) {
      throw new ConflictException("Nickname già presente");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const securityAnswerHash = security ? await bcrypt.hash(security.answer.trim().toLowerCase(), BCRYPT_ROUNDS) : null;

    const id = crypto.randomUUID();

    try {
      const player = await this.users.create(id, nickname, email, passwordHash, security?.question.trim() ?? null, securityAnswerHash, privacyVersion);

      return tokensFor(player);
    } catch (error) {
      const pgError = error as PgError;
      if (pgError.code === "23505") {
        if (pgError.constraint?.includes("email") || pgError.detail?.includes("email")) {
          throw new ConflictException("Email già registrata");
        }

        throw new ConflictException("Nickname già presente");
      }

      throw error;
    }
  }

  async login(email: string, password: string): Promise<AuthTokens> {
    const player = await this.users.findByEmail(email);

    if (!player) {
      throw new UnauthorizedException("Credenziali non valide");
    }

    // An account that signs in with Google has no password: same answer as a wrong one.
    const match = player.password_hash !== null && (await bcrypt.compare(password, player.password_hash));

    if (!match) {
      throw new UnauthorizedException("Credenziali non valide");
    }

    return tokensFor(player);
  }

  /**
   * Changing the email of an account with a password needs that password: the email is how the
   * account is recovered and how Google finds it (ADR 0011), so a stolen session must not be able
   * to move it. An account that signs in with Google keeps Google's email.
   */
  async updateProfile(id: string, changes: ProfileChanges): Promise<AuthTokens> {
    const player = await this.users.findById(id);
    if (!player) throw new UnauthorizedException("Account non trovato");
    // What the device did not send keeps the value stored here.
    const nickname = changes.nickname ?? player.nickname;
    const email = changes.email ?? player.email;
    const avatarId = changes.avatarId ?? player.avatar_id;
    const { introSeen, currentPassword } = changes;

    if (email !== player.email) {
      if (player.password_hash === null) throw new BadRequestException("Il tuo account entra con Google: l'email è quella del tuo account Google");
      if (currentPassword === undefined || !(await bcrypt.compare(currentPassword, player.password_hash))) throw wrongPassword();
    }

    const existingEmail = await this.users.findByEmail(email);

    if (existingEmail && existingEmail.id !== id) {
      throw new ConflictException("Email già in uso da un altro account");
    }

    if (await this.users.nicknameTaken(nickname, id)) {
      throw new ConflictException("Nickname già presente");
    }

    try {
      const updated = await this.users.updateProfile(id, nickname, email, avatarId, introSeen);
      if (!updated) throw new UnauthorizedException("Account non trovato");
      return tokensFor(updated);
    } catch (error) {
      const pgError = error as PgError;
      if (pgError.code === "23505") {
        if (pgError.constraint?.includes("email") || pgError.detail?.includes("email")) {
          throw new ConflictException("Email già in uso da un altro account");
        }

        throw new ConflictException("Nickname già presente");
      }

      throw error;
    }
  }

  async changePassword(id: string, oldPass: string, newPass: string): Promise<void> {
    const player = await this.users.findById(id);

    if (!player) {
      throw new UnauthorizedException("Utente non trovato");
    }

    if (player.password_hash === null) {
      throw new BadRequestException("Questo account entra con Google: non ha una password da cambiare");
    }

    if (!(await bcrypt.compare(oldPass, player.password_hash))) {
      throw wrongPassword();
    }

    const newHash = await bcrypt.hash(newPass, BCRYPT_ROUNDS);

    await this.users.updatePassword(id, newHash);
  }

  /**
   * Deletes the account of the authenticated player after the password is confirmed, together
   * with every fact of that player: erasing only the account would leave the personal data
   * (visits and answers with dates) in the leaderboard. The player row goes first and its facts go
   * with it (foreign key ON DELETE CASCADE, one statement); from then on a sync still in flight
   * from another device is refused instead of writing the facts back.
   */
  async deleteAccount(id: string, password: string | undefined, confirmEmail?: string): Promise<void> {
    const player = await this.users.findById(id);

    // With a password, the password confirms; a Google-only account confirms by typing its email.
    const confirmed =
      player !== null &&
      (player.password_hash !== null
        ? password !== undefined && (await bcrypt.compare(password, player.password_hash))
        : confirmEmail !== undefined && confirmEmail.trim().toLowerCase() === player.email);

    if (!player) throw new UnauthorizedException("Account non trovato");
    if (!confirmed) throw new ForbiddenException("Credenziali non valide");

    await this.users.deleteAccount(player.id);
    // Already gone with the cascade in PostgreSQL; the in-memory repository (tests) needs it.
    await this.facts.deleteAll(player.id);
  }

  async getSecurityQuestion(email: string): Promise<{ securityQuestion: string }> {
    const player = await this.users.findByEmail(email.toLowerCase());

    if (!player || !player.security_question) {
      throw new UnauthorizedException("Account non trovato o senza domanda segreta");
    }

    return {
      securityQuestion: player.security_question,
    };
  }

  async verifySecurityAnswer(email: string, securityAnswer: string): Promise<{ success: boolean }> {
    const player = await this.users.findByEmail(email.toLowerCase());

    if (!player || !player.security_answer_hash) {
      throw new UnauthorizedException("Risposta non corretta");
    }

    const valid = await bcrypt.compare(securityAnswer.trim().toLowerCase(), player.security_answer_hash);

    if (!valid) {
      throw new UnauthorizedException("Risposta non corretta");
    }

    return { success: true };
  }

  async resetPasswordWithQuestion(email: string, securityAnswer: string, newPass: string): Promise<void> {
    const player = await this.users.findByEmail(email.toLowerCase());

    if (!player || !player.security_answer_hash) {
      throw new UnauthorizedException("Risposta non corretta");
    }

    const valid = await bcrypt.compare(securityAnswer.trim().toLowerCase(), player.security_answer_hash);

    if (!valid) {
      throw new UnauthorizedException("Risposta non corretta");
    }

    const newHash = await bcrypt.hash(newPass, BCRYPT_ROUNDS);

    await this.users.updatePassword(player.id, newHash);
  }

  /**
   * Sign in with Google (ADR 0011). The ID token proves who the player is; the session is then ours,
   * as for a password login. A Google account is found by its id. A new player first chooses a
   * nickname and accepts the notice (`profile`). When the verified Google email belongs to an
   * account created with a password, Google is linked only with that account's password (`link`):
   * the email of a password account was never verified, so linking on the email alone let whoever
   * registered someone's address first take over that person's Google sign-in.
   */
  async googleSignIn(
    credential: string,
    options: { profile?: { nickname: string; privacyVersion: string }; link?: { password: string; privacyVersion: string } } = {},
  ): Promise<AuthTokens | GoogleProfileNeeded | GoogleLinkNeeded> {
    if (!this.google) throw new ServiceUnavailableException("L'accesso con Google non è attivo");

    let identity;
    try {
      identity = await this.google.verify(credential);
    } catch {
      throw new UnauthorizedException("Accesso con Google non valido o scaduto: riprova");
    }

    const known = await this.users.findByGoogleSub(identity.sub);
    if (known) return tokensFor(known);

    const sameEmail = await this.users.findByEmail(identity.email);
    if (sameEmail) {
      if (sameEmail.google_sub !== null || sameEmail.password_hash === null) throw new ConflictException("Questa email è collegata a un altro account Google");
      if (!options.link) return { needsPassword: true, email: sameEmail.email };
      if (!(await bcrypt.compare(options.link.password, sameEmail.password_hash))) throw new ForbiddenException("Password non corretta");
      // Google is a new way in: the notice that covers it is accepted now, and recorded.
      return tokensFor(await this.users.linkGoogle(sameEmail.id, identity.sub, options.link.privacyVersion));
    }

    const profile = options.profile;
    if (!profile) return { needsProfile: true, suggestedNickname: nicknameFrom(identity.name, identity.email) };

    if (await this.users.nicknameTaken(profile.nickname)) {
      throw new ConflictException("Nickname già presente");
    }

    try {
      return tokensFor(await this.users.createWithGoogle(crypto.randomUUID(), profile.nickname, identity.email, identity.sub, profile.privacyVersion));
    } catch (error) {
      if ((error as PgError).code === "23505") throw new ConflictException("Nickname o email già presenti: riprova");
      throw error;
    }
  }

  async refresh(token: string): Promise<AuthTokens> {
    let payload: { sub?: string };

    try {
      payload = jwt.verify(token, requireSecret("JWT_REFRESH_SECRET")) as { sub?: string };
    } catch {
      throw new UnauthorizedException("Token non valido o scaduto");
    }

    if (!payload.sub) {
      throw new UnauthorizedException("Token non valido o scaduto");
    }

    const player = await this.users.findById(payload.sub);

    if (!player) {
      throw new UnauthorizedException("Utente non trovato");
    }

    return tokensFor(player);
  }
}
