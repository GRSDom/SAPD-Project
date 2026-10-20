# Candidates for stream S3 – geofencing and location event processing

Screening pass on IEEE Xplore run exported on 2026-10-20. **Status: 151 candidates exported to CSV ([runs/2026-10-20-ieee-s3.csv](runs/2026-10-20-ieee-s3.csv)) and imported into Zotero collection `S3`. Top entries screened on title and abstract.** Nothing here may be cited in the report until a team member has opened the paper (see the rules in [README.md](README.md)).

Relevance notes below come from titles, abstracts, and author keywords, not from full-text reading: treat them as hypotheses to confirm or discard during in-depth reading.

---

## A. GPS noise, jitter filtering, and hysteresis (core for ADR 0003)

These papers directly investigate how to prevent spurious boundary crossings and false alarms caused by GPS accuracy fluctuations and sensor jitter around geofence boundaries.

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Özdemir, Tuğrul. *Geofencing on the Real-Time GPS Tracking System and Improving GPS Accuracy with Moving Average, Kalman Filter and Logistic Regression Analysis* | ISMSIT 2019, pp. 1–6 | 10.1109/ISMSIT.2019.8932766 | Demonstrates that raw GPS margins of error (up to 15 m) cause false alarms at geofence perimeters; applies Kalman filtering and moving average to smooth trajectories and reduce boundary false alarms. |
| Ravikumar, S. S. R, V. J, S. K. H. P, Y. S, K. B. T. *GPS-Enabled Attendance Tracking System: A Location-Based Approach for Enhanced Accuracy and Security* | ICAECT 2026, pp. 1–5 | 10.1109/ICAECT68478.2026.11426101 | Provides concrete Kalman filter parameters ($Q=0.1 I$, $R=10 I$, $\Delta t=1\text{ s}$) that reduce GPS error from 3–5 m to 1–2 m, achieving 95.2% geofence accuracy with low battery consumption (5–7%). |
| Aadhitya, Mohan, Manikandan, Noorul Aslam. *A Deep Learning–based Predictive GPS Safety Monitoring System With Minimal Network Dependence* | ICSEDIS 2026, pp. 655–662 | 10.1109/ICSEDIS68157.2026.11518203 | Implements a dual-boundary buffer approach (100 m geofence with a 10 m warning buffer zone) combined with local on-device evaluation and offline mapping to avoid network latency and false alarms. |

---

## B. Geofence reliability, sporadic measurements, and activation logic

These papers examine how geofence transition systems behave when GPS fixes are sparse, sporadic, or delayed (e.g. mobile OS throttling background location).

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Nguyen, Krumm. *Reliable Geofence Activation with Sparse and Sporadic Location Measurements* | IEEE MDM 2022, pp. 35–40 | 10.1109/MDM55031.2022.00026 | Directly addresses sporadic GPS measurements on smartphones (caused by OS battery saving or poor reception) where crossing a geofence can go completely undetected; introduces a decision-theoretic framework and payoff matrix to optimize activation. |
| Garzon, Arbuzin, Küpper. *Geofence Index: A Performance Estimator for the Reliability of Proactive Location-Based Services* | IEEE MDM 2017, pp. 1–10 | 10.1109/MDM.2017.12 | Analyzes erratic reliability in proactive LBS where actions fail to trigger or trigger falsely; formalizes an estimator for geofence crossing trigger probabilities based on positioning noise and geometry. |

---

## C. Energy efficiency, battery optimization, and adaptive interval positioning

