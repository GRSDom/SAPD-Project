
import { useEffect, useRef, useState } from "react";
import { MapView } from "./map/MapView";
import { cityKeyEarned, type Question } from "@sapd/game-core";
import { useGame } from "./game/useGame";
import { ConfirmReset } from "./ui/ConfirmReset";
// import { LocationGate } from "./ui/LocationGate";
import { MonumentSheet } from "./ui/MonumentSheet";
import { PassportView } from "./ui/PassportView";
import { QuizRunner } from "./ui/QuizRunner";
import { StampMark } from "./ui/StampMark";
import { TabBar, type Tab } from "./ui/TabBar";
import { LeaderboardView } from "./ui/LeaderboardView";
import { ProfileView } from "./ui/ProfileView";
import { AnimatedAvatar } from "./ui/avatars";
import { StoryDialog } from "./ui/StoryDialog";
import { CityKeyAnimation } from "./ui/CityKeyAnimation";
import type { Player } from "./auth/authClient";
import { apiUpdateProfile } from "./auth/authClient";
import { LoadingScreen } from "./ui/LoadingScreen";

const formatDate = new Intl.DateTimeFormat("it-IT", {
  day: "2-digit",
  month: "short",
  year: "numeric"
});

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
    text: "Questo è il PASSAPORTO. Qui collezioni tutti i timbri conquistati, successivamente rispondi ai quiz culturali settimanali per dimostrare la tua preparazione!"
  },
  {
    tab: "leaderboard",
    text: "Nella CLASSIFICA sfiderai gli altri esploratori. 100 pt per i timbri, 50 pt per i quiz. I punti si azzerano ogni mese: punta al podio!"
  },
  {
    tab: "profile",
    text: "Dal PROFILO puoi cambiare il tuo avatar, il nickname e controllare i progressi. Ora vai, l'avventura ti aspetta. Buona fortuna!"
  }
];

