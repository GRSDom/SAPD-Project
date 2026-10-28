# Candidates for round 2

**Status 2026-10-28:** imported into Zotero (title search of the shared library): Paay et al. (Pokémon Go cheating), Liu and Papadimitratos (Guardian Positioning System), Xu et al. (CHI 2026 trust), Rubino et al. 2015 and Jones et al. 2019. **Not found in the library:** Crowd-GPS-Sec, Rauti and Laato 2020, Shapiro et al. 2011 (search by title; they may be filed under another title). Round 3 (2026-10-28) wrote notes for all five imported papers: [rubino2015integrating](notes/rubino2015integrating.md), [jones2019enthusiast](notes/jones2019enthusiast.md), [paay2018motivations](notes/paay2018motivations.md), [xu2026understanding](notes/xu2026understanding.md), [liu2025guardian](notes/liu2025guardian.md).

Found 2026-10-27 with web searches (not IEEE Xplore, ACM DL or Google Scholar: see [search-log.md](search-log.md)). Bibliographic data come from the DOI registry (Crossref) or the publisher/repository page, and from abstracts. **Nothing here has been read, and nothing here may be cited in the report** until a team member opens the paper, imports it into the `SAPD` Zotero library (collection in the last column) and a note is written. Relevance notes are hypotheses from abstracts.

## Gap targeted: anti-cheating and GPS spoofing (S3)

Round 1 notes cover none of this ([gaps.md](gaps.md), "Not covered at all"). Peer-reviewed academic work on spoofing in *games* is thin in what we found: the two papers below are the best fit; the rest of the web results were patents and vendor blogs (not usable as sources).

| Paper | Venue, year | DOI | Why it matters | Zotero |
|---|---|---|---|---|
| Paay, Kjeldskov, Iternicola, Thomassen. *Motivations and practices for cheating in Pokémon Go* | MobileHCI 2018 (ACM), art. 35 | 10.1145/3229434.3229466 | Ten ways players bend the rules in a location-based game (forums, field observation, interviews, focus group); players cheat to improve the experience, compensate for design limits or keep up with other cheaters. Supports scoping anti-cheating in ADR 0005 and designing for it. | S3 |
| Liu, Papadimitratos. *Guardian Positioning System (GPS) for Location Based Services* | arXiv 2505.09743, 14 May 2025 (**preprint**, no venue given on the page) | arXiv:2505.09743 | Claims GNSS spoofing works on smartphones even with several positioning sources; proposes sensor- and infrastructure-based detection. Grey literature until a venue is found. | S3 |
| Jansen, Schäfer, Moser, Lenders, Pöpper, Schmitt. *Crowd-GPS-Sec: Leveraging Crowdsourcing to Detect and Localize GPS Spoofing Attacks* | IEEE S&P 2018, pp. 1018–1031 | 10.1109/SP.2018.00012 | Peer-reviewed detection of spoofing by crowdsourcing; probably needs infrastructure we do not have, useful to show what a server-side check could do and its cost. | S3 |

Not usable as sources: patents, Incognia / Verisoul / ForestVPN pages (vendor or SEO content). They only show that spoofing is a known problem for commercial games.

## Gap targeted: location privacy (S3)

| Paper | Venue, year | DOI | Why it matters | Zotero |
|---|---|---|---|---|
| Rauti, Laato. *Location-Based Games as Interfaces for Collecting User Data* | Trends and Innovations in Information Systems and Technologies (Springer, AISC 1160), 2020, pp. 631–642 | 10.1007/978-3-030-45691-7_59 | Compares mechanics and privacy policies of Ingress, Pokémon GO and The Walking Dead: Our World; policies leave concerns unaddressed. Book chapter from a conference: check peer review. | S3 |
| Xu, Luna, Saker, Chamberlain, LaLone, Laato, Tigwell, Papangelis. *Understanding the Dynamics of Trust in Location-Based Games as Hybrid Spaces: The Players' Perspective* | CHI 2026 | 10.1145/3772318.3790587 | 26 player interviews; location privacy is one of five trust aspects. Supports the "raw positions never leave the device" rule. | S3 |

## Gap targeted: location-based heritage games, learning evidence (S1)

Round 1 has 3 weak S1 papers; these two have an explicit evaluation.

| Paper | Venue, year | DOI | Why it matters | Zotero |
|---|---|---|---|---|
| Rubino, Barberis, Xhembulla, Malnati. *Integrating a Location-Based Mobile Game in the Museum Visit: Evaluating Visitors' Behaviour and Learning* | J. Comput. Cult. Herit. 8(3), 2015, pp. 1–18 | 10.1145/2724723 | Storytelling location-based game in an Italian historic residence; abstract-level finding: wider exploration, but mostly superficial knowledge. Most direct evidence on learning. (DOI and abstract from a search snippet: confirm on the publisher page.) | S1 |
| Jones, Theodosis, Lykourentzou. *The Enthusiast, the Interested, the Sceptic, and the Cynic: Understanding User Experience and Perceived Value in Location-Based Cultural Heritage Games Through Qualitative and Sentiment Analysis* | J. Comput. Cult. Herit. 12(1), 2019, pp. 1–26 | 10.1145/3297716 | Field trials and controlled experiments with a walking heritage game; four user profiles; technical issues hurt sceptical users. | S1 |

Other names seen in search results, **not verified** (no DOI or page opened): Botev et al. 2023, *The Rallye Platform* (Luxembourg); MuseUs (Coenen, Mostmans, Naessens, 2013); Sandí Delgado and Bazán, *Software Architectures for Serious Game Development. A Systematic Literature Review* (year unclear: 2023 or 2026 in different catalogue records; finds no architecture specific to serious games, which would address the S4 gap on serious-game architecture, so worth confirming first).

## Gap targeted: CRDT foundations (S2)

| Paper | Venue, year | DOI | Why it matters | Zotero |
|---|---|---|---|---|
| Shapiro, Preguiça, Baquero, Zawirski. *Conflict-Free Replicated Data Types* | SSS 2011, LNCS, pp. 386–400 | 10.1007/978-3-642-24550-3_29 | The foundation paper cited by Kleppmann et al.; already named as missing in [gaps.md](gaps.md). Authors confirmed from Crossref (a catalogue record elsewhere spells them differently). | S2 |

## Already in Zotero, read in this round

Notes drafted by Claude on 2026-10-27, to be verified by the team: narrative design for Daereungwon and hybrid spaces through narrative and gameplay (S1), JSON CRDT, Bayou and offline OSM caching (S2), variable-interval positioning (S3), ADR adoption, ADR psychology, RAD-AI and the three LLM-and-ADR papers (S4). See the files in [notes/](notes/).