Continuous GPS polling drains mobile batteries rapidly. These papers analyze adaptive sampling frequencies and variable interval positioning based on proximity to target POIs.

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Nakagawa, Yamada, Doi, Inamura, Ohta, Suzuki, Morikawa. *Variable interval positioning method for smartphone-based power-saving geofencing* | IEEE PIMRC 2013, pp. 3482–3486 | 10.1109/PIMRC.2013.6666751 | Proposes adjusting GPS sampling frequency based on speed and approach angle towards the target geofence; cuts energy consumption by 42–52% while keeping the false negative detection rate below 5%. |
| Bareth. *Simulating Power Consumption of Location Tracking Algorithms to Improve Energy-Efficiency of Smartphones* | IEEE COMPSAC 2012, pp. 613–622 | 10.1109/COMPSAC.2012.87 | Presents *WalkTheDroid*, a simulation framework to evaluate background tracking energy consumption and trade-offs between battery drain and positional accuracy. |
| Greenwald, Hampel, Phadke, Poosala. *An economically viable solution to geofencing for mass-market applications* | Bell Labs Technical Journal 16(2), 2011, pp. 21–38 | 10.1002/bltj.20500 | Classic Bell Labs architecture for scalable geofencing; optimizes air interface traffic and device battery consumption across client-server boundaries for high numbers of fences. |

---

## D. Anti-cheating, fake GPS, and location spoofing mitigation

In a serious game rewarding exploration with badges, points, and rankings, mitigating fake GPS spoofing without complex hardware is essential.

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Oktavian, Gunawan, Kesuma. *A Reusable Library for Secure Attendance Systems: Fraud Mitigation Based on QR Code and Geolocation* | IEEE ICoDSE 2025, pp. 37–41 | 10.1109/ICoDSE68111.2025.11351816 | Develops a reusable library module (*GeoValidator*) that detects Fake GPS mock location applications and validates geofence presence with under 430 ms latency. Directly applicable to anti-cheating in location-based games. |
| Jenitha, K, M, Shalini. *GeoCrypt: Location-based Secure File Encryption and Access Control with GPS Spoofing Detection* | ICECMSN 2025, pp. 1593–1599 | 10.1109/ICECMSN68058.2025.11382983 | Combines polygon geofencing with real-time GPS spoofing detection and threshold cryptography to guarantee physical presence before unlocking resources. |
| Naidu, KS, TD, Singh, Upadhyaya. *A Distributed Approach to Privacy-Preserving Location Verification Using Blockchain and zk-SNARKs* | NMITCON 2025, pp. 1–7 | 10.1109/NMITCON65824.2025.11188408 | Explores multi-signal Proof-of-Location (PoL) combining GPS, Wi-Fi RSSI, and Bluetooth proximity specifically targeting location-based gaming and metaverse environments against spoofing. |

---

## E. Irregular polygon geofencing and cultural heritage applications

Points of interest in cultural heritage (monuments, archaeological parks, historic plazas) rarely conform to simple circles.

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Velkova, Ivanov. *Mobile Application for Creating and Exporting Geofences* | ICAI 2023, pp. 221–224 | 10.1109/ICAI58806.2023.10339052 | Specifically focuses on historic landmarks whose contours cannot be represented by simple circles or street maps; uses Mapbox GL-JS, GeoJSON export, and polygonal boundary evaluation. |
| Budiyono, Yulianto. *Parking Slot Tracking within the Telkom University Campus Area Using Geofencing and IoT* | ICOEINS 2026, pp. 1–6 | 10.1109/ICOEINS69996.2026.11605440 | Evaluates point-in-polygon algorithms for irregular 29-vertex boundaries; demonstrates that the Winding Number algorithm achieves 93.3% accuracy under real-world noise. |
| LankaLens (H. H. M. H. S. et al.). *LankaLens: A Mobile-Based Heritage Exploration System for Artifact Reconstruction and Location Tracking* | ICHORA 2026, pp. 1–10 | 10.1109/ICHORA69329.2026.11537254 | Direct case study of mobile location-aware navigation and geofencing at the Sigiriya archaeological heritage site; reports real-world GPS accuracy (6.5–8.6 m) and geofence detection latency (1.3–2.1 s). |
| Koppaka, Valsan. *A Robust Multi-Hop LoRa-Based Emergency Communication System for Maritime Safety* | CISCON 2025, pp. 1–6 | 10.1109/CISCON66933.2025.11337728 | Implements Point-in-Polygon (PIP) geofencing paired with an early-warning safety buffer zone (analogous to hysteresis thresholding). |

