import type { Position } from "../domain/geo.js";
import type { ProgressFact } from "../domain/progress.js";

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
}

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(): string;
}
