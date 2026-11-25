import { useCallback, useEffect, useState } from "react";
import { apiUpdateProfile, type Player } from "../auth/authClient";
import type { Tab } from "../ui/TabBar";
import { readFlag, writeFlag } from "./deviceFlags";

interface TutorialStep {
  /** The tab shown behind the dialog while the mayor talks about it. */
  readonly tab: Tab;
  readonly text: string;
}

const MAYOR_TUTORIAL: readonly TutorialStep[] = [
  {
    tab: "map",
    text: "Benvenuto a Lucera. Sono il sindaco Giuseppe Pitta. Con ArtDex scopri la storia dei monumenti della città visitandoli di persona.",
  },
  {
    tab: "map",
    text: "Nella «Mappa» trovi i luoghi da visitare. Quando entri nell'area di un luogo, puoi timbrarlo.",
  },
  {
    tab: "passport",
    text: "Nel «Passaporto» trovi i luoghi timbrati. Dopo il timbro puoi rispondere, sul posto, al quiz settimanale di ogni luogo.",
  },
  {
    tab: "leaderboard",
    text: "In «Classifica» confronti il tuo punteggio con quello degli altri giocatori: 100 punti per ogni luogo timbrato, 50 per ogni risposta corretta. La classifica settimanale si azzera ogni lunedì; quella globale somma tutti i punti.",
  },
  {
    tab: "profile",
    text: "Nel «Profilo» puoi modificare avatar e nickname e gestire il tuo account. Buona visita.",
  },
];

export interface Tutorial {
  /** The line the mayor is saying, or undefined when the tutorial is not running. */
  readonly step: TutorialStep | undefined;
  readonly index: number;
  readonly total: number;
  readonly isLast: boolean;
  /** Next line, or the end of the tutorial after the last one. */
  readonly next: () => void;
  /** Ends the tutorial now ("Salta"). */
  readonly finish: () => void;
  /** Starts it again from the first line (from the profile). */
  readonly replay: () => void;
}

/**
 * The mayor's tutorial on the first login. "Seen" is saved on the account, so it does not come back
 * on another phone; a copy on this device covers the case where saving it fails (offline). The
 * player can watch it again from the profile.
 */
export function useTutorial(player: Player, onUpdatePlayer: ((player: Player) => void) | undefined, showTab: (tab: Tab) => void): Tutorial {
  const seenKey = `sapd_intro_seen_${player.id}`;
  const [active, setActive] = useState(() => player.introSeen !== true && readFlag(seenKey) !== "true");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (player.introSeen !== true) return;
    setActive(false);
    writeFlag(seenKey, "true");
  }, [player.introSeen, seenKey]);

  const step = active ? MAYOR_TUTORIAL[index] : undefined;

  useEffect(() => {
    if (step) showTab(step.tab);
  }, [step, showTab]);

  // The dialog closes at once and the "seen" flag is saved in the background: waiting for the
  // server froze the last step, every button included, for as long as a weak connection took.
  const finish = useCallback(() => {
    writeFlag(seenKey, "true");
    setActive(false);
    // Watched again from the profile: the account already knows, there is nothing to save.
    if (player.introSeen === true) {
      showTab("profile");
      return;
    }
    showTab("map");
    apiUpdateProfile({ introSeen: true })
      .then((result) => onUpdatePlayer?.({ ...player, ...result.player, introSeen: true }))
      // Offline or refused: the flag on this device is enough until the next successful save.
      .catch(() => onUpdatePlayer?.({ ...player, introSeen: true }));
  }, [seenKey, player, onUpdatePlayer, showTab]);

  const isLast = index === MAYOR_TUTORIAL.length - 1;
  const next = useCallback(() => {
    if (isLast) finish();
    else setIndex((i) => i + 1);
  }, [isLast, finish]);

  const replay = useCallback(() => {
    setIndex(0);
    setActive(true);
  }, []);

  return { step, index, total: MAYOR_TUTORIAL.length, isLast, next, finish, replay };
}
