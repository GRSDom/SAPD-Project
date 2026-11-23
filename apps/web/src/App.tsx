import { useEffect, useState } from "react";
import { completesLoop, type Question } from "@sapd/game-core";
import type { Player } from "./auth/authClient";
import { useGame } from "./game/useGame";
import { useCityKeyReward } from "./app/useCityKeyReward";
import { useOfflineReady } from "./app/useOfflineReady";
import { usePersistedTab } from "./app/usePersistedTab";
import { useStampMark } from "./app/useStampMark";
import { useTutorial } from "./app/useTutorial";
import { MapView } from "./map/MapView";
import { CityKeyAward } from "./ui/CityKeyAward";
import { ConfirmReset } from "./ui/ConfirmReset";
import { LeaderboardView } from "./ui/LeaderboardView";
import { LoadingScreen } from "./ui/LoadingScreen";
import { MapHeader } from "./ui/MapHeader";
import { LocationPrompt, rememberLocationAsked } from "./ui/LocationPrompt";
import { MonumentSheet } from "./ui/MonumentSheet";
import { NearbySheet } from "./ui/NearbySheet";
import { PassportView } from "./ui/PassportView";
import { ProfileView } from "./ui/ProfileView";
import { QuizRunner } from "./ui/QuizRunner";
import { StampMark } from "./ui/StampMark";
import { StoryDialog } from "./ui/StoryDialog";
import { TabBar } from "./ui/TabBar";

interface AppProps {
  readonly player: Player;
  readonly onLogout: () => void;
  /** The account was deleted: the device forgets the player. */
  readonly onAccountDeleted: () => void;
  readonly onUpdatePlayer?: (player: Player) => void;
}

const MAYOR = { characterName: "Sindaco Pitta", characterImage: "/photos/pitta.webp" } as const;

/**
 * The game screen for a logged-in player. It only decides what is on screen: the rules come from
 * game-core through `useGame` (ADR 0002), each screen and dialog is its own component, and the
 * device-only conveniences (tutorial, reward, last tab) are hooks in `app/`.
 */
