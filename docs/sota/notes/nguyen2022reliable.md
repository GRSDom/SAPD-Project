# nguyen2022reliable

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** Kien Nguyen, John Krumm. "Reliable Geofence Activation with Sparse and Sporadic Location Measurements". 2022 23rd IEEE International Conference on Mobile Data Management (MDM), pp. 35-40, June 2022. (Zotero metadata, item `J4FD627Q`.)
- **DOI / URL:** 10.1109/MDM55031.2022.00026 / https://ieeexplore.ieee.org/document/9861172/
- **Stream:** S3
- **Peer-reviewed:** unknown (IEEE conference proceedings per Zotero metadata; the paper itself does not state its review process)
- **Read by:** Claude (AI draft), full text, 2026-10-20
- **Verified by:**

Page convention: "p. N" is the page of the PDF file (1 to 6); the printed page numbers are 35 to 40 (PDF p. 5 is printed p. 39). The text layer was readable for prose; pages 5 and 6 were also viewed as page images to read Equation 5 to 10, Fig. 4, Fig. 5 and Table II. Figure values below are read off the plots by eye and are approximate.

## Claim

A geofence that fires only when a location measurement falls inside it will miss crossings whenever the gaps between measurements are long, as they are on real phones. The authors instead predict, after each measurement, the user's position for a short time ahead (Gaussian process), compute the probability of being inside the geofence, and decide "act" or "wait" by comparing expected payoffs from a payoff matrix (decision theory). A Poisson model of measurement arrival tells them when to stop predicting. On 530 trajectories sub-sampled from phone data, this beats the Passive Wait baseline (act only on a measurement inside the geofence), most clearly when measurements are sporadic.

## Key passages

