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
import { googleAccountEmail, resetEmail, verifyEmail } from "../mail/messages.js";
import { createHash, randomBytes } from "node:crypto";

/** Injection token of the app's public address, used in the links of the emails. */
export const APP_URL = "APP_URL";

/** How long the link in a reset email works. */
export const RESET_TOKEN_TTL_MS = 30 * 60_000;
/** How long the link in a verification email works. */
export const VERIFY_TOKEN_TTL_MS = 7 * 24 * 60 * 60_000;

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
      emailVerified: payload.ev ?? false,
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
    sv: player.session_version,
    ev: player.email_verified_at !== null,
  });
}

/** A nickname proposal from the Google name: letters, digits and spaces, at most 20 characters. */
function nicknameFrom(name: string | undefined, email: string): string {
  const base = (name ?? email.split("@")[0] ?? "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .trim();
  return base.slice(0, 20) || "Giocatore";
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
    if (!this.mailer) throw new ServiceUnavailableException("Il recupero della password non è attivo al momento");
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

  /**
   * Sets a new password with the token of a reset email; the token works once and for
   * RESET_TOKEN_TTL_MS. Every session of the account ends (someone else may have been using it).
   */
  async resetPassword(token: string, newPass: string): Promise<void> {
    const playerId = await this.users.consumePasswordReset(hashToken(token));
    if (!playerId) throw new BadRequestException("Link non valido o scaduto. Richiedine uno nuovo.");
    await this.users.updatePassword(playerId, await bcrypt.hash(newPass, BCRYPT_ROUNDS));
    // The link came to the account's email: the player has just proved the address is theirs.
    await this.users.markEmailVerified(playerId);
  }

  /**
   * Sends the "conferma la tua email" link (ADR 0011, amendment 2026-11-24), without waiting for the
   * mail service. Without a mailer (production without email) nothing is sent and the email simply
   * stays unverified.
   */
  private async sendVerification(playerId: string, email: string): Promise<void> {
    if (!this.mailer) return;
    const token = randomToken();
    await this.users.createEmailVerification(playerId, email, token.hash, new Date(Date.now() + VERIFY_TOKEN_TTL_MS));
    this.mailer.send(verifyEmail(email, `${this.appUrl}/?verify=${token.value}`)).catch((error: unknown) => {
      console.error(`[mail] verification email not sent: ${error instanceof Error ? error.message : "unknown error"}`);
    });
  }

  /** "Invia di nuovo" from the profile: a new link, at most one every RESET_EMAIL_EVERY_MS. */
  async resendVerification(playerId: string): Promise<void> {
    const player = await this.users.findById(playerId);
    if (!player) throw new UnauthorizedException("Account non trovato");
    if (player.email_verified_at !== null) return;
    if (!this.mailer) throw new ServiceUnavailableException("L'invio di email non è attivo al momento");
    const last = await this.users.lastEmailVerificationAt(playerId);
    if (last && Date.now() - last.getTime() < RESET_EMAIL_EVERY_MS) return;
    await this.sendVerification(player.id, player.email);
  }

  /** The link of a verification email: confirms the address it was sent to, once, within VERIFY_TOKEN_TTL_MS. */
  async verifyEmail(token: string): Promise<void> {
    if (!(await this.users.consumeEmailVerification(hashToken(token)))) {
      throw new BadRequestException("Link di conferma non valido o scaduto. Richiedine uno nuovo dal profilo.");
    }
  }

  /** `privacyVersion` is the notice the player accepted; it is stored with the time of acceptance. */
  async register(nickname: string, email: string, password: string, privacyVersion: string): Promise<AuthTokens> {
    const emailExists = await this.users.emailExists(email);

    if (emailExists) {
      throw new ConflictException("Email già registrata");
    }

    if (await this.users.nicknameTaken(nickname)) {
      throw new ConflictException("Nickname già in uso");
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const id = crypto.randomUUID();

    try {
      const player = await this.users.create(id, nickname, email, passwordHash, privacyVersion);
      await this.sendVerification(player.id, player.email);

      return tokensFor(player);
    } catch (error) {
      const pgError = error as PgError;
      if (pgError.code === "23505") {
        if (pgError.constraint?.includes("email") || pgError.detail?.includes("email")) {
          throw new ConflictException("Email già registrata");
        }

        throw new ConflictException("Nickname già in uso");
      }

      throw error;
    }
  }

  async login(email: string, password: string): Promise<AuthTokens> {
    const player = await this.users.findByEmail(email);

    if (!player) {
      throw new UnauthorizedException("Email o password non corretti");
    }

    // An account that signs in with Google has no password: same answer as a wrong one.
    const match = player.password_hash !== null && (await bcrypt.compare(password, player.password_hash));

    if (!match) {
      throw new UnauthorizedException("Email o password non corretti");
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
      if (player.password_hash === null)
        throw new BadRequestException("Il tuo account usa l'accesso con Google: l'email è quella dell'account Google e non si può modificare");
      if (currentPassword === undefined || !(await bcrypt.compare(currentPassword, player.password_hash))) throw wrongPassword();
    }

    const existingEmail = await this.users.findByEmail(email);

    if (existingEmail && existingEmail.id !== id) {
      throw new ConflictException("Email già in uso");
    }

    if (await this.users.nicknameTaken(nickname, id)) {
      throw new ConflictException("Nickname già in uso");
    }

    try {
      const updated = await this.users.updateProfile(id, nickname, email, avatarId, introSeen);
      if (!updated) throw new UnauthorizedException("Account non trovato");
      // A new address has to be confirmed again.
      if (email !== player.email) await this.sendVerification(updated.id, updated.email);
      return tokensFor(updated);
    } catch (error) {
      const pgError = error as PgError;
      if (pgError.code === "23505") {
        if (pgError.constraint?.includes("email") || pgError.detail?.includes("email")) {
          throw new ConflictException("Email già in uso");
        }

        throw new ConflictException("Nickname già in uso");
      }

      throw error;
    }
  }

  /**
   * Changes the password and ends every other session (the session version goes up). The device that
   * changed it gets new tokens, so it stays signed in.
   */
  async changePassword(id: string, oldPass: string, newPass: string): Promise<AuthTokens> {
    const player = await this.users.findById(id);

    if (!player) {
      throw new UnauthorizedException("Account non trovato");
    }

    if (player.password_hash === null) {
      throw new BadRequestException("Questo account usa l'accesso con Google e non ha una password");
    }

    if (!(await bcrypt.compare(oldPass, player.password_hash))) {
      throw wrongPassword();
    }

    const updated = await this.users.updatePassword(id, await bcrypt.hash(newPass, BCRYPT_ROUNDS));
    if (!updated) throw new UnauthorizedException("Account non trovato");
    return tokensFor(updated);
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
    if (!confirmed) throw new ForbiddenException("Email o password non corretti");

    await this.users.deleteAccount(player.id);
    // Already gone with the cascade in PostgreSQL; the in-memory repository (tests) needs it.
    await this.facts.deleteAll(player.id);
  }

  /**
   * Sign in with Google (ADR 0011). The ID token proves who the player is; the session is then ours,
   * as for a password login. A Google account is found by its id. A new player first chooses a
   * nickname and accepts the notice (`profile`). When Google's email belongs to an existing account,
   * Google proves the player owns that address, so it is linked after the notice is accepted (`link`),
   * with no password (amendment 2026-11-24). If that account's email was never verified, whoever set
   * its password did not prove the address was theirs: the password stops working and its sessions
   * end, so an address registered by someone else goes back to its owner.
   */
  async googleSignIn(
    credential: string,
    options: { profile?: { nickname: string; privacyVersion: string }; link?: { privacyVersion: string } } = {},
  ): Promise<AuthTokens | GoogleProfileNeeded | GoogleLinkNeeded> {
    if (!this.google) throw new ServiceUnavailableException("L'accesso con Google non è attivo al momento");

    let identity;
    try {
      identity = await this.google.verify(credential);
    } catch {
      throw new UnauthorizedException("Accesso con Google non riuscito o scaduto. Riprova.");
    }

    const known = await this.users.findByGoogleSub(identity.sub);
    if (known) return tokensFor(known);

    const sameEmail = await this.users.findByEmail(identity.email);
    if (sameEmail) {
      if (sameEmail.google_sub !== null) throw new ConflictException("Questa email è collegata a un altro account Google");
      const unverified = sameEmail.email_verified_at === null;
      if (!options.link) return { needsConsent: true, email: sameEmail.email, unverified };
      // Google is a new way in: the notice that covers it is accepted now, and recorded.
      return tokensFor(await this.users.linkGoogle(sameEmail.id, identity.sub, options.link.privacyVersion, unverified));
    }

    const profile = options.profile;
    if (!profile) return { needsProfile: true, suggestedNickname: nicknameFrom(identity.name, identity.email) };

    if (await this.users.nicknameTaken(profile.nickname)) {
      throw new ConflictException("Nickname già in uso");
    }

    try {
      return tokensFor(await this.users.createWithGoogle(crypto.randomUUID(), profile.nickname, identity.email, identity.sub, profile.privacyVersion));
    } catch (error) {
      if ((error as PgError).code === "23505") throw new ConflictException("Nickname o email già in uso");
      throw error;
    }
  }

  async refresh(token: string): Promise<AuthTokens> {
    let payload: { sub?: string; sv?: number };

    try {
      payload = jwt.verify(token, requireSecret("JWT_REFRESH_SECRET"), { algorithms: ["HS256"] }) as { sub?: string; sv?: number };
    } catch {
      throw new UnauthorizedException("Sessione scaduta. Accedi di nuovo.");
    }

    if (!payload.sub) {
      throw new UnauthorizedException("Sessione scaduta. Accedi di nuovo.");
    }

    const player = await this.users.findById(payload.sub);

    if (!player) {
      throw new UnauthorizedException("Account non trovato");
    }

    // The password changed after this token was made (here or on another device): the session is over.
    if ((payload.sv ?? 0) !== player.session_version) {
      throw new UnauthorizedException("La password è stata modificata. Accedi di nuovo.");
    }

    return tokensFor(player);
  }
}
