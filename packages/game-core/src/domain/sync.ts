import type { PoiContent } from "./content.js";
import { deriveProgress, RULES_VERSION, type ProgressFact } from "./progress.js";
import { canAnswer, quizWeekStart, WEEK_MS, type AnswerTime } from "./quiz.js";
import type { ApiClient, LocalStore } from "../ports/index.js";

/**
 * Offline sync protocol (ADR 0005, 0007). The client sends the facts the server has not
 * confirmed; the server answers one result per fact. Everything here is pure: the client
 * and the server run the same `reconcile`, so the rules are written and tested once.
 */

/** A fact waiting in the outbox. `seq` is the order in which this device recorded it. */
export interface OutboxEntry {
  readonly seq: number;
  readonly fact: ProgressFact;
}

export interface SyncRequest {
  /** The player's account id (ADR 0008); the server refuses a body that names another player. */
  readonly playerId: string;
  readonly events: readonly OutboxEntry[];
}

export type RejectReason =
  | "unsupported-rules-version"
  | "unknown-poi"
  | "unknown-question"
  | "invalid-choice"
  | "invalid-time"
  | "visit-missing"
  /** Outside the open attempt, or a question already answered in it (ADR 0010). */
  | "quiz-locked"
  /** Dated after the server's clock (plus MAX_CLOCK_AHEAD_MS): the phone's clock is ahead. Kept and sent again later. */
  | "future-time"
  /** An answer dated before the previous quiz week: the draw of an old week cannot be played any more. */
  | "answer-too-old";

/** How far ahead of the server's clock a fact may be dated: phone clocks drift by a few seconds or minutes. */
export const MAX_CLOCK_AHEAD_MS = 10 * 60_000;

/**
 * Refusals that may pass later, so the device keeps the fact and sends it again instead of deleting
 * it: a clock ahead of the server's, or rules newer or older than the server's (a deploy while the
 * player was offline, or an old open tab). Every other refusal is final.
 */
export const RETRY_LATER: ReadonlySet<RejectReason> = new Set<RejectReason>(["future-time", "unsupported-rules-version"]);

export type EventResult =
  { readonly id: string; readonly status: "accepted" | "duplicate" } | { readonly id: string; readonly status: "rejected"; readonly reason: RejectReason };

/** What the server now counts for the player. */
export interface Snapshot {
  readonly points: number;
  readonly stampedPoiIds: readonly string[];
}

export interface SyncResponse {
  readonly results: readonly EventResult[];
  readonly snapshot: Snapshot;
}

/** Most facts in one request: a long offline session is sent in several. */
export const MAX_EVENTS_PER_REQUEST = 100;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 100;
const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);

function parseFact(raw: unknown): ProgressFact | undefined {
  if (!isRecord(raw) || !isText(raw.id) || !isText(raw.poiId) || !isText(raw.at) || !isInt(raw.rulesVersion)) return undefined;
  const base = { id: raw.id, poiId: raw.poiId, at: raw.at, rulesVersion: raw.rulesVersion };
  if (raw.type === "poi:visited") return { type: "poi:visited", ...base };
  if (raw.type === "quiz:answered" && isText(raw.questionId) && isInt(raw.choice)) {
    return { type: "quiz:answered", ...base, questionId: raw.questionId, choice: raw.choice };
  }
  return undefined;
}

/** Checks the shape of an untrusted request body. Business rules are checked later by `reconcile`. */
export function parseSyncRequest(input: unknown): { readonly request: SyncRequest } | { readonly error: string } {
  if (!isRecord(input) || !isText(input.playerId)) return { error: "playerId is required" };
  if (!Array.isArray(input.events)) return { error: "events must be a list" };
  if (input.events.length > MAX_EVENTS_PER_REQUEST) return { error: `at most ${MAX_EVENTS_PER_REQUEST} events per request` };
  const events: OutboxEntry[] = [];
  for (const raw of input.events) {
    const fact = isRecord(raw) ? parseFact(raw.fact) : undefined;
    if (!isRecord(raw) || !fact || !isInt(raw.seq) || raw.seq < 1) return { error: "malformed event" };
    events.push({ seq: raw.seq, fact });
  }
  return { request: { playerId: input.playerId, events } };
}