- p. 1: "It shows that over half the points are separated by five minutes or more, making it easy to miss a geofence depending on the geofence's size and the user's speed." (Figure 1, random sample of 1000 users.) Why it matters: the empirical motivation, the size of the gap problem on real phones.
- p. 1: "One problem with geofences is they may fail to activate if there is no location measurement taken inside the geofence, even if the person passes through." Why it matters: this is the failure mode of "evaluate only the fixes that arrive".
- p. 2: "For both privacy and energy conservation, our approach is designed to be simple enough to run on the user's local device rather than transmitting any location data." and "it does not trigger any new measurements, relying instead on opportunistic measurements". Why it matters: the proposal is on-device and uses no extra location sensing, which fits our offline-first and privacy constraints.
- p. 3: "The decision to wait or act corresponds to which has the larger expected value." Why it matters: the decision rule. Using the payoff matrix of Table I (p. 2: acting inside = beta, acting outside = delta, waiting inside = alpha, waiting outside = 0) and p_R(t), the probability that the user is inside region R (Eq. 1), they "act" the first time E[V|act] > E[V|wait] (p. 3, time t-hat), then no further act for that user and geofence (p. 3: "we will not act again for that user on that geofence, or we may not act again until some preset time elapses"). Equation 10 (p. 5, page image) turns this into a probability threshold: act iff p_R(t) > delta / (delta + alpha - beta).
- p. 3: "Our algorithm stops making predictions when the probability of having at least one measurement is sufficiently high". Why it matters: the Poisson stopping rule, t* = -ln(epsilon)/lambda (p. 3, text layer partly garbled; equation also readable in the p. 6 text), avoids wasted prediction when a new measurement is likely to arrive first.
- p. 4: "This process results in 530 total trajectories from 165 unique users." Why it matters: the evaluation set. Data: a commercial aggregator (SafeGraph, ref. [10]) of phone locations, 1 June 2019 (p. 3); "random" set of 1000 users for statistics, "high density" set of the 1000 users with most points for experiments; 5 minutes of each trajectory used to train the GP, the rest to test (p. 4). The modal Poisson rate in the random set is 0.04, "which corresponds to one measurement every 25 minutes" (p. 4), and "88.3% of the random users passed" the chi-square test for Poisson arrivals at p = 0.05 (p. 4).
- p. 5: "Our baseline algorithm is called Passive Wait (PW), where the geofence passively waits to act until there is an actual location measurement inside." Why it matters: the authors say this "appears to be the basis of the algorithm used by both iOS [14] and Android [15]" and is "the most sophisticated existing algorithm for geofences, both in practice and in research" (p. 5). It is also, in effect, what our `watchGeofences` does (inferred).
- p. 5: "The general observation is that GP-based algorithms greatly outperform PW, especially with smaller lambda, i.e., more sporadic." (the Greek letter is dropped in the text layer; the page image shows lambda). Setup behind it (p. 5): square geofences with side L in {500, 1000 (default), 1500, 2000, 2500} m, a grid of up to 13,824 geofences per trajectory, "a test size of over 7 million trajectory-geofence pairs", lambda in {0.25, 0.5 (default), 1, 2, 4, 8} per minute, epsilon in {0.1 to 0.9, default 0.2}, two payoff matrices (alpha, beta, delta) = (-1/2, 1, -1/4) "ads" and (-2, 1, -1/4) "alert-zone". Metric: "realized value" V (Eq. 5 to 8), the average payoff per trajectory summed over the geofences. Approximate reading of Fig. 4: at lambda = 0.25, PW is near -2 (ads) and near -15 (alert-zone) while the GP variants are clearly higher (about 0 for ads, about -5 to -9 for alert-zone); at lambda = 8 all methods are close (about 9 to 10).
- p. 6: "When location measurements are frequent (i.e., larger lambda), prediction does not offer much benefit." Why it matters: the benefit is confined to the sparse regime; with frequent fixes plain fix-by-fix evaluation is nearly as good. Also p. 6: smaller epsilon gives larger realized value; with lambda = 1/2, stopping at t* = 194 s and 277 s (epsilon = 0.1 and 0.2) costs 0.38 s and 0.53 s per geofence against 60.52 s for t* = 36,000 s (Table II, single thread, a personal computer).
- p. 5: "While these values were set based on our own reasoning to mimic these scenarios, we assume the payoff matrix is given or can be learned." Why it matters: the payoff values are the authors' assumption, not measured, and the results depend on them.

All quotes above were confirmed on the stated page with `zotero-cli read J4FD627Q --find`. The ones containing lambda were confirmed on a fragment without the Greek letter.

## Relevance to us

Everything in this section is **inferred** (the paper says nothing about games, POIs or ADR 0003); it maps the paper onto [ADR 0003](../../decisions/0003-geofence-event-processing.md) and `packages/game-core/src/domain/geofenceWatcher.ts`, and onto the geolocation-event-processing driver of the brief.

