# Candidates for stream S4 – architecture patterns and documentation

Screening pass by Claude on 2026-10-20 on the two IEEE Xplore runs exported by the team ([runs/2026-10-20-ieee-s4-hexagonal-adr.csv](runs/2026-10-20-ieee-s4-hexagonal-adr.csv), [runs/2026-10-20-ieee-s4-event-driven-game.csv](runs/2026-10-20-ieee-s4-event-driven-game.csv)), plus a complementary Crossref search for games and serious games. **Status: screened on title and the first lines of the abstract only; entries marked "Crossref" were checked for existence (DOI, authors, venue, year) but their abstract was not read; none read in full.** Nothing here may be cited in the report until a team member has opened the paper (see the rules in [README.md](README.md)).

Relevance notes come from titles and abstracts, not from full texts: treat them as hypotheses to confirm or discard.

## Quality of the run

- **Hexagonal / ADR string (39 results):** about half of the hits are noise, because "hexagonal architecture" also matches hardware (circuits, antennas, image processing, the HARTS multicomputer). Roughly 13 are relevant. A restricted variant is proposed below.
- **Event-driven AND game (2 results):** too narrow. Only one marginal hit.

## A. Ports and Adapters / hexagonal architecture (supports [ADR 0002](../decisions/0002-frontend-platform-and-game-core-separation.md))

All are application or experience reports in other domains; none concerns games or location-based apps.

| Paper | Venue, year | DOI | Why it may matter |
|---|---|---|---|
| Ferreira, Dhinavahi, Trapmann, van den Heuvel. *Reusability in MLOps: Trade-offs of Using Ports and Adapters to Build an ML-Enabled System for the Maritime Domain* | ICSA-C 2026, pp. 61–62 | 10.1109/ICSA-C68850.2026.00018 | Experience report on the trade-offs of Ports and Adapters across several services in a **monorepo**, like ours. Two pages, so thin. |
| Macías, Navarro, Cuesta, Zdun. *Architecting Digital Twins Using a Domain-Driven Design-Based Approach* | ICSA 2023, pp. 153–163 | 10.1109/ICSA56044.2023.00022 | Keywords: domain-driven design, hexagonal architecture, bounded context, design science. Peer-reviewed ICSA paper, a more rigorous example of the pattern. |
| Genes, Meriño, Medina, Acosta Meza, Cantero, Herrera. *Prototype of a Web Platform that Identifies Levels of Critical Thinking in University Students…* | TEMSCON LATAM 2025, pp. 1–6 | 10.1109/TEMSCONLATAM65810.2025.11238550 | Onion and hexagonal architecture with **NestJS and Docker**, the same stack as ours. Application paper, modest venue. |
| Sailema, Defaz, Chávez, Chango. *Hexagonal Architecture and Machine Learning for Cocoa Disease Management in a Mobile App* | TEMSCON LATAM 2025, pp. 1–6 | 10.1109/TEMSCONLATAM65810.2025.11238768 | Hexagonal architecture in a **mobile app**; the abstract is about the agronomic application, check how much it says about the architecture. |

Low value (hexagonal mentioned as incidental): *Local, Global, and Saga Transactions for SOA Services and Microservices* (IEEE Access 2025, 10.1109/ACCESS.2025.3566230), the energy-distribution framework THOR (CELCT 2026, 10.1109/CELCT69811.2026.11564312), the tea plantation IoT architecture (ICARC 2025, 10.1109/ICARC64760.2025.10963067).

Practitioner books in the export (grey literature, not peer-reviewed; usable only to describe the pattern, never as evidence): *Designing Hexagonal Architecture with Java* (2022), *Get Your Hands Dirty on Clean Architecture* (2023), *Test-Driven Development with Java* (2023).

## B. Architecture Decision Records (supports the ADR practice of this project)

| Paper | Venue, year | DOI | Why it may matter |
|---|---|---|---|
| Buchgeher, Schöberl, Geist, Dorninger, Haindl, Weinreich. *Using Architecture Decision Records in Open Source Projects—An MSR Study on GitHub* | IEEE Access 2023, pp. 63725–63740 | 10.1109/ACCESS.2023.3287654 | Empirical adoption study: ADR use on GitHub is low, half of the repositories have only 1–5 ADRs. Good evidence for how rare the practice is. |
| De Santana, Figueiredo, Maciel Peixoto, Durão, Serafim Prazeres, Machado, Da Mota Silveira Neto, De Almeida. *Architecture Decision Records: Adoption, Impact, and Developer Engagement in Open-Source Software* | ICSA 2026, pp. 335–345 | 10.1109/ICSA66085.2026.00040 | Quantitative study on 921 repositories and 5800 ADRs: the most recent adoption data. |
| Keeling. *The Psychology of Architecture Decision Records* | IEEE Software 2022, pp. 114–117 | 10.1109/MS.2022.3198195 | Argues that writing ADRs changes developer behaviour. Magazine article: opinion, not an experiment. |
| Keeling. *Love Unrequited: The Story of Architecture, Agile, and How Architecture Decision Records Brought Them Together* | IEEE Software 2022, pp. 90–93 | 10.1109/MS.2022.3166266 | Link between ADRs and agile teams. Magazine article. |

## C. ADRs and AI (close to how this project works)

Our workflow shares ADRs and `AGENTS.md` between humans and AI agents. These papers treat AI as a consumer or producer of ADRs.