export function App({
  player,
  onLogout,
  onUpdatePlayer
}: AppProps) {
  const game = useGame(player.id);

  const [tab, setTab] = useState<Tab>(() => {
    const savedTab = localStorage.getItem(
      `sapd_current_tab_${player.id}`
    );

    return (savedTab as Tab) || "map";
  });

  useEffect(() => {
    localStorage.setItem(
      `sapd_current_tab_${player.id}`,
      tab
    );
  }, [tab, player.id]);

  const [flat, setFlat] = useState(false);
  const [northUp, setNorthUp] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const [quizId, setQuizId] = useState<string>();
  // The questions of a sitting, fixed when the quiz opens: after the last answer game-core reports
  // the quiz as locked, and the runner must stay open to show the explanation and the result.
  const [quizRun, setQuizRun] = useState<readonly Question[]>([]);
  const [fx, setFx] = useState<{
    name: string;
    date: string;
  }>();

  const [confirmReset, setConfirmReset] = useState(false);
  const [sheetCollapsed, setSheetCollapsed] = useState(false);
  const touchStartY = useRef<number | null>(null);

  const [tutorialActive, setTutorialActive] = useState(() => {
    if (player.introSeen === true) return false;

    return localStorage.getItem(
      `sapd_intro_seen_${player.id}`
    ) !== "true";
  });

  const [tutorialStep, setTutorialStep] = useState(0);
  const [tutorialSaving, setTutorialSaving] = useState(false);

  useEffect(() => {
    if (player.introSeen === true) {
      setTutorialActive(false);

      try {
        localStorage.setItem(
          `sapd_intro_seen_${player.id}`,
          "true"
        );
      } catch {
        // Ignora errori locali
      }
    }
  }, [player.id, player.introSeen]);

  useEffect(() => {
    const currentStep = MAYOR_TUTORIAL[tutorialStep];

    if (tutorialActive && currentStep) {
      setTab(currentStep.tab);
    }
  }, [tutorialActive, tutorialStep]);

  /**
   * Ends the tutorial (last line, or "Salta"). The flag is saved on the account so the tutorial does
   * not come back on another phone; if that fails (offline) it is kept on this device and the player
   * is not stopped: the next login simply shows it as seen here.
   */
  const finishTutorial = async () => {
    if (tutorialSaving) return;
    setTutorialSaving(true);
    try {
      localStorage.setItem(`sapd_intro_seen_${player.id}`, "true");
    } catch {
      // storage blocked: the account flag below is the main record anyway
    }
    try {
      const result = await apiUpdateProfile(player.nickname, player.email, player.avatarId ?? "esploratore", true);
      onUpdatePlayer?.({ ...player, ...result.player, introSeen: true });
    } catch {
      onUpdatePlayer?.({ ...player, introSeen: true });
    } finally {
      setTutorialSaving(false);
      setTutorialActive(false);
      setTab("map");
    }
  };

  const handleNextDialog = () => {
    if (tutorialStep < MAYOR_TUTORIAL.length - 1) setTutorialStep((prev) => prev + 1);
    else void finishTutorial();
  };

  const [showCityKeyDialog, setShowCityKeyDialog] =
    useState(false);

  const [showCityKeyAnimation, setShowCityKeyAnimation] =
    useState(false);

  const [keyAlreadyClaimed, setKeyAlreadyClaimed] =
    useState(() => {
      return localStorage.getItem(
        `sapd_citykey_claimed_${player.id}`
      ) === "true";
    });

  const { progress, content, inRange } = game;

  // Every number shown comes from the one scoring rule in game-core (ADR 0010).
  const { total, monthly } = game;

  const pendingText = `${game.sync.pending} ${game.sync.pending === 1 ? "azione da inviare" : "azioni da inviare"}`;
  const offlineLabel = game.sync.pending > 0 ? `Offline · ${pendingText}` : "Offline · progressi salvati";

  const openPoi = game.pois.find((p) => p.id === openId);
  const quizPoi = game.pois.find((p) => p.id === quizId);

  useEffect(() => {
    // The reward is a game rule (game-core); only "the animation was already shown" is kept here.
    if (cityKeyEarned(progress, game.loop) && !keyAlreadyClaimed) {
      setShowCityKeyDialog(true);
      setKeyAlreadyClaimed(true);

      localStorage.setItem(
        `sapd_citykey_claimed_${player.id}`,
        "true"
      );
    }
  }, [
    progress,
    game.loop,
    keyAlreadyClaimed,
    player.id
  ]);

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

    if (game.stamp(poiId)) {
      setFx({
        name: poi.name,
        date: formatDate.format(new Date())
      });

      setOpenId(poiId);
    }
  };

  const modalOpen =
    !!openPoi ||
    !!quizPoi ||
    tutorialActive ||
    showCityKeyDialog ||
    showCityKeyAnimation;

  return (
    <div className="app">
      <LoadingScreen
        isLoading={!game.ready}
        message="Caricamento progressi..."
      />

      {tutorialActive &&
        MAYOR_TUTORIAL[tutorialStep] && (
          <StoryDialog
            text={MAYOR_TUTORIAL[tutorialStep].text}
            characterName="Sindaco Pitta"
            characterImage="/photos/pitta.webp"
            onClose={handleNextDialog}

            onSkip={() => void finishTutorial()}
            nextLabel={tutorialStep === MAYOR_TUTORIAL.length - 1 ? "Inizia a giocare" : "Avanti"}
            step={{ index: tutorialStep + 1, total: MAYOR_TUTORIAL.length }}
          />
        )}

      {showCityKeyDialog && (
        <StoryDialog
          text="Straordinario! Hai visitato ogni angolo del giro e collezionato tutti i timbri di Lucera. In nome della città, ti conferisco le leggendarie Chiavi della Città! Portale con onore!"
          characterName="Sindaco Pitta"
          characterImage="/photos/pitta.webp"
          onClose={() => {
            setShowCityKeyDialog(false);
            setShowCityKeyAnimation(true);
          }}
        />
      )}

      {showCityKeyAnimation && (
        <CityKeyAnimation
          onFinish={() => setShowCityKeyAnimation(false)}
        />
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
            <button
              type="button"
              className="chip chip--team"
              onClick={() => setTab("profile")}
              aria-label={`Profilo di ${player.nickname}`}
            >
              <AnimatedAvatar
                avatarId={player.avatarId ?? "esploratore"}
                size={30}
              />
              <span>{player.nickname}</span>
            </button>

            <button
              className="chip chip--round"
              type="button"
              aria-label="Esci"
              onClick={onLogout}
              title="Logout"
            >
              ⎋
            </button>

            <button
              className="chip chip--round btn-2d"
              type="button"
              aria-pressed={flat}
              aria-label="Vista dall'alto"
              onClick={() => setFlat((v) => !v)}
            >
              2D
            </button>

            {game.sync.status === "offline" ? (
              // Offline: a compact icon, so the header fits a phone; the full state is in the label.
              <div
                className="chip chip--round chip--offline"
                role="status"
                aria-label={offlineLabel}
                title={offlineLabel}
              >
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="1" y1="1" x2="23" y2="23" />
                  <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
                  <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
                  <path d="M10.71 5.05A16 16 0 0 1 22.58 9" />
                  <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
                  <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                  <line x1="12" y1="20" x2="12.01" y2="20" />
                </svg>
              </div>
            ) : (
              game.sync.pending > 0 && (
                <div className="chip chip--sync" role="status">
                  <b className="sync-dot" />
                  {pendingText}
                </div>
              )
            )}

            {game.saveError && (
              <div className="chip chip--warn" role="alert">
                <span aria-hidden="true">⚠</span>
                {" "}Progressi non salvati: spazio o permessi del browser
              </div>
            )}

            {/* Decommentare per mostrare il badge demo se si usa la modalità simulata:
            {(game.source as string) === "demo" && (
              <span className="demo">Demo · percorso simulato</span>
            )} */}
          </header>

          {!modalOpen && (
            <section
              className={`sheet ${sheetCollapsed ? "sheet--collapsed" : ""
                }`}
              aria-live="polite"
              onTouchStart={(e) => {
                const touch = e.touches[0];

                if (touch) {
                  touchStartY.current = touch.clientY;
                }
              }}
              onTouchEnd={(e) => {
                const touch = e.changedTouches[0];

                if (
                  touchStartY.current !== null &&
                  touch
                ) {
                  const delta =
                    touch.clientY - touchStartY.current;

                  if (delta > 35) {
                    setSheetCollapsed(true);
                  } else if (delta < -35) {
                    setSheetCollapsed(false);
                  }
                }

                touchStartY.current = null;
              }}
            >
              <div
                className="sheet__header"
                onClick={
                  sheetCollapsed
                    ? () => setSheetCollapsed(false)
                    : undefined
                }
                role={sheetCollapsed ? "button" : undefined}
                tabIndex={sheetCollapsed ? 0 : undefined}
                onKeyDown={
                  sheetCollapsed
                    ? (e) => {
                      if (
                        e.key === "Enter" ||
                        e.key === " "
                      ) {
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
                  aria-label={
                    sheetCollapsed
                      ? "Alza la scheda"
                      : "Abbassa la scheda"
                  }
                  title={
                    sheetCollapsed
                      ? "Alza la scheda"
                      : "Abbassa la scheda"
                  }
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
                  <p>
                    Serve il segnale GPS: meglio all'aperto, lontano dai palazzi alti.
                  </p>
                ) : inRange ? (
                  <>
                    <p>
                      {progress.stamped.has(inRange.id)
                        ? "Timbro salvato sul telefono, in attesa di conferma."
                        : "Sei dentro il cerchio: puoi timbrare il luogo."}
                    </p>

                    {progress.stamped.has(inRange.id) ? (
                      <button
                        className="btn"
                        type="button"
                        onClick={() => setOpenId(inRange.id)}
                      >
                        Apri la scheda
                      </button>
                    ) : (
                      <button
                        className="btn"
                        type="button"
                        onClick={() => stamp(inRange.id)}
                      >
                        Timbra il luogo
                      </button>
                    )}
                  </>
                ) : game.next ? (
                  <>
                    <p>
                      A {Math.round(game.next.meters)} m ·
                      il cerchio è di{" "}
                      {game.next.poi.geofence.radiusMeters} m
                      {game.uncertain &&
                        " · posizione incerta, aspetta un segnale migliore"}
                    </p>

                    <button
                      className="btn btn--ghost"
                      type="button"
                      onClick={() =>
                        setOpenId(game.next!.poi.id)
                      }
                    >
                      Vedi la scheda
                    </button>
                  </>
                ) : (
                  <>
                    <p>
                      Hai timbrato tutti i luoghi del giro:
                      apri il Passaporto per i quiz e per i
                      luoghi fuori dal giro.
                    </p>

                    <button
                      className="btn"
                      type="button"
                      onClick={() => setTab("passport")}
                    >
                      Apri il Passaporto
                    </button>
                  </>
                )}

                <p className="credit">
                  Mappa:{" "}
                  <a href="https://openstreetmap.org/copyright">
                    © contributori di OpenStreetMap
                  </a>{" "}
                  (ODbL) ·{" "}
                  <a href="https://protomaps.com">
                    Protomaps
                  </a>
                </p>
              </div>
            </section>
          )}
        </>
      )}

      {tab === "passport" && (
        <PassportView
          pois={game.pois}
          loop={game.loop}
          content={content}
          progress={progress}
          onOpen={setOpenId}
          onReset={() => setConfirmReset(true)}
        />
      )}

      {tab === "leaderboard" && (
        <LeaderboardView
          player={player}
          playerPoints={monthly.points}
          stampedCount={monthly.stamps}
          quizCount={monthly.correctAnswers}
        />
      )}

      {tab === "profile" && (
        <ProfileView
          player={player}
          playerPoints={total.points}
          stampedCount={total.stamps}
          quizCount={total.correctAnswers}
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
          quiz={game.quizFor(openPoi.id)}
          meters={game.metersTo(openPoi.id)}
          canStamp={game.canStamp(openPoi.id)}
          uncertain={game.uncertain}
          accuracyMeters={game.accuracyMeters}
          onStamp={() => stamp(openPoi.id)}
          onQuiz={() => {
            const quiz = game.quizFor(openPoi.id);
            setQuizRun(quiz.status === "open" ? quiz.questions : []);
            setQuizId(openPoi.id);
            setOpenId(undefined);
          }}
          onClose={() => setOpenId(undefined)}
        />
      )}

      {quizPoi && quizRun.length > 0 && (
        <QuizRunner
          key={quizPoi.id}
          poi={quizPoi}
          playerId={player.id}
          questions={quizRun}
          onAnswer={(q, c) => game.answer(quizPoi.id, q, c)}
          onClose={() => {
            setQuizId(undefined);
            setQuizRun([]);
          }}
        />
      )}

      {/*
        [DEVELOPMENT ONLY] Decommentare questo blocco se vuoi riattivare la tendina popup/demo in sviluppo:
        {!tutorialActive && (
          <LocationGate
            source={game.source}
            error={game.locationError}
            onStart={game.startLocation}
          />
        )}
      */}

      {confirmReset && (
        <ConfirmReset
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            setConfirmReset(false);
            void game.reset();
          }}
        />
      )}

      {fx && (
        <StampMark name={fx.name} date={fx.date} />
      )}
    </div>
  );
}
