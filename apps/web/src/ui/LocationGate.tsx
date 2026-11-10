import { useEffect, useRef } from "react";
import type { LocationErrorReason } from "@sapd/game-core";
import type { LocationSource } from "../game/useGame";

interface Props {
  readonly source?: LocationSource | undefined;
  readonly error: LocationErrorReason | undefined;
  readonly onStart: (source: LocationSource) => void;
}

/**
 * Mostra una schermata di avviso solo nel caso in cui i permessi GPS
 * siano stati negati o non supportati. Non si apre nessuna tendina preventiva:
 * il gioco usa direttamente e obbligatoriamente la posizione GPS reale.
 */
export function LocationGate({ error, onStart }: Props) {
  const blocking = error === "denied" || error === "unsupported";
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (blocking) {
      primary.current?.focus();
    }
  }, [blocking]);

  if (!blocking) return null;

  const insecure = !window.isSecureContext;
  const heading = error === "denied" ? "Posizione non consentita" : "Posizione non disponibile";
  const body =
    error === "denied"
      ? "Per giocare e timbrare i monumenti è obbligatorio usare la tua posizione reale. Abilita la posizione per questo sito nelle impostazioni del browser, poi tocca Riprova."
      : insecure
        ? "La geolocalizzazione richiede una connessione sicura (HTTPS). Apri l'app tramite HTTPS per continuare."
        : "Questo dispositivo o browser non supporta la geolocalizzazione.";

  return (
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-body">
      <div className="gate__box">
        <h1 id="gate-title">{heading}</h1>
        <p id="gate-body">{body}</p>
        <button ref={primary} className="btn" type="button" onClick={() => onStart("gps")}>
          Riprova
        </button>
      </div>
    </div>
  );
}
