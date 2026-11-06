import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.js";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // The API is only reached through the reverse proxies of the same origin (nginx, and Caddy in
  // production), so it sends no CORS headers: a page of another site cannot call it from a browser.
  // TRUST_PROXY_HOPS tells Express how many proxies stand in front, so that the rate limits see the
  // player's address and not the proxy's: 1 behind nginx (docker compose, Vite), 2 behind Caddy and nginx.
  app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS ?? 1));
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
