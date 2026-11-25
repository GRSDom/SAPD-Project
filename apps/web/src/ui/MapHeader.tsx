import type { Player } from "../auth/authClient";
import type { GameState } from "../game/useGame";
import { AnimatedAvatar } from "./avatars";

interface Props {
  readonly player: Player;
  readonly sync: GameState["sync"];
  readonly saveError: boolean;
  readonly flat: boolean;
  readonly onToggleFlat: () => void;
  readonly onProfile: () => void;
}

/**
 * The controls over the map: the player (logout is in the profile, away from a stray tap), the 2D
 * view, and the sync and storage state written out, since that is what tells the player whether the
 * progress is safe (ADR 0005).
 */
export function MapHeader({ player, sync, saveError, flat, onToggleFlat, onProfile }: Props) {
  const pendingText = `${sync.pending} da inviare`;
  const offlineText = sync.pending > 0 ? `Offline · ${pendingText}` : "Offline · tutto salvato";
  const refusedText = sync.refused === 1 ? "1 azione rifiutata dal server e non conteggiata" : `${sync.refused} azioni rifiutate dal server e non conteggiate`;

  return (
    <header className="hud">
      <button type="button" className="chip chip--team" onClick={onProfile} aria-label={`Profilo di ${player.nickname}`}>
        <AnimatedAvatar avatarId={player.avatarId ?? "esploratore"} size={30} />
        <span>{player.nickname}</span>
      </button>

      <button
        className="chip chip--round btn-2d"
        type="button"
        aria-pressed={flat}
        aria-label={flat ? "Passa alla vista prospettica (3D)" : "Passa alla vista dall'alto (2D)"}
        title={flat ? "Passa alla vista 3D" : "Passa alla vista 2D"}
        onClick={onToggleFlat}
      >
        {flat ? "3D" : "2D"}
      </button>

      {sync.status === "offline" ? (
        <div className="chip chip--offline" role="status">
          <OfflineIcon />
          {offlineText}
        </div>
      ) : (
        sync.pending > 0 && (
          <div className="chip chip--sync" role="status">
            <b className="sync-dot" />
            {sync.pending} {sync.pending === 1 ? "azione da inviare" : "azioni da inviare"}
          </div>
        )
      )}

      {sync.refused > 0 && (
        <div className="chip chip--warn" role="alert">
          <span aria-hidden="true">⚠</span> {refusedText}
          <button type="button" className="chip__dismiss" aria-label="Chiudi l'avviso" onClick={sync.dismissRefused}>
            ✕
          </button>
        </div>
      )}

      {saveError && (
        <div className="chip chip--warn" role="alert">
          <span aria-hidden="true">⚠</span> Impossibile salvare i progressi: verifica spazio e permessi del browser
        </div>
      )}
    </header>
  );
}

function OfflineIcon() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="1" y1="1" x2="23" y2="23" />
      <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
      <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
      <path d="M10.71 5.05A16 16 0 0 1 22.58 9" />
      <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
      <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
      <line x1="12" y1="20" x2="12.01" y2="20" />
    </svg>
  );
}
