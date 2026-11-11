import { BadRequestException, Body, Controller, Get, HttpCode, Post, UseGuards } from "@nestjs/common";

import type { AuthTokens, GoogleProfileNeeded } from "./auth.types.js";
import { AuthService } from "./auth.service.js";
import { CurrentPlayer, JwtAuthGuard, type AuthenticatedPlayer } from "./jwt-auth.guard.js";
import { Throttle } from "@nestjs/throttler";
import { CREDENTIALS_LIMIT, SENSITIVE_LIMIT } from "../rate-limits.js";

interface RegisterBody {
  nickname: unknown;
  email: unknown;
  password: unknown;
  securityQuestion: unknown;
  securityAnswer: unknown;
  /** The version of the privacy notice the player accepted (ADR 0008). */
  privacyVersion: unknown;
}

interface LoginBody {
  email: unknown;
  password: unknown;
}

interface RefreshBody {
  refreshToken: unknown;
}

interface UpdateProfileBody {
  nickname: unknown;
  email: unknown;
  avatarId: unknown;
  introSeen?: unknown;
}

interface ChangePassBody {
  oldPass: unknown;
  newPass: unknown;
}

interface DeleteAccBody {
  /** Accounts with a password confirm with it. */
  password?: unknown;
  /** Accounts that sign in with Google only confirm by typing their email (ADR 0011). */
  confirmEmail?: unknown;
}

interface GoogleBody {
  /** The ID token from Google Identity Services. */
  credential: unknown;
  /** Only on the first sign-in, after the player chose a nickname and accepted the notice. */
  nickname?: unknown;
  privacyVersion?: unknown;
}

const optionalString = (value: unknown): string | undefined => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined);

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new BadRequestException(`${field} è obbligatorio`);
  }

  return value.trim();
}

function validateEmail(email: string): void {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestException("Email non valida");
  }
}

function validatePassword(password: string): void {
  if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new BadRequestException("La password deve essere di almeno 8 caratteri e contenere almeno una lettera e un numero");
  }
}

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @Throttle(CREDENTIALS_LIMIT)
  async register(@Body() body: RegisterBody): Promise<AuthTokens> {
    const nickname = requireString(body.nickname, "nickname");
    const email = requireString(body.email, "email");
    const password = requireString(body.password, "password");
    const securityQuestion = requireString(body.securityQuestion, "securityQuestion");
    const securityAnswer = requireString(body.securityAnswer, "securityAnswer");
    // No account without the accepted privacy notice: the client sends the version it showed.
    const privacyVersion = requireString(body.privacyVersion, "privacyVersion");
    if (privacyVersion.length > 20) throw new BadRequestException("privacyVersion non valida");

    validateEmail(email);
    validatePassword(password);

    return this.auth.register(nickname, email.toLowerCase(), password, securityQuestion, securityAnswer, privacyVersion);
  }

  @Post("login")
  @Throttle(CREDENTIALS_LIMIT)
  @HttpCode(200)
  async login(@Body() body: LoginBody): Promise<AuthTokens> {
    return this.auth.login(requireString(body.email, "email").toLowerCase(), requireString(body.password, "password"));
  }

  @Post("security-question")
  @Throttle(SENSITIVE_LIMIT)
  @HttpCode(200)
  async getSecurityQuestion(@Body() body: { email: unknown }): Promise<{ securityQuestion: string }> {
    const email = requireString(body.email, "email");
    validateEmail(email);

    return this.auth.getSecurityQuestion(email.toLowerCase());
  }

  @Post("verify-security-answer")
  @Throttle(SENSITIVE_LIMIT)
  @HttpCode(200)
  async verifySecurityAnswer(@Body() body: { email: unknown; securityAnswer: unknown }): Promise<{ success: boolean }> {
    const email = requireString(body.email, "email");
    const securityAnswer = requireString(body.securityAnswer, "securityAnswer");

    validateEmail(email);

    return this.auth.verifySecurityAnswer(email.toLowerCase(), securityAnswer);
  }

  @Post("reset-password-question")
  @Throttle(SENSITIVE_LIMIT)
  @HttpCode(200)
  async resetPasswordWithQuestion(@Body() body: { email: unknown; securityAnswer: unknown; newPass: unknown }): Promise<{ success: boolean }> {
    const email = requireString(body.email, "email");
    const securityAnswer = requireString(body.securityAnswer, "securityAnswer");
    const newPass = requireString(body.newPass, "newPass");

    validateEmail(email);
    validatePassword(newPass);

    await this.auth.resetPasswordWithQuestion(email.toLowerCase(), securityAnswer, newPass);

    return { success: true };
  }

  @Post("update-profile")
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async updateProfile(@Body() body: UpdateProfileBody, @CurrentPlayer() player: AuthenticatedPlayer): Promise<AuthTokens> {
    const email = requireString(body.email, "email");

    validateEmail(email);

    return this.auth.updateProfile(
      player.id,
      requireString(body.nickname, "nickname"),
      email.toLowerCase(),
      requireString(body.avatarId, "avatarId"),
      typeof body.introSeen === "boolean" ? body.introSeen : undefined,
    );
  }

  @Post("change-password")
  @Throttle(SENSITIVE_LIMIT)
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async changePassword(@Body() body: ChangePassBody, @CurrentPlayer() player: AuthenticatedPlayer): Promise<{ success: boolean }> {
    const newPass = requireString(body.newPass, "newPass");

    validatePassword(newPass);

    await this.auth.changePassword(player.id, requireString(body.oldPass, "oldPass"), newPass);

    return { success: true };
  }

  @Post("delete-account")
  @Throttle(SENSITIVE_LIMIT)
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async deleteAccount(@Body() body: DeleteAccBody, @CurrentPlayer() player: AuthenticatedPlayer): Promise<{ success: boolean }> {
    const password = optionalString(body.password);
    const confirmEmail = optionalString(body.confirmEmail);
    if (!password && !confirmEmail) throw new BadRequestException("password è obbligatorio");
    await this.auth.deleteAccount(player.id, password, confirmEmail);

    return { success: true };
  }

  /** Public settings the login page needs: the Google client id, or null when sign-in with Google is off. */
  @Get("config")
  config(): { googleClientId: string | null } {
    return { googleClientId: process.env["GOOGLE_CLIENT_ID"] || null };
  }

  @Post("google")
  @Throttle(CREDENTIALS_LIMIT)
  @HttpCode(200)
  async google(@Body() body: GoogleBody): Promise<AuthTokens | GoogleProfileNeeded> {
    const credential = requireString(body.credential, "credential");
    const nickname = optionalString(body.nickname);
    if (!nickname) return this.auth.googleSignIn(credential);
    if (nickname.length < 2 || nickname.length > 20) throw new BadRequestException("Il nickname deve avere da 2 a 20 caratteri");
    const privacyVersion = requireString(body.privacyVersion, "privacyVersion");
    if (privacyVersion.length > 20) throw new BadRequestException("privacyVersion non valida");
    return this.auth.googleSignIn(credential, { nickname, privacyVersion });
  }

  @Post("refresh")
  @Throttle(CREDENTIALS_LIMIT)
  @HttpCode(200)
  async refresh(@Body() body: RefreshBody): Promise<AuthTokens> {
    return this.auth.refresh(requireString(body.refreshToken, "refreshToken"));
  }
}
