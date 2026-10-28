# larsen2026radai

> **DRAFT: not verified.** Delete this line once a team member has checked every quote and claim against the paper (remove it only if the note was written by hand from the full text).

- **Reference:** Oliver Aleksander Larsen, Mahyar T. Moghaddam, "RAD-AI: Rethinking Architecture Documentation for AI-Augmented Ecosystems", 2026 IEEE 23rd International Conference on Software Architecture Companion (ICSA-C), June 2026, pp. 229-236 (Zotero item `SLPRZK9K`)
- **DOI / URL:** 10.1109/ICSA-C68850.2026.00054 / https://ieeexplore.ieee.org/document/11641201/
- **Stream:** S4
- **Peer-reviewed:** unknown (Zotero itemType is conference paper, in the ICSA-C companion proceedings; the text does not describe a review process)
- **Read by:** Claude (AI draft), full text, 2026-10-27
- **Verified by:**

Page numbers below are PDF pages (1-8); the printed page number is the PDF page plus 228 (PDF p. 3 is printed p. 231, checked on the page image). Every quote was confirmed with `zotero-cli read SLPRZK9K --find`. Table I and Table II (p. 3) were read as an image; Table VI (p. 6) comes from the text layer. The paper's name for the framework is RAD-AI; the title in the Zotero record is "RAD-AI: Rethinking Architecture Documentation for AI-Augmented Ecosystems".

## Claim

The topic is documenting systems that contain machine-learning components, not using AI to write documentation. The authors argue that arc42 and C4 assume deterministic software and cannot express probabilistic behaviour, data-dependent evolution or the dual ML/software lifecycle, and that this matters because the EU AI Act (Annex IV) requires technical documentation. They propose RAD-AI: eight AI-specific arc42 extensions (seven extend existing sections, one is a new section), three C4 diagram extensions, and a mapping to Annex IV. One of the eight arc42 extensions (E5) is an "AI-ADR": an ADR template with seven extra fields. They evaluate RAD-AI analytically (a scoring by six practitioners, a comparison on two production platforms, one synthetic case study) and report higher Annex IV "addressability" (about 36% to 93%). The authors call the evidence preliminary.

## Key passages

