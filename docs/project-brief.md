# Project brief

Source: [Gamification_Project_Proposals.pdf](Gamification_Project_Proposals.pdf) – Prof.ssa Marina Mongiello, tutors Giovanni Mignogna and Vera Zizzo.

**Course constraints:** web app, groups of 2–4, Git and Docker mandatory, other tools free. The proposal is a starting point: the group must refine the scope and justify its architectural choices.

## Proposal 3 – Location-Based Serious Game for Cultural Heritage

**Objective:** encourage the discovery of a city's cultural heritage through a mobile web game in which players unlock stories, quizzes and missions by physically visiting real places. Points, badges and team rankings reward exploration, while the content teaches the history and meaning of each site.

**Architecture:**

- **Offline-First Architecture:** a Progressive Web App that keeps working without connectivity and synchronises progress with the server when back online, handling conflicts.
- **Geolocation Event Processing:** player positions are matched against geofenced points of interest to trigger missions, rewards and team challenges.

## Scope refinement (open questions)

- [ ] Target city and initial set of POIs (how many, where the content comes from)
- [ ] Player roles: player only, or also a content editor / admin?
- [ ] What exactly must work offline (map tiles? content? quizzes? leaderboard?)
- [ ] Which data can conflict during sync, and the resolution policy for each
- [ ] Where geofence matching runs (client, server, both) and how unlocks are validated
- [ ] Team mechanics: how teams form, what team challenges look like
- [ ] Anti-cheating stance (GPS spoofing) – in or out of scope
- [ ] How to demo it without walking around the city (simulated positions?)
