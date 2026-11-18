import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { acsMailer } from "./mailer.js";
import { resetEmail } from "./messages.js";

const key = Buffer.from("not-a-real-key-only-for-the-test").toString("base64");
const connection = `endpoint=https://example.europe.communication.azure.com/;accesskey=${key}`;

describe("acsMailer (Azure Communication Services, ADR 0012)", () => {
  it("signs the request as the service documents (HMAC-SHA256 over method, path, date, host, body hash)", async () => {
    let seen: { url: string; init: RequestInit } | undefined;
    const fetchImpl = ((url: URL, init: RequestInit) => {
      seen = { url: url.toString(), init };
      return Promise.resolve(new Response(null, { status: 202 }));
    }) as unknown as typeof fetch;
    await acsMailer(connection, "DoNotReply@example.azurecomm.net", fetchImpl).send(resetEmail("me@example.com", "https://game.example/?reset=abc"));

    expect(seen?.url).toBe("https://example.europe.communication.azure.com/emails:send?api-version=2023-03-31");
    const headers = seen!.init.headers as Record<string, string>;
    const body = seen!.init.body as string;
    expect(JSON.parse(body)).toMatchObject({ senderAddress: "DoNotReply@example.azurecomm.net", recipients: { to: [{ address: "me@example.com" }] } });
    const hash = createHash("sha256").update(body).digest("base64");
    expect(headers["x-ms-content-sha256"]).toBe(hash);
    const expected = createHmac("sha256", Buffer.from(key, "base64"))
      .update(`POST\n/emails:send?api-version=2023-03-31\n${headers["x-ms-date"]};example.europe.communication.azure.com;${hash}`)
      .digest("base64");
    expect(headers.Authorization).toBe(`HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature=${expected}`);
  });

  it("rejects when the service does not accept the message, naming the code and never the key", async () => {
    const fetchImpl = (() => Promise.resolve(Response.json({ error: { code: "Denied" } }, { status: 401 }))) as unknown as typeof fetch;
    const error = await acsMailer(connection, "x@example.net", fetchImpl)
      .send(resetEmail("me@example.com", "https://game.example/?reset=abc"))
      .catch((e: unknown) => e as Error);
    expect(error.message).toBe("Email not accepted (401 Denied)");
    expect(error.message).not.toContain(key);
  });

  it("needs both the endpoint and the key", () => {
    expect(() => acsMailer("endpoint=https://x/", "a@b.c")).toThrow(/accesskey/);
  });

  it("escapes the link in the HTML", () => {
    expect(resetEmail("a@b.c", 'https://x/?reset=a"><script>').html).not.toContain("<script>");
  });
});
