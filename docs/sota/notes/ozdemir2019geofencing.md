# ozdemir2019geofencing

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** Zeynep Özdemir, Bülent Tuğrul. "Geofencing on the Real-Time GPS Tracking System and Improving GPS Accuracy with Moving Average, Kalman Filter and Logistic Regression Analysis". 2019 3rd International Symposium on Multidisciplinary Studies and Innovative Technologies (ISMSIT), October 2019, pp. 1-6 (Zotero item `I4UYJJNQ`).
- **DOI / URL:** 10.1109/ISMSIT.2019.8932766 / https://ieeexplore.ieee.org/document/8932766/
- **Stream:** S3
- **Peer-reviewed:** unknown (conference paper in IEEE Xplore; neither the Zotero metadata nor the text read states the review process)
- **Read by:** Claude (AI draft), full text, 2026-10-20
- **Verified by:**

## Claim

The authors build a GPS tracker (Arduino Uno + SIM908 module sending fixes over GPRS to a Node.js server, shown on a Leaflet map) with static and dynamic polygon geofences that raise an alert when the device leaves the area. They state that GPS error causes false geofence alarms, and compare a moving average, a logistic regression and a linear Kalman filter as error reducers on 100 measurements at each of 3 fixed outdoor points. The Kalman filter gives the lowest mean square error (MSE) at all three points, then logistic regression, then moving average (Table I).

Reading note on the text layer: pages 1-4 extract cleanly. Page 5 is two-column with the table and figures interleaved, so I read it (Table I, Figs. 5-7 and the quotes below) from the page image. Figs. 1-4 were not needed for the claims.

## Key passages

- p. 1: "GPS does not always show the exact correct position; it has a certain margin of error. Many factors affect this margin of error. This causes the application to give false alarms and operate with the wrong location." – the paper's statement of the problem. It is asserted in the abstract only: the paper never measures a false-alarm rate (see Limitations).
- p. 1: "Normally the error margin of up to 15 meters is considerably reduced by these filters." – the only size of GPS error given in the abstract. No experiment in the body reports a 15 m error (the body reports about 2 m, next item).
- p. 5: "the measurement made by the device with an error rate of 0.2 cm. Three locations were determined and 100 measurements were taken and the results of the algorithms used were compared." – the whole experimental sample: 3 points, 100 measurements each, ground truth from a second, more accurate device. On p. 5 the same reference is later described as "a margin of error of 1-2 cm", which is inconsistent with the 0.2 cm above.
- p. 5: "The experiment was conducted outdoors and in a low-density building. Therefore, the average error value for our data is around 2 meters." – the environment (open sky, low building density) and the typical error the authors observed. It does not say whether "our data" means raw or filtered fixes, and a dense urban setting is not tested.
- p. 5: "Mean square error method was used to compare the error rates of the data. According to the results obtained, the algorithm that reduces the error the most is the Kalman filter." – the headline result. Table I (read from the page image; columns Moving Average / Logistic Regression / Kalman Filter): Point1 Lat 0.339551 / 0.232372 / 0.030419; Point1 Lon 0.400679 / 0.297516 / 0.003212; Point2 Lat 0.020859 / 0.013332 / 0.001970; Point2 Lon 0.082780 / 0.051854 / 0.000382; Point3 Lat 0.159223 / 0.139857 / 0.047036; Point3 Lon 0.020673 / 0.013697 / 0.000515. Kalman is lowest in all six cells and logistic regression is lower than moving average in all six. No unfiltered (raw) MSE row is given and no unit is stated.
- p. 5: "In the moving average, the parameter value which decreases the error the most is determined as 10 and used in this way. In this algorithm, it is a negative situation that no estimation value is obtained for the first 10 data." – the window of 10 was tuned on the same data, and the authors name its start-up delay as a drawback. The same paragraph gives "The parameter value used in logistic regression analysis is 9" and says only that the Kalman input parameters "are also important"; no Kalman parameters are reported.
- p. 4: "As a solution, some algorithms and techniques have been used to reduce the margin of error to the data we have recorded in the database." – the filters were applied to data already stored in the database, not shown inside the live alerting loop. On the same page: "It is tested whether the GPS coordinate we have is in a specified polygon" (Leaflet-pip point-in-polygon, on the server side after transfer, as the conclusion on p. 5 also says).
- p. 5: "In real-life applications, the smooth circle-shaped geofence area is useless. This problem was solved by defining geofence in the form of polygon." – an assertion against circular geofences, given without evidence in the paper.

