import { useEffect, useRef, useState } from "react";
import type { LocationErrorReason } from "@sapd/game-core";
import type { LocationSource } from "../game/useGame";

interface Props {
  readonly source: LocationSource | undefined;
  readonly error: LocationErrorReason | undefined;
  readonly onStart: (source: LocationSource) => void;
}

/**
 * Explains why the game needs the position before the system asks for it, and handles the
 * cases in which it cannot be had. Nothing is requested until the player taps (iOS only grants
 * the compass from a tap), except when the browser already remembers an earlier "allow". The
 * player can always close it and look at the passport, the ranking or the profile without a
 * position: a refusal never locks the app.
 */
export function LocationGate({ source, error, onStart }: Props) {
  const blocking = error === "denied" || error === "unsupported";
  const [closedFor, setClosedFor] = useState<string>();
  const state = `${source ?? "none"}:${error ?? "ok"}`;
  const primary = useRef<HTMLButtonElement>(null);

  // A player who allowed the position before does not see the explanation again.
  useEffect(() => {
    if (source !== undefined || !navigator.permissions?.query) return;
    let cancelled = false;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((status) => {
        if (!cancelled && status.state === "granted") onStart("gps");
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [source, onStart]);

  const open = (source === undefined || blocking) && closedFor !== state;

  useEffect(() => {
    if (!open) return;
    primary.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setClosedFor(state);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, state]);

  if (!open) return null;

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
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-body">
      <div className="gate__box">
        <h1 id="gate-title">{heading}</h1>
        <p id="gate-body">{body}</p>
        <button ref={primary} className="btn" type="button" onClick={() => onStart("gps")}>
          {error ? "Riprova" : "Usa la mia posizione"}
        </button>
        <button className="btn btn--ghost" type="button" onClick={() => onStart("demo")}>
          Prova la demo (percorso simulato, non conta in classifica)
        </button>
        <button className="btn btn--ghost" type="button" onClick={() => setClosedFor(state)}>
          Più tardi
        </button>
      </div>
    </div>
  );
}
