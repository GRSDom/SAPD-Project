import { AnimatedAvatar } from "./avatars";
import type { Player } from "../auth/authClient";

interface LeaderboardEntry {
  readonly rank: number;
  readonly nickname: string;
  readonly points: number;
  readonly avatarId: string;
  readonly stampedCount: number;
  readonly quizCount: number;
  readonly badge?: string;
}

const STATIC_TOP_10: readonly LeaderboardEntry[] = [
  { rank: 1, nickname: "Marco Polo", points: 1450, avatarId: "esploratore", stampedCount: 8, quizCount: 7, badge: "🥇 Leggenda" },
  { rank: 2, nickname: "Beatrice di Svevia", points: 1380, avatarId: "imperatore", stampedCount: 8, quizCount: 6, badge: "🥈 Campione" },
  { rank: 3, nickname: "Tancredi d'Altavilla", points: 1240, avatarId: "cavaliere", stampedCount: 7, quizCount: 6, badge: "🥉 Maestro" },
  { rank: 4, nickname: "Chiara da Lucera", points: 1100, avatarId: "archeologo", stampedCount: 7, quizCount: 5 },
  { rank: 5, nickname: "Roberto il Savio", points: 950, avatarId: "storico", stampedCount: 6, quizCount: 5 },
  { rank: 6, nickname: "Federico l'Audace", points: 880, avatarId: "svevo", stampedCount: 6, quizCount: 4 },
  { rank: 7, nickname: "Lucia Pellegrina", points: 820, avatarId: "viaggiatore", stampedCount: 5, quizCount: 4 },
  { rank: 8, nickname: "Maestro Pietro", points: 790, avatarId: "artista", stampedCount: 5, quizCount: 3 },
  { rank: 9, nickname: "Giovanni di Troia", points: 710, avatarId: "cartografo", stampedCount: 4, quizCount: 4 },
  { rank: 10, nickname: "Carlo d'Angiò", points: 650, avatarId: "angioino", stampedCount: 4, quizCount: 3 },
];

interface Props {
  readonly player: Player;
  readonly playerPoints: number;
  readonly stampedCount: number;
  readonly quizCount: number;
}

export function LeaderboardView({ player, playerPoints, stampedCount, quizCount }: Props) {
  // Determine player rank: if their score beats anyone in top 10, calculate rank; otherwise rank 42
  let playerRank = 42;
  const higherCount = STATIC_TOP_10.filter((e) => e.points > playerPoints).length;
  if (higherCount < 10) {
    playerRank = higherCount + 1;
  }

  const top3 = STATIC_TOP_10.slice(0, 3);
  const rest = STATIC_TOP_10.slice(3);

  return (
    <div className="view leaderboard-view">
      <header className="view__header">
        <h1>Classifica Esploratori</h1>
        <p>I migliori giocatori di Lucera per monumenti esplorati e quiz superati.</p>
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

      {/* Your Rank & Score (Always visible at the bottom) */}
      <section className="my-rank-banner" role="region" aria-label="Il tuo punteggio">
        <div className="my-rank-banner__label">La tua posizione</div>
        <div className="my-rank-banner__card">
          <div className="my-rank-banner__rank">#{playerRank}</div>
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
          {playerPoints < 650
            ? `Ti mancano ${650 - playerPoints} pt per entrare nella Top 10! Timbra nuovi luoghi ed indovina i quiz.`
            : "Complimenti! Continua a esplorare per scalare la vetta della classifica."}
        </p>
      </section>
    </div>
  );
}
