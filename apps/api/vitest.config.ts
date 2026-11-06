import { defineConfig } from "vitest/config";

// Tests run against game-core's TypeScript source, so they need no build step. The tests run in
// Node (Vite's server-side resolution), which reads `ssr.resolve.conditions`, not `resolve.conditions`:
// without it the suites only passed when game-core's dist had been built first (by typecheck).
export default defineConfig({
  resolve: { conditions: ["@sapd/source"] },
  ssr: { resolve: { conditions: ["@sapd/source"] } },
});
