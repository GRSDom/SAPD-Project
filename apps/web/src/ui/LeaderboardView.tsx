import { useCallback, useEffect, useMemo, useState } from "react";
import type { RankingPeriod, Score } from "@sapd/game-core";
import { AnimatedAvatar } from "./avatars";
import { authedGet, type Player, isOfflineError } from "../auth/authClient";
import { LoadingScreen } from "./LoadingScreen";

interface LeaderboardEntry {
  readonly rank: number;
  readonly nickname: string;
  readonly points: number;
  readonly avatarId: string;
  readonly stampedCount: number;
  readonly quizCount: number;
  readonly badge?: string;
  readonly isMe: boolean;
}

/** Second, first, third: the winner stands in the middle. Empty places stay, so the podium keeps its shape. */
const PODIUM_ORDER = [2, 1, 3] as const;

/** What changes between the two rankings (ADR 0010, amendment 2026-11-25). */
const PERIODS: Record<RankingPeriod, { label: string; empty: string; hint: string }> = {
  weekly: {
    label: "Settimanale",
    empty: "Nessun punteggio registrato questa settimana.",
    hint: "Si azzera ogni lunedì. Contano i luoghi timbrati per la prima volta e le risposte corrette della settimana. A parità di punti è davanti chi li ha raggiunti per primo.",
  },
  global: {
    label: "Globale",
    empty: "Nessun punteggio registrato.",
    hint: "Punteggio totale: ogni luogo e ogni domanda contano una sola volta. A parità di punti è davanti chi li ha raggiunti per primo.",
  },
};

interface Props {
  readonly player: Player;
  /** The player's own score in each ranking, computed on the device. */
  readonly weekly: Score;
  readonly total: Score;
}

