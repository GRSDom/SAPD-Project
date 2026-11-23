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
  if (isOffensive(nickname)) throw new BadRequestException("Questo nickname non è ammesso: scegline un altro");
  return nickname;
}

/**
 * Roots of insults, blasphemies and hate words that have no place in a public ranking, matched
 * anywhere inside the normalized name (spaces, accents, repeats and 4-for-a removed). They are chosen
 * not to occur in ordinary names and words: left out are "troia" (Porta Troia is a monument of
 * Lucera), "nazi" (nazionale), "rape" (trapezio), "isis" (crisis) and "duce" (Carducesare). The team
 * chose to block "negr" and "bocchin" although they also stop the surnames Negri, Negroni and
 * Bocchino, "kite" although it stops "kitesurf", and "mamma" although it stops Mamadou.
 * It is a first filter, not moderation: a name that slips through is renamed by hand
 * (deploy/rename-player.sh).
 */
const OFFENSIVE_ROOTS = [
  // Italian
  "cazz",
  "minchi",
  "merd",
  "puttan",
  "zoccol",
  "vaffancul",
  "fancul",
  "coglion",
  "stronz",
  "frocio",
  "froci",
  "ricchion",
  "culatton",
  "pompin",
  "sborr",
  "figadipu",
  "porcodio",
  "diocan",
  "diporco",
  "dioboia",
  "madonnaputt",
  "porcamadon",
  "mignott",
  "bastard",
  "terron",
  "handicappat",
  "mongolo",
  "ritardat",
  // Added by the team (dialect and more)
  "ktm",
  "negr",
  "bocchin",
  "bucchin",
  "kite",
  "sperm",
  "trimon",
  "trmon",
  "vafammo",
  "mamt",
  "mamma",
  "cularott",
  // English
  "penis",
  "vagina",
  "fuck",
  "shit",
  "nigg",
  "fagg",
  "cunt",
  "bitch",
  "whore",
  "slut",
  "retard",
  // Hate
  "hitler",
  "heilhit",
  "siegheil",
];

/**
 * Short or ambiguous words, blocked only as a whole word of the nickname (or, with a final "*", as the
 * start of one): inside other words they are harmless. As roots, "patt" stopped Patrizia and Patrick,
 * "pene" Penelope, "mort" Immortale and Mortara, "mocc" the surname Moccia, "sort" Sortino, "frat"
 * Fratini, "culo" Culotta, "gay" Gaya, "finocch" Finocchiaro. Words are split at spaces, symbols and
 * capital letters ("TuaMamma"); an apostrophe joins ("pat't" is the word "patt"). The team chose to
 * block "padre" as a word, which also stops "Padre Pio".
 */
const OFFENSIVE_WORDS = [
  "gay",
  "gays",
  "lesbic*",
  "finocchio",
  "finocchi",
  "murt",
  "mort",
  "morti",
  "mocc",
  "mock",
  "mok",
  "mamm*",
  "patt",
  "patete",
  "pattete",
  "padre",
  "sorella",
  "sort",
  "sorete",
  "fratello",
  "frat",
  "fratt",
  "fratete",
  "culo",
  "culone",
  "pene",
];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" };

/** Lower case, no accents, digits and symbols read as the letters they imitate. */
const plain = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[0134578@$!]/g, (c) => LEET[c] ?? c);

/** Only the letters, repeats squeezed ("C4zzz o" -> "cazo"): how roots are matched. */
const squeeze = (text: string) =>
  plain(text)
    .replace(/[^a-z]/g, "")
    .replace(/(.)\1+/g, "$1");

/** The words of a nickname: split at spaces, symbols and capitals; an apostrophe joins. */
const wordsOf = (nickname: string) =>
  plain(nickname.replace(/['’`]/g, "").replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2"))
    .split(/[^a-z]+/)
    .filter(Boolean);

/** Whether the nickname contains an offensive root anywhere, or an offensive word as a whole word. */
export function isOffensive(nickname: string): boolean {
  const name = squeeze(nickname);
  if (OFFENSIVE_ROOTS.some((root) => name.includes(squeeze(root)))) return true;
  const words = wordsOf(nickname);
  return OFFENSIVE_WORDS.some((entry) => (entry.endsWith("*") ? words.some((w) => w.startsWith(entry.slice(0, -1))) : words.includes(entry)));
}
