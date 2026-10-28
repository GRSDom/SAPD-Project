# dhar2024can

> **DRAFT: not verified.** Delete this line once a team member has checked every quote and claim against the paper (remove it only if the note was written by hand from the full text).

- **Reference:** Rudra Dhar, Karthik Vaidhyanathan, Vasudeva Varma, "Can LLMs Generate Architectural Design Decisions? - An Exploratory Empirical Study", 2024 IEEE 21st International Conference on Software Architecture (ICSA), pp. 79-89, 2024 (Zotero item `BDXAV22Y`)
- **DOI / URL:** 10.1109/ICSA59870.2024.00016 / https://ieeexplore.ieee.org/document/10592785/ (text read: https://arxiv.org/abs/2403.01709)
- **Stream:** S4
- **Peer-reviewed:** unknown (Zotero metadata and DOI say ICSA 2024 proceedings, but the Zotero itemType is "journalArticle" and the text we read is the arXiv preprint, which states no review process)
- **Read by:** Claude (AI draft), full text, 2026-10-27
- **Verified by:**

**Source problem.** The Zotero item `BDXAV22Y` has no PDF attached (only a "Semantic Reader Link" and an automatic TLDR note), so `zotero-cli read` and `get fulltext` fail. The full text was read from the arXiv preprint `arXiv:2403.01709v1` (11 pages, first line of the PDF: "arXiv:2403.01709v1 [cs.SE] 4 Mar 2024"), downloaded to a temporary folder outside the repository. That arXiv ID is the one the authors' own ICSA-C paper gives for this study ([dhar2024leveraging](dhar2024leveraging.md), reference [4], p. 4). We did not compare the preprint with the published ICSA version, so numbers and wording could differ there: **check against the IEEE PDF before citing**. The abstract in Zotero (from the IEEE record) matches the abstract of the preprint as far as we compared them by eye.

Page numbers below are PDF pages of the arXiv preprint (1-11), not the ICSA page numbers 79-89. Quotes were confirmed by searching the extracted text of each page (not with `zotero-cli --find`, which needs the Zotero attachment) and, for the tables and Figure 9, by viewing page 8 as an image. The extraction splits two-column pages in places, so a quote that crosses a column or page break is marked "p. N-M".

## Claim

An exploratory study of whether large language models can write the **Decision** section of an Architecture Decision Record when they are given only its **Context** section. The authors collect 95 ADRs from five public repositories, extract Context and Decision, and run 18 models (GPT-2, GPT-3, GPT-3.5, GPT-4, T5, T0, Flan-T5) in three settings: 0-shot, few-shot (two example ADRs in the prompt) and fine-tuning. The generated Decision is scored against the Decision that is in the repository, mainly with BERTScore F1. They conclude that the best models (GPT-4 0-shot, GPT-3.5 text-davinci-003 few-shot, fine-tuned Flan-T5-base) produce relevant Decisions in the right ADR format, but "not autonomously" and below human level, so LLMs should assist architects rather than replace them.

## Key passages

