import { useEffect, useRef, useState } from "react";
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
import { LeaderboardView } from "./ui/LeaderboardView";
import { ProfileView } from "./ui/ProfileView";
import { AnimatedAvatar } from "./ui/avatars";
import { StoryDialog } from "./ui/StoryDialog";
import { CityKeyAnimation } from "./ui/CityKeyAnimation";
import type { Player } from "./auth/authClient";

const formatDate = new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short", year: "numeric" });

const DEV_STEP = 0.0001;
const INITIAL_DEV_POS = { lat: 41.5080667, lon: 15.3350518 };

interface AppProps {
  player: Player;
  onLogout: () => void;
  onUpdatePlayer?: (player: Player) => void;
}

interface TutorialStep {
  readonly tab: Tab;
  readonly text: string;
}

const MAYOR_TUTORIAL: readonly TutorialStep[] = [
  {
    tab: "map",
    text: "Ciao! Sono il Sindaco Giuseppe Pitta. Benvenuto a Lucera! Oggi diventerai un vero esploratore, pronto a scoprire la nostra meravigliosa città."
  },
  {
    tab: "map",
    text: "Questa è la MAPPA. Cammina per la città e avvicinati ai monumenti storici. Quando sei nel cerchio, potrai sbloccare il timbro!"
  },
  {
    tab: "passport",
    text: "Nel PASSAPORTO collezioni tutti i timbri conquistati. E non finisce qui: rispondi ai quiz culturali settimanali per dimostrare la tua preparazione!"
  },
  {
    tab: "leaderboard",
    text: "Nella CLASSIFICA sfidi gli altri esploratori. 100 pt per i timbri, 50 pt per i quiz. I punti si azzerano ogni mese: punta al podio!"
  },
  {
    tab: "profile",
    text: "Dal PROFILO puoi cambiare il tuo avatar, il nickname e controllare i progressi. Ora vai, l'avventura ti aspetta. Buona fortuna!"
  }
];

