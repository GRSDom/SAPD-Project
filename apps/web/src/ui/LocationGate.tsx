import { useEffect } from "react";
import type { LocationErrorReason } from "@sapd/game-core";
import type { LocationSource } from "../game/useGame";

interface Props {
  readonly source: LocationSource | undefined;
  readonly error: LocationErrorReason | undefined;
  readonly onStart: (source: LocationSource) => void;
}

export function LocationGate({ source, error, onStart }: Props) {
  const blocking = error === "denied" || error === "unsupported";

  // Avvia il GPS automaticamente appena il componente viene montato
  useEffect(() => {
    if (source === undefined && !blocking) {
      onStart("gps");
    }
  }, [source, blocking, onStart]);

  // Se non ci sono errori bloccanti, nascondiamo tutto.
  // L'app sta già cercando il GPS in automatico in background!
  if (!blocking) return null;

  const insecure = !window.isSecureContext;
  const heading =
    error === "denied" ? "Posizione non consentita" : "Posizione non disponibile";
  const body =
    error === "denied"
      ? "Per timbrare i luoghi il gioco deve sapere dove sei. Abilita la posizione per questo sito nelle impostazioni del browser, poi riprova."
      : insecure
        ? "La posizione funziona solo su connessioni sicure (HTTPS). Apri il gioco da un indirizzo https."
        : "Questo browser non fornisce la posizione.";

  return (
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title">
      <div className="gate__box">
        <h1 id="gate-title">{heading}</h1>
        <p>{body}</p>
        <button className="btn" type="button" onClick={() => onStart("gps")}>
          Riprova
        </button>
      </div>
    </div>
  );
}