- p. 1 (abstract): "AI-augmented ecosystems (interconnected systems where multiple AI components interact through shared data and infrastructure)" – the object of study; the framework is for such systems.
- p. 1: "How can established software architecture documentation frameworks be systematically extended to address the unique concerns of AI-augmented ecosystems while maintaining backward compatibility and satisfying emerging regulatory requirements" – the research question. The method is design science: "Following Design Science Research [34], we develop RAD-AI through a structured gap analysis and evaluate it using three complementary analytical methods." (p. 1).
- p. 2: "RAD-AI extends sections 3, 5, 6, 8, 9, 10, and 11; the remaining sections are unchanged." and "G4 No AI-specific Architecture Decision Record templates." – the ADR gap the paper claims to close. Same page: the related-work check ends with "none addresses architecture documentation frameworks specifically" (about work that maps AI Act requirements to software artifacts).
- p. 3: "E5: AI Decision Records (AI-ADR) extends Architecture Decisions (§9) with an enhanced Markdown Any Decision Records (MADR) [36] template adding seven AI-specific fields." Table II (p. 3, image) shows one example: standard fields Title, Status, Context, Decision, Consequences, plus Model alternatives, Dataset, Fairness/bias, Model lifetime, Retraining trigger, Explainability, Regulatory. The example (gradient-boosted trees chosen for explainability in a public-service route optimisation service) is from the synthetic case study.
- p. 3: "all existing documentation remains valid" – the backward-compatibility principle; with "minimal disruption" and "traceability" (each extension maps to a gap G1 to G5).
- p. 3, Table I: the paper's own row reads "Small practitioner study (n = 6)" as its limitation; the row for Bucaioni et al. [41] reads "AI for architecture, not architecture for AI" and the row for Sovrano et al. [22] reads "Automates generation; no fwk. extensions" (an AI tool that drafts Annex IV documentation).
- p. 4: "We recruited six software-architecture practitioners (domain experts) to independently score each configuration" on ten Annex IV categories with a three-point scale ("Addressability uses a three-point scale": 0 not addressable, 1 partial, 2 fully). The scores: "Standard arc42 averaged 7.3/20", "RAD-AI-extended arc42 averaged 18.5/20" (p. 4); "C4 averaged 14.6/20" for RAD-AI-extended C4 (p. 5); standard C4 5.2/20 (p. 4). Table VI (p. 6) gives 36%, 26%, 93% and 73%.
- p. 4: "Addressability reflects whether a framework provides structured documentation support for a requirement, not whether the resulting documentation would be legally sufficient without additional artifacts." – what the score does not mean.
- p. 5: "Inter-rater reliability (Fleiss’ κ≈0.68) indicates substantial agreement among the six raters." And: "This is, to our knowledge, the first systematic addressability assessment of architecture documentation frameworks against EU AI Act requirements." (the authors' own priority claim).
- p. 4: "the sole partial category is training methodologies, where supplementary artifacts beyond architecture documentation are required" – the only Annex IV category where RAD-AI arc42 scores below full; Table V (p. 5) maps that category to "E5 (AI-ADR) + supplementary".
- p. 5: "We select two well-documented production AI platforms from different domains and attempt to document each using standard arc42/C4" (Uber Michelangelo, Netflix Metaflow/Maestro). Result, p. 6: "the identical gap pattern under standard frameworks (0 fully captured, 2 partially) and the identical improvement under RAD-AI (8 fully, 2 partially)".
- p. 6: "we apply it to a smart urban mobility scenario integrating four AI components across multiple transit operators" – the third evaluation is a constructed scenario.
- p. 7: "we are designing a controlled study with 10–15 software architects documenting real AI systems, measuring completeness, time-to-document, and perceived usefulness" – planned, not done. Same page: "larger empirical studies remain necessary" and "extending them to LLM and foundation model concerns (prompt versioning, RAG pipelines, guardrails) is a priority for future work".

## Relevance to us

Stream S4 (documentation of architecture decisions). Low direct relevance.

- **Does not apply to our system (inferred):** our stack as described in `AGENTS.md` (React/Vite PWA, NestJS, `game-core`, PostgreSQL/PostGIS) has no machine-learning component, so the AI-ADR fields (model alternatives, dataset, retraining trigger, fairness) and the EU AI Act mapping have no counterpart in our ADRs. We use AI agents to build the system, not inside it, and the paper treats only the second case.
- **Does not address our workflow (G7):** the paper has no notion of an AI agent that writes or reads ADRs. Its Table I even names the other direction as a different topic ("AI for architecture, not architecture for AI", p. 3). Our practice (ADRs consumed by agents through `AGENTS.md`) is outside its scope.
- **Weak support for template design (inferred):** the "extend, do not replace" principle ("all existing documentation remains valid", p. 3) resembles our choice to keep a Nygard-like core (Context, Decision, Consequences) and add one section (Options considered) in `docs/decisions/0000-template.md`. The paper offers no evidence that such extensions help writers or readers; only the future study (p. 7) would test that.
- **A caution on field-heavy templates (inferred):** seven extra fields on top of five (Table II) is the opposite of the lightweight format that Buchgeher et al. found dominant (see `buchgeher2023using`). The paper does not discuss the cost of filling the fields.
- Table II lists "Model alternatives" as an AI-specific field, i.e. the paper's baseline MADR fields have no alternatives entry. We did not check the MADR specification, so do not infer from this table what MADR contains.

## Limitations

Stated by the authors:

- Table I names its own limitation: "Small practitioner study (n = 6)" (p. 3). Conclusions: "larger empirical studies remain necessary" (p. 7).
- Threats to validity (p. 7): construct ("The ten Annex IV categories and three-point scale reflect our interpretation"), internal ("creating circularity inherent to DSR": the gap analysis informed both design and evaluation), external ("Two domains (marketplace, content recommendation) and one synthetic ecosystem limit generalizability"), and "The comparative analysis relies on public documentation that may not reflect complete internal practices". The regulatory side may change when harmonised standards arrive (p. 7).
- Scope: "RAD-AI’s current extensions target classical ML pipelines" (p. 7); language-model concerns are future work.

Inferred (ours), as input for [gaps.md](../gaps.md):

- Inferred: the headline "36% to 93%" compares standard arc42 with an arc42 extended by the authors against the same Annex IV checklist from which the extensions were derived (p. 2, p. 7 admit the circularity). The raters scored whether a section exists, not whether anyone can write or use it. The text we read does not say how the practitioners were recruited, whether they were independent of the authors, or whether they scored without knowing which configuration was RAD-AI.
- Inferred: the totals are means of ordinal 0 to 2 scores (p. 4), while Table VI shows modal ratings per category; the arithmetic 18.5/20 = 92.5% matches the 93% in the abstract.
- Inferred: the comparison on Uber and Netflix was done by the authors on public blog posts and a talk (references 27 to 32, p. 8); the text calls the systems "independently documented" in the threats (p. 7) but the method says the authors "attempt to document each" (p. 5). The "0 of 10 fully captured" figure is therefore the authors' own result, not an independent one.
- Inferred: the AI-ADR template itself has no dedicated test; it appears as one example (Table II) from a constructed scenario, and the only Annex IV category it is mapped to is rated partial (p. 4, p. 5). No team used it.
- Inferred: part of the motivation is an industry figure ("93% of organizations experience negative business outcomes from architecture-implementation misalignment", p. 1) taken from a vendor report (reference 26, vFunction); we did not open it. The enforcement date for high-risk systems (2 August 2026, abstract) was in the future when the paper was written; its current status was not checked.
- **G7: not weakened; it sharpens the boundary.** The paper is about documenting ML-containing systems, so it is not a study of ADRs written or read by AI agents. For `gaps.md` we can separate three topics (inferred): ADRs for AI systems (this paper), AI tools that draft architecture documentation (Table I rows Sovrano and Bucaioni, not studied here), and teams that mix people and agents writing and reviewing ADRs (G7, still without a study among the papers we read).
