import { useEffect, useRef, useState } from "react";
import { readFlag, writeFlag } from "../app/deviceFlags";

/** Set once the player has been asked on this device: the browser remembers the answer from then on. */
const ASKED_KEY = "sapd_location_asked";

/**
 * Explains why the game needs the position before the browser asks for it (ADR 0003): a cold
 * permission prompt is easy to deny by reflex, and then the game cannot be played. When the
 * permission was already granted, or the player was already asked here, it starts the position
 * without showing anything. Errors after the start (denied, no signal) are shown in the map sheet.
 */
export function LocationPrompt({ onStart }: { readonly onStart: () => void }) {
  const [open, setOpen] = useState(false);
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;
    const decide = (granted: boolean) => {
      if (cancelled) return;
      if (granted || readFlag(ASKED_KEY) === "true") onStart();
      else setOpen(true);
    };
    if (!navigator.permissions?.query) decide(false);
    else
      navigator.permissions
        .query({ name: "geolocation" })
        .then((status) => decide(status.state === "granted"))
        .catch(() => decide(false));
    return () => {
      cancelled = true;
    };
  }, [onStart]);

  useEffect(() => {
    if (!open) return;
    primary.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const start = () => {
    rememberLocationAsked();
    setOpen(false);
    onStart();
  };

  return (
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-body">
      <div className="gate__box">
        <h1 id="gate-title">Per giocare serve la tua posizione</h1>
        <p id="gate-body">
          Un luogo si timbra solo quando ci sei davvero. La posizione resta sul telefono: non viene salvata né inviata. Al prossimo passo il browser ti chiederà
          il permesso.
        </p>
        <button ref={primary} className="btn" type="button" onClick={start}>
          Usa la mia posizione
        </button>
        <button className="btn btn--ghost" type="button" onClick={() => setOpen(false)}>
          Più tardi
        </button>
      </div>
    </div>
  );
}

/** Records that the player chose to share the position here, so the explanation is not shown again. */
export function rememberLocationAsked(): void {
  writeFlag(ASKED_KEY, "true");
}
