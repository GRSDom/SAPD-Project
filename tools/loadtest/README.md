# Load test

Simulated phones against the whole stack on a laptop: nginx, the API and PostgreSQL in Docker, held to the budget of the production VM (Standard_B2ts_v2: 2 vCPU, about 0.8 GB of RAM for everything) by `docker-compose.loadtest.yml`. Each simulated player:

1. registers;
2. restores its progress (`GET /sync`);
3. then, every 7–13 s, sends the stamp of the next place or an answer to this week's quiz (`POST /sync`, the real game-core rules);
4. opens the ranking about once a minute.

The script needs no dependency beyond Node and the built game-core. It never touches production.

```sh
npm run build -w @sapd/game-core
JWT_ACCESS_SECRET=a JWT_REFRESH_SECRET=b docker compose -f docker-compose.yml -f tools/loadtest/docker-compose.loadtest.yml up -d --build
node tools/loadtest/loadtest.mjs 30 60 60 1     # a class: 30 phones on one Wi-Fi (one address)
node tools/loadtest/loadtest.mjs 150 120 180 0  # an event: 150 phones on different networks
node tools/loadtest/loadtest.mjs 400 120 120 0  # stress
docker compose down                             # the test accounts stay in the local volume; `down -v` drops them
```

Arguments: players, seconds over which they arrive, seconds of play after the last arrival, and 1 when all share one address. `TRUST_PROXY_HOPS: 2` behind nginx alone lets the script give each phone its own address through `X-Forwarded-For`.

## Results of 2026-11-24

| Scenario                                        | Before (main at f70f81a)                                                                              | After the ranking cache and the 600/min limit                                         |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **Class**: 30 players, one address, 60 s + 60 s | registrations 30/30 (p95 365 ms); **159 of 282 syncs refused (429)** by the 120/min per-address limit | 0 refused; sync p95 21 ms; ranking p95 58 ms; API CPU peak 20%                        |
| **Event**: 150 players, 120 s + 180 s           | 0 errors; sync p95 19 ms; ranking p95 39 ms; API CPU peak 50%                                         | (not repeated: already fine)                                                          |
| **Stress**: 400 players, 120 s + 120 s          | **API CPU 100%: 1,939 timeouts (30 s)**, ranking p50 30 s                                             | 0 errors; sync p95 15 ms; ranking p95 7 ms; registration p95 283 ms; API CPU peak 88% |

- **Ranking.** It read and scored every fact of the month for each request, so hundreds of players opening it together saturated the CPU. It is now computed once and shared for 10 s (`RANKING_CACHE_MS`), with concurrent requests waiting for the same computation.
- **Registration.** The most expensive call is the registration: bcrypt at cost 12 takes about 0.25 s of CPU, on purpose.
- **CPU credits.** The production VM is burstable. On 2026-11-24 it had its credits full (about 635 CPU-minutes) and spent about none, so an event of a few hours is covered; Azure shows "CPU Credits Remaining" for the VM.
