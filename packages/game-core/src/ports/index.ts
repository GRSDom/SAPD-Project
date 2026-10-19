import type { Position } from "../domain/geo.js";

/** Source of the player's position: browser, native shell, or a simulated route. */
export interface LocationProvider {
  /** Calls `onPosition` for every new fix; returns a function that stops the updates. */
  watch(onPosition: (position: Position) => void): () => void;
}

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(): string;
}
