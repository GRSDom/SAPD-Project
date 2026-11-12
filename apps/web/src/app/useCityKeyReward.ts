import { useState } from "react";
import { cityKeyEarned, type Progress } from "@sapd/game-core";

/** Where the "keys of the city" celebration is: the mayor's speech, then the award. */
export type CityKeyStage = "none" | "speech" | "award";

export interface CityKeyReward {
  readonly stage: CityKeyStage;
  /** The loop is complete, so the player holds the keys (a game rule, ADR 0010). */
  readonly earned: boolean;
  /** The stamp that completes the loop (`completesLoop`) was just recorded: the mayor speaks. */
  readonly celebrate: () => void;
  /** Speech → award → closed. */
  readonly advance: () => void;
  /** Shows the award again (from the passport or the profile). */
  readonly replay: () => void;
}

/**
 * The keys of the city. Holding them is a game rule (`cityKeyEarned`, ADR 0010); the celebration
 * follows the stamp that completes the loop (`completesLoop`), so it happens once, on the device
 * where it was played. It used to follow the state, remembered by a flag on each device: every other
 * browser, the iPhone home-screen app (separate storage from Safari) and Safari after it cleared the
 * site's data found the loop complete and celebrated it again.
 */
export function useCityKeyReward(progress: Progress, loop: readonly string[]): CityKeyReward {
  const earned = cityKeyEarned(progress, loop);
  const [stage, setStage] = useState<CityKeyStage>("none");

  return {
    stage,
    earned,
    celebrate: () => setStage("speech"),
    advance: () => setStage((s) => (s === "speech" ? "award" : "none")),
    replay: () => setStage(earned ? "award" : "none"),
  };
}
