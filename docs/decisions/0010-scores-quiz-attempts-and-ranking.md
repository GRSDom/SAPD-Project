# 0010 – Scores, quiz attempts and the monthly ranking

- **Status:** accepted (implemented and in production for the open beta, 2026-12)
- **Date:** 2026-11-05 (amended 2026-11-11)
- **Deciders:** project team

## Context

PR #40 added a monthly leaderboard, a profile with points and a weekly limit on quizzes, written without the context of the codebase. The [review](../review/2026-11-05-pr40-review.md) found the game rules spread over three places that disagreed:

- `deriveProgress` in `game-core` (ADR 0005): 100 points the first time a place is stamped, 50 the first time each question is answered right;
- `App.tsx`: `stamps * 100 + quizzes with at least one right answer * 50`;
- the leaderboard SQL: 100 per visit fact and 50 per **answer** fact, wrong answers and repeats included.

A player would see one score on the profile, another in the passport and a third in the ranking. On top of that, `useGame` merged facts by place and question instead of by id, so a second answer to the same question was dropped from the screen while it was still stored and synced; the weekly quiz limit lived in a component and read a field that does not exist, so a quiz was locked for ever after the first answer; the "key of the city" reward was decided in a component and kept only in `localStorage`; and the leaderboard banner said "this month" next to the all-time points.

[ADR 0002](0002-frontend-platform-and-game-core-separation.md) puts every rule in `game-core`; [ADR 0005](0005-offline-sync-and-conflict-handling.md) derives every score from facts and makes the server the arbiter where a rule must hold across devices.

## Options considered

1. **Keep the formulas where they are and align their constants.** Cheap, but three implementations of one rule drift again at the next change.
2. **Store totals (points per player per month) on the server.** Simple to read, but it is the counter that ADR 0005 rejected: retries, duplicates and corrections would have to be handled again.
3. **One set of pure functions in `game-core`, used by the device and by the server (chosen).**

For the quiz limit: no limit (answers can be guessed by trying every option), one attempt for ever (no reason to come back), or one attempt per period (chosen, as the teammate intended: "quiz culturali settimanali").

## Decision

Option 3. In `packages/game-core`:

- **Score** (`score.ts`): `scoreSince(facts, content, since?)` gives points, places stamped and right answers, with the rule of `deriveProgress` (without `since` the points are equal, and a test checks it). A stamp counts in the period of the first visit of that place and a question in the period of its first right answer, so periods add up to the total. `monthStartUtc` gives the start of the month; `rankPlayers` ranks players by points, then stamps, with shared ranks on ties, leaving out players with no points. `cityKeyEarned` decides the reward for completing the loop (and `completesLoop`, since the amendment of 2026-11-12, the moment it is handed over).
- **Quiz attempts** (`quiz.ts`): the first answer to a place's quiz opens an **attempt** that lasts `QUIZ_ATTEMPT_MINUTES` (60), in which each question can be answered **once**; the next attempt opens `QUIZ_COOLDOWN_DAYS` (7) after the start of the previous one. A replay can raise the score (a question scores once, the first time it is right) but cannot be used to try every option. `quizState` tells the interface what to show (the whole quiz, what is left of the open attempt, or locked until a date); `canAnswer` is the same rule for the server.
- **Server as arbiter.** `reconcile` refuses an answer outside the rule with the reason `quiz-locked`, so a modified client cannot guess answers either; the refused fact is removed on the device at the next sync (ADR 0005).
- **Ranking on the server** (`GET /leaderboard`): the facts of the players active this month are loaded (`FactRepository.loadActiveSince`) and ranked with `rankPlayers`; at most the best 20 rows are published, plus the caller's own row, and never a player id (ADR 0008).
- **On the device** `useGame` exposes `total`, `monthly` and `quizFor(poiId)`; the profile shows `total`, the ranking banner `monthly`, the passport `deriveProgress`; the components no longer compute points. The facts come only from the IndexedDB store: the second copy in `localStorage` and the merge by place and question are removed. Only "the city key animation was already shown" stays in `localStorage`, because it is a display state, not a rule.

Patterns applied: **derive state from facts** (one fold, many views), **shared kernel** (the same pure rules on client and server), **server arbiter** for the quiz rule (a Strong operation in the vocabulary of ADR 0005), **specification** (`canAnswer` as a reusable predicate).

## Consequences