- **Our current design is the paper's baseline.** `watchGeofences` evaluates only fixes that arrive from `LocationProvider.watch` (`isInsideGeofence` on each position) and emits `poi:entered` or `poi:exited` only when the per-POI boolean changes. That is Passive Wait: a player who crosses a POI between two fixes, with both fixes outside, produces no event at all, so a story, quiz or mission is silently not unlocked. ADR 0003 does not mention this case; it lists only GPS jitter as the thing to watch.
- **Late and stale transitions.** If the fix before a crossing is outside and the next one is inside, the enter event is emitted late and carries the later position and timestamp (`clock.now()`); if the player passes through and is outside again at the next fix, nothing is emitted. An exit is detected only at the next fix, so the in-memory state can be wrong for the whole gap.
- **How much it matters for us depends on the sampling regime, which differs from the paper's.** The paper's data are phone locations collected passively through other apps (over half the gaps are five minutes or more, p. 1; modal rate one fix per 25 minutes, p. 4); a foreground PWA that calls `watchPosition` gets frequent fixes, where the paper itself finds prediction gives little benefit (p. 6). The sparse regime still applies when the browser is backgrounded or the screen is locked, in tunnels or urban canyons, and in the simulated or low-power modes we may add (inferred). The paper's geofences are 500 to 2500 m wide; ADR 0003 uses 50 m as its example, so a missed crossing is much more likely for the same gap (inferred, the paper does not test small geofences).
- **Options the paper suggests, none yet decided.** (a) Keep fix-only evaluation and document it as a known limitation with a cap on the gap we accept (cheap, no new rule). (b) Add a geometric check on the segment between two consecutive fixes (does the straight line intersect the geofence?); the paper uses straight-line interpolation only to build ground truth (p. 4), so this is our idea, not theirs. (c) Adopt the paper's payoff-based rule: act when the probability of being inside exceeds delta / (delta + alpha - beta). With the paper's "ads" payoffs this threshold works out to about 0.14, and about 0.08 for "alert-zone" (my own arithmetic from Eq. 10 and the p. 5 values, check it). For a game, a false unlock (delta) probably costs more than for ads, because it rewards a player who was not there; the alpha, beta, delta values would be a game-design choice, not something to copy.
- **Relation to the GPS-jitter caveat.** The paper models measurement noise as Gaussian with sigma_m = 3 m (p. 3) and uses the probability of being inside rather than a hard boolean; a probability threshold is a principled alternative to the hysteresis (enter at R, exit at R + epsilon) proposed in ADR 0003. The paper does not treat exits or repeated enter/exit bouncing: it acts once and then suppresses further acts for that geofence (p. 3), which resembles our deduplication but not our exit events.
- **Fit with the architecture.** The method runs on the device and needs no extra location data (p. 2), so it would fit as a pure rule in `packages/game-core` behind the `LocationProvider` and `Clock` ports without breaking the offline-first and privacy rules (inferred). The cost reported in Table II (0.38 s to 60.52 s per geofence on a PC) is for one geofence and could be heavy on a phone with many POIs (inferred; the authors do not test phones).
- **Position in the SOTA stream S3 (inferred).** The paper supports a decision for ADR 0003 and a possible follow-up ADR on "missed crossing between fixes"; it is evidence that our current approach equals the industry baseline (iOS and Android as claimed by the authors, p. 5) and that this baseline performs poorly under sporadic fixes.

## Limitations

Stated by the authors:

- The payoff matrix values were "set based on our own reasoning" and are assumed given or learnable (p. 5); real values are "normally proprietary and beyond the scope of this paper" (p. 2).
- The high-density data used in the experiments are "outliers, chosen for experimental advantages" (p. 4); none of those users passes the Poisson test, so sporadic arrival is simulated by Bernoulli sub-sampling of uniformly sampled stretches (p. 4).
- Some experiments and the data pre-processing details are only in the extended version (arXiv 2204.00714, ref. [12]); not read for this note.
- Future work named: moving geofences, and triggering at a chosen confidence level (p. 6).
- Prediction brings little benefit when measurements are frequent (p. 6).

Inferred (ours):

- Only one baseline (Passive Wait) is compared, and the only other predictors are two GP variants; no comparison with Nakagawa et al. (adaptive sampling rate, discussed on p. 2) or with a simple segment-intersection check.
- A single day of data (1 June 2019, p. 3) from a commercial source that we cannot reproduce; the transport mode (walking vs driving) of the trajectories is not stated in the text read; the 18 km grid expansion assumes driving speed (p. 5).
- Geofences of 500 to 2500 m only; nothing about the tens-of-metres geofences typical of city POIs or about indoor/outdoor mixes.
- Ground truth for entry and exit times comes from straight-line interpolation between points (p. 4), not from independent ground truth.
- No real deployment or on-phone measurement; Table II is on a PC.
- Approximate numbers from Fig. 4 and Fig. 5 (no table of exact values in the paper).

Input for [gaps.md](../gaps.md): "missed crossing between two fixes" is not handled by ADR 0003; no evidence in this paper for small (tens of metres) pedestrian geofences or for foreground web apps.