| Paper | Venue, year | DOI | Why it may matter |
|---|---|---|---|
| Dhar, Vaidhyanathan, Varma. *Can LLMs Generate Architectural Design Decisions? – An Exploratory Empirical Study* | ICSA 2024, pp. 79–89 | 10.1109/ICSA59870.2024.00016 | Tests whether LLMs can produce ADRs (the abstract mentions slow ADR adoption as the motivation). |
| Karetnikov, Ehrlinger, Buchgeher, Geist. *Semantic Modeling of Architecture Decision Records to Enable AI-based Analysis* | SANER 2024, pp. 62–66 | 10.1109/SANER60148.2024.00014 | ADRs as structured data for AI analysis. |
| Dhar, Vaidhyanathan, Varma. *Leveraging Generative AI for Architecture Knowledge Management* | ICSA-C 2024, pp. 163–166 | 10.1109/ICSA-C63560.2024.00034 | Proposes automatic extraction of architectural knowledge with generative AI. Companion paper: short and preliminary. |
| Su, Esposito, Taibi, Lenarduzzi. *Mining Architectural Decisions and Trade-Offs from ADRs with LLMs at Scale* | ICSA-C 2026, pp. 118–119 | 10.1109/ICSA-C68850.2026.00030 | Two pages, described in the abstract as a short tutorial: not research evidence. |
| Larsen, Moghaddam. *RAD-AI: Rethinking Architecture Documentation for AI-Augmented Ecosystems* | ICSA-C 2026, pp. 229–236 | 10.1109/ICSA-C68850.2026.00054 | Extends arc42 and C4 for AI-augmented systems. About documenting AI systems, not about AI helping to document: check relevance. |

## D. Games and serious games architecture (found with Crossref, abstracts not read)

| Paper | Venue, year | DOI | Why it may matter |
|---|---|---|---|
| Wang, Nordmark. *Survey on Software Architecture, Creativity, and Game Technology* | Book chapter, *Software Engineering Perspectives in Computer Game Development*, 2021, pp. 253–278 | 10.1201/b22404-12 | Survey on software architecture in game development. |
| Alonso-Fernandez, Rotaru, Freire, Martinez-Ortiz, Fernandez-Manjon. *Full Lifecycle Architecture for Serious Games: Integrating Game Learning Analytics and a Game Authoring Tool* | LNCS, 2017, pp. 73–84 | 10.1007/978-3-319-70111-0_7 | Architecture of a serious game platform. |
| Davila-Nicanor et al. *Performance on Software Architecture Design to Serious Games for Mobile Devices* | Book chapter, *Software Engineering for Games in Serious Contexts*, 2023, pp. 63–84 | 10.1007/978-3-031-33338-5_4 | Architecture of serious games on mobile devices, the closest to our case. |
| Ton That, Sadou, Oquendo. *Using Architectural Patterns to Define Architectural Decisions* | WICSA/ECSA 2012, pp. 196–200 | 10.1109/WICSA-ECSA.212.28 | Links architectural patterns and architectural decisions, i.e. our ADR 0002 argument. |
| Arslan. *Towards Service Oriented Architecture (SOA) for Massive Multiplayer Online Games (MMOG)* | UKSim 2012, pp. 538–543 | 10.1109/UKSim.2012.82 | Marginal: event-driven and client-server architectures for MMOGs (from the IEEE run). |

Noted but not usable as a peer-reviewed source: A. Brownsword, *Software Architecture in Game Development* (WICSA 2008, 10.1109/WICSA.2008.51) is a single page, probably a talk abstract.

## Not verified (do not use until found)

- The original description of the pattern, A. Cockburn's *Hexagonal architecture* (2005), and M. Nygard's *Documenting Architecture Decisions* (2011) are blog posts: grey literature. They can be cited as the origin of each pattern after someone opens them.

## What this pass suggests (hypotheses, not findings)

- **Hexagonal architecture:** the evidence found is experience reports in unrelated domains. If reading confirms it, "no study applies ports and adapters to a game or location-based app, nor measures its benefit" is a candidate gap for [gaps.md](gaps.md). It has to be tested with the variants below.
- **ADRs:** the studies measure adoption on open-source repositories. The team workflow (ADRs and `AGENTS.md` as shared context for human and AI contributors in a student project) does not appear in these results: possible angle, to be checked.
- **Games:** architecture work specific to serious games exists (section D) but was not found by the IEEE string: worth reading before claiming a gap.

## Suggested variants for the next runs (not run yet)

Restrict the hexagonal string to software:

```
("hexagonal architecture" OR "ports and adapters") AND ("software architecture" OR "software design")
```

Broaden the games string:

```
("event-driven" OR "event sourcing" OR "publish-subscribe") AND ("serious game" OR "multiplayer game" OR "location-based game")
```

ADRs with education or AI:

```
("architecture decision records" OR "architectural design decisions") AND ("student" OR "education" OR "course" OR "LLM" OR "agent")
```

Game architecture:

```
("game architecture" OR "game engine architecture" OR "serious game architecture") AND ("software architecture")
```

## Next steps

1. Open each DOI, read the abstract, keep or discard, save the survivors in Zotero (collection `S4`).
2. Run the variants above on IEEE Xplore and ACM DL and log them in [search-log.md](search-log.md).
3. Write a note in `notes/` for each paper actually read.
