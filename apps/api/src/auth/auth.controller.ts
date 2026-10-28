import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
} from "@nestjs/common";
import type { AuthTokens } from "./auth.types.js";
import { AuthService } from "./auth.service.js";

interface RegisterBody {
  nickname: unknown;
  email: unknown;
  password: unknown;
}

interface LoginBody {
  email: unknown;
  password: unknown;
}

interface RefreshBody {
  refreshToken: unknown;
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new BadRequestException(`${field} è obbligatorio`);
  }
  return value.trim();
}

function validateEmail(email: string): void {
  // RFC-5321-lite: good enough for this context.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestException("Email non valida");
  }
}

function validatePassword(password: string): void {
  if (password.length < 8) {
    throw new BadRequestException("La password deve essere di almeno 8 caratteri");
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new BadRequestException("La password deve contenere almeno una lettera e un numero");
  }
}

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** POST /auth/register – creates a new player and returns JWT tokens. */
  @Post("register")
  async register(@Body() body: RegisterBody): Promise<AuthTokens> {
    const nickname = requireString(body.nickname, "nickname");
    const email = requireString(body.email, "email");
    const password = requireString(body.password, "password");
    validateEmail(email);
    validatePassword(password);
    if (nickname.length < 2) throw new BadRequestException("Il nickname deve essere di almeno 2 caratteri");
    return this.auth.register(nickname, email.toLowerCase(), password);
  }

  /** POST /auth/login – verifies credentials and returns JWT tokens. */
  @Post("login")
  @HttpCode(200)
  async login(@Body() body: LoginBody): Promise<AuthTokens> {
    const email = requireString(body.email, "email");
    const password = requireString(body.password, "password");
    return this.auth.login(email.toLowerCase(), password);
  }

  /** POST /auth/refresh – exchanges a refresh token for new tokens. */
  @Post("refresh")
  @HttpCode(200)
  async refresh(@Body() body: RefreshBody): Promise<AuthTokens> {
    const token = requireString(body.refreshToken, "refreshToken");
    return this.auth.refresh(token);
  }
}