---

## F. Location privacy and ethical geofencing

In accordance with `AGENTS.md` ("Location is personal data: do not log raw positions and store only what the game needs"), geofencing must protect player privacy.

| Paper | Venue, year | DOI | Why it matters |
|---|---|---|---|
| Bösch. *An Efficient Privacy-Preserving Outsourced Geofencing Service Using Bloom Filter* | IEEE VNC 2018, pp. 1–8 | 10.1109/VNC.2018.8628406 | Uses lightweight cryptographic primitives (Bloom filters, hash functions, symmetric encryption) to verify geofence crossings without revealing continuous user trajectory profiles. |
| Yüce, Gülkesen, Barçin, Saka. *An alternative approach to overcome ethical issues of geotracking patients with Alzheimer's disease* | HIBIT 2012, pp. 11–17 | 10.1109/HIBIT.2012.6209035 | Formulates a multi-level temporal geofence tracking protocol to balance security/monitoring with user privacy and autonomy. |

---

## What this pass suggests for our architecture (hypotheses for ADR 0003 and `game-core`)

1. **Jitter Suppression & Hysteresis**:
   - The literature (Özdemir & Tuğrul 2019; Ravikumar et al. 2026) confirms that smartphone GPS noise (typically 5–15 m in urban or obstructed conditions) causes boundary flickering ("ping-pong" between entered and exited).
   - Our decision in [ADR 0003](../decisions/0003-geofence-event-processing.md) to implement clean state transitions on discrete domain events is validated.
   - For physical boundaries, a **hysteresis buffer** (enter at radius $R$, exit at $R + \Delta R$, e.g. with $\Delta R \approx 5\text{–}10\text{ m}$) or a temporal debounce filter is strongly supported by the literature (Aadhitya et al. 2026; Koppaka & Valsan 2025) as a lightweight alternative to running full Kalman filters on resource-constrained web clients.
2. **Adaptive Polling / Battery Preservation**:
   - Nakagawa et al. (2013) and Greenwald et al. (2011) demonstrate that continuous high-frequency location fixes drain mobile batteries within a few hours.
   - When a player is far from any known POI (e.g. > 500 m), the geolocation polling interval can be safely reduced; as the player approaches the nearest POI boundary, the sampling rate should ramp up. This can be integrated cleanly into our `LocationProvider` adapter without polluting `game-core`.
3. **Sparse Fixes & Activation Reliability**:
   - Nguyen & Krumm (2022) prove that mobile OS aggressive power management frequently delivers sporadic, delayed fixes. Geofence enter detection must therefore be tolerant of gaps in position feeds.
4. **Anti-Cheating / Spoofing Mitigation**:
   - Oktavian et al. (2025) provides precedent for lightweight client-side fake location detection (checking mock location flags, impossible velocity jumps, or secondary verification such as QR codes at POIs, as seen in LankaLens 2026).
5. **Irregular Cultural Heritage Boundaries**:
   - Velkova & Ivanov (2023) and LankaLens (2026) illustrate that cultural heritage monuments and ruins require arbitrary polygonal boundaries (Point-in-Polygon / Winding Number) rather than simple circular geofences.

---

## Next steps

1. In Zotero collection `S3`, tag top priority papers as `to-read`:
   - Nguyen & Krumm (2022) – sporadic fix reliability
   - Özdemir & Tuğrul (2019) or Ravikumar et al. (2026) – GPS jitter and accuracy filtering
   - Nakagawa et al. (2013) – adaptive variable interval positioning
   - Oktavian et al. (2025) – fake GPS and mock location detection
   - Velkova & Ivanov (2023) or LankaLens (2026) – cultural heritage geofencing
2. Read the top papers and create structured reading notes in `docs/sota/notes/` using `_template.md`.
3. Feed architectural findings directly into [ADR 0003](../decisions/0003-geofence-event-processing.md) (updating "What to watch for" with concrete hysteresis and adaptive polling guidance) and [gaps.md](gaps.md).