- Profile, passport and ranking agree by construction; the rules have unit tests (attempt grouping, cooldown before and after an attempt, open attempt with the remaining questions, monthly attribution, ties, the reward) and the server's refusal is tested in `reconcile`.
- **The rules trust the client's timestamps.** The month and the attempt windows use the time recorded by the device (`at`), which a player can change. Anti-cheating is out of scope for the demo (project brief); a later step can compare `at` with the server's `received_at` and refuse facts dated in the future.
- **The month is in UTC**, so in Italy the ranking restarts at 01:00 or 02:00 on the first of the month, not at midnight.
- **Cost of the ranking:** it reads all the facts of the players active in the month on each request. For a beta (tens of players) this is negligible; with many players a cache or a materialised table updated at sync would be needed.
- **A changed rule needs a new rules version.** `RULES_VERSION` stays 1: the facts are unchanged, only the arbitration is new. Facts already accepted are not re-judged.
- **Quiz sittings:** answers given more than 60 minutes after the first one of a sitting start the cooldown; a player who leaves the quiz half-way can finish it within the hour, and the interface says "Continua il quiz".

## Amendment 2026-11-11: two questions per place each week

PR #53 grew the pool to ten questions per place and asked for a different rule: "two questions a week, reset on Monday". It replaces the attempt and cooldown rule above (`QUIZ_ATTEMPT_MINUTES`, `QUIZ_COOLDOWN_DAYS` and `quizAttempts` are gone).

**Rule** (`quiz.ts`):

- **Weekly draw.** Every week each player gets `QUIZ_QUESTIONS_PER_WEEK` (2) questions per place: `weeklyQuestions(playerId, content, weekStart)`. The draw is a Fisher-Yates shuffle driven by a seeded generator (FNV-1a hash of player, place and week, then Mulberry32). So it is the same on the phone and on the server, it differs between players, and it changes every week without storing anything.
- **Answers.** Each drawn question can be answered once in its week. A question still scores once, the first time it is right, so points grow over the weeks as new questions come up.
- **Week boundary.** The week starts on **Monday 00:00 UTC** (`quizWeekStart`), like the month of the ranking. An earlier draft used the device's local time; the server runs in UTC, so between Sunday night and Monday 01:00–02:00 in Italy the two would have disagreed, and the server would have refused answers the phone had accepted.
- **Server arbiter.** `canAnswer(playerId, content, accepted, at, questionId)` checks that the question was drawn for **that player in that week** and was not answered yet in that week. `reconcile` now takes the player id for this check. A modified client therefore cannot choose its questions, nor answer more than two.
- **Option order.** `optionOrder(playerId, question)` shuffles the options per player and question, because the content often lists the right answer first. The fact still records the index into `question.options`, so stored facts do not depend on what was shown.
- **Device.** `useGame(playerId)` takes the id of the logged-in account, the same id the server stores the facts under, so both draw the same questions. The draft also kept a counter in `localStorage` to "remember" answers the server had refused. It was removed: the server is the arbiter (ADR 0005), and a refused answer must stop counting on the device too.
- **Content.** The 32 questions already in production keep their ids, text, options and answer index, so the answers players already stored keep their meaning. The new questions take new ids. Every question is still `verified: false`.

**Consequences:**

- **Facts are unchanged, so `RULES_VERSION` stays 1.** Only the arbitration changed. Answers accepted under the old rule are not re-judged.
- **Week boundary in Italy.** The week rolls over at 01:00 (winter) or 02:00 (summer) on Monday in Italy, not at midnight. The interface says "lunedì".
- **Quiz open across midnight.** An answer sent after the Monday rollover for a question of the previous week is refused (`quiz-locked`) and disappears from the device at the next sync. The window is a few minutes a week, so this is accepted.
- **Repeats.** The draw does not avoid questions the player already got right, so a player may meet a question again. Choosing from the unanswered questions would make the draw depend on facts the device may not have synced yet, and the two sides could disagree.
- Patterns: **shared kernel** and **specification** as before; the deterministic draw is a **pure function of the inputs** (no stored state to synchronise).

## Amendment 2026-11-12: the keys of the city follow the stamp, not the state

**Context.** The celebration was shown when `cityKeyEarned` became true and remembered by a flag in `localStorage`, one per device. Since progress is restored from the server (ADR 0005), every other browser found the loop already complete and celebrated it again: on an iPhone the home-screen app does not share storage with Safari, and Safari clears the storage of sites not visited for some days, so testers saw the keys again and again.

**Decision.** The celebration is triggered by an **event**: `completesLoop(progress, loop, poiId)` in `score.ts` says whether the stamp about to be recorded is the last missing place of the loop. `App` reads it before stamping and starts the mayor's speech only then. Holding the keys is still the state `cityKeyEarned`, which shows the badge in the passport and the profile and lets the player open the award again. The `localStorage` flag is gone.

