import { createHash, createHmac } from "node:crypto";

/** An email to one person: plain text, and the same in simple HTML. */
export interface MailMessage {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

/** Port: how the API sends email (ADR 0012). Rejects when the message was not accepted for delivery. */
export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

export const MAILER = "MAILER";

/** The email API version of Azure Communication Services this adapter speaks. */
const ACS_API_VERSION = "2023-03-31";

/**
 * Adapter for Azure Communication Services Email (ADR 0012), over its REST API with the HMAC-SHA256
 * request signature the service documents, so no SDK is needed. `connectionString` is the resource's
 * "endpoint=https://….communication.azure.com/;accesskey=…"; `sender` is an address of a domain
 * linked to the resource. The key never leaves this object and is never logged.
 */
export function acsMailer(connectionString: string, sender: string, fetchImpl: typeof fetch = fetch): Mailer {
  const parts = new Map(
    connectionString.split(";").flatMap((part) => {
      const at = part.indexOf("=");
      return at > 0 ? [[part.slice(0, at).trim().toLowerCase(), part.slice(at + 1).trim()] as const] : [];
    }),
  );
  const endpoint = parts.get("endpoint");
  const accessKey = parts.get("accesskey");
  if (!endpoint || !accessKey) throw new Error("MAIL_CONNECTION_STRING must contain endpoint= and accesskey=");
  // Built whole: as a relative URL "emails:send" would read as a scheme named "emails".
  const url = new URL(`${endpoint.endsWith("/") ? endpoint : `${endpoint}/`}emails:send?api-version=${ACS_API_VERSION}`);
  const key = Buffer.from(accessKey, "base64");

  return {
    async send(message) {
      const body = JSON.stringify({
        senderAddress: sender,
        recipients: { to: [{ address: message.to }] },
        content: { subject: message.subject, plainText: message.text, html: message.html },
      });
      const date = new Date().toUTCString();
      const contentHash = createHash("sha256").update(body, "utf8").digest("base64");
      const signed = `POST\n${url.pathname}${url.search}\n${date};${url.host};${contentHash}`;
      const signature = createHmac("sha256", key).update(signed, "utf8").digest("base64");
      const response = await fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-ms-date": date,
          "x-ms-content-sha256": contentHash,
          Authorization: `HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature=${signature}`,
        },
        body,
        signal: AbortSignal.timeout(15_000),
      });
      // 202: accepted for delivery. The error body names a code, never the recipient or the key.
      if (response.status !== 202) {
        const detail = (await response.json().catch(() => ({}))) as { error?: { code?: string } };
        throw new Error(`Email not accepted (${response.status}${detail.error?.code ? ` ${detail.error.code}` : ""})`);
      }
    },
  };
}

/**
 * Development without an email service: the message is printed on the API's console, so the reset
 * link can be opened by hand. Never used in production (see auth.module.ts).
 */
export const consoleMailer: Mailer = {
  send(message) {
    console.log(`[mail, development only] to ${message.to}: ${message.subject}\n${message.text}`);
    return Promise.resolve();
  },
};
