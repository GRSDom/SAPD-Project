import { useState, useEffect, useMemo } from "react";
import { AnimatedAvatar } from "./avatars";
import type { Player } from "../auth/authClient";
import { LoadingScreen } from "./LoadingScreen";

interface LeaderboardEntry {
  readonly rank: number;
  readonly nickname: string;
  readonly points: number;
  readonly avatarId: string;
  readonly stampedCount: number;
  readonly quizCount: number;
  readonly badge?: string;
  readonly playerId: string;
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

  useEffect(() => {
    async function fetchLeaderboard() {
      try {
        const response = await fetch("/api/leaderboard");
        if (response.ok) {
          const data = await response.json();
          setLeaderboardData(data);
        }
      } catch (error) {
        console.error("Errore nel caricamento della classifica:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchLeaderboard();
  }, []);

  // Trova l'entry reale dell'utente loggato in tutta la classifica
  const myEntry = useMemo(() => {
    if (!player.id) return null;
    return leaderboardData.find((entry) => entry.playerId === player.id);
  }, [leaderboardData, player.id]);

  // Posizione reale da mostrare (es. 9 o 11) oppure "-" se non ha ancora timbrato
  const myRankDisplay = myEntry ? `#${myEntry.rank}` : "-";

  // Estrai solo i primi 10 per la UI
  const top10 = leaderboardData.slice(0, 10);
  const top3 = top10.slice(0, 3);
  const rest = top10.slice(3, 10);

  if (isLoading) {
    return (
      <div className="view leaderboard-view flex flex-col h-full min-h-[60vh] relative">
        <header className="view__header shrink-0">
          <h1>Classifica Esploratori</h1>
          <p>I migliori giocatori di Lucera per monumenti esplorati e quiz superati in questo mese.</p>
        </header>
        {/* Il loader riempie lo spazio vuoto della classifica senza coprire l'header! */}
        <div className="flex-1 relative">
          <LoadingScreen
            isLoading={true}
            message="Recupero i punteggi dal server..."
            fullScreen={false}
          />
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

      {/* Top 3 Podium */}
      <section className="podium" aria-label="Podio dei migliori 3">
        {/* 2nd Place */}
        {top3[1] && (
          <div className="podium__item podium__item--2">
            <div className="podium__crown">🥈 2°</div>
            <AnimatedAvatar avatarId={top3[1].avatarId} size={56} />
            <div className="podium__name">{top3[1].nickname}</div>
            <div className="podium__pts">{top3[1].points} pt</div>
            <div className="podium__bar podium__bar--2">2</div>
          </div>
        )}

        {/* 1st Place */}
        {top3[0] && (
          <div className="podium__item podium__item--1">
            <div className="podium__crown">👑 1°</div>
            <AnimatedAvatar avatarId={top3[0].avatarId} size={68} />
            <div className="podium__name">{top3[0].nickname}</div>
            <div className="podium__pts">{top3[0].points} pt</div>
            <div className="podium__bar podium__bar--1">1</div>
          </div>
        )}

        {/* 3rd Place */}
        {top3[2] && (
          <div className="podium__item podium__item--3">
            <div className="podium__crown">🥉 3°</div>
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
              <li key={entry.rank} className="rank-card">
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
        <p className="my-rank-banner__hint">
          I pt vengono azzerati ogni mese.
        </p>
      </section>
    </div>
  );
}