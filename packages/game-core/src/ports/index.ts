import type { Position } from "../domain/geo.js";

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

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(): string;
}
