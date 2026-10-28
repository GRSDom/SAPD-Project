import { useEffect, useState } from "react";
import { MapView } from "./map/MapView";
import { useGame } from "./game/useGame";
import { ConfirmReset } from "./ui/ConfirmReset";
import { LocationGate } from "./ui/LocationGate";
import { MonumentSheet } from "./ui/MonumentSheet";
import { PassportView } from "./ui/PassportView";
import { QuizRunner } from "./ui/QuizRunner";
import { QuizView } from "./ui/QuizView";
import { StampMark } from "./ui/StampMark";
import { TabBar, type Tab } from "./ui/TabBar";
import type { Player } from "./auth/authClient";

const formatDate = new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short", year: "numeric" });

interface AppProps {
  player: Player;
  onLogout: () => void;
}

export function App({ player, onLogout }: AppProps) {
  const game = useGame();
  const [tab, setTab] = useState<Tab>("map");
  const [flat, setFlat] = useState(false);
  const [northUp, setNorthUp] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const [quizId, setQuizId] = useState<string>();
  const [fx, setFx] = useState<{ name: string; date: string }>();
  const [confirmReset, setConfirmReset] = useState(false);

  // The ink mark stays for a moment, then goes away.
  useEffect(() => {
    if (!fx) return;
    const t = setTimeout(() => setFx(undefined), 2400);
    return () => clearTimeout(t);
  }, [fx]);

  const { progress, content, inRange } = game;
  const loopDone = game.loop.filter((id) => progress.stamped.has(id)).length;
  const openPoi = game.pois.find((p) => p.id === openId);
  const quizPoi = game.pois.find((p) => p.id === quizId);
  const quizQuestions = quizId ? content.get(quizId)?.quiz ?? [] : [];

  const stamp = (poiId: string) => {
    const poi = game.pois.find((p) => p.id === poiId);
    if (poi && game.stamp(poiId)) {
      setFx({ name: poi.name, date: formatDate.format(new Date()) });
      setOpenId(poiId);
    }
  };

  const modalOpen = !!openPoi || !!quizPoi;

  const accuracy = game.accuracyMeters !== undefined ? Math.round(game.accuracyMeters) : undefined;
  const gpsLabel =
    game.locationError === "unavailable" || game.locationError === "timeout"
      ? "Segnale GPS assente"
      : !game.position
        ? "Cerco il segnale GPS…"
        : game.uncertain
          ? `Posizione incerta ±${accuracy} m`
          : accuracy !== undefined
            ? `GPS ±${accuracy} m`
            : "GPS";
  const gpsWarn = game.locationError === "unavailable" || game.locationError === "timeout" || game.uncertain;

  return (
    <div className="app">
      <MapView
        pois={game.pois}
        position={game.position}
        accuracyMeters={game.accuracyMeters}
        heading={game.heading}
        activeId={inRange?.id ?? game.next?.poi.id}
        stamped={progress.stamped}
        flat={flat}
        northUp={northUp}
        onToggleNorthUp={() => setNorthUp((v) => !v)}
        onSelectPoi={setOpenId}
      />

      {tab === "map" && (
        <>
          <header className="hud">
            <div className="chip chip--team"><i>👤</i>{player.nickname}</div>
            <div className="chip chip--count" role="img" aria-label={`${loopDone} luoghi timbrati su ${game.loop.length}`}>
              {game.loop.map((id) => (
                <s key={id} className={progress.stamped.has(id) ? "dot dot--on" : "dot"} />
              ))}
              <span aria-hidden="true">{loopDone} su {game.loop.length}</span>
            </div>
            <button className="chip chip--round" type="button" aria-pressed={flat} aria-label="Vista dall'alto" onClick={() => setFlat((v) => !v)}>
              2D
            </button>
            {game.sync.pending > 0 && (
              <div className="chip chip--sync" role="status">
                <b className="sync-dot" />
                {game.sync.status === "offline" ? "Offline · " : ""}
                {game.sync.pending} {game.sync.pending === 1 ? "azione da inviare" : "azioni da inviare"}
              </div>
            )}
            {game.saveError && (
              <div className="chip chip--warn" role="alert">
                <span aria-hidden="true">⚠</span> Progressi non salvati: spazio o permessi del browser
              </div>
            )}
            {game.source === "demo" && <span className="demo">Demo · percorso simulato</span>}
            {game.source === "gps" && (
              <span className={gpsWarn ? "gps gps--warn" : "gps"} role="status">
                {gpsWarn && <span aria-hidden="true">⚠ </span>}
                {gpsLabel}
              </span>
            )}
            <button className="chip chip--round" type="button" aria-label="Esci" onClick={onLogout} title="Logout">
              ⎋
            </button>
          </header>

          {!modalOpen && (
            <section className="sheet" aria-live="polite">
              <div className="sheet__grab" />
              {game.source && !game.ready ? (
                <>
                  <h2>Carico i tuoi progressi…</h2>
                  <p>Un momento.</p>
                </>
              ) : !game.position ? (
                <>
                  <h2>Cerco la tua posizione…</h2>
                  <p>{game.source === "gps" ? "Serve il segnale GPS: meglio all'aperto, lontano dai palazzi alti." : "In demo parte un percorso simulato."}</p>
                </>
              ) : inRange ? (
                <>
                  <h2>{inRange.name}</h2>
                  <p>{progress.stamped.has(inRange.id) ? "Timbro salvato sul telefono, in attesa di conferma." : "Sei dentro il cerchio: puoi timbrare il luogo."}</p>
                  {progress.stamped.has(inRange.id) ? (
                    <button className="btn" type="button" onClick={() => setOpenId(inRange.id)}>Apri la scheda</button>
                  ) : (
                    <button className="btn" type="button" onClick={() => stamp(inRange.id)}>Timbra il luogo</button>
                  )}
                </>
              ) : game.next ? (
                <>
                  <h2>Avvicinati a {game.next.poi.name}</h2>
                  <p>
                    A {Math.round(game.next.meters)} m · il cerchio è di {game.next.poi.geofence.radiusMeters} m
                    {game.uncertain && " · posizione incerta, aspetta un segnale migliore"}
                  </p>
                  <button className="btn btn--ghost" type="button" onClick={() => setOpenId(game.next!.poi.id)}>Vedi la scheda</button>
                </>
              ) : (
                <>
                  <h2>Giro completato</h2>
                  <p>Hai timbrato tutti i luoghi del giro: apri il Passaporto per i quiz e per i luoghi fuori dal giro.</p>
                  <button className="btn" type="button" onClick={() => setTab("passport")}>Apri il Passaporto</button>
                </>
              )}
              <p className="credit">
                Mappa: <a href="https://openstreetmap.org/copyright">© contributori di OpenStreetMap</a> (ODbL) · <a href="https://protomaps.com">Protomaps</a>
              </p>
            </section>
          )}
        </>
      )}

      {tab === "passport" && (
        <PassportView pois={game.pois} loop={game.loop} content={content} progress={progress} onOpen={setOpenId} onReset={() => setConfirmReset(true)} />
      )}
      {tab === "quiz" && <QuizView pois={game.pois} content={content} progress={progress} onStart={setQuizId} />}

      <TabBar tab={tab} onChange={setTab} />

      {openPoi && (
        <MonumentSheet
          poi={openPoi}
          content={content.get(openPoi.id)}
          stamped={progress.stamped.has(openPoi.id)}
          result={progress.quiz.get(openPoi.id)}
          meters={game.metersTo(openPoi.id)}
          canStamp={game.canStamp(openPoi.id)}
          uncertain={game.uncertain}
          accuracyMeters={game.accuracyMeters}
          onStamp={() => stamp(openPoi.id)}
          onQuiz={() => {
            setQuizId(openPoi.id);
            setOpenId(undefined);
          }}
          onClose={() => setOpenId(undefined)}
        />
      )}

      {quizPoi && quizQuestions.length > 0 && (
        <QuizRunner key={quizPoi.id} poi={quizPoi} questions={quizQuestions} onAnswer={(q, c) => game.answer(quizPoi.id, q, c)} onClose={() => setQuizId(undefined)} />
      )}

      <LocationGate source={game.source} error={game.locationError} onStart={game.startLocation} />

      {confirmReset && (
        <ConfirmReset
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            setConfirmReset(false);
            void game.reset();
          }}
        />
      )}

      {fx && <StampMark name={fx.name} date={fx.date} />}
    </div>
  );
}