- p. 1: "While the prospect of generating entire ADRs from a codebase remains a task for future endeavours, the focus of this work is on utilizing LLMs to generate Design Decisions from decisions Contexts as these are recognized as the core components of an ADR" – exactly what is generated from what: Decision from Context only. Not the whole ADR, not from code, and no Options or Consequences are input or output.
- p. 1: "their adoption has been slow to non-existent as described by Georg et al. [5]" – their motivation. Reference [5] is Buchgeher et al., IEEE Access 2023 (p. 11 of the preprint), which we have as [buchgeher2023using](buchgeher2023using.md); our note on it reports growing adoption (yearly growth rates of 28% to 88%) with most repositories holding few ADRs, so "non-existent" is the authors' own, stronger wording.
- p. 3: "to the best of our knowledge no works generating Design Decisions using LLMs exists" – claim of novelty (the authors' claim, not checked by us).
- p. 3: "RQ1 Can LLMs be successfully employed to generate architectural design decisions from a given context in a zero-shot setting?" – RQ2 asks about few-shot, RQ3 about fine-tuning, so the study design is one task under three prompting regimes.
- p. 3: "We performed an web-search with keywords Architecture Decision Record and went through the top 20 results." and p. 4: "We gathered a total of 95 ADRs from these sources" – the dataset: five repositories (17 from the arachne-framework repository, which the text spells "archane-framework", 17 from winery, 32 from joelparkerhenderson, 14 from cardano and 15 from island, p. 4), chosen because they "adhered mostly to a standard format" (p. 3).
- p. 4: "This extraction process involved a combination of regular expressions and manual intervention." – even with ADRs in a mostly standard Markdown format, pulling out Context and Decision was not fully automatic.
- p. 5: "These gold samples were selected by one of the authors who played the role of an expert Software Architect." – the two few-shot examples; the only "architect" in the study is an author.
- p. 5: "This is an Architectural Decision Record for a software. Give a ## Decision corresponding to the ## Context provided by the User" – the 0-shot prompt for the chat models (Fig. 4). The other prompts are the headings "## Context:" and "## Decision:" (Figs. 3, 5): the prompts rely on those Markdown headings.
- p. 6: "In addition to computing evaluation metrics, we manually reviewed a subset of the generated samples, focusing on both content and formatting of the generated Decisions." – the only human judgement in the study. The size of the subset and who reviewed are not stated in the text we read.
- p. 6: "BERTScore captures semantic similarity between texts has been shown to correlate well with human judgment in evaluating text generation outputs [26]. Hence we use it as the primary metric in this study." – the metric is a similarity to the reference text, justified by a citation, not by a check in this study. The other metrics are ROUGE-1, BLEU and METEOR (p. 6).
- p. 6: "GPT-4 scores 0.849 as BERTScore (F1) stands out to be the best model with best performance in all metrics other than Blue score and BERTScore (precision)" – headline 0-shot number. Table II (p. 7) gives GPT-4 ROUGE-1 0.259, BLEU 0.028, METEOR 0.219, BERTScore F1 0.849 on 95 samples; GPT-3.5-turbo 0.841 on 92; T0-3b 0.839 on 91; GPT-2 0.772 on 78.
- p. 7: "Specifically, it achieves a BERTScore (F1) of 0.849, which matches the performance of GPT-4 in the 0-shot setting." – few-shot headline: text-davinci-003. Table III (p. 7): GPT-4 few-shot is 0.843, lower than its 0-shot 0.849.
- p. 8: "Flan-T5 emerges as the leading fine-tuned model across all metrics, achieving an impressive score of 0.841 for BERTScore (F1)." – fine-tuning headline (Flan-T5-base; Table IV, p. 8, shows train 71 and test 18 for it, and ROUGE-1 0.231).
- p. 8: "Yes, LLMs can be used to generate Design Decisions in zero-shot setting, but not entirely autonomously. Even the best performing models fails to generate the required Decision comprehensively, necessitating human involvement." – the authors' answer to RQ1 and their main statement on human review.
- p. 8: "GPT-4 correctly adheres to ADR format but falls short in generating the required Decision comprehensively." – format is good, content is incomplete.
- p. 8-9: "we recommend that if security is not a concern, LLMs like GPT-3.5 and GPT-4 can be successfully employed to generate Design Decisions, but not autonomously. Rather it" (end of p. 8) "should be used to assist Architects in documenting and making Design Decisions." (start of p. 9) – the recommendation, with a privacy caveat because these models are cloud services (p. 8).
- p. 9: "The impact of the few-shot approach compared to the 0-shot approach is inconclusive." – the authors say few-shot improves the GPT-2 models, has an "insignificant" effect on GPT-3, GPT-3.5 and GPT-4, and lowers performance for the T5 series (except T5-3B).
- p. 9: "While LLMs can generate Design Decisions using a 0-shot approach, the quality does not reach human-level." – "human-level" appears as a claim in the main findings, but see Limitations for what it is measured against.
- p. 10: "we used the same data for validation and testing for the fine-tuning experiments as explained in Section IV due to the low amount of data available" – authors' own validity caveat on RQ3.
- p. 10: "In most of the experiments we found LLMs are not able to comprehensively capture the Design Decisions as per human level." – with a hypothesis: "This may improve it the LLM had access to more world data or knowledge such as other ADRs. Retrieval Augmented Generation might help here." (same page).
- p. 10: "in vivo experiments with architects in live projects will assess the effectiveness of auto-generating ADRs for widespread adoption" – future work: the study with real architects in real projects has not been done.

## Relevance to us

Stream S4, and our ADR practice in `docs/decisions/` with AI agents that read ADRs through `AGENTS.md` and draft ADRs and code that humans review (gap G7 in [gaps.md](../gaps.md)).

What supports our workflow:

- **Human review is needed.** The authors' own conclusion is that LLMs should assist the architect and not work on their own ("not autonomously", p. 8-9; "necessitating human involvement", p. 8). This backs a rule that an agent-drafted ADR is a draft until a person accepts it. Inferred: `AGENTS.md` today only requires a branch and a PR; it has no explicit rule on who accepts an agent-drafted ADR, and this paper is an argument to add one.
- **Format is easy, substance is hard.** The models reproduce the ADR format well (p. 8) but miss content (p. 8). Inferred: for us a well-formed agent-drafted ADR is not evidence that its reasoning is right; reviewers should check the Options and Decision against the code and the brief, not the layout.
- **Structure helps machines.** The prompts use the headings "## Context:" and "## Decision:" (p. 5), and the extraction of those sections needed regular expressions plus manual work even in repositories that "adhered mostly to a standard format" (p. 3) and needed manual work for extraction (p. 4). Inferred: our fixed headings in `0000-template.md` (Context, Options considered, Decision, Consequences) make our ADRs usable the same way, and a drift in headings costs manual work.
- **More context helps.** "We've also noticed that larger and more descriptive contexts lead to better and more comprehensive decisions" (p. 6, authors' observation, not measured separately) and the authors expect other ADRs as extra context to help (p. 10). Inferred: our Context sections cite the brief, SOTA notes and earlier ADRs, so an agent reading them through `AGENTS.md` starts from richer input than the sample in Fig. 2 ("use Python", p. 4).

What the paper does not cover or challenges:

- **Different task.** Their model writes a Decision from the Context. In our template the Decision follows an explicit "Options considered" section, and in our practice agents also write the Context, Options and Consequences. The paper does not test whether giving options and consequences makes the generated Decision better or worse, and it does not test an agent drafting a whole ADR (the authors call that future work, p. 1).
- **Plausible but unfounded text.** The sample outputs in Fig. 10 (p. 9) add reasons that the Context does not contain (for example library names and claims about performance and scalability). The paper does not discuss this as a risk. Inferred: for ADRs that cite evidence (our ADR 0005 cites [kleppmann2019local](kleppmann2019local.md) and [kohler2025consistent](kohler2025consistent.md)), a fluent invented justification is a real review risk. This is the same reason `docs/sota/README.md` forbids references written from a model's memory.
- **Old models, tiny data.** The models are those of early 2024 (GPT-4, GPT-3.5, T5 family), the data are 95 ADRs from five public repositories (p. 4). Inferred: the numbers (0.849, 0.841) do not transfer to the agents we use now, and ADRs are cut to fit each model's context length (p. 5), so long ADRs such as ours were excluded by design in this study.

## Limitations

Stated by the authors (Section VII, p. 10):

- Metrics for text generation are "a challenging and unresolved problem" and different ADR writing styles can lower scores even for a correct Decision (p. 10).
- Little data: 95 ADRs from five repositories, fine-tuning on 80% and testing on 20%, with the same data used for validation and testing (p. 10). Fine-tuning was capped at models under 400 million parameters because of hardware (p. 9).
- The collected ADRs "may not be representative of ADRs in a broader context" (p. 10, external validity), and not all LLMs could be included (p. 10).
- Cloud models raise "privacy, intellectual security, or legal implications" (p. 8).

Inferred (ours), with a focus on what "human-level" means here:

- Inferred: **there is no human baseline and no human rating.** "Human-level" is never measured. The reference for every score is the Decision text that is in the repository ("Actual Decision", Fig. 10, p. 9), compared by BLEU, ROUGE-1, METEOR and BERTScore (p. 6), which measure similarity of wording and meaning, not whether the decision is correct or good. "Falls short of human-level" rests on the authors' manual look at "a subset" of samples (p. 6), with no stated size, no criteria and no second reviewer in the text we read. Nobody other than the authors judged the outputs.
- Inferred: **models were not compared on the same samples.** The "support" column in Tables II and III changes from model to model (0-shot: 78 to 95 samples; few-shot GPT-2: 13), because ADRs longer than a model's context length were dropped (p. 5). Scores of different models are therefore on different subsets. Table IV tests 16 to 19 samples.
- Inferred: no repeated runs, no confidence intervals and no settings such as temperature are given in the text we read, so differences of 0.00x in BERTScore (0.849 vs 0.843 vs 0.841) are not shown to be meaningful. BERTScore values for all 0-shot models lie between 0.77 and 0.85 (Table II), a narrow range.
- Inferred: the five repositories are public on the web, so the models may have seen them in training; the paper does not discuss this.
- Inferred: the sample Context is one paragraph of a trivial choice ("use Python", Fig. 2). Real ADRs with options, constraints and consequences are not what the Decision was predicted from.
- Inferred: the study fixes a model and measures its output; it has no people in the loop, so it says nothing about how an architect edits, accepts or rejects a generated Decision, how long that takes, or what errors slip through review.
- Inferred, for [gaps.md](../gaps.md) **G7: this paper confirms the gap, it does not weaken it.** It studies a model alone against a reference text; it names "in vivo experiments with architects in live projects" (p. 10) as future work and does not study teams that mix people and AI agents writing and reviewing ADRs. It does give one useful anchor for G7: evidence that generated Decisions need human involvement (p. 8) and a note of what the human is expected to do (assist and decide). Wording for gaps.md: "ADR generation by LLMs has been evaluated against reference text on 95 public ADRs, without human raters and without a team in the loop".
