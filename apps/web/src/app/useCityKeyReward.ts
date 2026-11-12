import { useEffect, useState } from "react";
import { cityKeyEarned, type Progress } from "@sapd/game-core";
import { readFlag, writeFlag } from "./deviceFlags";

/** Where the "keys of the city" celebration is: the mayor's speech, then the award. */
export type CityKeyStage = "none" | "speech" | "award";

export interface CityKeyReward {
  readonly stage: CityKeyStage;
  /** The loop is complete, so the player holds the keys (a game rule, ADR 0010). */
  readonly earned: boolean;
  /** Speech → award → closed. */
  readonly advance: () => void;
  /** Shows the award again (from the passport or the profile). */
  readonly replay: () => void;
}

/**
 * Shows the keys of the city once, when the loop is complete. Earning them is a game rule
 * (`cityKeyEarned`, ADR 0010); only "the celebration was already shown" is kept on this device.
 */
export function useCityKeyReward(progress: Progress, loop: readonly string[], playerId: string): CityKeyReward {
  const shownKey = `sapd_citykey_claimed_${playerId}`;
  const earned = cityKeyEarned(progress, loop);
  const [stage, setStage] = useState<CityKeyStage>("none");
  const [shown, setShown] = useState(() => readFlag(shownKey) === "true");

  useEffect(() => {
    if (shown || !earned) return;
    setShown(true);
    writeFlag(shownKey, "true");
    setStage("speech");
  }, [earned, shown, shownKey]);

  return {
    stage,
    earned,
    advance: () => setStage((s) => (s === "speech" ? "award" : "none")),
    replay: () => setStage(earned ? "award" : "none"),
  };
}
