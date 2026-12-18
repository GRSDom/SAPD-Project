# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two groups of players, both confirmed:

- **Students on an educational outing** (secondary school or university): they explore the city on foot, usually in a group, with a learning goal set by a teacher or the course. Team play and rankings fit them naturally.
- **Residents and curious locals**: they play in their free time, on several occasions, alone or with friends, to discover places in their own city.

Tourists are not a target audience at this stage.

All of them play outdoors on a smartphone, walking, often with one hand free, in daylight, with a connection that can be missing, slow or expensive. The interface language is **Italian**.

Not decided yet: whether a second kind of user exists (a content editor or administrator who creates POIs, stories and quizzes). The brief leaves it open.

## Product Purpose

A mobile web game (a Progressive Web App) that encourages discovering a city's cultural heritage. Players unlock stories, quizzes and missions by physically visiting real places. Points, badges and team rankings reward exploration, and the content teaches the history and meaning of each site.

It is a university project for the course *Software Architecture and Pattern Design* (Politecnico di Bari, A.A. 2026/2027), Proposal 3, built by a team of two. The course grades the architecture and its justification, so the product has to demonstrate two things end to end: offline-first operation with synchronisation and conflict handling, and geofence event processing. Success is a working, demonstrable game whose behaviour matches the architecture decisions in `docs/decisions/`, not feature count.

## Positioning

Play happens by being at the place, and the game keeps working when the network does not. Unlocks come from physically reaching a point of interest, progress is stored on the device first and reconciled with the server later, and the architecture is documented decision by decision.

## Operating Context

- Players walk between points of interest in a city; the position comes from the phone's GPS through the browser, which is noisy and sometimes sparse.
- Connectivity varies: gameplay must continue offline and progress is synchronised when the connection returns. The client shows provisional state and the server has the final word on points, badges and missions (ADR 0005).
- Real GPS only (team decision, PR #50, 2026-11-09): the in-app demo with a simulated route was removed, so the game is shown on site or with the browser's location override (ADR 0002 amendment).
- Product vocabulary (from `AGENTS.md`): POI (a real place with coordinates and content), geofence, story, quiz, mission, badge, team, sync.

## Capabilities and Constraints

- Decided: the client is an installable PWA (React, Vite); the rules live in a framework-free `game-core` package, so the interface only shows state and calls use cases (ADR 0002).
- Decided (2026-10-21, see `docs/project-brief.md`): playing and downloaded content work offline; leaderboard, team challenges and content updates need connectivity; the device matches the geofence and unlocks, the server accepts or rejects at sync; raw positions never leave the device; anti-cheating is out of scope for the demo.
- Location is personal data: the interface asks for the position only when it is needed and does not expose raw coordinates.
- Decided (2026-11-11): the product name is **ArtDex** (logo, page title, installed app).
- Decided (2026-11): the city is **Lucera**, with 23 places and their stories and quizzes; players only, no editors; no teams yet: an individual weekly and global ranking (ADR 0010). Missions and team challenges are future work.

## Evidence on Hand

- The brief and the architecture decisions are in `docs/` (project brief, ADRs 0001–0012, the state of the art in `docs/sota/`).
- A state-of-the-art review (`docs/sota/`), a field walk in Lucera (2026-11-23) and an **open beta with real players** (from late November to 2026-12-30, `docs/beta/`), whose aggregate numbers and anonymous questionnaire feed the final report.
- The content (23 places of Lucera, a story and ten questions each) is in `packages/game-core/src/content/`.

## Product Principles

1. **The place comes first.** The screen helps players look at the city; it never replaces being there. Interactions at a POI are short and meaningful.
2. **Connectivity is optional.** Every player-facing flow works offline, and the interface always says what is pending, what is confirmed and what the server changed.
3. **Be honest about uncertainty.** GPS is imprecise and sync can correct a result; the interface says so plainly instead of pretending certainty.
4. **Privacy by default.** The position stays on the device; the game stores only what it needs.
5. **Exploration and learning over speed.** Rewards recognise discovery and understanding, and competition between teams must not push players to rush or to take risks outdoors.

## Accessibility & Inclusion

WCAG 2.2 AA is the target. Legibility in bright daylight, large touch targets usable with one hand, and clear text in Italian are product requirements, since players are outdoors, walking and sometimes with a minor (school group) as the player.
