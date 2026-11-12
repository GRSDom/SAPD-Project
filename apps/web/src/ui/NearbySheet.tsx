import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type TouchEvent } from "react";
import type { LocationErrorReason, Poi } from "@sapd/game-core";
import { stampHelp } from "./stampHelp";

interface Props {
  /**
   * Not shown (another tab or a dialog is open). It stays in the page, hidden, so it keeps its collapsed
   * state and a dialog opened from it can give the focus back to the button that opened it.
   */
  readonly hidden: boolean;
  readonly loading: boolean;
  /** Whether the position is being watched (the player may have chosen "later"). */
  readonly locating: boolean;
  readonly locationError: LocationErrorReason | undefined;
  readonly located: boolean;
  readonly inRange: Poi | undefined;
  readonly stamped: ReadonlySet<string>;
  /** Whether a stamp is still waiting to be sent. */
  readonly stampPending: (poiId: string) => boolean;
  readonly next: { readonly poi: Poi; readonly meters: number } | undefined;
  readonly uncertain: boolean;
  readonly signalLost: boolean;
  readonly accuracyMeters: number | undefined;
  readonly canStamp: (poiId: string) => boolean;
  readonly metersTo: (poiId: string) => number | undefined;
  readonly onOpen: (poiId: string) => void;
  readonly onStamp: (poiId: string) => void;
  readonly onPassport: () => void;
  /** Starts the position, or tries again after an error. */
  readonly onStartLocation: () => void;
}

/** Space under the title when the sheet is collapsed, so the title never touches the tab bar. */
const PEEK_MARGIN_PX = 10;

/** A drag of more than this, in pixels, collapses or raises the sheet. */
const SWIPE_PX = 35;

/**
 * The sheet at the bottom of the map: what to do now (wait for the GPS, stamp the place you are in,
 * walk to the next one). It can be swiped down out of the way, and comes back up when a place is
 * reached.
 */