## Relevance to us

Stream S3 (geolocation event processing). Mapping below is **inferred** from the paper and from [ADR 0003](../../decisions/0003-geofence-event-processing.md) and `packages/game-core/src/domain/geofenceWatcher.ts`; the paper does not discuss any of it.

- **Supports the "GPS jitter" risk in ADR 0003 as real, but not its size for us (inferred).** `watchGeofences` flips state on every raw fix (`isInsideGeofence` is `distance <= radiusMeters`, no tolerance). The paper confirms that fixes scatter around the true position (Figs. 5-7 show measured points spread over a few metres, read from the axis labels of the page image; by my approximate conversion of degrees to metres this is on the order of 5-10 m peak to peak, not stated by the authors). Against the 50 m example radius of the ADR, an error of about 2 m (observed, open sky) is small, while "up to 15 m" (abstract, not measured) is about a third of the radius. So bounce can only happen for a player within a few metres to a few tens of metres of the perimeter.
- **Hysteresis first, filtering optional (inferred).** A hysteresis band (enter at R, exit at R + ε) is a decision rule inside the existing per-POI state machine and needs no new state beyond the boolean. A sensible starting ε is of the order of the observed error (about 2 m) up to the abstract's 15 m, to be tuned in field tests; the paper gives no evidence for a specific value. Smoothing the position before the state machine is a different mechanism: it estimates the position rather than deciding on the crossing. It would sit as a pure function in `game-core` in front of `LocationProvider` output, and it adds lag on a moving player. The paper's own data show that cost for the moving average (no output for the first 10 samples). It also gives no evidence for a moving player, because every test is at a fixed point.
- **Kalman filter is not a ready answer (inferred).** The authors report that it wins on stationary points, but give no parameters and no motion model, and use a linear filter. A walking player in a city would need tuning not covered here. A future ADR would need its own field test with the simulated and real `LocationProvider`.
- **Challenges nothing in the architecture, but contrasts with it (inferred).** The paper's pipeline sends every fix to a server and evaluates the geofence there, which is the rejected Option 2 of ADR 0003 (offline-first and privacy drawbacks). Its claim that circles are "useless" is unsupported; our POIs use a centre and radius (ADR 0003, `isInsideGeofence`), and polygons are a possible later extension, not a finding of this paper.
- Brief scope: Section 2 geolocation event processing; the paper is useful as a citation that boundary false events from GPS error are a recognised problem, not as evidence of an effective fix.

## Limitations

Stated by the authors:

- The moving average gives no estimate for the first 10 data (p. 5).
- The reference measurement is from a more accurate GPS device, whose own error is given inconsistently as 0.2 cm and 1-2 cm (p. 5).
- The experiment was outdoors in a low-density building area (p. 5); the authors say error depends on device, weather and building density (p. 2).
- Results are on data recorded in the database; the second GPS problem they mention, missing samples, is named but not addressed (p. 4).

Inferred (not stated by the authors):

- **Weak evidence.** 3 fixed points, 100 measurements each (300 fixes), one device (an Arduino/SIM908 GPS module, not a smartphone), one environment, no repetition across days or conditions, no confidence intervals, no statistical test. Parameters (window 10, "9") were tuned on the same data used for the comparison.
- **MSE not interpretable.** The unit is not stated and no raw-data MSE is given, so Table I cannot be converted to metres or compared with the "2 meters" or "15 meters" figures. The values (0.0004 to 0.40) are far larger than any squared error of raw latitude or longitude in degrees would be for scatter of a few metres, so some unstated scaling seems to be involved.
- **The headline numbers are not tied to the experiment.** "Up to 15 meters" (abstract) is not backed by any measurement in the body; "around 2 meters" does not say if it is raw or filtered data.
- **No test of the paper's own motivation.** Filtering and geofencing are described in separate sections; no experiment counts false alarms at a geofence boundary before and after filtering, so the claim that the filters reduce false alarms is not shown.
- **Only stationary points.** Nothing is tested with a moving device, which is our case, and no latency cost of each filter is measured.
- Logistic regression is described as a classification method (p. 3) yet is used as a smoother of continuous coordinates, and how is not explained; the method cannot be reproduced from the text.
- Writing quality is uneven (garbled sentences on pp. 1-4); treat the text as a project report rather than a controlled study.

Input for [gaps.md](../gaps.md): no evidence here on the effect of filtering or hysteresis on boundary event rates for a walking player with a smartphone in a city.
