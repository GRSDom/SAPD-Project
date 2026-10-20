# ferreira2026reusability

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** Renato Cordeiro Ferreira, Aditya Dhinavahi, Rowanne Trapmann, Willem-Jan van den Heuvel, "Reusability in MLOps: Trade-offs of Using Ports and Adapters to Build an ML-Enabled System for the Maritime Domain", 2026 IEEE 23rd International Conference on Software Architecture Companion (ICSA-C), June 2026, pp. 61-62 (Zotero item `UN2G6QZH`)
- **DOI / URL:** 10.1109/ICSA-C68850.2026.00018 / https://ieeexplore.ieee.org/document/11641145/
- **Stream:** S4
- **Peer-reviewed:** unknown (Zotero itemType is conference paper, in the ICSA companion proceedings; the two-page text does not describe a review process)
- **Read by:** Claude (AI draft), full text, 2026-10-20
- **Verified by:**

Page numbers below are PDF pages (1 and 2); the printed page numbers are 61 and 62. The extraction renders the paper's small capitals (PORTS AND ADAPTERS, CORE, ADAPTERS) as capitals and drops some letters in the second column of page 2; quotes below keep the extracted wording and were each confirmed with `zotero-cli read UN2G6QZH --find`. Page 2 (figure 2 and the section III text) was also checked as an image.

## Claim

A two-page experience report on OCEAN GUARD, a machine-learning-enabled system (MLES) for maritime anomaly detection built as several microservices. Each microservice uses the Ports and Adapters pattern, and all services live in one monorepo so that ports, adapters and infrastructure configuration are shared. The authors list four trade-offs of this combination (two "challenges", two "consequences") and conclude in favour of the approach. The evidence is the authors' own experience on one system: no measurements, no comparison with an alternative, no case data.

## Key passages

- p. 1: "To promote reusability and avoid redundancy, the OCEAN GUARD tool was implemented with a monorepo, allowing the sharing of common code and infrastructure configuration between all microservices." – the stated reason for the monorepo: shared code and shared configuration across services.
- p. 1: "The CORE of the services define their business logic based on the domain. They are independent of any dependencies, which are tied to the relevant PORTS that provide abstract methods implemented through ADAPTERS." – their description of the pattern: a dependency-free core, ports as abstract methods, adapters as implementations. This is the same boundary as ADR 0002.
- p. 2: "each service has its own CORE business logic and a main application that injects dependencies and triggers the execution." – each service keeps its own core and has a separate entry point that wires the adapters in.
- p. 2 (Fig. 2 caption): "The monorepo template (figure 2a) can be used to implement five types of microservices (figure 2b)" – the reuse mechanism is a template; figure 2b is a matrix of which adapters (Settings, Metrics, Web, Data Retrieval, Broker Consumer/Producer, Cache, Database, Storage, Data Processor, Data Loader, Model) each service type uses. Read from the page image, not from the text layer.
- p. 2: "Defining PORTS that are specific when serving multiple microservices and are dependency agnostic when abstracting implementation details." – trade-off "Generality" (challenge): a port must fit several services yet hide the technology behind it.
- p. 2: "Defining ADAPTERS that are distinct when encapsulating similar dependencies and are business logic agnostic when integrating with the CORE." – trade-off "Separation of Concerns" (challenge).
- p. 2: "By reusing the same PORTS AND ADAPTERS, the developers could easily ensure two services remain compatible if they share external dependencies." – "Compatibility" (consequence). Stated as an experience, not measured.
- p. 2: "By reusing the same PORTS AND ADAPTERS, the developers could quickly create new services while only focusing on their CORE business logic." – "Extensibility" (consequence). Same status: an assertion from experience.

## Relevance to us

Relevant to S4 as a short, citable report of the hexagonal pattern used inside a monorepo, which is the combination we chose in [ADR 0001](../../decisions/0001-technology-stack.md) (npm workspaces: `apps/web`, `apps/api`, `packages/game-core`) and [ADR 0002](../../decisions/0002-frontend-platform-and-game-core-separation.md) (game core behind ports, adapters outside).

- It supports the general idea in ADR 0002: a core independent of dependencies, with replaceable adapters, and a main application that injects them (in our case the composition root of `apps/web` and `apps/api`; this mapping is inferred).
- Its "Generality" challenge matches an ADR 0002 consequence ("ports must be designed deliberately"): `LocationProvider`, `LocalStore` and `ApiClient` will have to serve both the browser adapters and the test/demo adapters without leaking platform details. It gives a name for that tension, not a method for resolving it.
- Its "Extensibility" claim parallels our reason for a simulated `LocationProvider` and a possible native shell, but the paper's extension is new microservices of the same kind, not a new client platform. Do not cite it as evidence for replacing a PWA with a native shell.
- Difference to note: in the paper the monorepo shares adapters across several backend services; in our ADR 0002 adapters live in each app and only the core and the ports are shared. The paper does not discuss that choice.
- No direct link to the offline-first and geofence-event drivers in [docs/project-brief.md](../../project-brief.md); it says nothing on sync, conflicts or location. Domain (maritime ML anomaly detection, lambda architecture) is far from ours.
- The paper credits the pattern to R. C. Martin, *Clean Architecture* (reference [5]), not to the original hexagonal-architecture source; check the primary source before citing the pattern's origin.

## Limitations

Stated by the authors:

- The paper gives no limitations section. The only self-assessment is the four trade-offs (p. 2); the conclusion speaks of "the benefits of applying the PORTS AND ADAPTERS pattern" (p. 2), and future work is only to extend the components using the same approach (p. 2).
- The paper states that requirements behind the architecture are in the authors' earlier paper (p. 1, reference [2]), so context is not repeated here.

Inferred (ours):

- Inferred: experience report of two pages on one system; no quantitative data (build time, defects, reuse ratio, effort), no baseline without ports and adapters or without a monorepo.
- Inferred: the title promises trade-offs, but the downsides are only the design difficulties of ports and adapters; no cost of the monorepo itself (tooling, coupling between services, release coordination) is discussed.
- Inferred: "easily" and "quickly" are not defined or measured, so the Compatibility and Extensibility claims are opinions of the development team.
- Inferred: the code in the reproduction package (github.com/ocean-guard/pirate-guard) is described as "a simplified implementation" with a toy business logic (p. 2); we did not open it.
- Inferred: gaps for [gaps.md](../gaps.md): evidence on the cost of keeping a pure core boundary in a monorepo; reuse of adapters across a client and a server, rather than across similar backend services.
