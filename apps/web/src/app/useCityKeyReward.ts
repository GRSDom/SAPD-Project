import { useEffect, useState } from "react";
import { cityKeyEarned, type Progress } from "@sapd/game-core";
import { readFlag, writeFlag } from "./deviceFlags";

/** Where the "keys of the city" celebration is: the mayor's speech, then the animation. */
export type CityKeyStage = "none" | "speech" | "animation";

/**
 * Shows the keys of the city once, when the loop is complete. Earning them is a game rule
 * (`cityKeyEarned`, ADR 0010); only "the celebration was already shown" is kept on this device.
 */
export function useCityKeyReward(progress: Progress, loop: readonly string[], playerId: string): [CityKeyStage, () => void] {
  const shownKey = `sapd_citykey_claimed_${playerId}`;
  const [stage, setStage] = useState<CityKeyStage>("none");
  const [shown, setShown] = useState(() => readFlag(shownKey) === "true");

  useEffect(() => {
    if (shown || !cityKeyEarned(progress, loop)) return;
    setShown(true);
    writeFlag(shownKey, "true");
    setStage("speech");
  }, [progress, loop, shown, shownKey]);

  const advance = () => setStage((s) => (s === "speech" ? "animation" : "none"));
  return [stage, advance];
}
