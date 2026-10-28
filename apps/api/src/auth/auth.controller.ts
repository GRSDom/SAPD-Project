import { BadRequestException, Body, Controller, HttpCode, Post } from "@nestjs/common";
import type { AuthTokens } from "./auth.types.js";
import { AuthService } from "./auth.service.js";

interface RegisterBody { nickname: unknown; email: unknown; password: unknown; }
interface LoginBody { email: unknown; password: unknown; }
interface RefreshBody { refreshToken: unknown; }
interface UpdateProfileBody { id: unknown; nickname: unknown; email: unknown; avatarId: unknown; }
interface ChangePassBody { id: unknown; oldPass: unknown; newPass: unknown; }
interface DeleteAccBody { email: unknown; password: unknown; }

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") throw new BadRequestException(`${field} è obbligatorio`);
  return value.trim();
}

function validateEmail(email: string): void {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException("Email non valida");
}

function validatePassword(password: string): void {
  if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new BadRequestException("La password deve essere di almeno 8 caratteri e contenere almeno una lettera e un numero");
  }
}

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) { }

  @Post("register")
  async register(@Body() body: RegisterBody): Promise<AuthTokens> {
    const nickname = requireString(body.nickname, "nickname");
    const email = requireString(body.email, "email");
    const password = requireString(body.password, "password");
    validateEmail(email);
    validatePassword(password);
    return this.auth.register(nickname, email.toLowerCase(), password);
  }

  @Post("login")
  @HttpCode(200)
  async login(@Body() body: LoginBody): Promise<AuthTokens> {
    return this.auth.login(requireString(body.email, "email").toLowerCase(), requireString(body.password, "password"));
  }

  @Post("update-profile")
  @HttpCode(200)
  async updateProfile(@Body() body: UpdateProfileBody): Promise<AuthTokens> {
    const email = requireString(body.email, "email");
    validateEmail(email);
    return this.auth.updateProfile(
      requireString(body.id, "id"),
      requireString(body.nickname, "nickname"),
      email.toLowerCase(),
      requireString(body.avatarId, "avatarId")
    );
  }

  @Post("change-password")
  @HttpCode(200)
  async changePassword(@Body() body: ChangePassBody): Promise<{ success: boolean }> {
    const newPass = requireString(body.newPass, "newPass");
    validatePassword(newPass);
    await this.auth.changePassword(
      requireString(body.id, "id"),
      requireString(body.oldPass, "oldPass"),
      newPass
    );
    return { success: true };
  }

  @Post("delete-account")
  @HttpCode(200)
  async deleteAccount(@Body() body: DeleteAccBody): Promise<{ success: boolean }> {
    await this.auth.deleteAccount(
      requireString(body.email, "email").toLowerCase(),
      requireString(body.password, "password")
    );
    return { success: true };
  }

  @Post("refresh")
  @HttpCode(200)
  async refresh(@Body() body: RefreshBody): Promise<AuthTokens> {
    return this.auth.refresh(requireString(body.refreshToken, "refreshToken"));
  }
}