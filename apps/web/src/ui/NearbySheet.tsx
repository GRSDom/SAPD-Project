import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import type { Poi } from "@sapd/game-core";

interface Props {
  /** Not shown (another tab or a dialog is open); it stays mounted so it keeps its collapsed state. */
  readonly hidden: boolean;
  readonly loading: boolean;
  readonly located: boolean;
  readonly inRange: Poi | undefined;
  readonly stamped: ReadonlySet<string>;
  /** Whether a stamp is still waiting to be sent. */
  readonly stampPending: (poiId: string) => boolean;
  readonly next: { readonly poi: Poi; readonly meters: number } | undefined;
  readonly uncertain: boolean;
  readonly onOpen: (poiId: string) => void;
  readonly onStamp: (poiId: string) => void;
  readonly onPassport: () => void;
}

/** A drag of more than this, in pixels, collapses or raises the sheet. */
const SWIPE_PX = 35;

/**
 * The sheet at the bottom of the map: what to do now (wait for the GPS, stamp the place you are in,
 * walk to the next one). It can be swiped down out of the way, and comes back up when a place is
 * reached.
 */
export function NearbySheet({ hidden, loading, located, inRange, stamped, stampPending, next, uncertain, onOpen, onStamp, onPassport }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const touchStartY = useRef<number | null>(null);

  // Raised when a new place is reached (keyed on the id, not on the object).
  const inRangeId = inRange?.id;
  useEffect(() => {
    if (inRangeId) setCollapsed(false);
  }, [inRangeId]);

  if (hidden) return null;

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

  const title = loading
    ? "Carico i tuoi progressi…"
    : !located
      ? "Cerco la tua posizione…"
      : inRange
        ? inRange.name
        : next
          ? `Avvicinati a ${next.poi.name}`
          : "Giro completato";

  return (
    <section className={`sheet ${collapsed ? "sheet--collapsed" : ""}`} aria-live="polite" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div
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
      </div>

      <div className="sheet__content">
        {loading ? (
          <p>Un momento.</p>
        ) : !located ? (
          <p>Serve il segnale GPS: meglio all'aperto, lontano dai palazzi alti.</p>
        ) : inRange ? (
          <>
            <p>
              {!stamped.has(inRange.id)
                ? "Sei dentro il cerchio: puoi timbrare il luogo."
                : stampPending(inRange.id)
                  ? "Timbro salvato sul telefono, in attesa di invio."
                  : "Timbro confermato."}
            </p>
            {stamped.has(inRange.id) ? (
              <button className="btn" type="button" onClick={() => onOpen(inRange.id)}>
                Apri la scheda
              </button>
            ) : (
              <button className="btn" type="button" onClick={() => onStamp(inRange.id)}>
                Timbra il luogo
              </button>
            )}
          </>
        ) : next ? (
          <>
            <p>
              A {Math.round(next.meters)} m · il cerchio è di {next.poi.geofence.radiusMeters} m
              {uncertain && " · posizione incerta, aspetta un segnale migliore"}
            </p>
            <button className="btn btn--ghost" type="button" onClick={() => onOpen(next.poi.id)}>
              Vedi la scheda
            </button>
          </>
        ) : (
          <>
            <p>Hai timbrato tutti i luoghi del giro: apri il Passaporto per i quiz e per i luoghi fuori dal giro.</p>
            <button className="btn" type="button" onClick={onPassport}>
              Apri il Passaporto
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
