import { useCallback, useEffect, useMemo, useState } from "react";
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

interface Props {
  readonly player: Player;
  readonly playerPoints: number;
  readonly stampedCount: number;
  readonly quizCount: number;
}

export function LeaderboardView({ player, playerPoints, stampedCount, quizCount }: Props) {
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  // The ranking needs the server (project brief): offline it says so instead of showing an empty podium.
  const load = useCallback(async () => {
    setIsLoading(true);
    setFailed(false);
    setIsOffline(false);
    try {
      setLeaderboardData(await authedGet<LeaderboardEntry[]>("/leaderboard"));
    } catch (err) {
      // Offline is not a failure of the server: say so, and the ranking comes back with the connection.
      setIsOffline(isOfflineError(err));
      setFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // The player's own entry, wherever it is in the ranking.
  const myEntry = useMemo(() => {
    return leaderboardData.find((entry) => entry.isMe);
  }, [leaderboardData]);

  // Their rank (for example 9 or 11), or "-" before they score this month.
  const myRankDisplay = myEntry && myEntry.points > 0 ? `#${myEntry.rank}` : "-";

  // Every player is listed (the server sends them all): the podium is for those with points, the
  // list below for everyone else, those without points last, in nickname order.
  const top3 = leaderboardData.filter((entry) => entry.points > 0).slice(0, 3);
  const rest = leaderboardData.slice(top3.length);

  if (isLoading) {
    return (
      <div className="view leaderboard-view">
        <header className="view__header">
          <h1>Classifica</h1>
          <p>I migliori giocatori di Lucera per monumenti esplorati e quiz superati in questo mese.</p>
        </header>
        <div className="leaderboard-loading">
          <LoadingScreen isLoading={true} message="Recupero i punteggi dal server..." fullScreen={false} />
        </div>
      </div>
    );
  }

  return (
    <div className="view leaderboard-view">
      <header className="view__header">
        <h1>Classifica</h1>
        <p>I migliori giocatori di Lucera per monumenti esplorati e quiz superati in questo mese.</p>
      </header>

      {failed && (
        <section className="leaderboard-note" role="status">
          {isOffline ? (
            <p>Sei offline: la classifica torna disponibile con la connessione.</p>
          ) : (
            <p>Non riesco a caricare la classifica: serve la connessione. I tuoi timbri e i quiz restano salvati sul telefono.</p>
          )}
          <button className="btn btn--ghost" type="button" onClick={() => void load()}>
            Riprova
          </button>
        </section>
      )}

      {!failed && top3.length === 0 && (
        <section className="leaderboard-note" role="status">
          <p>Questo mese nessuno ha ancora fatto punti. Timbra un luogo per entrare in classifica.</p>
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
                  <span className="podium__free">Posto libero</span>
                )}
                <span className={`podium__bar podium__bar--${place}`} aria-hidden="true" />
              </li>
            );
          })}
        </ol>
      )}

      {rest.length > 0 && (
        <section className="leaderboard-list">
          <h2 className="view__section">{top3.length > 0 ? "Tutti gli altri esploratori" : "Gli esploratori"}</h2>
          <ul className="rank-cards" role="list">
            {rest.map((entry) => (
              <li key={entry.nickname} className={`rank-card ${entry.isMe ? "rank-card--me" : ""} ${entry.points === 0 ? "rank-card--unscored" : ""}`}>
                {/* No rank before the first point of the month: they are all tied at the bottom. */}
                <span className="rank-card__num">{entry.points > 0 ? entry.rank : "–"}</span>
                <AnimatedAvatar avatarId={entry.avatarId} size={42} />
                <div className="rank-card__info">
                  <span className="rank-card__name">
                    {entry.nickname}
                    {entry.isMe && <span className="my-rank-banner__tag">Tu</span>}
                  </span>
                  <span className="rank-card__sub">
                    {entry.stampedCount} luoghi · {entry.quizCount} quiz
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
        <div className="my-rank-banner__label">La tua posizione (questo mese)</div>
        <div className="my-rank-banner__card">
          <div className="my-rank-banner__rank">{myRankDisplay}</div>
          <AnimatedAvatar avatarId={player.avatarId ?? "esploratore"} size={48} />
          <div className="my-rank-banner__info">
            <div className="my-rank-banner__name">
              {player.nickname} <span className="my-rank-banner__tag">Tu</span>
            </div>
            <div className="my-rank-banner__stats">
              {stampedCount} {stampedCount === 1 ? "luogo timbrato" : "luoghi timbrati"} · {quizCount} {quizCount === 1 ? "quiz corretto" : "quiz corretti"}
            </div>
          </div>
          <div className="my-rank-banner__pts">
            <b>{playerPoints}</b> pt
          </div>
        </div>
        <p className="my-rank-banner__hint">I pt vengono azzerati ogni mese.</p>
      </section>
    </div>
  );
}
