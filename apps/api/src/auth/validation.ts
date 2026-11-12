import { BadRequestException } from "@nestjs/common";

/**
 * Checks of what players type, in one place. Every check is linear in the input and bounded by a
 * length limit read first: a regular expression with overlapping repeats, run on a 100 kB body,
 * froze the whole API for seconds (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/` on "a@" + "." x 100 000 + "@").
 */
export const LIMITS = {
  /** RFC 5321: a forward path is at most 254 characters. */
  email: 254,
  nicknameMin: 2,
  nicknameMax: 20,
  passwordMin: 8,
  /** bcrypt reads only the first 72 bytes; the cap keeps hashing cheap and the error honest. */
  passwordMax: 128,
  securityQuestion: 120,
  securityAnswer: 100,
  /** Any other free text field (ids, versions, tokens are checked on their own). */
  text: 200,
} as const;

/** A required, trimmed string no longer than `max` characters. */
export function requireString(value: unknown, field: string, max: number = LIMITS.text): string {
  if (typeof value !== "string" || value.trim() === "") throw new BadRequestException(`${field} è obbligatorio`);
  const text = value.trim();
  if (text.length > max) throw new BadRequestException(`${field} è troppo lungo (al massimo ${max} caratteri)`);
  return text;
}

export const optionalString = (value: unknown, max: number = LIMITS.text): string | undefined =>
  typeof value === "string" && value.trim() !== "" && value.trim().length <= max ? value.trim() : undefined;

/** One "@", something before it, a dotted domain after it, no spaces: the same rule as before, in linear time. */
export function isEmail(email: string): boolean {
  if (email.length > LIMITS.email || /\s/.test(email)) return false;
  const at = email.indexOf("@");
  if (at < 1 || at !== email.lastIndexOf("@")) return false;
  const domain = email.slice(at + 1);
  const dot = domain.lastIndexOf(".");
  return dot > 0 && dot < domain.length - 1;
}

export function validateEmail(email: string): void {
  if (!isEmail(email)) throw new BadRequestException("Email non valida");
}

export function validatePassword(password: string): void {
  if (password.length < LIMITS.passwordMin || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new BadRequestException("La password deve essere di almeno 8 caratteri e contenere almeno una lettera e un numero");
  }
  if (password.length > LIMITS.passwordMax) throw new BadRequestException(`La password può avere al massimo ${LIMITS.passwordMax} caratteri`);
}

/**
 * The nickname everybody sees in the ranking: Unicode NFC, inner spaces collapsed, 2 to 20 characters,
 * at least one letter or digit, and no invisible characters (control, zero-width, the bidi overrides
 * that make a name read backwards), so nobody can pass for another player.
 */
export function normalizeNickname(value: unknown): string {
  if (typeof value !== "string") throw new BadRequestException("nickname è obbligatorio");
  const nickname = value.normalize("NFC").replace(/\s+/gu, " ").trim();
  const length = [...nickname].length;
  if (length < LIMITS.nicknameMin || length > LIMITS.nicknameMax) {
    throw new BadRequestException(`Il nickname deve avere da ${LIMITS.nicknameMin} a ${LIMITS.nicknameMax} caratteri`);
  }
  if (/\p{C}/u.test(nickname)) throw new BadRequestException("Il nickname contiene caratteri non ammessi");
  if (!/[\p{L}\p{N}]/u.test(nickname)) throw new BadRequestException("Il nickname deve contenere almeno una lettera o un numero");
  return nickname;
}
