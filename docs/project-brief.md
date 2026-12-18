# Project brief

Source: [Gamification_Project_Proposals.pdf](Gamification_Project_Proposals.pdf) – Prof.ssa Marina Mongiello, tutors Giovanni Mignogna and Vera Zizzo.

**Course constraints:** web app, groups of 2–4, Git and Docker mandatory, other tools free. The proposal is a starting point: the group must refine the scope and justify its architectural choices.

## Proposal 3 – Location-Based Serious Game for Cultural Heritage

**Objective:** encourage the discovery of a city's cultural heritage through a mobile web game in which players unlock stories, quizzes and missions by physically visiting real places. Points, badges and team rankings reward exploration, while the content teaches the history and meaning of each site.

**Architecture:**

- **Offline-First Architecture:** a Progressive Web App that keeps working without connectivity and synchronises progress with the server when back online, handling conflicts.
- **Geolocation Event Processing:** player positions are matched against geofenced points of interest to trigger missions, rewards and team challenges.

## Scope refinement

Decisions agreed on 2026-10-21 after the state-of-the-art review ([gaps](sota/gaps.md)); the teammate confirms them by approving the PR that records them.

- [x] **What must work offline:** playing (visiting POIs, quizzes, mission steps) and the content already downloaded for the POIs, with progress saved locally. Leaderboard, team challenges and content updates need connectivity. Basis: core/deferred split in the offline PWA of Turchyn et al. (note `turchyn2026offline`).
- [x] **Which data can conflict and the policy:** each operation is classified as mergeable offline or needing the server as arbiter; scores are derived from accepted facts, never merged as counters. See [ADR 0005](decisions/0005-offline-sync-and-conflict-handling.md).
- [x] **Where geofence matching runs and how unlocks are validated:** matching on the device ([ADR 0003](decisions/0003-geofence-event-processing.md)); the client unlocks content offline and the server accepts or rejects the recorded facts at sync (ADR 0005). Raw positions never leave the device.
- [x] **Team mechanics (what depends on connectivity):** team challenges and the team ranking need the network; individual play does not. How teams form and what the challenges are is still open.
- [x] **Anti-cheating (GPS spoofing):** out of scope for the demo, with one hardening step recorded in ADR 0005 (travel feasibility between visits). Revisit after reading the spoofing papers of SOTA round 2.
- [x] **Demo without walking around the city:** at first a simulated `LocationProvider` route; since PR #50 (2026-11-09) the real GPS only, with the browser's location override for a demo on a laptop ([ADR 0002](decisions/0002-frontend-platform-and-game-core-separation.md), amendment 2026-11-10).

Decided later (closed before the final submission, December 2026):

- [x] **Target city and POIs:** Lucera (FG), 23 places with a story and ten quiz questions each, geofence centres checked on site on 2026-11-23 ([docs/city/lucera/](city/lucera/README.md)).
- [x] **Player roles:** players only. The content is versioned in the code (`packages/game-core/src/content/`); a content editor or administrator is future work.
- [x] **Teams and team challenges:** not built. The competition is an individual weekly and global ranking ([ADR 0010](decisions/0010-scores-quiz-attempts-and-ranking.md)); missions across several places and team challenges, which ADR 0005 classifies as Strong operations with the server as arbiter, are future work. The reward for completing the loop of places (the keys of the city) is the only badge.
