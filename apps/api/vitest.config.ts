import { defineConfig } from "vitest/config";

// Tests run against game-core's TypeScript source, so they need no build step.
export default defineConfig({ resolve: { conditions: ["@sapd/source"] } });
