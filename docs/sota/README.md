# State of the art

Method taken from the course slides (*State of the Art: some tips*, `docs/State_of_the_Art.pdf`, not committed): collect papers, keep authoritative sources (peer-reviewed), identify research gaps, then position our contribution. The final text goes into the LaTeX report (natbib, `.bib` exported from Zotero).

## Goal

Justify, with literature, the architectural choices of the project and find the gap our work addresses. Each stream below answers a question that an ADR will have to defend.

| Stream | Question | Feeds |
|---|---|---|
| S1 – Location-based and serious games for cultural heritage | What exists, what is known about learning outcomes and player motivation? | scope, game mechanics |
| S2 – Offline-first / local-first | How do systems sync and resolve conflicts (LWW, CRDT, domain-specific merge, outbox)? | sync ADR |
| S3 – Geofencing and location event processing | How are GPS noise, hysteresis, spatial indexing, privacy and spoofing handled? | [ADR 0003](../decisions/0003-geofence-event-processing.md), anti-cheating |
| S4 – Architecture patterns and documentation | Hexagonal / event-driven architecture, ADRs as practice | [ADR 0002](../decisions/0002-frontend-platform-and-game-core-separation.md) |
| S5 – Augmented reality for cultural heritage and AR in the browser | Which AR techniques work outdoors on phones, with what accuracy and safety, and do they help learning and engagement? | AR ADR, [core-loop design brief](../design/core-loop-brief.md) |

## Workflow

1. Search with the Boolean strings in [search-log.md](search-log.md) on IEEE Xplore, ACM Digital Library and Google Scholar. Log every search: string, database, date, number of results.
2. Import candidates with the Zotero Connector into the shared `SAPD` library, one collection per stream (`S1`…`S4`).
3. Screen on **title and abstract** only; discard what is not relevant. Tag the rest `to-read`.
4. Read the survivors and write one note each in `notes/` from [notes/_template.md](notes/_template.md): claim, relevance to us, limitations.
5. Collect limitations and unresolved issues in [gaps.md](gaps.md): that is where our contribution is positioned.
6. Export each collection as BibTeX for the report.

## Rules for people and AI agents

- A reference exists only if someone opened it (publisher page or DOI) and saved it in Zotero. **Never add a reference from an AI model's memory**: models invent plausible citations.
- AI can help to search, summarise and compare, but every summary is checked at least against the abstract, and every claim in the report points to a source a team member actually looked at.
- Prefer peer-reviewed sources; mark grey literature (blogs, documentation, preprints) as such.
- Notes are written in English, one file per source, named after the citation key (`shapiro2011crdt.md`).