/** Checks the shape of the server's list of facts (`GET /sync`); malformed entries are dropped. */
export function parseFactList(input: unknown): readonly ProgressFact[] | undefined {
  if (!isRecord(input) || !Array.isArray(input.facts)) return undefined;
  return input.facts.map(parseFact).filter((f): f is ProgressFact => f !== undefined);
}

export interface Reconciliation {
  readonly results: readonly EventResult[];
  /** The facts to store, in the order they were accepted. */
  readonly accepted: readonly OutboxEntry[];
}

/**
 * Decides what to do with each incoming fact, given the facts the server already holds for the
 * player. Facts are processed in the device's own order, and each one is judged only on the
 * facts accepted before it, so the outcome does not depend on how the client split its batches.
 * Idempotent: a fact whose id is known is a `duplicate`, and a second visit to a place is too.
 * `playerId` is the owner of the facts: the weekly quiz questions are drawn for that player.
 *
 * `nowMs` is the server's clock. Facts are dated by the device, so its clock decides the week of
 * an answer and the month a stamp counts in: a fact dated in the future is refused (setting the
 * phone a week ahead opened next week's questions, and one fact dated 2030 counted in every monthly
 * ranking until then), and an answer is accepted only in the current or the previous quiz week (set
 * back, the phone replayed the draws of past weeks). The previous week keeps answers given offline
 * on Sunday and sent on Monday.
 */
export function reconcile(
  playerId: string,
  held: readonly ProgressFact[],
  events: readonly OutboxEntry[],
  content: ReadonlyMap<string, PoiContent>,
  nowMs: number,
): Reconciliation {
  const oldestWeek = quizWeekStart(nowMs) - WEEK_MS;
  const knownIds = new Set(held.map((f) => f.id));
  const visited = new Set(held.filter((f) => f.type === "poi:visited").map((f) => f.poiId));
  const answers = new Map<string, AnswerTime[]>();
  const answersOf = (poiId: string) => answers.get(poiId) ?? answers.set(poiId, []).get(poiId)!;
  for (const f of held) if (f.type === "quiz:answered") answersOf(f.poiId).push({ questionId: f.questionId, atMs: Date.parse(f.at) });
  const results: EventResult[] = [];
  const accepted: OutboxEntry[] = [];

  for (const entry of [...events].sort((a, b) => a.seq - b.seq)) {
    const { fact } = entry;
    const reject = (reason: RejectReason) => results.push({ id: fact.id, status: "rejected", reason });

    if (knownIds.has(fact.id)) {
      results.push({ id: fact.id, status: "duplicate" });
      continue;
    }
    if (fact.rulesVersion !== RULES_VERSION) {
      reject("unsupported-rules-version");
      continue;
    }
    if (Number.isNaN(Date.parse(fact.at))) {
      reject("invalid-time");
      continue;
    }
    if (Date.parse(fact.at) > nowMs + MAX_CLOCK_AHEAD_MS) {
      reject("future-time");
      continue;
    }
    const poiContent = content.get(fact.poiId);
    if (!poiContent) {
      reject("unknown-poi");
      continue;
    }

    if (fact.type === "poi:visited") {
      knownIds.add(fact.id);
      if (visited.has(fact.poiId)) {
        results.push({ id: fact.id, status: "duplicate" });
        continue;
      }
      visited.add(fact.poiId);
    } else {
      const question = poiContent.quiz.find((q) => q.id === fact.questionId);
      if (!question) {
        reject("unknown-question");
        continue;
      }
      if (fact.choice < 0 || fact.choice >= question.options.length) {
        reject("invalid-choice");
        continue;
      }
      if (!visited.has(fact.poiId)) {
        reject("visit-missing");
        continue;
      }
      const atMs = Date.parse(fact.at);
      if (quizWeekStart(atMs) < oldestWeek) {
        reject("answer-too-old");
        continue;
      }
      if (!canAnswer(playerId, poiContent, answersOf(fact.poiId), atMs, fact.questionId)) {
        reject("quiz-locked");
        continue;
      }
      answersOf(fact.poiId).push({ questionId: fact.questionId, atMs });
      knownIds.add(fact.id);
    }
    accepted.push(entry);
    results.push({ id: fact.id, status: "accepted" });
  }
  return { results, accepted };
}