export function LeaderboardView({ player, weekly, total }: Props) {
  const [period, setPeriod] = useState<RankingPeriod>("weekly");
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const mine = period === "weekly" ? weekly : total;
  const text = PERIODS[period];

  // The ranking needs the server (project brief): offline it says so instead of showing an empty podium.
  const load = useCallback(async () => {
    setIsLoading(true);
    setFailed(false);
    setIsOffline(false);
    try {
      setLeaderboardData(await authedGet<LeaderboardEntry[]>(`/leaderboard?period=${period}`));
    } catch (err) {
      // Offline is not a failure of the server: say so, and the ranking comes back with the connection.
      setIsOffline(isOfflineError(err));
      setFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void load();
  }, [load]);

  // The player's own entry, wherever it is in the ranking.
  const myEntry = useMemo(() => {
    return leaderboardData.find((entry) => entry.isMe);
  }, [leaderboardData]);

  // Their position (for example 9 or 11), or "-" while the ranking is not loaded.
  const myRankDisplay = myEntry ? `#${myEntry.rank}` : "-";

  // Every player has a position (the server sends them all, ADR 0010): the first three stand on the
  // podium even with no points, for example on Monday morning, and everyone else is in the list.
  const top3 = leaderboardData.slice(0, 3);
  const rest = leaderboardData.slice(top3.length);
  const nobodyScored = !leaderboardData.some((entry) => entry.points > 0);

  const periodSwitch = (
    <div className="period-switch" role="group" aria-label="Tipo di classifica">
      {(Object.keys(PERIODS) as RankingPeriod[]).map((p) => (
        <button key={p} type="button" className="period-switch__option" aria-pressed={p === period} onClick={() => setPeriod(p)}>
          {PERIODS[p].label}
        </button>
      ))}
    </div>
  );

  if (isLoading) {
    return (
      <div className="view leaderboard-view">
        <header className="view__header">
          <h1>Classifica</h1>
          <p>Punteggi dei giocatori per luoghi timbrati e risposte corrette.</p>
        </header>
        {periodSwitch}
        <div className="leaderboard-loading">
          <LoadingScreen isLoading={true} message="Caricamento della classifica…" fullScreen={false} />
        </div>
      </div>
    );
  }

  return (
    <div className="view leaderboard-view">
      <header className="view__header">
        <h1>Classifica</h1>
        <p>Punteggi dei giocatori per luoghi timbrati e risposte corrette.</p>
      </header>
      {periodSwitch}

      {failed && (
        <section className="leaderboard-note" role="status">
          {isOffline ? (
            <p>Sei offline. La classifica sarà disponibile quando tornerai online.</p>
          ) : (
            <p>Impossibile caricare la classifica. Verifica la connessione e riprova: timbri e quiz restano salvati sul dispositivo.</p>
          )}
          <button className="btn btn--ghost" type="button" onClick={() => void load()}>
            Riprova
          </button>
        </section>
      )}

      {!failed && nobodyScored && (
        <section className="leaderboard-note" role="status">
          <p>{text.empty}</p>
        </section>
      )}

      {top3.length > 0 && (
        <ol className="podium" aria-label="Podio">
          {PODIUM_ORDER.map((place) => {
            const entry = top3[place - 1];
            return (
              <li key={place} className={`podium__item podium__item--${place} ${entry ? "" : "podium__item--empty"}`}>
                <span className="podium__medal" aria-hidden="true">
                  {place}
                </span>
                <span className="sr-only">{place}° posto: </span>
                {entry ? (
                  <>
                    <AnimatedAvatar avatarId={entry.avatarId} size={place === 1 ? 68 : 56} />
                    <span className="podium__name">
                      {entry.nickname}
                      {entry.isMe && <span className="my-rank-banner__tag">Tu</span>}
                    </span>
                    <span className="podium__pts">{entry.points} pt</span>
                  </>
                ) : (
                  <span className="podium__free">Nessun giocatore</span>
                )}
                <span className={`podium__bar podium__bar--${place}`} aria-hidden="true" />
              </li>
            );
          })}
        </ol>
      )}

      {rest.length > 0 && (
        <section className="leaderboard-list">
          <h2 className="view__section">{top3.length > 0 ? "Altri giocatori" : "Giocatori"}</h2>
          <ul className="rank-cards" role="list">
            {rest.map((entry) => (
              <li key={entry.nickname} className={`rank-card ${entry.isMe ? "rank-card--me" : ""} ${entry.points === 0 ? "rank-card--unscored" : ""}`}>
                <span className="rank-card__num">{entry.rank}</span>
                <AnimatedAvatar avatarId={entry.avatarId} size={42} />
                <div className="rank-card__info">
                  <span className="rank-card__name">
                    {entry.nickname}
                    {entry.isMe && <span className="my-rank-banner__tag">Tu</span>}
                  </span>
                  <span className="rank-card__sub">
                    {entry.stampedCount} {entry.stampedCount === 1 ? "luogo" : "luoghi"} · {entry.quizCount}{" "}
                    {entry.quizCount === 1 ? "risposta corretta" : "risposte corrette"}
                  </span>
                </div>
                <span className="rank-card__pts">{entry.points} pt</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* The player's own rank, pinned above the tab bar. */}
      <section className="my-rank-banner" role="region" aria-label="Il tuo punteggio">
        <div className="my-rank-banner__label">La tua posizione · {text.label}</div>
        <div className="my-rank-banner__card">
          <div className="my-rank-banner__rank">{myRankDisplay}</div>
          <AnimatedAvatar avatarId={player.avatarId ?? "esploratore"} size={48} />
          <div className="my-rank-banner__info">
            <div className="my-rank-banner__name">
              {player.nickname} <span className="my-rank-banner__tag">Tu</span>
            </div>
            <div className="my-rank-banner__stats">
              {mine.stamps} {mine.stamps === 1 ? "luogo timbrato" : "luoghi timbrati"} · {mine.correctAnswers}{" "}
              {mine.correctAnswers === 1 ? "risposta corretta" : "risposte corrette"}
            </div>
          </div>
          <div className="my-rank-banner__pts">
            <b>{mine.points}</b> pt
          </div>
        </div>
        <p className="my-rank-banner__hint">{text.hint}</p>
      </section>
    </div>
  );
}
