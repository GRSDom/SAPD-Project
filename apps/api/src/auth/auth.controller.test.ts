import { afterEach, describe, expect, it } from "vitest";
import { AuthController } from "./auth.controller.js";
import type { AuthService } from "./auth.service.js";

describe("GET /auth/config", () => {
  const controller = new AuthController({} as AuthService);
  afterEach(() => {
    delete process.env["FEEDBACK_URL"];
    delete process.env["GOOGLE_CLIENT_ID"];
  });

  it("gives the questionnaire link only when set, and only an https one", () => {
    expect(controller.config().feedbackUrl).toBeNull();
    process.env["FEEDBACK_URL"] = "https://forms.example/beta";
    expect(controller.config().feedbackUrl).toBe("https://forms.example/beta");
    process.env["FEEDBACK_URL"] = "javascript:alert(1)";
    expect(controller.config().feedbackUrl).toBeNull();
  });
});