**Alternatives.** A "keys seen" field on the account, like `introSeen`, would also work but needs a column, an endpoint change and a token field for a display matter; the event needs none and cannot repeat by construction.

**Consequences.** The celebration happens once, on the device where the loop was completed. If the app is closed between the last stamp and the speech, the speech is lost; the award stays one tap away from the badge.

## Amendment 2026-11-12: the server's clock bounds the device's dates

**Context.** The consequence above ("the rules trust the client's timestamps") turned out to be cheap to exploit, from the phone's settings, with no tooling:
- with the date set one week ahead, `quizState` opened next week's draw and the server accepted the answers;
- going back week by week emptied the 10 questions of a place in minutes;
- a fact dated 2030 counted in every monthly ranking until then (`scoreSince` has no upper bound), so an honest phone a few days fast near the 1st put a stamp in two months.

**Decision.** `reconcile` takes the server's clock (`nowMs`; `SyncService` passes its injectable clock).
- A fact dated more than `MAX_CLOCK_AHEAD_MS` (10 minutes) after it is refused as `future-time`.
- An answer whose quiz week is older than the previous week is refused as `answer-too-old`. The previous week keeps answers given offline on Sunday and sent on Monday.
- Visits have no lower bound: a stamp sent after a long time offline still counts, and dating it back gains nothing.
- `future-time` is a refusal that may pass later (`RETRY_LATER`, ADR 0005 amendment): the device keeps the fact and sends it again once the server's clock catches up. A phone a little fast loses nothing, and a fact dated next week is judged next week against the answers held then.

**Consequences.**
- Setting the phone back still opens the previous week's draw, at most two more questions per place.
- Tests: `sync.test.ts` covers the drift margin, a phone one week ahead, the previous and older weeks, an old visit, and a deferred fact delivered when the server's clock catches up.

## Amendment 2026-11-23: the quiz is taken on site

**Context.** PR #76 made the weekly quiz of a place available only while the player stands inside its circle, the same condition as the stamp. The check was written in the React layer (`useGame.canQuiz`), which ADR 0002 keeps free of game rules.

**Decision.**
- `canTakeQuizHere(poi, fix, stamped, quiz)` in `quiz.ts` decides it. The place must be stamped, its quiz open this week, and the fix precise enough (`isUsableFix`) and inside the circle. `useGame` only adds the platform state: progress loaded, GPS signal not lost. Tests in `quiz.test.ts`.
- Like the stamp, the rule is applied on the device only. Facts carry no position (ADR 0005), so the server cannot verify where an answer was given; it keeps enforcing the weekly draw and the dates (amendment of 2026-11-12).

**Consequences.**
- The quiz becomes a reason to go back to a place every week, which fits the brief: physically reaching a place unlocks its content.
- A player who changed phone keeps the stamps restored from the server, but takes the quiz only on site.

## Amendment 2026-11-24: the ranking is shared for 10 seconds

**Context.** The load test (`tools/loadtest`) found that 400 players opening the ranking together saturated the API: each request read and scored every fact of the month, and there were 1,939 timeouts.

**Decision.** `LeaderboardService` computes the month's ranking once and shares it for `RANKING_CACHE_MS` (10 s). Requests arriving meanwhile wait for the same computation, and a failed computation is not kept. Which row is the caller's ("Tu") is still decided per request.

**Consequences.**
- The published ranking can be up to 10 s old; the player's own points on the phone are not affected.
- With 400 players: no errors, ranking p95 7 ms.

## Amendment 2026-11-24 (later): the ranking lists every player

**Context.** Testers noticed that not every player appeared in the ranking. Three filters added up:
- `rankPlayers` keeps only players with points;
- the server read only the players who played this month (`loadActiveSince`) and sent the best 20 plus the caller;
- the app showed the best 10.

**Decision.**
- The server lists every account. Players with points come first, ranked by the same rule. Those with none this month (or ever) follow, tied at the next rank, in nickname order (`listPublicProfiles`, one query that also gives every nickname and avatar).
- The app keeps the podium for players with points and lists everyone else below it. A player without points shows "–" instead of a rank, in the list and in their own banner.
- Rows off screen are not rendered (`content-visibility: auto`), so a long list stays smooth.

**Consequences.**
- The response grows with the number of accounts, about 100 bytes a player; the 10-second shared ranking keeps the cost flat.
- With 1,107 accounts on a CPU four times slower than a laptop, the ranking appears in about 1.1 s. Ten scroll steps take 0.9 s, against 4.0 s without `content-visibility`.
- The privacy notice already says that nickname, avatar and monthly points are visible to the other players. That now includes players with no points.

## Amendment 2026-11-25: a weekly ranking and a global ranking

