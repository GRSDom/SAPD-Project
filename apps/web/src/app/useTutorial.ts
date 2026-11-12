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
    text: "Ciao! Sono il Sindaco Giuseppe Pitta. Benvenuto a Lucera! Oggi diventerai un vero esploratore, pronto a scoprire la nostra meravigliosa città.",
  },
  {
    tab: "map",
    text: "Questa è la MAPPA. Cammina per la città e avvicinati ai monumenti storici. Quando sei nel cerchio, potrai sbloccare il timbro!",
  },
  {
    tab: "passport",
    text: "Questo è il PASSAPORTO. Qui collezioni tutti i timbri conquistati, successivamente rispondi ai quiz culturali settimanali per dimostrare la tua preparazione!",
  },
  {
    tab: "leaderboard",
    text: "Nella CLASSIFICA sfiderai gli altri esploratori. 100 pt per i timbri, 50 pt per i quiz. I punti si azzerano ogni mese: punta al podio!",
  },
  {
    tab: "profile",
    text: "Dal PROFILO puoi cambiare il tuo avatar, il nickname e controllare i progressi. Ora vai, l'avventura ti aspetta. Buona fortuna!",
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
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (player.introSeen !== true) return;
    setActive(false);
    writeFlag(seenKey, "true");
  }, [player.introSeen, seenKey]);

  const step = active ? MAYOR_TUTORIAL[index] : undefined;

  useEffect(() => {
    if (step) showTab(step.tab);
  }, [step, showTab]);

  const finish = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    writeFlag(seenKey, "true");
    // Watched again from the profile: the account already knows, there is nothing to save.
    if (player.introSeen === true) {
      setSaving(false);
      setActive(false);
      showTab("profile");
      return;
    }
    try {
      const result = await apiUpdateProfile(player.nickname, player.email, player.avatarId ?? "esploratore", true);
      onUpdatePlayer?.({ ...player, ...result.player, introSeen: true });
    } catch {
      // Offline or refused: the flag on this device is enough until the next successful save.
      onUpdatePlayer?.({ ...player, introSeen: true });
    } finally {
      setSaving(false);
      setActive(false);
      showTab("map");
    }
  }, [saving, seenKey, player, onUpdatePlayer, showTab]);

  const isLast = index === MAYOR_TUTORIAL.length - 1;
  const next = useCallback(() => {
    if (isLast) void finish();
    else setIndex((i) => i + 1);
  }, [isLast, finish]);

  const replay = useCallback(() => {
    setIndex(0);
    setActive(true);
  }, []);

  return { step, index, total: MAYOR_TUTORIAL.length, isLast, next, finish: () => void finish(), replay };
}
