# aadhitya2026predictive

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** S. Aadhitya, K. Mohan, T. R. Manikandan, S. Mohammed Noorul Aslam, "A Deep Learning-based Predictive GPS Safety Monitoring System With Minimal Network Dependence", 2026 International Conference on Smart Electronic Devices and Intelligent Systems (ICSEDIS), April 2026, pp. 655-662 (Zotero key 4SG7UD44)
- **DOI / URL:** 10.1109/ICSEDIS68157.2026.11518203 / https://ieeexplore.ieee.org/document/11518203/
- **Stream:** S3
- **Peer-reviewed:** unknown (conference paper in the ICSEDIS 2026 proceedings on IEEE Xplore; the PDF does not describe a review process)
- **Read by:** Claude (AI draft), full text, 2026-10-20. The text layer is readable; only Fig. 4 and Fig. 5 are flagged as garbled, and their numbers were taken from the text and tables instead. Page 5 (Fig. 1, Tables II-III) was also checked on the page image. Page numbers below are PDF pages 1-8 (printed pages 655-662, i.e. printed = PDF + 654).
- **Verified by:**

## Claim

The paper proposes a smartphone safety monitor for people moving in low-connectivity areas: a fixed 100 m circular geofence with a 10 m "pre-boundary" early warning, evaluated locally on the device, plus an LSTM that predicts the next location and an anomaly probability so that an alert can fire before the boundary is crossed. It reports that the LSTM beats SVM and K-Means on prediction error (MAE 4.8 m), false alarm rate (4.20%), early warning rate (92.80%), accuracy (98.767%), battery use and CPU load. The evidence is thin: the numbers come from a section titled "Simulation Parameters" with labels produced by "controlled geofence breach events and simulated abnormal deviations", and the paper gives no dataset size, no real-world field test, and no result against the plain threshold geofence it says it benchmarks.

## Key passages

Geofence logic (dual boundary, local evaluation, offline)

- p. 1 (abstract): "A 100-meter geofence boundary is established around monitored locations, with early warning alerts triggered when movement approaches within 10 meters of the predefined perimeter." – the "dual boundary": a hard geofence plus a 10 m warning distance. The wording does not say whether the 10 m band lies inside or outside the 100 m circle, nor how a crossing is detected (no state machine, no hysteresis, no debounce is described anywhere in the paper).
- p. 4: "A proactive geofence alert is triggered when movement approaches within 10 meters of the predefined boundary, enabling early warning before actual breach." – the same rule in the method section; the warning is a distance threshold to the perimeter, attached to the prediction module (the model estimates abnormal trajectory deviation, the 10 m figure is the "Alert Threshold Distance" in Table II).
- p. 2: "Location tracking is performed continuously at the device level, enabling autonomous geofence monitoring without requiring persistent internet connectivity." – geofence evaluation runs on the device, not on a server: the same choice as our ADR 0003 option 3. Stated as a design claim; the paper gives no implementation details (no Android/iOS API, no geofencing library, no code).
- p. 3: "Location data are cached locally, and synchronization occurs only when connectivity becomes available, enabling minimal network usage." – a store-and-forward sync of location data. No conflict handling, ordering or retry logic is described.
- p. 4: "Offline mapping capabilities, based on map tile storage and structured geographic indexing, are integrated within the application to provide visual location representation without continuous internet access." – offline maps are a single sentence: tile storage plus an index. No tile source, zoom range, storage size or eviction policy is given.
- p. 3: "Noise reduction is performed using smoothing filters to stabilize movement trajectories." – the only GPS-noise handling mentioned (moving average per the pseudo-code in Table I on p. 4); applied to the model input, not to the geofence crossing decision.

Dataset and evaluation

- p. 3: "Ground truth labeling is generated through controlled geofence breach events and simulated abnormal deviations to differentiate safe and unsafe mobility behavior." – the labels are synthetic or staged. This is the main caveat for every number below.
- p. 5: "The table II presents the key simulation parameters used to evaluate the proposed LSTM-based predictive GPS safety monitoring system." – section IV is titled "SIMULATION PARAMETERS"; Table II lists sampling 1-5 s, sequence length 20, 6 input features, geofence radius 100 m, alert threshold 10 m, train/validation/test split 70% / 15% / 15%, anomaly threshold 0.7, inference time <100 ms, hardware >=2 GB RAM. It gives no number of users, trajectories, hours or samples, and no description of the device(s) or area where data was recorded.
- p. 5 (Table III): MAE / RMSE in meters: LSTM 4.8 / 6.2, SVM 11.5 / 14.3, K-Means 18.9 / 23.7. – MAE is "the average absolute deviation between predicted and actual geographic coordinates" (p. 5), i.e. next-location prediction error, not GPS fix error and not geofence detection error.
- p. 6 (Table IV): "The LSTM model achieves the lowest False Alarm Rate of 4.20% and the highest Early Warning Rate of 92.80%." – SVM 12.60% / 74.30%, K-Means 21.40% / 58.70%. False Alarm Rate is defined as "the percentage of normal movement instances incorrectly classified as abnormal" and Early Warning Rate as "the proportion of genuine abnormal events detected before geofence boundary violation" (p. 6): both depend on the synthetic labels.
- p. 6 (Table V): LSTM battery 6.80% per hour and CPU 18%; SVM 9.50% / 27%; K-Means 11.20% / 34%. – the paper does not say how battery and CPU were measured (device, OS, duration, screen state) and does not compare against the plain geofence without the model.
- p. 7 (Table VI): LSTM accuracy 98.767%, precision 97.954%, recall 98.421%, F1 98.187%; SVM 91.342% / 88.716% / 89.204% / 88.959%; K-Means 84.915% / 80.463% / 82.137% / 81.291%. – three-decimal precision with no confidence intervals, no repeated runs, no test-set size.
- p. 4: "Comparative benchmarking against conventional threshold-based geofencing verifies improved predictive capability." – claimed in the method, and Fig. 1 on p. 5 has a box "Compare with rule-based geofence baseline", but no table or figure in section V reports the plain geofence baseline. The reported comparisons are only LSTM vs SVM vs K-Means (the pseudo-code on p. 4 also mentions RandomForest and IsolationForest, which do not appear in the results).

