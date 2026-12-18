import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist/**", "**/build/**", "**/coverage/**", "**/node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    // Node scripts run by hand (tools/loadtest): Node's globals (process, fetch, console) are theirs.
    files: ["tools/**/*.mjs"],
    rules: { "no-undef": "off" },
  },
  {
    // The deck generator (docs/presentation) is a CommonJS Node script run by hand.
    files: ["docs/**/*.cjs"],
    rules: { "no-undef": "off", "@typescript-eslint/no-require-imports": "off" },
  },
  {
    // Architecture boundary (ADR 0002): game-core is pure TypeScript behind ports.
    files: ["packages/game-core/**/*.ts"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react-dom", "react/*", "@nestjs/*", "dexie", "maplibre-gl", "node:*", "fs", "path", "**/apps/**"],
              message: "game-core must stay framework-free: talk to the outside through ports (ADR 0002).",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        { name: "window", message: "Use a port instead (ADR 0002)." },
        { name: "document", message: "Use a port instead (ADR 0002)." },
        { name: "navigator", message: "Use a LocationProvider port instead (ADR 0002)." },
        { name: "localStorage", message: "Use a LocalStore port instead (ADR 0002)." },
        { name: "indexedDB", message: "Use a LocalStore port instead (ADR 0002)." },
        { name: "fetch", message: "Use the ApiClient port instead (ADR 0002)." },
        { name: "process", message: "game-core must not depend on Node (ADR 0002)." },
      ],
      // Determinism and privacy: time, ids and randomness come from ports, so rules are
      // reproducible in tests; raw positions must never reach a log (AGENTS.md).
      "no-restricted-properties": [
        "error",
        { object: "Date", property: "now", message: "Read the time from the Clock port (ADR 0002)." },
        { object: "Math", property: "random", message: "Use the IdGenerator port, or inject randomness (ADR 0002)." },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: "Read the time from the Clock port instead of new Date() (ADR 0002).",
        },
      ],
      "no-console": "error",
    },
  },
);
