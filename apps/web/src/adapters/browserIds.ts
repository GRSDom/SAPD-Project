import type { IdGenerator } from "@sapd/game-core";

/** Browser adapter for the IdGenerator port. */
export const browserIds: IdGenerator = { next: () => crypto.randomUUID() };
