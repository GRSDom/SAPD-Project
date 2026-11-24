import { BadRequestException, Body, Controller, Get, HttpCode, Post, UseGuards } from "@nestjs/common";

import type { AuthTokens, GoogleLinkNeeded, GoogleProfileNeeded } from "./auth.types.js";
import { AuthService } from "./auth.service.js";
import { CurrentPlayer, JwtAuthGuard, type AuthenticatedPlayer } from "./jwt-auth.guard.js";
import { Throttle } from "@nestjs/throttler";
import { CREDENTIALS_LIMIT, SECURITY_QUESTION_LIMIT, SENSITIVE_LIMIT } from "../rate-limits.js";
import { LIMITS, normalizeNickname, optionalString, requireString, validateEmail, validatePassword } from "./validation.js";

interface RegisterBody {
  nickname: unknown;
  email: unknown;
  password: unknown;
  /** Sent by clients older than the email reset; ignored (ADR 0012). */
  securityQuestion?: unknown;
  securityAnswer?: unknown;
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
  nickname?: unknown;
  email?: unknown;
  avatarId?: unknown;
  introSeen?: unknown;
  /** Required to change the email of an account with a password: the email is how the account is recovered and linked. */
  currentPassword?: unknown;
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
  /** Linking Google to an existing account with the same email: that account's password (ADR 0011). */
  password?: unknown;
}

/** Google ID tokens are a little over 1 kB; refresh tokens are shorter. */
const TOKEN_MAX = 4096;

function requirePrivacyVersion(value: unknown): string {
  const version = requireString(value, "privacyVersion");
  if (version.length > 20) throw new BadRequestException("privacyVersion non valida");
  return version;
}

