# karetnikov2024semantic

> **DRAFT: not verified.** Delete this line once a team member has checked every quote and claim against the paper (remove it only if the note was written by hand from the full text).

- **Reference:** Aleksei Karetnikov, Lisa Ehrlinger, Georg Buchgeher, Verena Geist, "Semantic Modeling of Architecture Decision Records to Enable AI-based Analysis", 2024 IEEE International Conference on Software Analysis, Evolution and Reengineering (SANER), pp. 62-66, 2024 (Zotero item `HCCUCRLP`)
- **DOI / URL:** 10.1109/SANER60148.2024.00014 / https://ieeexplore.ieee.org/document/10589877/
- **Stream:** S4
- **Peer-reviewed:** unknown (conference paper in the SANER proceedings; five pages; the text does not say which track or describe a review process)
- **Read by:** Claude (AI draft), full text, 2026-10-27
- **Verified by:**

Page numbers below are PDF pages (1-5); the printed page is the PDF page plus 61 (PDF page 1 is printed page 62). Each quote was confirmed with `zotero-cli read HCCUCRLP --find`. The extracted text of the tables on p. 4 is garbled, so numbers taken from Tables I to IV were checked against the running text and the page image. Figures 1 to 4 (pp. 2-5) were viewed as images.

## Claim

The authors turn ADRs into a **knowledge graph** so that software can analyse them across projects. They propose four steps: (1) retrieve and parse ADRs from GitHub, (2) extract technology terms from the Context sections with NLP and map them to Wikidata concepts, (3) store the result in a graph database, (4) run AI-based analysis. Steps 1 to 3 are implemented on 4,146 ADRs (645 projects, Nygard template, taken from the dataset of [buchgeher2023using](buchgeher2023using.md)); of these, 1,076 ADRs contain at least one recognised technology, giving a graph of 22,861 RDF triples. Step 4 is only started (graph algorithms such as PageRank on technology nodes) and an IDE plug-in that would comment on a new ADR while the architect writes it is a vision (Fig. 4). The paper reports no accuracy of the extraction and no study with architects.

## Key passages

