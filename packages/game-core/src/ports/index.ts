import type { Position } from "../domain/geo.js";
import type { ProgressFact } from "../domain/progress.js";
import type { OutboxEntry, SyncRequest, SyncResponse } from "../domain/sync.js";

/** A position together with what the device knows about its quality. */
export interface LocationFix extends Position {
  /** Estimated horizontal error radius in metres (the browser's `coords.accuracy`); absent for simulated fixes. */
  readonly accuracyMeters?: number;
  /** Direction of travel in degrees clockwise from north, only when the device reports one. */
  readonly heading?: number;
}

/** Why no position is available. */
export type LocationErrorReason = "denied" | "unavailable" | "timeout" | "unsupported";

/** Source of the player's position: browser GPS, a native shell, or a simulated route. */
export interface LocationProvider {
  /**
   * Calls `onFix` for every new fix and `onError` when the source cannot give one; returns a
   * function that stops the updates. A source may report an error and recover later.
   */
  watch(onFix: (fix: LocationFix) => void, onError?: (reason: LocationErrorReason) => void): () => void;
}

/** Source of the direction the player faces: the device compass. */
export interface HeadingProvider {
  /**
   * Asks for the sensor where the platform requires permission (iOS does, and only from a tap):
   * call it from a user gesture. Resolves `false` when there is no compass or it was refused.
   */
  enable(): Promise<boolean>;
  /**
   * Calls `onHeading` with degrees clockwise from north at every reading, also when the heading did
   * not change (each call says the compass is alive); returns a function that stops the updates.
   */
  watch(onHeading: (degrees: number) => void): () => void;
}

/**
 * Durable storage of the player's facts on the device (ADR 0002, 0005). Facts are only ever
 * appended; the progress is derived from them, so storing them is all the persistence needed.
 */
export interface LocalStore {
  /** All stored facts, oldest first. */
  loadFacts(): Promise<readonly ProgressFact[]>;
  /** Stores a fact; a fact whose id is already stored is ignored, so retries are harmless. */
  appendFact(fact: ProgressFact): Promise<void>;
  /** Deletes every fact on this device (the player's own "reset"). */
  clearFacts(): Promise<void>;
  /** The outbox: facts the server has not confirmed yet, oldest first, each with its append sequence number. */
  loadPending(): Promise<readonly OutboxEntry[]>;
  /** Marks facts as confirmed by the server; they stay stored but leave the outbox. */
  markSynced(ids: readonly string[]): Promise<void>;
  /** Removes facts the server refused, so they no longer count in the progress. */
  discard(ids: readonly string[]): Promise<void>;
  /**
   * Makes the confirmed facts on this device a copy of the facts the server holds (ADR 0005): new
   * ones are added as confirmed, confirmed ones the server no longer has (a reset made on another
   * device) are removed, and a fact still in the outbox leaves it if the server already has it.
   * The other facts in the outbox are kept: they are proposals the server has not judged yet.
   */
  replaceConfirmed(facts: readonly ProgressFact[]): Promise<void>;
}

/** The server, as seen from the game (ADR 0005). Rejects when it cannot be reached or answers with an error. */
export interface ApiClient {
  sync(request: SyncRequest): Promise<SyncResponse>;
  /** Every fact the server accepted for the player, to restore the progress on this device. */
  facts(playerId: string): Promise<readonly ProgressFact[]>;
  /** Erases every fact the server holds for the player (the player's own reset). */
  clearFacts(playerId: string): Promise<void>;
}

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(): string;
}