**Context.** The team wanted two rankings instead of the monthly one: a weekly one that is reset every Monday, and a global one with the total points of each player. With the scoring rule of the decision above, a weekly ranking would empty out. A place scores only the first time it is stamped, and a question only the first time it is answered right. The 23 places have 230 questions, drawn two per place each week, and a question answered right before comes back worth nothing. After a few weeks, the players who have played the most would score almost nothing in a week, and the weekly ranking would reward only newcomers.

**Options considered.**
1. **The same rule, cut to the week.** Nothing new to write, and the weeks add up to the total. It has the problem above.
2. **In the weekly ranking, every right answer of the week counts, even to a question that was right in an earlier week. A place counts in the week of its first stamp.** The quiz is taken on site (amendment 2026-11-23), so the weekly ranking rewards going back to the monuments. The facts and the sync do not change: the sync already accepts one answer per question per week.
3. **As 2, and a place can also be stamped again every week.** This changes the stamp on the map and in the passport, and the sync rules. It is too much for the beta.

**Decision.** Option 2.
- **game-core** (`score.ts`):
  - `weeklyScore(facts, content, weekStartMs)` applies the weekly rule. A place counts if its first visit falls in the week. A question counts once in the week if it was answered right in the week, for a place stamped at any time.
  - `periodStart(period, nowMs)` gives the start of each ranking: Monday 00:00 UTC, the start of the quiz week, for `weekly`; the beginning of time for `global`.
  - `periodScore(period, facts, content, nowMs)` gives a player's score in each ranking. The global score is `scoreSince` without a period, which gives the same points as `deriveProgress`.
  - `rankPlayers` now ranks scores already computed, so it serves both rankings.
  - `monthStartUtc` is removed.
- **API.** `GET /leaderboard?period=weekly|global` returns the weekly or the global ranking, and any other value is refused with 400. Without the parameter it returns the weekly one: the app versions still cached on phones ask without it. Each ranking has its own shared computation (amendment 2026-11-24). The weekly ranking reads the players with a fact this week; the global one reads everyone.
- **App.**
  - The ranking has a switch, "Settimanale | Globale", and opens on the weekly ranking.
  - The banner shows the player's score in the chosen ranking, computed on the phone with `periodScore`.
  - The texts that spoke of a monthly reset now speak of the week: the ranking, the mayor's tutorial, the keys of the city and the privacy notice (new version `2026-11-25`).

**Consequences.**
- A player who has stamped every place still has something to play for every week: up to 2,300 points, 23 places × 2 questions × 50.
- The weekly points no longer add up to the total. The total counts each place and question once, and is the same in the profile and in the global ranking.
- The week is in UTC, like the quiz week: in Italy both restart on Monday at 01:00, or 02:00 in summer. The ranking and the questions change at the same moment.
- The global ranking reads every fact of every player, at most once every 10 seconds. That is fine at the beta's scale; if it ever is not, the totals could be kept by the server as a cache of the facts, not as a counter.

## Amendment 2026-11-25 (later): every position is filled

**Context.** When nobody had points, the podium stayed empty: every Monday morning in the weekly ranking, and in a new beta. Players with no points were all tied at the bottom and showed "–" instead of a position, in nickname order. Among players with points, ties were broken by the number of stamps, then by an id the players never see.

**Decision.** A single tie-break, the usual one in competitions: **with equal points, whoever reached them first is ahead**.
- game-core:
  - `Score.reachedAt` is the time of the last fact that counted. In the weekly score, each question counts at its first right answer of the week.
  - `rankPlayers(entries)` ranks every player given (`{ playerId, score, joinedAt }`) by points, then by `reachedAt`.
  - A player with no points reached them when they signed up (`joinedAt`), so players without points follow in the order they joined.
  - Two players share a position only if they reached the same points at the same moment.
  - Stamps no longer break ties.
- **API.** `listPublicProfiles` also returns `created_at`, oldest first. It is used only to order the players and is never published. `LeaderboardService` ranks every account, with `NO_SCORE` for those without facts in the period.
- **App.**
  - The first three stand on the podium even with no points.
  - Every row and the player's banner show a position.
  - The hint says "A parità di punti è davanti chi li ha raggiunti per primo".
  - The note "Nessun punteggio registrato" stays while nobody has points.

**Consequences.**
- The podium is empty only with fewer than three accounts.
- On Monday morning the weekly podium shows the first three to join until someone scores, which happens with the first stamp or right answer of the week.
- Points reached earlier rank higher, so a player cannot overtake by matching another's score later.
- This supersedes the order of the amendment "the ranking lists every player" (2026-11-24): there, players without points were tied, in nickname order.