export function App({ player, onLogout, onUpdatePlayer }: AppProps) {
  const [devPosition, setDevPosition] = useState<{ lat: number; lon: number } | undefined>(undefined);
  const game = useGame(devPosition);

  // Legge l'ultima scheda salvata (se esiste), altrimenti parte dalla mappa
  const [tab, setTab] = useState<Tab>(() => {
    const savedTab = localStorage.getItem(`sapd_current_tab_${player.id}`);
    return (savedTab as Tab) || "map";
  });

  // Salva automaticamente la scheda ogni volta che cambi pagina
  useEffect(() => {
    localStorage.setItem(`sapd_current_tab_${player.id}`, tab);
  }, [tab, player.id]);
  const [flat, setFlat] = useState(false);
  const [northUp, setNorthUp] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const [quizId, setQuizId] = useState<string>();
  const [fx, setFx] = useState<{ name: string; date: string }>();
  const [confirmReset, setConfirmReset] = useState(false);
  const [sheetCollapsed, setSheetCollapsed] = useState(false);
  const touchStartY = useRef<number | null>(null);

  // Movimento da tastiera in fase di sviluppo
  useEffect(() => {
    if (!import.meta.env.DEV) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();

      setDevPosition((prev) => {
        const current = prev ?? game.position ?? INITIAL_DEV_POS;

        switch (e.key) {
          case "ArrowUp": return { ...current, lat: current.lat + DEV_STEP };
          case "ArrowDown": return { ...current, lat: current.lat - DEV_STEP };
          case "ArrowLeft": return { ...current, lon: current.lon - DEV_STEP };
          case "ArrowRight": return { ...current, lon: current.lon + DEV_STEP };
          default: return current;
        }
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [game.position]);

  // Stati per il Tutorial Iniziale (stile RPG)
  const [tutorialActive, setTutorialActive] = useState(() => {
    return !localStorage.getItem(`sapd_intro_seen_${player.id}`);
  });
  const [tutorialStep, setTutorialStep] = useState(0);

  // Sincronizza la scheda (tab) con lo step del tutorial in modo sicuro
  useEffect(() => {
    const currentStep = MAYOR_TUTORIAL[tutorialStep];
    if (tutorialActive && currentStep) {
      setTab(currentStep.tab);
    }
  }, [tutorialActive, tutorialStep]);

  // Avanzamento tra le battute del dialogo
  const handleNextDialog = () => {
    if (tutorialStep < MAYOR_TUTORIAL.length - 1) {
      setTutorialStep((prev) => prev + 1);
    } else {
      localStorage.setItem(`sapd_intro_seen_${player.id}`, "true");
      setTutorialActive(false);
      setTab("map");
    }
  };

  // Stati per la Chiave della Città
  const [showCityKeyDialog, setShowCityKeyDialog] = useState(false);
  const [showCityKeyAnimation, setShowCityKeyAnimation] = useState(false);
  const [keyAlreadyClaimed, setKeyAlreadyClaimed] = useState(() => {
    return localStorage.getItem(`sapd_citykey_claimed_${player.id}`) === "true";
  });

  const { progress, content, inRange } = game;
  const loopDone = game.loop.filter((id) => progress.stamped.has(id)).length;
  const stampedCount = progress.stamped.size;
  const correctQuizCount = Array.from(progress.quiz.values()).filter((r) => r.correct).length;
  const playerPoints = stampedCount * 100 + correctQuizCount * 50;
  const openPoi = game.pois.find((p) => p.id === openId);
  const quizPoi = game.pois.find((p) => p.id === quizId);
  const quizQuestions = quizId ? content.get(quizId)?.quiz ?? [] : [];

  useEffect(() => {
    if (game.loop.length > 0 && loopDone === game.loop.length && !keyAlreadyClaimed) {
      setShowCityKeyDialog(true);
      setKeyAlreadyClaimed(true);
      localStorage.setItem(`sapd_citykey_claimed_${player.id}`, "true");
    }
  }, [loopDone, game.loop.length, keyAlreadyClaimed, player.id]);

  useEffect(() => {
    if (game.inRange) {
      setSheetCollapsed(false);
    }
  }, [game.inRange?.id]);

  useEffect(() => {
    if (!fx) return;
    const t = setTimeout(() => setFx(undefined), 2400);
    return () => clearTimeout(t);
  }, [fx]);

  const stamp = (poiId: string) => {
    const poi = game.pois.find((p) => p.id === poiId);
    if (!poi) return;

    if (import.meta.env.DEV) {
      setDevPosition({ lat: poi.geofence.center.lat, lon: poi.geofence.center.lon });
    }

    if (game.stamp(poiId)) {
      setFx({ name: poi.name, date: formatDate.format(new Date()) });
      setOpenId(poiId);
    }
  };

  const modalOpen = !!openPoi || !!quizPoi || tutorialActive || showCityKeyDialog || showCityKeyAnimation;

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
      {/* Tutorial RPG del Sindaco con controllo di sicurezza per evitare errori undefined */}
      {tutorialActive && MAYOR_TUTORIAL[tutorialStep] && (
        <StoryDialog
          text={MAYOR_TUTORIAL[tutorialStep].text}
          characterName="Sindaco Pitta"
          characterImage="/photos/pitta.png"
          onClose={handleNextDialog}
        />
      )}

      {/* Dialogo Finale: Le Chiavi della Città */}
      {showCityKeyDialog && (
        <StoryDialog
          text="Straordinario! Hai visitato ogni angolo del giro e collezionato tutti i timbri di Lucera. In nome della città, ti conferisco le leggendarie Chiavi della Città! Portale con onore!"
          characterName="Sindaco Pitta"
          characterImage="/photos/pitta.png"
          onClose={() => {
            setShowCityKeyDialog(false);
            setShowCityKeyAnimation(true);
          }}
        />
      )}

      {/* Animazione a schermo intero della Chiave */}
      {showCityKeyAnimation && (
        <CityKeyAnimation onFinish={() => setShowCityKeyAnimation(false)} />
      )}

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
            {import.meta.env.DEV && openPoi && (
              <button
                className="chip chip--round"
                type="button"
                style={{ width: 'auto', padding: '0 10px', fontSize: '12px', background: '#3b82f6', color: '#ffffff', borderColor: '#2563eb' }}
                onClick={() => setDevPosition({ lat: openPoi.geofence.center.lat, lon: openPoi.geofence.center.lon })}
                title="Teletrasporta la tua posizione qui per testare il timbro"
              >
                📍 Teletrasportati qui
              </button>
            )}

            {/* Tasto in DEV per testare/riavviare il tutorial RPG */}
            {import.meta.env.DEV && (
              <button
                className="chip chip--round"
                type="button"
                style={{ width: 'auto', padding: '0 10px', fontSize: '12px', background: '#dcfce7', color: '#166534', borderColor: '#22c55e' }}
                onClick={() => {
                  localStorage.removeItem(`sapd_intro_seen_${player.id}`);
                  setTutorialStep(0);
                  setTutorialActive(true);
                }}
                title="Ricomincia il tutorial del Sindaco"
              >
                👋 Test Intro RPG
              </button>
            )}

            <button
              className="chip chip--round"
              type="button"
              style={{ width: 'auto', padding: '0 10px', fontSize: '12px', background: '#fef08a', color: '#854d0e', borderColor: '#ca8a04' }}
              onClick={() => setShowCityKeyDialog(true)}
              title="Testa dialogo e chiave finale"
            >
              🔑 Test Finale
            </button>
            <div
              className="chip chip--team"
              role="button"
              tabIndex={0}
              onClick={() => setTab("profile")}
              title="Profilo giocatore"
              style={{ cursor: "pointer" }}
            >
              <AnimatedAvatar avatarId={player.avatarId ?? "esploratore"} size={30} />
              <span>{player.nickname}</span>
            </div>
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
            <section
              className={`sheet ${sheetCollapsed ? "sheet--collapsed" : ""}`}
              aria-live="polite"
              onTouchStart={(e) => {
                const touch = e.touches[0];
                if (touch) touchStartY.current = touch.clientY;
              }}
              onTouchEnd={(e) => {
                const touch = e.changedTouches[0];
                if (touchStartY.current !== null && touch) {
                  const delta = touch.clientY - touchStartY.current;
                  if (delta > 35) setSheetCollapsed(true);
                  else if (delta < -35) setSheetCollapsed(false);
                }
                touchStartY.current = null;
              }}
            >
              <div
                className="sheet__header"
                onClick={sheetCollapsed ? () => setSheetCollapsed(false) : undefined}
                role={sheetCollapsed ? "button" : undefined}
                tabIndex={sheetCollapsed ? 0 : undefined}
                onKeyDown={
                  sheetCollapsed
                    ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSheetCollapsed(false);
                      }
                    }
                    : undefined
                }
              >
                <button
                  type="button"
                  className="sheet__handle"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSheetCollapsed((v) => !v);
                  }}
                  aria-expanded={!sheetCollapsed}
                  aria-label={sheetCollapsed ? "Alza la scheda" : "Abbassa la scheda"}
                  title={sheetCollapsed ? "Alza la scheda" : "Abbassa la scheda"}
                >
                  <span className="sheet__grab" />
                </button>
                <h2>
                  {game.source && !game.ready
                    ? "Carico i tuoi progressi…"
                    : !game.position
                      ? "Cerco la tua posizione…"
                      : inRange
                        ? inRange.name
                        : game.next
                          ? `Avvicinati a ${game.next.poi.name}`
                          : "Giro completato"}
                </h2>
              </div>

              <div className="sheet__content">
                {game.source && !game.ready ? (
                  <p>Un momento.</p>
                ) : !game.position ? (
                  <p>{game.source === "gps" ? "Serve il segnale GPS: meglio all'aperto, lontano dai palazzi alti." : "In demo parte un percorso simulato."}</p>
                ) : inRange ? (
                  <>
                    <p>{progress.stamped.has(inRange.id) ? "Timbro salvato sul telefono, in attesa di conferma." : "Sei dentro il cerchio: puoi timbrare il luogo."}</p>
                    {progress.stamped.has(inRange.id) ? (
                      <button className="btn" type="button" onClick={() => setOpenId(inRange.id)}>Apri la scheda</button>
                    ) : (
                      <button className="btn" type="button" onClick={() => stamp(inRange.id)}>Timbra il luogo</button>
                    )}
                  </>
                ) : game.next ? (
                  <>
                    <p>
                      A {Math.round(game.next.meters)} m · il cerchio è di {game.next.poi.geofence.radiusMeters} m
                      {game.uncertain && " · posizione incerta, aspetta un segnale migliore"}
                    </p>
                    <button className="btn btn--ghost" type="button" onClick={() => setOpenId(game.next!.poi.id)}>Vedi la scheda</button>
                  </>
                ) : (
                  <>
                    <p>Hai timbrato tutti i luoghi del giro: apri il Passaporto per i quiz e per i luoghi fuori dal giro.</p>
                    <button className="btn" type="button" onClick={() => setTab("passport")}>Apri il Passaporto</button>
                  </>
                )}
                <p className="credit">
                  Mappa: <a href="https://openstreetmap.org/copyright">© contributori di OpenStreetMap</a> (ODbL) · <a href="https://protomaps.com">Protomaps</a>
                </p>
              </div>
            </section>
          )}
        </>
      )}

      {tab === "passport" && (
        <PassportView pois={game.pois} loop={game.loop} content={content} progress={progress} onOpen={setOpenId} onReset={() => setConfirmReset(true)} />
      )}
      {tab === "leaderboard" && (
        <LeaderboardView
          player={player}
          playerPoints={playerPoints}
          stampedCount={stampedCount}
          quizCount={correctQuizCount}
        />
      )}
      {tab === "profile" && (
        <ProfileView
          player={player}
          playerPoints={playerPoints}
          stampedCount={stampedCount}
          quizCount={correctQuizCount}
          onUpdatePlayer={onUpdatePlayer ?? (() => { })}
          onLogout={onLogout}
        />
      )}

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