# Final submission

What the course asks for (`final.txt`, not in the repo): one zip named `[GroupNumber]_Final-Submission_[SpokespersonLastName]_[PlatformName].zip`, uploaded by the spokesperson only, by **31 December 2026, 23:59**. It holds the final report (PDF), a 10-minute PowerPoint, a video demo, the source code and the link to the Git repository.

| Deliverable | Where | How it is made |
|---|---|---|
| Final report | `docs/report/final/relazione-finale.pdf` | `build.py` from `chapters/*.md`, `../sota.tex`, the two `.bib` files and `figures/` |
| Presentation | `docs/presentation/presentazione-finale.pptx` | `docs/presentation/build-deck.cjs` ([README](../../presentation/README.md)) |
| Video demo | outside the repo (too large) | shooting script in [`docs/demo/`](../../demo/README.md) |
| Source code and repository link | generated | `tools/submission/package.py` (`git archive` of `main` and a `.txt` with the link) |

The report and the slides are in Italian, the language of the submission; the beta is the part of the validation that closes last, so the report leaves two marked boxes for its results.

## Steps on 30–31 December

1. **Close the beta** (30 December) and collect its numbers: run `docs/beta/metriche.sql` with the read-only account, export the questionnaire answers (SUS score), count the issues by label.
2. **Fill in the two boxes** in `chapters/06-validazione.md` (the `<div class="todo">` blocks): field test and beta. Replace each box with normal text and the table. Then update the outcome of QS1 and QS3 in the table "Esito degli scenari di qualità" if the beta confirms them.
3. **Build the report** with the group number: `GROUP=<n> python docs/report/final/build.py` (needs `pip install markdown pypdf` and Chrome or Edge). It must print no warning about `todo` boxes. Look at the PDF: table of contents, figures, bibliography.
4. **Build the deck**: copy `docs/presentation/beta.example.json` to `beta.json`, fill in three numbers, then `GROUP=<n> node docs/presentation/build-deck.cjs` (see its README for pptxgenjs).
5. **Record and edit the video** following `docs/demo/README.md`.
6. **Merge** the report, deck and code to `main` through a pull request, as for every change.
7. **Pack**: on an up-to-date `main` with a clean working tree, `python tools/submission/package.py --group <n> --video <path to the mp4>`. The zip lands in `dist/submission/`. Open it and check the five files.
8. **Upload** it from the spokesperson's account.

## Building the report

```sh
pip install markdown pypdf
GROUP=<n> python docs/report/final/build.py
```

The chapters use a few extensions over Markdown (citations, cross-references, the state-of-the-art section imported from `sota.tex`): see the docstring of `build.py`. References come from the team's Zotero export (`../references.bib`); `course.bib` holds only what the course slides cite, marked † in the bibliography.
