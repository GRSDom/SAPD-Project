# buchgeher2023using

> **DRAFT written by an AI on 2026-10-20: not verified.** Verify every quote and claim against the PDF, then delete this line.

- **Reference:** Georg Buchgeher, Stefan Schöberl, Verena Geist, Bernhard Dorninger, Philipp Haindl, Rainer Weinreich, "Using Architecture Decision Records in Open Source Projects—An MSR Study on GitHub", IEEE Access, vol. 11, pp. 63725-63740, 2023 (Zotero item DF4I3E66)
- **DOI / URL:** 10.1109/ACCESS.2023.3287654 / https://ieeexplore.ieee.org/document/10155430/
- **Stream:** S4
- **Peer-reviewed:** yes (journal article in IEEE Access; p. 1 names an associate editor who approved the manuscript for publication)
- **Read by:** Claude (AI draft), full text, 2026-10-20
- **Verified by:**

Page numbers below are PDF pages (1-16); the journal page is the PDF page plus 63724 (PDF p. 2 is journal p. 63726).

## Claim

The authors run a mining-software-repositories (MSR) study over all public GitHub repositories to measure how much Architecture Decision Records (ADRs) are really used. They find 921 repositories with ADRs, a very small share of GitHub but growing every year. Many of them hold only a handful of ADRs, which the authors read as "tried, not adopted". Where ADRs are used systematically, several people write them over months or years, and the Nygard template (Status, Context, Decision, Consequences) dominates.

## Key passages

- p. 2: "3) We provide a dataset, i.e., a collection of 921 GitHub repositories actually using ADRs" – the sample size. The same page claims "this is the largest empirical study w.r.t. to the number of analyzed repositories" (the authors' own claim, not checked by us).
- p. 6: "In total, we collected 26.372.973 GitHub users with public repositories." – start of the selection funnel (the paper's own number format). Per pp. 6-7 the funnel went from users to 282.789 users with a Markdown file containing "decision", to 7331 users after filename patterns (arch, adr, design, decision), to 1058 users after manual screening, then to 921 repositories after manual checks and removal of clones (p. 7: "we identified a total number of 921 GitHub repositories"). Selection was semi-automated: automated GitHub API search plus manual screening, with the exclusion criteria in Table 2 (p. 6). Table 2 and the funnel numbers were not individually confirmed with a text search.
- p. 11: "Since 2017, we can observe an increasing adoption with yearly growth rates between 28% and 88%." – adoption figure (repositories starting ADRs). Same page: "In more than 50% of all analyzed repositories, the number of added ADRs was just between 1 and 5 decisions" and "only 47 repositories (5%) contain more than 20 ADRs". The authors read the low counts as ADRs "tried out, but not adopted" (p. 11), which is an interpretation.
- p. 12: "in only 16% ( 33 of 198) of the repositories ADRs were defined by a single user, whereas in 84% of the repositories (165 of 198) multiple users made contributions to ADRs" – this is for repositories with at least 10 ADRs. For all 921 repositories, about 50% have a single contributor (p. 11-12; p. 8 gives 453 single-author repositories).
- p. 12: "Of the 6362 ADR files, about 50% of these ADRs have only been committed once and never modified again." – how ADRs are updated. The authors note that ADRs "are intended to be collected following an append- only approach, where new decisions are added and obsolete decisions are marked with a superseeded status but kept for documentation purposes" (same page; the line-break hyphen in "append- only" and the spelling "superseeded" are as extracted from the PDF).
- p. 10 and p. 12: "The template proposed by Michael Nygard is by far the most used template (723 repositories), followed by the MADR template (129 repositories)." (p. 10); "It is being used in about 75% of all repositories." (p. 12). The authors suggest one reason may be that this template is "used as default template by the ADR Tools" (p. 12). The Nygard sections are "Status, Context, Decision and Consequences" (p. 3). Also p. 10: 61 repositories use templates matching no known one and the other listed templates were used by 8 repositories in total.

## Relevance to us

Stream S4 (ADRs as practice) and our ADR practice in `docs/decisions/` (ADRs 0001-0004, `0000-template.md`, the rule in AGENTS.md that every significant architectural choice gets an ADR with context, alternatives and consequences).

- **Template choice.** Our `0000-template.md` has Status, Date, Deciders, Context, Options considered, Decision, Consequences. By our reading it is the Nygard core (Status, Context, Decision, Consequences, p. 3) plus an explicit options section, which the course grades. The paper supports using a lightweight Nygard-style template (inferred from the finding that Nygard dominates and that "complex ADR templates with many sections ... play no role", p. 12); it gives no evidence on whether an added options section helps.
- **Superseded, not deleted.** `docs/decisions/README.md` says superseded decisions are kept, and our template has "superseded by NNNN". This matches the append-only convention the authors describe (p. 12). The finding that about half of the ADR files are never changed after the first commit can back a rule "write a new ADR instead of editing an accepted one".
- **Team practice.** Both teammates and AI agents write ADRs. The paper reports that in repositories with at least 10 ADRs, 84% have several contributors (p. 12), so shared authorship is normal. It says nothing about AI-authored ADRs; its only AI remark is a call for research on "how humans (software architects) and AI-based systems can collaborate during architecture design processes" (p. 14). This is a gap for [gaps.md](../gaps.md): who reviews an ADR drafted by an agent.
- **Adoption signal for the final report.** Most repositories have 1 to 5 ADRs and only 47 have more than 20 (p. 11). Four ADRs in the first days is normal. If we keep adding one per significant choice, we would fall in the group the authors treat as systematic use (more than 20 ADRs, over 6 months, 2 or more authors: 42 repositories, p. 13), but only over the course timescale.
- No direct link to the offline-first or geofencing decisions themselves; the paper is about the documentation practice.

## Limitations

Stated by the authors:

- Findings "apply to open source projects only"; external validity for closed-source projects is not claimed (p. 14).
- The authors could not account for repositories that "manage ADRs outside of GitHub (e.g., in a Wiki)" (p. 14). They also state that the GitHub search API could not find ADR files that were later deleted, and that not all committers are registered users, so contributor counts may be too low (p. 14).
- Statements about the number of decisions in a typical project need qualitative analysis (owners or in-depth reading), which is out of scope; the reasons for dropping ADRs after a trial are left to future research (p. 11, p. 13).
- Counting ADR commits does not show what was modified; a more detailed analysis of modifications is future work (p. 12). Which template sections are actually used is also left to future work (p. 12).
- Many repositories with edits on a single day may have recorded ADRs elsewhere and committed them at once (p. 12).
- The search covered "all public repositories that were available at the end of 2020" (p. 14); 2021 data is incomplete (p. 7), so the newest trend is not covered.

Inferred (ours):

- Inferred: the study measures presence of ADR files, not their quality or their effect on the project; it gives no evidence that ADRs improve outcomes.
- Inferred: "tried but not adopted" for repositories with 1 to 5 ADRs is an assumption the authors flag themselves; one repository can also be part of a larger multi-repository project (p. 11), so repository counts do not map to project counts.
- Inferred: totals differ across sections. The conclusion says "921 repositories out of 1267 repositories in total, in which over 5000 ADRs" (p. 15) while p. 12 counts 6362 ADR files; the 1267 figure is not explained in the text we read. The team should check these against the PDF before citing a single total.
- Inferred: the 75% Nygard share may partly reflect the ADR Tools default (the authors say this on p. 12), so it is weak evidence that Nygard's structure is the best one.
- Inferred: Table 1 (the list of proposed templates, pp. 2 and 4) was flagged as garbled in the extracted text and was not read; the template names come from the Figure 10 caption (p. 11).
