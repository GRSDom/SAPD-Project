# macias2023architecting

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** Aurora Macías, Elena Navarro, Carlos E. Cuesta, Uwe Zdun, "Architecting Digital Twins Using a Domain-Driven Design-Based Approach", 2023 IEEE 20th International Conference on Software Architecture (ICSA), March 2023, pp. 153-163 (Zotero item `Q975WGVQ`)
- **DOI / URL:** 10.1109/ICSA56044.2023.00022 / https://ieeexplore.ieee.org/document/10092715/
- **Stream:** S4
- **Peer-reviewed:** unknown (conference paper in the ICSA proceedings; neither the Zotero metadata nor the text states a review process)
- **Read by:** Claude (AI draft), full text, 2026-10-20
- **Verified by:**

Page numbers below are PDF pages (the PDF has 11 pages; PDF page 1 is printed page 153, so printed page = PDF page + 152).

## Claim

The paper proposes a domain-agnostic process for architecting Digital Twins (DTs): each *type* of DT is mapped to a Domain-Driven Design (DDD) Bounded Context (strategic design), and the inside of each Bounded Context is structured as a Hexagonal (Ports and Adapters) architecture with domain, application-service and infrastructure layers (tactic design). The research method is Design Science. The proposal is illustrated with a Wind Turbine DT and evaluated by a survey of five external practitioners, who rated it above a reference approach (the 5-dimension model) on the DT properties, according to the authors.

## Key passages

- p. 2: "As RQs focus on the design of novel artefacts, a Design Science research study [16] was conducted, comprising the following five steps:" – the research method; the five steps are awareness of the problem, suggestion, development (a UML profile, not presented in the paper), evaluation and conclusion (p. 2). RQ1 asks whether DDD can be applied to architect DTs, RQ2 whether this gives higher satisfaction of DT properties than other proposals.
- p. 4: "Defining types of DTs as these loosely coupled Bounded Contexts means that they may be developed and evolved independently and reused for different applications, avoiding creating silos of functionality." – the strategic-design step: a Bounded Context is the unit of decomposition and reuse (the authors write that each type of DT maps to one Bounded Context, p. 4).
- p. 6: "Thereby, this work proposes that for every DT (as a Bounded Context) identified during Strategic Design, its architecture is specified in the Hexagonal Architecture style." – how the two are combined: DDD strategic design gives the Bounded Contexts and Context Mapping, Hexagonal Architecture is the tactical structure inside each one.
- p. 6: "Thus, the domain layer does not depend on anything else, and the application service layer just depends on the domain layer. That is, dependencies between layers are always directed towards the centre of the architecture." – the dependency-inversion rule the paper relies on (infrastructure implements interfaces defined by the application layer, p. 6); same rule as in ADR 0002.
- p. 9: "Regarding the evaluation outcome, Fig. 7 illustrates that our DDD-based proposal outperforms the 5-dimension model proposal [17] for all the analysed properties." – the evaluation claim (survey of five practitioners with more than 5 years of experience, p. 9). Compare with the next item.
- p. 10: "Regarding (P7) Predictability, we can notice that both proposals had the same score." – the paper's own text qualifies the "all properties" claim; Fig. 7 (read from the page image) shows an average of 1,2 for both on P7.

## Relevance to us

Domain: the paper is about digital twins of physical objects (cyber-physical systems, a wind turbine example), not games, mobile clients, offline operation or geolocation. Everything below transfers by analogy only; the paper does not evaluate any of it for our setting.

- **ADR 0002 (hexagonal separation, `packages/game-core`):** supports the choice. The paper argues Hexagonal Architecture is the architecture that connects DDD strategy to code, with a technology-agnostic domain layer, use cases in an application layer, and infrastructure behind dependency inversion (pp. 6-7). That matches the ADR rule that `game-core` imports nothing from React, the DOM, Node or `apps/*` and talks to the outside only through ports. It is a citable source for naming the pattern, together with the DDD sources it cites (Evans, Millett and Tune).
- **Ports and `LocalStore`:** the paper's Repository service, described as removing persistence complexity and keeping domain model and data model apart (p. 8), is close to our `LocalStore` / `ApiClient` ports. Its Event Sourcing service (p. 8) is not the same as the Outbox named in ADR 0002; do not cite the paper for the Outbox.
- **Anticorruption Layer (p. 6):** the paper uses it for communication with legacy or third-party systems. Inferred: an adapter that translates between OpenStreetMap/MapLibre or `navigator.geolocation` data and our domain types plays the same role.
- **Possible gap (inferred):** ADR 0002 has a single `game-core` package and does not talk about Bounded Contexts. The paper would suggest asking whether POI/content, player progress/sync and team ranking are separate contexts with explicit contracts (Context Mapping, p. 5) or one model. This is a question for the team and for a possible new ADR, not a finding of the paper.
- **Project brief and AGENTS.md drivers:** no direct link to offline-first sync, conflict handling or geofence event processing; the paper does not address them.

## Limitations

Stated by the authors:

- Aggregate design guidelines are "left out of this work due to space constraints" (p. 7); the UML profile used to specify the example is not presented (p. 2).
- Properties P11 Ownership and P12 Servitization are not considered "as they do not apply to the capabilities or functions of a DT" (p. 4). Replication (P8) is treated as a configuration-level issue and is only partly addressed (p. 9); it got the lowest score (0,8 average, p. 10).
- Evaluation: "Although the number of subjects is rather limited, they were chosen as representatives from their own backgrounds." (p. 10). Subject 1 rated Predictability negatively and Reflection neutral, so the authors say more work is needed on the domain layer and on predictability (pp. 9-10).
- Planned future work: apply the process to a full DT architecture in healthcare and run "a formal case-study evaluation" (p. 10), i.e. no real-world development evidence yet.

Inferred (ours, not the authors'):

- The evidence is one worked example applied by the authors themselves (p. 9) and a survey of five readers who judged documents, not an implemented system; there is no measurement of code, maintainability or cost.
- Ratings are on a five-point agreement scale and are averaged (Fig. 7, p. 9); with n = 5 these averages are only indicative.
- The comparison is with a single reference proposal (the 5-dimension model), chosen by one expert, which is a modelling framework and not a DDD- or hexagonal-style architecture; it says little about hexagonal versus other styles.
- The paper's text is slightly inconsistent about DDD experience of the subjects: p. 10 says "one expert and four novices", while Fig. 7 labels them Novice, Beginner, Expert, Advanced, Advanced.
- The claim that Hexagonal Architecture is the recommended tactical style rests on a book (Millett and Tune, cited as [13]), not on empirical evidence in this paper.