/** The authoritative state: a fold over every fact the server holds for the player. */
export function snapshotOf(facts: readonly ProgressFact[], content: ReadonlyMap<string, PoiContent>): Snapshot {
  const progress = deriveProgress(facts, content);
  return { points: progress.points, stampedPoiIds: [...progress.stamped].sort() };
}

export interface SyncOutcome {
  readonly sent: number;
  /** Final refusals: these facts were removed from the device. */
  readonly rejected: readonly { readonly id: string; readonly reason: RejectReason }[];
  /** Refused for now (`RETRY_LATER`): still in the outbox, sent again on a later round. */
  readonly deferred: number;
  readonly snapshot: Snapshot;
  /** Facts still in the outbox after this round (more than one batch was waiting). */
  readonly remaining: number;
}

/**
 * Client use case: sends one batch of the outbox. Rejects when the server cannot be reached,
 * leaving the outbox untouched, so the caller just tries again later (retries are safe because
 * the server is idempotent). A fact is removed from the outbox only after the server answered
 * for it. A final refusal discards the fact, so it stops counting locally; a refusal that may pass
 * later (`RETRY_LATER`) leaves it in the outbox, because discarding it lost the player's stamps
 * when the rules version changed while they were offline.
 */
export async function syncOutbox(store: LocalStore, api: ApiClient, playerId: string): Promise<SyncOutcome | undefined> {
  const pending = await store.loadPending();
  if (pending.length === 0) return undefined;
  const events = pending.slice(0, MAX_EVENTS_PER_REQUEST);
  const response = await api.sync({ playerId, events });

  const sent = new Set(events.map((e) => e.fact.id));
  const confirmed: string[] = [];
  const rejected: { id: string; reason: RejectReason }[] = [];
  let deferred = 0;
  for (const result of response.results) {
    if (!sent.has(result.id)) continue;
    if (result.status !== "rejected") confirmed.push(result.id);
    else if (RETRY_LATER.has(result.reason)) deferred++;
    else rejected.push({ id: result.id, reason: result.reason });
  }
  await store.markSynced(confirmed);
  await store.discard(rejected.map((r) => r.id));
  return { sent: events.length, rejected, deferred, snapshot: response.snapshot, remaining: pending.length - confirmed.length - rejected.length };
}

/** Wait before the next attempt after `failures` consecutive failures: 2 s, 4 s, 8 s ... up to 5 minutes. */
export function retryDelayMs(failures: number): number {
  return Math.min(5 * 60_000, 2_000 * 2 ** Math.max(0, failures));
}

/**
 * Client use case: brings this device in line with the facts the server holds for the player (a
 * new phone, cleared storage, play or a reset on another device). The server is the authority on
 * accepted facts, so the confirmed facts on the device become a copy of its list; the facts still
 * in the outbox are kept and judged by the server when they are sent, as before (ADR 0005).
 * Running it twice changes nothing. Resolves with how many facts were added or removed here;
 * rejects, changing nothing, when the server cannot be reached.
 */
export async function restoreProgress(store: LocalStore, api: ApiClient, playerId: string): Promise<number> {
  const server = await api.facts(playerId);
  const before = new Set((await store.loadFacts()).map((f) => f.id));
  await store.replaceConfirmed(server);
  const after = new Set((await store.loadFacts()).map((f) => f.id));
  let changed = 0;
  for (const id of after) if (!before.has(id)) changed++;
  for (const id of before) if (!after.has(id)) changed++;
  return changed;
}

/**
 * Client use case: the player's reset. The server copy is erased first, so a reset that cannot
 * reach the server changes nothing (otherwise the next restore would bring everything back).
 */
export async function resetProgress(store: LocalStore, api: ApiClient, playerId: string): Promise<void> {
  await api.clearFacts(playerId);
  await store.clearFacts();
}
