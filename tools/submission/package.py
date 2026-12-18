#!/usr/bin/env python3
"""Packs the final submission into the zip the course asks for.

  python tools/submission/package.py --group 7 --video path/to/demo-artdex.mp4

The zip is named [GroupNumber]_Final-Submission_[SpokespersonLastName]_[PlatformName].zip
(here <group>_Final-Submission_Grasso_ArtDex.zip) and contains:

  1_Relazione-finale_ArtDex.pdf        docs/report/final/relazione-finale.pdf
  2_Presentazione_ArtDex.pptx          docs/presentation/presentazione-finale.pptx
  3_Demo_ArtDex.<ext>                  the video given with --video
  4_Codice-sorgente_SAPD-Project.zip   `git archive` of HEAD: committed files only
  5_Repository.txt                     link to the Git repository, commit, live app

Build the report and the deck with the same group number first (GROUP=<n>, see their READMEs).
The script refuses to pack, unless --force, when: a file is missing, the report or the deck
does not carry the group number, the report still has boxes to complete, or the working tree
has uncommitted changes to tracked files (the source zip would not match the report).
Only the standard library is used.
"""
from __future__ import annotations

import argparse
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REPORT_PDF = ROOT / "docs/report/final/relazione-finale.pdf"
REPORT_HTML = ROOT / "docs/report/final/relazione-finale.html"
DECK = ROOT / "docs/presentation/presentazione-finale.pptx"
REPO_URL = "https://github.com/GRSDom/SAPD-Project"
APP_URL = "https://game.artdexapp.tech"
SPOKESPERSON = "Grasso"
PLATFORM = "ArtDex"


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip()


def checks(group: str, video: Path) -> list[str]:
    problems = []
    for path in (REPORT_PDF, REPORT_HTML, DECK, video):
        if not path.is_file():
            problems.append(f"missing: {path}")
    if REPORT_HTML.is_file():
        report = REPORT_HTML.read_text(encoding="utf-8")
        if f"Gruppo {group} ·" not in report:
            problems.append(f"the report cover does not say 'Gruppo {group}': rebuild it with GROUP={group}")
        todos = report.count('class="todo"')
        if todos:
            problems.append(f"the report still has {todos} box(es) to complete (beta, field test)")
        if REPORT_PDF.is_file() and REPORT_PDF.stat().st_mtime < REPORT_HTML.stat().st_mtime - 60:
            problems.append("the report PDF is older than its HTML: rebuild it")
    if DECK.is_file():
        with zipfile.ZipFile(DECK) as deck:
            cover = deck.read("ppt/slides/slide1.xml").decode("utf-8")
        if f"Gruppo {group} " not in cover:
            problems.append(f"the deck cover does not say 'Gruppo {group}': rebuild it with GROUP={group}")
    dirty = [line for line in git("status", "--porcelain", "--untracked-files=no").splitlines() if line]
    if dirty:
        problems.append(f"{len(dirty)} tracked file(s) with uncommitted changes: the source zip is HEAD, commit first")
    branch = git("rev-parse", "--abbrev-ref", "HEAD")
    if branch != "main":
        problems.append(f"HEAD is on '{branch}', not on main")
    if video.is_file() and video.stat().st_size > 500 * 1024 * 1024:
        problems.append(f"the video is {video.stat().st_size // (1024 * 1024)} MB: consider compressing it")
    return problems


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--group", required=True, help="group number assigned by the course")
    parser.add_argument("--video", required=True, type=Path, help="the demo video (mp4)")
    parser.add_argument("--out", type=Path, default=ROOT / "dist/submission", help="output folder (default dist/submission, gitignored)")
    parser.add_argument("--force", action="store_true", help="pack even if the checks fail")
    args = parser.parse_args()

    group = args.group.strip()
    video = args.video.resolve()
    problems = checks(group, video)
    for problem in problems:
        print(f"{'warning' if args.force else 'error'}: {problem}", file=sys.stderr)
    if problems and not args.force:
        sys.exit("nothing packed; fix the problems above or pass --force")

    commit = git("rev-parse", "HEAD")
    commit_date = git("show", "-s", "--format=%cs", "HEAD")
    args.out.mkdir(parents=True, exist_ok=True)
    target = args.out / f"{group}_Final-Submission_{SPOKESPERSON}_{PLATFORM}.zip"

    with tempfile.TemporaryDirectory() as tmp:
        source = Path(tmp) / "source.zip"
        git("archive", "--format=zip", "--prefix=SAPD-Project/", "-o", str(source), "HEAD")
        repository = (
            f"Repository Git: {REPO_URL}\n"
            f"Commit consegnato: {commit} ({commit_date}), ramo main\n"
            f"Applicazione in esercizio: {APP_URL}\n"
            f"Il codice sorgente allegato (4_Codice-sorgente_SAPD-Project.zip) corrisponde a questo commit.\n"
        )
        with zipfile.ZipFile(target, "w") as out:
            out.write(REPORT_PDF, "1_Relazione-finale_ArtDex.pdf", compress_type=zipfile.ZIP_DEFLATED)
            out.write(DECK, "2_Presentazione_ArtDex.pptx", compress_type=zipfile.ZIP_STORED)
            out.write(video, f"3_Demo_ArtDex{video.suffix.lower()}", compress_type=zipfile.ZIP_STORED)
            out.write(source, "4_Codice-sorgente_SAPD-Project.zip", compress_type=zipfile.ZIP_STORED)
            out.writestr("5_Repository.txt", repository, compress_type=zipfile.ZIP_DEFLATED)

    with zipfile.ZipFile(target) as done:
        for info in done.infolist():
            print(f"  {info.file_size / (1024 * 1024):8.1f} MB  {info.filename}")
    print(f"{target} ({target.stat().st_size / (1024 * 1024):.1f} MB), commit {commit[:7]}")
    print("Upload it from the spokesperson's account only, by 31 December 23:59.")


if __name__ == "__main__":
    main()
