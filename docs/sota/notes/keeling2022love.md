# keeling2022love

> **DRAFT: not verified.** Delete this line once a team member has checked every quote and claim against the paper (remove it only if the note was written by hand from the full text).

- **Reference:** Michael Keeling, "Love Unrequited: The Story of Architecture, Agile, and How Architecture Decision Records Brought Them Together", IEEE Software, vol. 39, no. 4, pp. 90-93, July/August 2022 (Zotero item `XKH6QKZP`)
- **DOI / URL:** 10.1109/MS.2022.3166266 / https://ieeexplore.ieee.org/document/9801811/
- **Stream:** S4
- **Peer-reviewed:** unknown. It is a four-page column in the "The Pragmatic Designer" department of IEEE Software (the first page names an editor, George Fairbanks); the text describes no review process. **It is an opinion and history piece, not an empirical study:** no data, no method, no sample.
- **Read by:** Claude (AI draft), full text, 2026-10-27
- **Verified by:**

Page numbers below are PDF pages (1-4); the printed page number is the PDF page plus 89 (PDF p. 1 is printed p. 90). Pages 1 to 4 were read as images because the text layer is fragmented (two columns, a pull quote and, on p. 1 to 3, text broken by footnote markers). `zotero-cli read XKH6QKZP --find` could confirm only some quotes as one phrase; the others are marked [image] and were checked on the page image.

## Claim

A short historical account of why architecture decision records (ADRs) caught on with agile teams when earlier architecture documentation (views, decision views) did not. The author says that views were too costly for pre-agile and agile teams, that decision-focused research (Perry and Wolf, Tyree and Akerman, Kruchten and colleagues) was awkward to adopt, and that Nygard's 2011 ADRs worked because anyone could write one: plain text, stored with the code, no special notation or knowledge. He closes that ADRs are "a gateway" to better design practice, while admitting limits (prose is hard to analyse, bias towards developers, hard to use well for novices). It is the author's reading of history and his experience, with no measurement.

## Key passages

- p. 1: "teams that blend architecture principles and agile practices are rare." – the problem statement, given without data.
- p. 1 [image]: "ADRs are typically small text files, each describing a single design decision and rationale. ADR templates commonly include three parts: context, decision, and consequences." – the template our `0000-template.md` builds on (plus Status, Date, Deciders and Options considered).
- p. 2 [image]: "What is new is treating decisions as artifacts that the team writes down." – the author's definition of what ADRs add.
- p. 3 [image]: "Each decision record was added to an immutable decision log that, over time, built a history of a system’s design." – description of Nygard's practice (reference 8, a 2011 blog post); append-only log.
- p. 3 [image]: "Anyone on the team could assume the architect’s role by writing an ADR." – the low-barrier argument. The three reasons he gives: "First, no special tools are required to write an ADR. ADRs are stored as plain text documents, written in markdown." Second, ADRs live in the same repository as the code: "Storing ADRs close to the code makes it easier for developers to discover them and increases the likelihood that developers will read and be guided by past design decisions." Third, no special notation or knowledge is needed.
- p. 3: "Developers can write their first ADR after only brief training." – the author's claim, given as fact, without a source.
- p. 3 [image]: "Documenting even only a single decision provides a strong return on investment." – cost argument: each ADR is paid for when written.
- p. 4 [image]: "ADRs are quickly becoming a standard practice across the software industry." – stated without a source.
- p. 4 [image]: "Unstructured prose is notoriously difficult to analyze." Same paragraph: "ADRs strongly emphasize technical stakeholders’ perspectives, especially developers, at the sacrifice of nontechnical stakeholders." And: "While not requiring particular notations and tooling makes ADRs easy to use, it also makes ADRs difficult to use well, especially by novices." – the author's own list of weaknesses.
- p. 4 [image]: "In my experience, ADRs create a gateway to increasingly sophisticated architecture design practice." – flagged by the author as experience. Also p. 4: "Knowledge management is increasingly a problem with which software development teams must contend."

## Relevance to us

Stream S4 (ADRs as practice); our ADR rule in `AGENTS.md`, `docs/decisions/0000-template.md` and the README of `docs/decisions/`.

- **Supports our practice (author's view, not evidence):** short ADRs written in markdown, in the code repository, one decision each, with context, decision and consequences, and kept as an append-only log (p. 1, p. 3), which is how `docs/decisions/` is organised (superseded ADRs are kept). Our "Options considered" section is an extra over the three parts the author lists; he does not discuss it.
- **Supports "ADRs read by AI agents through AGENTS.md" only by analogy (inferred):** the paper says that placing ADRs "close to the code" makes developers more likely to read and follow them (p. 3). `AGENTS.md` links the ADRs from the stack and boundary rules, so an agent is pointed at them in the same way. The paper is about human developers and never mentions agents.
- **Challenges (inferred):** "Unstructured prose is notoriously difficult to analyze" (p. 4) is a weakness for any reader that is a program, such as an AI agent. A fixed template (our section headings) reduces it but does not remove it; the paper offers no solution and no data.
- **Tension with the adoption studies (inferred):** "quickly becoming a standard practice across the software industry" (p. 4) comes without a source, while the mining studies we read find inconsistent use on GitHub: per our note `buchgeher2023using` more than half of the repositories with ADRs have only 1 to 5 of them, and de Santana et al. (`desantana2026architecture`, abstract) report about 63% of ADRs opened directly as "accepted". The scopes differ (industry versus open-source repositories), so this is not a contradiction, but the column's claim should not be cited as an adoption fact.
- **Weakness list as a checklist for our report (inferred):** technical-stakeholder bias and difficulty for novices (p. 4) apply to our setting (a student team plus agents, graded by a lecturer); the ADRs should state context in terms a non-expert reader can follow.
- **Citation use:** de Santana et al. cite this column (their reference [8]) for "ADR adoption depends on collaboration and the context in which ADRs are introduced" (p. 2 of that paper). The column does not contain a study of adoption; it is a background source.

## Limitations

Stated by the author:

- "Just like any partner, ADRs are not perfect." The weaknesses he names are the ones quoted above (p. 4): analysis of prose, emphasis on technical stakeholders, difficulty to use well. There is no limitations section for the article itself.

Inferred (ours), as input for [gaps.md](../gaps.md):

- Inferred: the article is a one-author narrative. Its references (1 to 10) are architecture papers, a 2011 blog post and a conference talk; none is a study of how agile teams reacted to architecture documentation, so statements such as "Agile teams were unimpressed" (p. 3) rest on the author's judgement.
- Inferred: claims about training time ("brief training") and return on investment have no numbers or sources.
- Inferred: the history is selective by design (the people and papers named are those that support the story), and the "gifts" metaphor is rhetorical.
- **G7: confirmed, not weakened.** Written in 2022, the text we read contains no mention of AI, LLMs or agents, and it never considers authors or readers that are not human. Its "anyone can write an ADR" argument (p. 3) is the very point that G7 puts under test when an agent can write ADRs at no effort: it is unknown whether the "return on investment" and the learning effects still hold (inferred).
