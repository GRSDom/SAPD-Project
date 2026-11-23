import type { IdGenerator } from "@sapd/game-core";

/** A version-4 UUID from the browser's cryptographic generator. */
function uuidFromRandomBytes(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8]! & 0x3f) | 0x80; // RFC 4122 variant
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Browser adapter for the IdGenerator port. `crypto.randomUUID` is missing on older phones (Safari
 * before iOS 15.4), where stamping failed (#77): there the same UUID is built from
 * `crypto.getRandomValues`, which every supported browser has, instead of `Math.random`.
 */
export const browserIds: IdGenerator = {
  next: () => (typeof crypto.randomUUID === "function" ? crypto.randomUUID() : uuidFromRandomBytes()),
};
