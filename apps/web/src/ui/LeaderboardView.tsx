import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatedAvatar } from "./avatars";
import { authedGet, type Player } from "../auth/authClient";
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
      // Distinguish network/offline errors from other failures (e.g. server 5xx).
      const isNetworkError =
        err instanceof TypeError ||
        (err instanceof Error &&
          (err.message.toLowerCase().includes("network") ||
            err.message.toLowerCase().includes("fetch") ||
            err.message.toLowerCase().includes("failed to fetch") ||
            !navigator.onLine));
      setIsOffline(isNetworkError || !navigator.onLine);
      setFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Trova l'entry reale dell'utente loggato in tutta la classifica
  const myEntry = useMemo(() => {
    return leaderboardData.find((entry) => entry.isMe);
  }, [leaderboardData]);

  // Posizione reale da mostrare (es. 9 o 11) oppure "-" se non ha ancora timbrato
  const myRankDisplay = myEntry ? `#${myEntry.rank}` : "-";

  // Estrai solo i primi 10 per la UI
  const top10 = leaderboardData.slice(0, 10);
  const top3 = top10.slice(0, 3);
  const rest = top10.slice(3, 10);

  if (isLoading) {
    return (
      <div className="view leaderboard-view">
        <header className="view__header">
          <h1>Classifica Esploratori</h1>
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
        <h1>Classifica Esploratori</h1>
        <p>I migliori giocatori di Lucera per monumenti esplorati e quiz superati in questo mese.</p>
      </header>

      {failed && (
        <section className="leaderboard-note" role="status">
          {isOffline ? (
            <p>📡 Sei offline – La classifica torna disponibile con la connessione</p>
          ) : (
            <p>Non riesco a caricare la classifica: serve la connessione. I tuoi timbri e i quiz restano salvati sul telefono.</p>
          )}
          <button className="btn btn--ghost" type="button" onClick={() => void load()}>
            Riprova
          </button>
        </section>
      )}

      {!failed && leaderboardData.length === 0 && (
        <section className="leaderboard-note" role="status">
          <p>Questo mese nessuno ha ancora fatto punti. Timbra un luogo per entrare in classifica.</p>
        </section>
      )}

      {/* Top 3 Podium */}
      <section className="podium" aria-label="Podio dei migliori 3">
        {/* 2nd Place */}
        {top3[1] && (
          <div className="podium__item podium__item--2">
            <div className="podium__crown">
              <span aria-hidden="true">🥈</span> 2°
            </div>
            <AnimatedAvatar avatarId={top3[1].avatarId} size={56} />
            <div className="podium__name">{top3[1].nickname}</div>
            <div className="podium__pts">{top3[1].points} pt</div>
            <div className="podium__bar podium__bar--2">2</div>
          </div>
        )}

        {/* 1st Place */}
        {top3[0] && (
          <div className="podium__item podium__item--1">
            <div className="podium__crown">
              <span aria-hidden="true">👑</span> 1°
            </div>
            <AnimatedAvatar avatarId={top3[0].avatarId} size={68} />
            <div className="podium__name">{top3[0].nickname}</div>
            <div className="podium__pts">{top3[0].points} pt</div>
            <div className="podium__bar podium__bar--1">1</div>
          </div>
        )}

        {/* 3rd Place */}
        {top3[2] && (
          <div className="podium__item podium__item--3">
            <div className="podium__crown">
              <span aria-hidden="true">🥉</span> 3°
            </div>
            <AnimatedAvatar avatarId={top3[2].avatarId} size={56} />
            <div className="podium__name">{top3[2].nickname}</div>
            <div className="podium__pts">{top3[2].points} pt</div>
            <div className="podium__bar podium__bar--3">3</div>
          </div>
        )}
      </section>

      {/* Ranks 4 to 10 */}
      {rest.length > 0 && (
        <section className="leaderboard-list">
          <h2 className="view__section">Top 10</h2>
          <ul className="rank-cards" role="list">
            {rest.map((entry) => (
              <li key={entry.nickname} className="rank-card">
                <span className="rank-card__num">{entry.rank}</span>
                <AnimatedAvatar avatarId={entry.avatarId} size={42} />
                <div className="rank-card__info">
                  <span className="rank-card__name">{entry.nickname}</span>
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

      {/* Your Rank & Score */}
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
