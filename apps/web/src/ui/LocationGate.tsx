import type { LocationErrorReason } from "@sapd/game-core";
import type { LocationSource } from "../game/useGame";

interface Props {
  readonly source: LocationSource | undefined;
  readonly error: LocationErrorReason | undefined;
  readonly onStart: (source: LocationSource) => void;
}

/**
 * Asks for the position with an explanation before the system prompt, and handles the cases in
 * which it cannot be had. Weak signal or a timeout are not blocking: the map shows them.
 */
export function LocationGate({ source, error, onStart }: Props) {
  const blocking = error === "denied" || error === "unsupported";
  if (source !== undefined && !blocking) return null;

  const insecure = !window.isSecureContext;
  const heading =
    error === "denied" ? "Posizione non consentita" : error === "unsupported" ? "Posizione non disponibile" : "Per giocare serve la tua posizione";
  const body =
    error === "denied"
      ? "Per timbrare i luoghi il gioco deve sapere dove sei. Abilita la posizione per questo sito nelle impostazioni del browser, poi riprova."
      : error === "unsupported"
        ? insecure
          ? "La posizione funziona solo su connessioni sicure (HTTPS). Apri il gioco da un indirizzo https oppure prova la demo."
          : "Questo browser non fornisce la posizione. Puoi provare la demo."
        : "Un luogo si timbra solo quando ci sei davvero. La tua posizione resta sul telefono: non viene salvata né inviata. All'aperto il segnale è migliore.";

  return (
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title">
      <div className="gate__box">
        <h1 id="gate-title">{heading}</h1>
        <p>{body}</p>
        <button className="btn" type="button" onClick={() => onStart("gps")}>
          {error ? "Riprova" : "Usa la mia posizione"}
        </button>
        <button className="btn btn--ghost" type="button" onClick={() => onStart("demo")}>
          Prova la demo (percorso simulato)
        </button>
      </div>
    </div>
  );
}
