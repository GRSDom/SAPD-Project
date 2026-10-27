import { useState } from "react";
import { MapView } from "./map/MapView";
import { useGame } from "./game/useGame";

export function App() {
  const game = useGame();
  const [flat, setFlat] = useState(false);
  const [northUp, setNorthUp] = useState(false);
  const pending = game.stamped.size;
  const inRange = game.inRange;

  return (
    <div className="app">
      <MapView
        pois={game.pois}
        position={game.position}
        heading={game.heading}
        activeId={inRange?.id ?? game.next?.poi.id}
        stamped={game.stamped}
        flat={flat}
        northUp={northUp}
        onToggleNorthUp={() => setNorthUp((v) => !v)}
      />

      <header className="hud">
        <div className="chip chip--team"><i>A</i>Alfa</div>
        <div className="chip chip--count" aria-label={`${game.stamped.size} timbri su ${game.total}`}>
          {Array.from({ length: game.total }, (_, i) => (
            <s key={i} className={i < game.stamped.size ? "dot dot--on" : "dot"} />
          ))}
          <span>{game.stamped.size} su {game.total}</span>
        </div>
        <button className="chip chip--round" type="button" aria-pressed={flat} aria-label="Vista dall'alto" onClick={() => setFlat((v) => !v)}>
          2D
        </button>
        {pending > 0 && (
          <div className="chip chip--sync" role="status">
            <b className="sync-dot" />
            {pending} {pending === 1 ? "timbro in attesa" : "timbri in attesa"}
          </div>
        )}
        <span className="demo">Demo · percorso simulato</span>
      </header>

      <section className="sheet" aria-live="polite">
        <div className="sheet__grab" />
        {!game.position ? (
          <>
            <h2>Cerco la tua posizione…</h2>
            <p>Serve il GPS del telefono; in demo parte un percorso simulato.</p>
          </>
        ) : inRange ? (
          <>
            <h2>{inRange.name}</h2>
            <p>
              {game.stamped.has(inRange.id)
                ? "Timbro salvato sul telefono, in attesa di conferma."
                : "Sei dentro il cerchio: puoi timbrare il luogo."}
            </p>
            <button className="btn" type="button" disabled={game.stamped.has(inRange.id)} onClick={game.stamp}>
              {game.stamped.has(inRange.id) ? "Timbrato" : "Timbra il luogo"}
            </button>
          </>
        ) : game.next ? (
          <>
            <h2>Avvicinati a {game.next.poi.name}</h2>
            <p>A {Math.round(game.next.meters)} m · il cerchio è di {game.next.poi.geofence.radiusMeters} m</p>
            <button className="btn" type="button" disabled>Timbra il luogo</button>
          </>
        ) : (
          <>
            <h2>Giro completato</h2>
            <p>Hai timbrato tutti i luoghi del percorso.</p>
          </>
        )}
        <p className="credit">
          Mappa: <a href="https://openstreetmap.org/copyright">© contributori di OpenStreetMap</a> (ODbL) · <a href="https://protomaps.com">Protomaps</a>
        </p>
      </section>
    </div>
  );
}
