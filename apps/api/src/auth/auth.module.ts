import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { UserRepository } from "./userRepository.js";
import { USER_REPOSITORY } from "./auth.tokens.js";
import { GOOGLE_VERIFIER, googleTokenVerifier } from "./googleIdentity.js";
import { APP_URL } from "./auth.service.js";
import { acsMailer, consoleMailer, MAILER } from "../mail/mailer.js";
import { FactsModule } from "../sync/facts.module.js";

/**
 * Provides register / login / refresh endpoints.
 * UserRepository is bound via a string token (auth.tokens.ts) so the factory
 * pattern works regardless of constructor-parameter metadata (which NestJS
 * cannot infer for non-decorated constructor arguments like `connectionString: string`).
 * The token lives in its own file to avoid circular imports with auth.service.ts.
 */
@Module({
  imports: [FactsModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      provide: USER_REPOSITORY,
      useFactory: () => {
        const url = process.env["DATABASE_URL"];
        if (!url) throw new Error("DATABASE_URL is required for auth endpoints");
        return new UserRepository(url);
      },
    },
    {
      // Sign in with Google is on only when GOOGLE_CLIENT_ID is set (ADR 0011).
      provide: GOOGLE_VERIFIER,
      useFactory: () => {
        const clientId = process.env["GOOGLE_CLIENT_ID"];
        return clientId ? googleTokenVerifier(clientId) : null;
      },
    },
    {
      // Email (ADR 0012): Azure Communication Services when configured. Without it, development prints
      // the messages on the console and production answers 503 to a reset request.
      provide: MAILER,
      useFactory: () => {
        const connection = process.env["MAIL_CONNECTION_STRING"];
        const sender = process.env["MAIL_SENDER"];
        if (connection && sender) return acsMailer(connection, sender);
        return process.env["NODE_ENV"] === "production" ? null : consoleMailer;
      },
    },
    {
      // Where the links in the emails point. From configuration only: an address taken from the
      // request's Host header would let anyone send reset links that lead to their own site.
      provide: APP_URL,
      useFactory: () => (process.env["APP_URL"] ?? "http://localhost:5173").replace(/\/+$/, ""),
    },
  ],
  exports: [USER_REPOSITORY],
})
export class AuthModule {}
