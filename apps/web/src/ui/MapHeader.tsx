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
  readonly onLogout: () => void;
}

/** The controls over the map: the player, logout, the 2D view, and the sync and storage state. */
export function MapHeader({ player, sync, saveError, flat, onToggleFlat, onProfile, onLogout }: Props) {
  const pendingText = `${sync.pending} ${sync.pending === 1 ? "azione da inviare" : "azioni da inviare"}`;
  const offlineLabel = sync.pending > 0 ? `Offline · ${pendingText}` : "Offline · progressi salvati";

  return (
    <header className="hud">
      <button type="button" className="chip chip--team" onClick={onProfile} aria-label={`Profilo di ${player.nickname}`}>
        <AnimatedAvatar avatarId={player.avatarId ?? "esploratore"} size={30} />
        <span>{player.nickname}</span>
      </button>

      <button className="chip chip--round" type="button" aria-label="Esci" onClick={onLogout} title="Logout">
        ⎋
      </button>

      <button className="chip chip--round btn-2d" type="button" aria-pressed={flat} aria-label="Vista dall'alto" onClick={onToggleFlat}>
        2D
      </button>

      {sync.status === "offline" ? (
        // Offline: a compact icon, so the header fits a phone; the full state is in the label.
        <div className="chip chip--round chip--offline" role="status" aria-label={offlineLabel} title={offlineLabel}>
          <OfflineIcon />
        </div>
      ) : (
        sync.pending > 0 && (
          <div className="chip chip--sync" role="status">
            <b className="sync-dot" />
            {pendingText}
          </div>
        )
      )}

      {saveError && (
        <div className="chip chip--warn" role="alert">
          <span aria-hidden="true">⚠</span> Progressi non salvati: spazio o permessi del browser
        </div>
      )}
    </header>
  );
}

function OfflineIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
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