export function App({ player, onLogout, onAccountDeleted, onUpdatePlayer }: AppProps) {
  const game = useGame(player.id);
  const [tab, setTab] = usePersistedTab(player.id);
  const tutorial = useTutorial(player, onUpdatePlayer, setTab);
  const cityKey = useCityKeyReward(game.progress, game.loop);
  const [stampMark, showStampMark] = useStampMark();
  const offlineReady = useOfflineReady();

  const [flat, setFlat] = useState(false);
  const [northUp, setNorthUp] = useState(false);
  const [openId, setOpenId] = useState<string>();
  const [quizId, setQuizId] = useState<string>();
  // The questions of a sitting, fixed when the quiz opens: after the last answer game-core reports
  // the quiz as locked, and the runner must stay open to show the explanation and the result.
  const [quizRun, setQuizRun] = useState<readonly Question[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);

  const { progress, content, inRange } = game;
  const openPoi = game.pois.find((p) => p.id === openId);
  const quizPoi = game.pois.find((p) => p.id === quizId);
  const logoutWarning =
    game.sync.status === "offline"
      ? "Sei offline: per rientrare servirà la connessione. Le azioni non ancora inviate restano su questo telefono."
      : game.sync.pending > 0
        ? "Alcune azioni non sono ancora state inviate: restano su questo telefono e partono al prossimo accesso."
        : undefined;
  const modalOpen = !!openPoi || !!quizPoi || !!tutorial.step || cityKey.stage !== "none";

  // Keyboard shortcut: toggle 2D/3D view with the "2" key on desktop when looking at the map
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) {
        return;
      }
      if (tab === "map" && !modalOpen && e.key === "2") {
        e.preventDefault();
        setFlat((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, modalOpen]);

  const stamp = (poiId: string) => {
    const poi = game.pois.find((p) => p.id === poiId);
    // Read before the stamp: whether this one completes the loop (game-core rule, once).
    const lastOfLoop = completesLoop(progress, game.loop, poiId);
    if (!poi || !game.stamp(poiId)) return;
    showStampMark(poi.name);
    if (lastOfLoop) cityKey.celebrate();
    setOpenId(poiId);
  };

  const openQuiz = (poiId: string) => {
    if (!game.canQuiz(poiId)) return;
    const quiz = game.quizFor(poiId);
    setQuizRun(quiz.status === "open" ? quiz.questions : []);
    setQuizId(poiId);
    setOpenId(undefined);
  };

  return (
    <div className="app">
      <LoadingScreen isLoading={!game.ready} message="Caricamento progressi..." />

      {tutorial.step && (
        <StoryDialog
          {...MAYOR}
          text={tutorial.step.text}
          onClose={tutorial.next}
          onSkip={tutorial.finish}
          nextLabel={tutorial.isLast ? "Inizia a giocare" : "Avanti"}
          step={{ index: tutorial.index + 1, total: tutorial.total }}
        />
      )}

      {/* The last stamp opens its monument sheet: the mayor waits until the player closes it. */}
      {cityKey.stage === "speech" && !openPoi && !quizPoi && (
        <StoryDialog
          {...MAYOR}
          text="Straordinario! Hai visitato ogni angolo del giro e collezionato tutti i timbri di Lucera. In nome della città, ti consegno le chiavi di Lucera. Portale con onore!"
          onClose={cityKey.advance}
          nextLabel="Ricevi le chiavi"
        />
      )}
      {cityKey.stage === "award" && <CityKeyAward places={game.loop.length} points={game.total.points} onClose={cityKey.advance} />}

      {/* After the tutorial, so the browser's permission prompt never covers the mayor. */}
      {!game.locating && !tutorial.step && <LocationPrompt onStart={game.startLocation} />}

      <MapView
        pois={game.pois}
        position={game.position}
        accuracyMeters={game.accuracyMeters}
        heading={game.heading}
        activeId={inRange?.id ?? game.next?.poi.id}
        stamped={progress.stamped}
        flat={flat}
        northUp={northUp}
        compassOn={game.compassOn}
        onToggleNorthUp={() => {
          // On an iPhone the compass can be switched on only from a tap: the first tap on the compass
          // asks for it; if it is refused, the tap does what it always does and points the map north.
          if (game.compassOn) setNorthUp((v) => !v);
          else void game.enableCompass().then((ok) => !ok && setNorthUp((v) => !v));
        }}
        onSelectPoi={setOpenId}
      />

      {tab === "map" && (
        <MapHeader
          player={player}
          sync={game.sync}
          saveError={game.saveError}
          flat={flat}
          onToggleFlat={() => setFlat((v) => !v)}
          onProfile={() => setTab("profile")}
        />
      )}
      <NearbySheet
        hidden={tab !== "map" || modalOpen}
        loading={!game.ready}
        locating={game.locating}
        locationError={game.locationError}
        located={!!game.position}
        inRange={inRange}
        stamped={progress.stamped}
        stampPending={game.stampPending}
        next={game.next}
        uncertain={game.uncertain}
        signalLost={game.signalLost}
        accuracyMeters={game.accuracyMeters}
        canStamp={game.canStamp}
        metersTo={game.metersTo}
        onOpen={setOpenId}
        onStamp={stamp}
        onPassport={() => setTab("passport")}
        onStartLocation={() => {
          rememberLocationAsked();
          game.startLocation();
        }}
      />

      {tab === "passport" && (
        <PassportView
          pois={game.pois}
          loop={game.loop}
          content={content}
          progress={progress}
          cityKey={cityKey.earned}
          onCityKey={cityKey.replay}
          onOpen={setOpenId}
          onReset={() => setConfirmReset(true)}
        />
      )}

      {tab === "leaderboard" && (
        <LeaderboardView player={player} playerPoints={game.monthly.points} stampedCount={game.monthly.stamps} quizCount={game.monthly.correctAnswers} />
      )}

      {tab === "profile" && (
        <ProfileView
          player={player}
          playerPoints={game.total.points}
          stampedCount={game.total.stamps}
          quizCount={game.total.correctAnswers}
          onUpdatePlayer={onUpdatePlayer ?? (() => {})}
          onLogout={onLogout}
          onAccountDeleted={onAccountDeleted}
          logoutWarning={logoutWarning}
          cityKey={cityKey.earned}
          onCityKey={cityKey.replay}
          onReplayTutorial={tutorial.replay}
        />
      )}

      <TabBar tab={tab} onChange={setTab} />

      {openPoi && (
        <MonumentSheet
          poi={openPoi}
          content={content.get(openPoi.id)}
          stamped={progress.stamped.has(openPoi.id)}
          stampPending={game.stampPending(openPoi.id)}
          result={progress.quiz.get(openPoi.id)}
          quiz={game.quizFor(openPoi.id)}
          meters={game.metersTo(openPoi.id)}
          canStamp={game.canStamp(openPoi.id)}
          canQuiz={game.canQuiz(openPoi.id)}
          uncertain={game.uncertain}
          signalLost={game.signalLost}
          accuracyMeters={game.accuracyMeters}
          onStamp={() => stamp(openPoi.id)}
          onQuiz={() => openQuiz(openPoi.id)}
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

      {confirmReset && <ConfirmReset onCancel={() => setConfirmReset(false)} onConfirm={() => game.reset().then(() => setConfirmReset(false))} />}

      {stampMark && <StampMark name={stampMark.name} date={stampMark.date} />}

      {offlineReady && (
        <p className="toast" role="status">
          ArtDex è pronta anche senza connessione.
        </p>
      )}
    </div>
  );
}