- p. 1: "ADRs have a simple structure, which makes them easy to use even for software architects with little experience." – abstract; the structure is also what the pipeline relies on.
- p. 1: "The advantage of KGs over plain ADRs is that the information is accessible in both human-and machine-readable format" – the case for a graph instead of Markdown files (the hyphen is as extracted); "human-and machine-readable" is their main argument for machine-readability.
- p. 1: "software architects can greatly benefit from a tool that automatically recommends suitable ADRs from existing projects to reuse best practices" – the target use: recommend existing ADRs and best practices, i.e. cross-project reuse.
- p. 2: "Each decision comprises essential elements, such as title, context, the decision itself, a status, and consequences." – their description of the ADR structure (Nygard's). The related-work text repeats the finding of Buchgeher et al. across the page break: "only 921 of the public repositories on GitHub have added an ADR file to their project, but less than half of them" (end of p. 1) "have more than 5 ADRs per project." (start of p. 2).
- p. 2: "we fully implemented and demonstrated steps 1–3, providing a KG as a solid basis for representing ADRs and enabling their analysis. For step 4, we have early analyses that indicate the great potential for future work." – what is done and what is not.
- p. 2: "This filtering improved the quality of the input data and resulted in a dataset with 4,146 ADRs." – after applying the eight exclusion criteria of Buchgeher et al. (for example no empty templates, no demo or classroom ADRs, no clones; list on p. 2).
- p. 2: "Note that the research described in this paper was carried out before the rise of large language models (LLMs) like ChatGPT, which is why we did not integrate LLMs in our workflow" – LLMs appear only as a supportive tool (for example to map QIDs, p. 2-3) and as future work.
- p. 3: "we focus on the context subsections of the ADRs" – terms come only from the Context section (a difference to Jayasuriya et al., who use the whole document).
- p. 3: "Using QIDs instead of human-readable labels helps to prevent conflicts between similar concept names." – technologies are identified by Wikidata identifiers (Q-numbers), not names.
- p. 3: "We use a pre-filtered dataset with ADRs that use Nygard's template" – only ADRs in the Nygard template are used, and the paper says the dataset "includes more than 4,146 ADRs over 645 projects" (p. 3). Table I (p. 4): 76 projects with 1 ADR, 112 with 2, 114 with 3 and 343 with 4 or more (sum 645).
- p. 3: "1,076 of the parsed ADRs contain valuable information that could be retrieved by mapping semantic concepts described above" – only these 1,076 of 4,146 (26%, our computation) have a mapped technology. Next page (p. 4): "we were able to parse 1,076 ADRs that contain 161 unique technologies", "in average 1.56 technologies are related to a single ADR", and Table II (p. 4): 724 ADRs with one technology, 230 with two, 122 with three or more.
- p. 4: "The final knowledge graph includes 22,861 RDF triples, which include 9,420 unique nodes." – size of the result.
- p. 4: "In our research, we only performed preprocessing of the input data and linking of our data to Wikidata as preconditions for further data quality checks." – no quality check of the extraction is reported (see Limitations).
- p. 4: "Table IV shows, for instance, that PostgreSQL has a higher rank than Apache Cassandra in terms of DBMS, which might indicate a more frequent use in ADRs." – the only "analysis" result: a PageRank value per technology (Table IV, Node.js 0.52 at the top, Apache Cassandra 0.36 at the bottom of the list shown). The authors hedge with "might indicate".
- p. 4: "The initial results demonstrate the general capabilities of our KG for further analysis on making suggestions in our ongoing and future work." – their own reading of the results.
- p. 4: "It is still an open research question what is the most efficient way to analyse this information and generate human-readable information." – the AI step (analyse and explain to a person) is unsolved. The vision, described on p. 4 and drawn in Fig. 4 (p. 5, an architect with a text editor holding the ADRs and an info pane with Background Knowledge, Recommendations and Problems): "The system proposes feedback for the current ADR that is aimed to recognize problems, propose recommendations and background knowledge".
- p. 4: "the low coverage of cloud microservices and tools with limited expanse" – Wikidata does not know many of the technologies architects name; "it is impossible to frequently retrieve the required information for updates due to latency and access restrictions" (same page).
- p. 5: "We demonstrated the applicability of our approach with a prototype that integrated 1,076 ADRs from public repositories." – conclusion; the future work is more technology areas, graph algorithms and LLMs "like GPT-4 or open-source models like LLAMA" (p. 5).

## Relevance to us

Stream S4; ADR structure and machine-readability for AI agents (the reading side of our workflow: agents read `docs/decisions/` through `AGENTS.md`), and gap G7 in [gaps.md](../gaps.md).

- **Fixed sections are what makes analysis possible.** The pipeline depends on the Nygard sections (it reads only the Context, p. 3) and the schema is Project, ADR (document), Section, Technology, Technology type (Fig. 3, p. 3). This supports keeping our template headings stable (Status, Context, Options considered, Decision, Consequences in `docs/decisions/0000-template.md`) and one decision per file. Inferred: it is an argument about what a machine can use, not a test with AI agents as readers.
- **What their schema leaves out.** Fig. 3 has no author, status, date or link between ADRs (inferred from the figure: the ADR example in Fig. 2 shows "Amplified by 2. Use akka", but the graph does not model it). Our template has Status and "superseded by NNNN", and our ADRs link to SOTA notes. Inferred: if we ever wanted to ask "who or what drafted this ADR", it would have to be added to the template, not read out of a schema like theirs.
- **Free text is lossy.** Only 26% of the ADRs gave any technology, and the mapping depends on Wikidata coverage (p. 3-4). Inferred: our own use is small (seven ADRs), so a knowledge graph is not needed; the point for us is that an agent reading plain Markdown with fixed headings is the cheaper form of machine-readability.
- **Cross-project reuse.** The recommendation of ADRs from other projects (p. 1) is the opposite direction to ours (one project, few ADRs). The paper's own dataset shows the typical size we are in: 76 projects with a single ADR and 226 with two or three (p. 3-4), compared with our seven in the first weeks.
- **AI writing ADRs.** The paper's vision is an IDE plug-in that gives real-time feedback on an ADR while a person writes it (Fig. 4, p. 5). The human stays the author and the AI is a critic. Inferred: this is a different split of roles from agents that draft ADRs and humans who review them; the paper neither studies nor argues for either.
- No direct link to offline-first or geofencing.

## Limitations

Stated by the authors:

- Quality of the knowledge graph is not checked: "Poor data quality (e.g., incompleteness, unplausibility) is a known issue in large KGs" and they only did preprocessing and linking "as preconditions for further data quality checks" (p. 4).
- Wikidata has low coverage of cloud microservices and some tools, and its public endpoint limits frequent updates; the local graph has to balance storage size and performance (p. 5).
- How to analyse the information and present it to people is still "an open research question" (p. 4); step 4 (AI-based analysis) is early (p. 2).
- Terms are matched by NLP on the Context section only, with a semi-automatically built stop-word list; LLMs and better mapping are future work (pp. 2-3, 5). The authors say the research was done before LLMs became common (p. 2).

Inferred (ours):

- Inferred: **no evaluation of correctness.** There is no precision or recall of the term extraction, no check of the Wikidata mapping against a sample, and no evaluation with architects. The "analysis" is a PageRank ranking whose meaning the authors hedge ("might indicate", p. 4). In the demo query (Table III, p. 4) the ADR "Use the CSS framework Buefy" is listed with CSS, ActionScript, Bootstrap and Vue.js, and ActionScript is also in the PageRank list (Table IV, p. 4), where "Expect" and "Sense" appear as programming languages too. These look like mapping errors from ordinary words (our reading of the tables; the authors do not comment, and their stop-word list is meant to catch such words, p. 3).
- Inferred: the usable share is small: 1,076 of 4,146 ADRs (p. 3), and the paper does not say what the remaining ADRs are about or why they did not match.
- Inferred: the data are open-source ADRs mined from GitHub by [buchgeher2023using](buchgeher2023using.md), whose search ended in 2020 according to our note on that paper. They therefore pre-date the use of LLM assistants and cannot show anything about AI-written ADRs; the paper has no field for authorship.
- Inferred: the schema (Fig. 3) can say which technologies appear in which ADR sections, not whether a decision was good, followed or superseded.
- Inferred, minor: the text gives the same QID, Q271680, for DBMS and for software frameworks (p. 3); one of them is probably a typo, which we did not check on Wikidata.
- Inferred, for [gaps.md](../gaps.md) **G7: confirms the gap, no change.** The paper is about mining and analysing ADRs, not about how people and AI agents write and review them. It contributes one point for G7: the field of ADR research is moving to make ADRs machine-readable for AI analysis, while the human and agent roles in writing them are not part of the model. Suggested wording: "ADR analysis work (Karetnikov et al.) treats ADRs as data to be mined, not as artefacts written together by people and agents".
