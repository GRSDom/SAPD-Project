import { useRef } from "react";
import { useDialog } from "./useDialog";

interface Props {
  /** Places in the loop, all stamped. */
  readonly places: number;
  /** All-time points of the player. */
  readonly points: number;
  readonly onClose: () => void;
}

/** The keys of the city, drawn so they read the same on every device (an emoji does not). */
export function CityKeyIcon({ size = 72 }: { readonly size?: number }) {
  return (
    <svg className="city-key-icon" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" strokeWidth="6" />
      <circle cx="20" cy="20" r="3.5" fill="currentColor" />
      <path d="M28.5 28.5 55 55 M43 43l-6.5 6.5 M50 50l-6.5 6.5" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The end of the loop: the mayor hands over the keys of the city. It says what the player did and
 * what is left to play for (the weekly quiz questions and the weekly ranking), and it can be opened
 * again from the passport and the profile.
 */
export function CityKeyAward({ places, points, onClose }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  useDialog(panel, onClose);

  return (
    <div className="city-key-overlay" onClick={onClose}>
      <div
        ref={panel}
        className="city-key-box"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="city-key-title"
        aria-describedby="city-key-text"
        onClick={(e) => e.stopPropagation()}
      >
        <CityKeyIcon />
        <p className="city-key-eyebrow">Lucera · il giro completo</p>
        <h2 id="city-key-title">Le chiavi della città</h2>
        <p id="city-key-text">Hai timbrato tutti i luoghi del giro. Il sindaco ti consegna le chiavi di Lucera: restano nel tuo passaporto e nel profilo.</p>
        <dl className="city-key-stats">
          <div>
            <dt>Luoghi</dt>
            <dd>{places}</dd>
          </div>
          <div>
            <dt>Punti</dt>
            <dd>{points.toLocaleString("it-IT")}</dd>
          </div>
        </dl>
        <p className="city-key-next">La visita non finisce qui: ogni lunedì i quiz dei luoghi cambiano domande e riparte la classifica della settimana.</p>
        <button type="button" className="btn" onClick={onClose}>
          Continua a esplorare
        </button>
      </div>
    </div>
  );
}