Limits stated by the authors

- p. 8: "Expansion toward cross-platform interoperability and large-scale field validation across diverse geographic environments may enhance robustness and generalization capability." – the authors list field validation as future work, which implies none was done at scale.
- p. 8: "Adaptive geofence radius adjustment based on user mobility profiles could further personalize safety boundaries." – the 100 m radius is fixed in this work; adaptation is future work.

## Relevance to us

All mappings in this section are **inferred** (the paper never mentions games, POIs or hysteresis).

- **ADR 0003 (geofence event processing), supports the local-evaluation choice only weakly.** The paper makes the same architectural choice as our option 3 (evaluate the geofence on the device, sync later, offline maps) and states the same motivations (latency, battery, privacy, offline use). But it gives it as an assertion with no implementation detail and no measurement that isolates local geofencing, so it is a corroborating motivation, not evidence. ADR 0003 already rejects server-side streaming for offline-first and privacy reasons; nothing in the paper changes that.
- **ADR 0003, hysteresis note: not supported.** Our ADR lists a hysteresis buffer (enter at R, exit at R + epsilon) or a debounce as a possible future fix for GPS jitter at the boundary. The paper does not do this: its 10 m band triggers an *advance warning* (a third condition before the breach), not a separate exit threshold, and it never discusses boundary flapping. The only noise treatment is smoothing of the model input. It gives us no number to size epsilon and no result showing whether a buffer reduces false events. For that decision it offers nothing beyond the observation that a "near the boundary" zone is a common idea.
- **Possible idea, not a decision:** a warning/approach zone around a POI could become an optional "you are getting close" event in `watchGeofences` (a three-state machine: outside, approaching, inside), useful as a hint on the map. The current `geofenceWatcher.ts` only tracks `inside: boolean` per POI and emits `poi:entered` / `poi:exited`, so this would be a new rule in `game-core` with its own ADR and tests; the paper does not justify it, and our brief does not ask for it.
- **The LSTM and anomaly scoring are not relevant to us.** Our game has no safety or anomaly-detection requirement; a deterministic state machine in `game-core` is easier to test with fake adapters (ADR 0002) and needs no trained model. A model would also conflict with the "pure TypeScript, deterministic, no `Math.random`" rules. Its "safety score" has no formula in the paper (the pseudo-code only names `calculate_safety_score(anomaly_probability, proximity_factor)`).
- **Scale mismatch:** the paper uses a 100 m radius with a 10 m warning; our ADR 0003 context uses a 50 m example geofence. The paper's own MAE (4.8 m) is about half of its 10 m warning distance, so even by its own figures the warning zone is not far above the prediction error; for a 50 m POI a similar margin would be a large part of the radius. This is a reasoning from the paper's numbers, not a result.
- **Offline maps:** one sentence only; useful just as confirmation that the offline-first map requirement is common in this domain, not as a design reference. Use S2 sources for the actual offline-first PWA design.
- **No link** to the brief's conflict-handling or team-challenge requirements, nor to ADR 0001, 0002 or 0004.

## Limitations

Stated by the authors:

- p. 8: large-scale field validation across diverse geographic environments is listed as future work; cross-platform interoperability also still to do.
- p. 8: adaptive geofence radius based on user mobility profiles is future work (the radius is fixed at 100 m).
- p. 8 (conclusion): ideas for later work include multimodal context (accelerometer, hazard feeds), edge-model optimisation and federated learning.

Inferred (not stated by the authors):

- Inferred: the results are simulation or staged data, not field data. The labels come from "controlled geofence breach events and simulated abnormal deviations" (p. 3), section IV is titled "Simulation Parameters", and no real-world trial, participants or locations are described. The paper does not say whether the GPS traces themselves are recorded or generated.
- Inferred: the dataset is not described (no size, no number of trajectories or users, no collection protocol, no public release), so the numbers cannot be reproduced or judged for overfitting. The 98.767% accuracy on labels the authors themselves generated is likely to measure how easily synthetic anomalies are separated.
- Inferred: no result compares against the plain threshold geofence, although the paper says it does (p. 4, Fig. 1 on p. 5). The headline claim "reduced false alarms" is therefore shown only against SVM and K-Means, which are weak baselines for sequence prediction (K-Means is unsupervised and not a trajectory predictor; how it produced MAE in meters is not explained).
- Inferred: the claims about offline operation, privacy, secure in-app notifications, role-based access and "optimized battery usage" are architecture statements; apart from Table V (battery, CPU) there is no measurement of offline behaviour, sync, latency or security. Table V's measurement method is not given.
- Inferred: single-run numbers at three decimals with no variance, confidence intervals or test-set size.
- Inferred: the related-work section (p. 2-3) attributes safety-monitoring contributions to references whose titles, as listed on p. 8, are about other topics (for example [2] UAV flight control, [4] and [12] urban traffic signal control, [9] PM10 time series, [11] river water level prediction, [14] social-media travel planning, [15] point-cloud compression). Several citations therefore do not appear to support the sentence they are attached to; treat the paper's literature positioning with caution and do not reuse its reference list without opening each source.
- Inferred: modest venue (ICSEDIS 2026), undergraduate co-authors, and no code or data; low weight as evidence in our state of the art. Cite it, if at all, as an example of the "local geofence + offline maps" motivation, not for any quantitative claim.