const requireEmail = (value: unknown): string => {
  const email = requireString(value, "email", LIMITS.email);
  validateEmail(email);
  return email.toLowerCase();
};

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @Throttle(CREDENTIALS_LIMIT)
  async register(@Body() body: RegisterBody): Promise<AuthTokens> {
    const nickname = normalizeNickname(body.nickname);
    const email = requireEmail(body.email);
    const password = requireString(body.password, "password", LIMITS.passwordMax);
    // New accounts recover the password by email only (ADR 0012): a security question sent by an old
    // client is ignored, so no new account has one.
    // No account without the accepted privacy notice: the client sends the version it showed.
    const privacyVersion = requirePrivacyVersion(body.privacyVersion);

    validatePassword(password);

    return this.auth.register(nickname, email, password, privacyVersion);
  }

  @Post("login")
  @Throttle(CREDENTIALS_LIMIT)
  @HttpCode(200)
  async login(@Body() body: LoginBody): Promise<AuthTokens> {
    return this.auth.login(requireString(body.email, "email", LIMITS.email).toLowerCase(), requireString(body.password, "password", LIMITS.passwordMax));
  }

  @Post("security-question")
  @Throttle(SECURITY_QUESTION_LIMIT)
  @HttpCode(200)
  async getSecurityQuestion(@Body() body: { email: unknown }): Promise<{ securityQuestion: string }> {
    return this.auth.getSecurityQuestion(requireEmail(body.email));
  }

  @Post("verify-security-answer")
  @Throttle(SECURITY_QUESTION_LIMIT)
  @HttpCode(200)
  async verifySecurityAnswer(@Body() body: { email: unknown; securityAnswer: unknown }): Promise<{ success: boolean }> {
    const email = requireEmail(body.email);
    const securityAnswer = requireString(body.securityAnswer, "securityAnswer", LIMITS.securityAnswer);

    return this.auth.verifySecurityAnswer(email, securityAnswer);
  }

  @Post("reset-password-question")
  @Throttle(SECURITY_QUESTION_LIMIT)
  @HttpCode(200)
  async resetPasswordWithQuestion(@Body() body: { email: unknown; securityAnswer: unknown; newPass: unknown }): Promise<{ success: boolean }> {
    const email = requireEmail(body.email);
    const securityAnswer = requireString(body.securityAnswer, "securityAnswer", LIMITS.securityAnswer);
    const newPass = requireString(body.newPass, "newPass", LIMITS.passwordMax);

    validatePassword(newPass);

    await this.auth.resetPasswordWithQuestion(email, securityAnswer, newPass);

    return { success: true };
  }

  /** Sends a reset link to the email if it has an account; the answer never says whether it does (ADR 0012). */
  @Post("forgot-password")
  @Throttle(SENSITIVE_LIMIT)
  @HttpCode(200)
  async forgotPassword(@Body() body: { email: unknown }): Promise<{ success: boolean }> {
    await this.auth.requestPasswordReset(requireEmail(body.email));
    return { success: true };
  }

  /** Sets a new password with the token from the reset email. */
  @Post("reset-password")
  @Throttle(SENSITIVE_LIMIT)
  @HttpCode(200)
  async resetPassword(@Body() body: { token: unknown; newPass: unknown }): Promise<{ success: boolean }> {
    const token = requireString(body.token, "token", 100);
    if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) throw new BadRequestException("Il link non è valido o è scaduto: chiedine uno nuovo");
    const newPass = requireString(body.newPass, "newPass", LIMITS.passwordMax);
    validatePassword(newPass);
    await this.auth.resetPassword(token, newPass);
    return { success: true };
  }

  @Post("update-profile")
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async updateProfile(@Body() body: UpdateProfileBody, @CurrentPlayer() player: AuthenticatedPlayer): Promise<AuthTokens> {
    // Every field is optional: a device sends only what it changes, so a copy of the profile that is
    // a few minutes old cannot undo a change made on another device.
    return this.auth.updateProfile(player.id, {
      ...(body.nickname !== undefined ? { nickname: normalizeNickname(body.nickname) } : {}),
      ...(body.email !== undefined ? { email: requireEmail(body.email) } : {}),
      ...(body.avatarId !== undefined ? { avatarId: requireString(body.avatarId, "avatarId", 40) } : {}),
      ...(typeof body.introSeen === "boolean" ? { introSeen: body.introSeen } : {}),
      ...(optionalString(body.currentPassword, LIMITS.passwordMax) !== undefined
        ? { currentPassword: optionalString(body.currentPassword, LIMITS.passwordMax)! }
        : {}),
    });
  }

  @Post("change-password")
  @Throttle(SENSITIVE_LIMIT)
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async changePassword(@Body() body: ChangePassBody, @CurrentPlayer() player: AuthenticatedPlayer): Promise<{ success: boolean }> {
    const newPass = requireString(body.newPass, "newPass", LIMITS.passwordMax);

    validatePassword(newPass);

    await this.auth.changePassword(player.id, requireString(body.oldPass, "oldPass", LIMITS.passwordMax), newPass);

    return { success: true };
  }

  @Post("delete-account")
  @Throttle(SENSITIVE_LIMIT)
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  async deleteAccount(@Body() body: DeleteAccBody, @CurrentPlayer() player: AuthenticatedPlayer): Promise<{ success: boolean }> {
    const password = optionalString(body.password, LIMITS.passwordMax);
    const confirmEmail = optionalString(body.confirmEmail, LIMITS.email);
    if (!password && !confirmEmail) throw new BadRequestException("password è obbligatorio");
    await this.auth.deleteAccount(player.id, password, confirmEmail);

    return { success: true };
  }

  /**
   * Public settings of the app: the Google client id (null when sign-in with Google is off) and the
   * address of the beta questionnaire (null until FEEDBACK_URL is set; only https links are given).
   */
  @Get("config")
  config(): { googleClientId: string | null; feedbackUrl: string | null } {
    const feedback = process.env["FEEDBACK_URL"] ?? "";
    return { googleClientId: process.env["GOOGLE_CLIENT_ID"] || null, feedbackUrl: /^https:\/\/\S+$/.test(feedback) ? feedback : null };
  }

  @Post("google")
  @Throttle(CREDENTIALS_LIMIT)
  @HttpCode(200)
  async google(@Body() body: GoogleBody): Promise<AuthTokens | GoogleProfileNeeded | GoogleLinkNeeded> {
    const credential = requireString(body.credential, "credential", TOKEN_MAX);
    const password = optionalString(body.password, LIMITS.passwordMax);
    if (password) return this.auth.googleSignIn(credential, { link: { password, privacyVersion: requirePrivacyVersion(body.privacyVersion) } });
    if (optionalString(body.nickname) === undefined) return this.auth.googleSignIn(credential);
    return this.auth.googleSignIn(credential, {
      profile: { nickname: normalizeNickname(body.nickname), privacyVersion: requirePrivacyVersion(body.privacyVersion) },
    });
  }

  @Post("refresh")
  @Throttle(CREDENTIALS_LIMIT)
  @HttpCode(200)
  async refresh(@Body() body: RefreshBody): Promise<AuthTokens> {
    return this.auth.refresh(requireString(body.refreshToken, "refreshToken", TOKEN_MAX));
  }
}
