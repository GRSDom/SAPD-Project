# 0010 – Scores, quiz attempts and the monthly ranking

- **Status:** proposed
- **Date:** 2026-11-05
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

- **Score** (`score.ts`): `scoreSince(facts, content, since?)` gives points, places stamped and right answers, with the rule of `deriveProgress` (without `since` the points are equal, and a test checks it). A stamp counts in the period of the first visit of that place and a question in the period of its first right answer, so periods add up to the total. `monthStartUtc` gives the start of the month; `rankPlayers` ranks players by points, then stamps, with shared ranks on ties, leaving out players with no points. `cityKeyEarned` decides the reward for completing the loop.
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
