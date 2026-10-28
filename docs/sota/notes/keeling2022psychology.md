# keeling2022psychology

> **DRAFT: not verified.** Delete this line once a team member has checked every quote and claim against the paper (remove it only if the note was written by hand from the full text).

- **Reference:** Michael Keeling, "The Psychology of Architecture Decision Records", IEEE Software, vol. 39, no. 6, pp. 114-117, November/December 2022 (Zotero item `5R9D3CQT`)
- **DOI / URL:** 10.1109/MS.2022.3198195 / https://ieeexplore.ieee.org/document/9928205/
- **Stream:** S4
- **Peer-reviewed:** unknown. It is a four-page column in the "The Pragmatic Designer" department of IEEE Software (the first page names an editor, George Fairbanks); the text describes no review process. **It is an opinion and experience piece, not an empirical study:** it has no data, no method and no sample.
- **Read by:** Claude (AI draft), full text, 2026-10-27
- **Verified by:**

Page numbers below are PDF pages (1-4); the printed page number is the PDF page plus 113 (PDF p. 1 is printed p. 114). All four pages were also read as images. The two-column text layer interleaves the columns, so `zotero-cli read 5R9D3CQT --find` matched most quotes but not those marked [image], which were checked on the page image instead.

## Claim

The author argues that Architecture Decision Records (ADRs) are more than lean documentation: writing them changes four behaviours of developers (they value design more, more people take part in design, teams follow through on decisions, engagement in design is reinforced), which changes developers' self-image towards "architect" and so the team culture. The support is the author's own experience ("hundreds of ADRs across multiple teams") and one appeal to a popular psychology book (the consistency principle). It reports no measurement.

## Key passages

- p. 1 [image]: "Writing ADRs facilitates meaningful cultural change by transforming developers into architectural thinkers who strongly value design." – the thesis. Same page [image]: "ADRs accomplish this cultural shift by subtly influencing developers to change four key behaviors."
- p. 1 [image]: "I’ve written and reviewed hundreds of ADRs across multiple teams, organizations, industries, and software systems." – the whole evidence base: one practitioner's experience.
- p. 1: "ADRs are added to an append-only decision log." and "When a new decision replaces an old one, both ADRs are kept, and links are created between them." – the append-only / superseded convention, as in our ADR README.
- p. 1: "Many teams choose to review ADRs by following the same process they use to review code." – review of ADRs like code, as in our pull request workflow.
- p. 2 (box "An Example ADR"): "All ADR templates include the same essential parts: context, decision, and consequences." And: "Different ADR templates emphasize different design details, such as rationale, team reflection, alternatives considered, or even the team’s mood at the time of the decision." – context, decision and consequences are called essential; alternatives are named as an optional emphasis, not as a required part. The example ADR also carries a Status ("Superseded") with a link to the replacing ADR.
- p. 3 [image]: "Even a poorly written ADR can improve the team’s communication about a design decision." – the low-barrier argument.
- p. 3: "Once an ADR is published, developers on the team are empowered to hold one another accountable to that decision so the code remains consistent with the design promised in the ADR." – ADR as a commitment device. Same page [image]: "Merging an ADR into the version control repository as an accepted decision is akin to making a public commitment to abide by the decision." The author attributes the effect to what "is known as the consistency principle" (p. 3, reference 3, a Cialdini book).
- p. 3: "They write new ADRs to reflect what’s actually in the code, as a first step toward improving the architecture." – writing an ADR after the code exists is described as a normal practice.
- p. 3: "I have even seen teammates direct new hires to the decision log as a part of their onboarding" – decision log as onboarding material.
- p. 3: "ADRs, like promises, increase the likelihood that a team will follow through on a design decision." – the author's pull quote for the third behaviour.
- p. 4 [image]: "On a small team, it may take as little as 3–6 months for ADRs to become a standard practice." – an experience figure with no data behind it.
- p. 4 [image]: "It isn’t the documents themselves that are responsible for this cultural shift but the act of creating them over time." Closing, p. 4: "The true object of ADRs isn’t to document design decisions but to help software development teams be in that wonderful state that makes good design inevitable."

## Relevance to us

Stream S4 (ADRs as practice), the ADR rule in `AGENTS.md` and `docs/decisions/0000-template.md`.

- **Supports (the author's view, not evidence):** one ADR per significant decision, stored with the code, reviewed like code, and never deleted when superseded (p. 1) match our `docs/decisions/` and the README rule that superseded ADRs are kept. Our template (Status, Date, Deciders, Context, Options considered, Decision, Consequences) contains the three parts the author calls essential (p. 2); our "Options considered" section matches the "alternatives considered" variant he names (p. 2). The paper gives no reason why alternatives should be a required section; our reason is the course grading.
- **Supports (inferred):** "decision log as onboarding" (p. 3) is close to what `AGENTS.md` does for an agent that starts a session: it points to the ADRs for the stack and the architecture boundary. The paper is about human new hires and says nothing about agents.
- **Challenges (inferred):** all four behaviours in the paper rely on people writing, discussing and being held to ADRs (self-image, public commitment, "a learning opportunity" for the author, p. 3). If an AI agent drafts an ADR and a teammate only approves it, these mechanisms may not operate in the same way; the paper does not discuss this case and no evidence is offered. For a course project, where the team's own learning matters, this is a risk worth naming in the report.
- **Challenges (inferred, mild):** the author presents writing an ADR after the code as acceptable (p. 3), while de Santana et al. (`desantana2026architecture`, p. 9) recommend "documenting decisions as they are made rather than after the fact". The two do not measure the same thing; we should record decisions before or with the code.
- Do not cite it as evidence that ADRs improve teams. At most it is a documented practitioner position on why ADRs might work.

## Limitations

Stated by the author:

- There is no limitations section and no statement of method or sample. The author reports what he has "seen" (p. 3, "I have seen teammates point out architecture violations in the code during peer reviews") and writes that the cultural shift comes from "the act of creating them over time" (p. 4).

Inferred (ours), as input for [gaps.md](../gaps.md):

- Inferred: single-author experience with no comparison group, no counter-examples and no costs of ADRs; every effect named is positive. The "3-6 months" figure (p. 4) has no data. The psychology claims rest on a popular book (reference 3); we did not open it, and no psychological study is cited.
- Inferred: the claimed behaviour change (self-identity, engagement) is not what the quantitative study of de Santana et al. measures (productivity, quality metrics, core versus peripheral authors), so the two papers do not test each other.
- **G7: confirmed, not weakened.** The article is from 2022 and the text we read never mentions AI, LLMs or agents. It says nothing about teams that mix people and AI agents, and its psychological argument is about people only. It does, however, give G7 a concrete research question (inferred): do the claimed effects (engagement, follow-through) survive when an agent writes or reads the ADR?