export function NearbySheet({
  hidden,
  loading,
  locating,
  locationError,
  located,
  inRange,
  stamped,
  stampPending,
  next,
  uncertain,
  signalLost,
  accuracyMeters,
  canStamp,
  metersTo,
  onOpen,
  onStamp,
  onPassport,
  onStartLocation,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const touchStartY = useRef<number | null>(null);
  const header = useRef<HTMLDivElement>(null);
  // How much of the sheet stays visible when it is collapsed: its whole header (handle and title)
  // plus a small margin, measured, because the title's height depends on the phone's text size.
  const [peek, setPeek] = useState<number>();

  useLayoutEffect(() => {
    const el = header.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => setPeek(Math.ceil(el.offsetTop + el.offsetHeight + PEEK_MARGIN_PX));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Raised when a new place is reached (keyed on the id, not on the object).
  const inRangeId = inRange?.id;
  useEffect(() => {
    if (inRangeId) setCollapsed(false);
  }, [inRangeId]);

  const onTouchStart = (e: TouchEvent) => {
    const touch = e.touches[0];
    if (touch) touchStartY.current = touch.clientY;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const touch = e.changedTouches[0];
    if (touchStartY.current !== null && touch) {
      const delta = touch.clientY - touchStartY.current;
      if (delta > SWIPE_PX) setCollapsed(true);
      else if (delta < -SWIPE_PX) setCollapsed(false);
    }
    touchStartY.current = null;
  };
  const onHeaderKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setCollapsed(false);
    }
  };
  const toggleLabel = collapsed ? "Alza la scheda" : "Abbassa la scheda";

  // Without a position the sheet explains why and offers the way out (ADR 0003).
  const locationProblem = loading || located ? undefined : locationState(locating, locationError);
  const title = loading
    ? "Carico i tuoi progressi…"
    : locationProblem
      ? locationProblem.title
      : inRange
        ? inRange.name
        : next
          ? `Avvicinati a ${next.poi.name}`
          : "Giro completato";

  return (
    <section
      className={`sheet ${collapsed ? "sheet--collapsed" : ""}`}
      style={peek ? ({ "--sheet-peek": `${peek}px` } as CSSProperties) : undefined}
      hidden={hidden}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div
        ref={header}
        className="sheet__header"
        onClick={collapsed ? () => setCollapsed(false) : undefined}
        role={collapsed ? "button" : undefined}
        tabIndex={collapsed ? 0 : undefined}
        onKeyDown={collapsed ? onHeaderKey : undefined}
      >
        <button
          type="button"
          className="sheet__handle"
          onClick={(e) => {
            e.stopPropagation();
            setCollapsed((v) => !v);
          }}
          aria-expanded={!collapsed}
          aria-label={toggleLabel}
          title={toggleLabel}
        >
          <span className="sheet__grab" />
        </button>

        <h2>{title}</h2>
        {/* Announced when the state changes (a place reached, a GPS problem), not at every new distance. */}
        <p className="sr-only" aria-live="polite">
          {title}
        </p>
      </div>

      <div className="sheet__content">
        {loading ? (
          <p>Un momento.</p>
        ) : locationProblem ? (
          <>
            <p>{locationProblem.text}</p>
            {locationProblem.action && (
              <button className="btn" type="button" onClick={onStartLocation}>
                {locationProblem.action}
              </button>
            )}
          </>
        ) : inRange ? (
          <>
            <p id="sheet-stamp-help">
              {!stamped.has(inRange.id)
                ? stampHelp({
                    canStamp: canStamp(inRange.id),
                    signalLost,
                    uncertain,
                    accuracyMeters,
                    meters: metersTo(inRange.id),
                    radiusMeters: inRange.geofence.radiusMeters,
                  })
                : stampPending(inRange.id)
                  ? "Timbro salvato sul telefono, in attesa di invio."
                  : "Timbro confermato."}
            </p>
            {stamped.has(inRange.id) ? (
              <button className="btn" type="button" onClick={() => onOpen(inRange.id)}>
                Apri la scheda
              </button>
            ) : (
              <button className="btn" type="button" disabled={!canStamp(inRange.id)} aria-describedby="sheet-stamp-help" onClick={() => onStamp(inRange.id)}>
                Timbra il luogo
              </button>
            )}
          </>
        ) : next ? (
          <>
            <p>
              A {Math.round(next.meters)} m · il cerchio è di {next.poi.geofence.radiusMeters} m
              {signalLost ? " · il GPS ha perso il segnale" : uncertain && " · posizione incerta, aspetta un segnale migliore"}
            </p>
            <button className="btn btn--ghost" type="button" onClick={() => onOpen(next.poi.id)}>
              Vedi la scheda
            </button>
          </>
        ) : (
          <>
            <p>Hai timbrato tutti i luoghi del giro: apri il Passaporto per i quiz e per i luoghi fuori dal giro.</p>
            <button className="btn" type="button" onClick={onPassport}>
              Apri il passaporto
            </button>
          </>
        )}

        <p className="credit">
          Mappa: <a href="https://openstreetmap.org/copyright">© contributori di OpenStreetMap</a> (ODbL) · <a href="https://protomaps.com">Protomaps</a>
        </p>
      </div>
    </section>
  );
}

interface LocationProblem {
  readonly title: string;
  readonly text: string;
  readonly action?: string;
}

/** What to tell a player who has no position yet, and what they can do about it. */
function locationState(locating: boolean, error: LocationErrorReason | undefined): LocationProblem {
  if (!locating)
    return {
      title: "Posizione non attiva",
      text: "Il gioco usa la posizione solo per capire se sei vicino a un luogo; resta sul telefono.",
      action: "Attiva la posizione",
    };
  if (error === "denied")
    return {
      title: "Posizione non consentita",
      text: "Consenti la posizione a questo sito nelle impostazioni del browser (su iPhone: Impostazioni › Privacy › Localizzazione), poi tocca Riprova.",
      action: "Riprova",
    };
  if (error === "unsupported")
    return window.isSecureContext
      ? { title: "Posizione non disponibile", text: "Questo browser non fornisce la posizione: apri il gioco con Chrome o Safari aggiornati." }
      : { title: "Posizione non disponibile", text: "La posizione funziona solo su una connessione sicura: apri il gioco da un indirizzo https." };
  if (error === "timeout" || error === "unavailable")
    return { title: "Cerco la tua posizione…", text: "Il segnale GPS non arriva: meglio all'aperto, lontano dai palazzi alti.", action: "Riprova" };
  return { title: "Cerco la tua posizione…", text: "Serve il segnale GPS: meglio all'aperto, lontano dai palazzi alti." };
}
