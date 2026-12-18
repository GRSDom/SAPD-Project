#!/usr/bin/env python3
"""Builds the final report (docs/report/final/relazione-finale.pdf).

Sources:
  chapters/*.md        the chapters, in Italian (Markdown, with the extensions listed below)
  ../sota.tex          the state-of-the-art section, still the single source for it: converted here
  ../references.bib    the team's Zotero export (state of the art)
  course.bib           references printed on the course slides (marked as such in the bibliography)
  figures/*.svg        the diagrams
  style.css            the print style (A4)

Markdown extensions used in the chapters:
  {cite:key1,key2}     numbered citation, e.g. [3, 7]
  {citet:key}          textual citation, e.g. Kleppmann et al. [5]
  {ref:id}             number of a chapter, section, figure or table with that id
  <!-- SOTA -->        where the converted sota.tex goes (chapter 2)

Requirements: Python 3.10+, `pip install markdown pypdf`, and Google Chrome or Microsoft Edge
(set CHROME to its path if it is not found). Run from anywhere:
  GROUP=<group number> python docs/report/final/build.py
GROUP goes on the cover. The build warns while it is missing or while boxes marked "todo"
(results the group still has to fill in) are left in the chapters.
Chrome prints the HTML to PDF; a second pass reads the PDF to put page numbers in the table of
contents.
"""
from __future__ import annotations

import html
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import markdown
from pypdf import PdfReader

HERE = Path(__file__).resolve().parent
REPORT = HERE.parent
OUT_HTML = HERE / "relazione-finale.html"
OUT_PDF = HERE / "relazione-finale.pdf"

# --------------------------------------------------------------------------------------------
# Bibliography
# --------------------------------------------------------------------------------------------


def parse_bib(text: str, origin: str) -> dict[str, dict[str, str]]:
    entries: dict[str, dict[str, str]] = {}
    i = 0
    while True:
        m = re.compile(r"@(\w+)\s*\{\s*([^,\s]+)\s*,").search(text, i)
        if not m:
            break
        kind, key = m.group(1).lower(), m.group(2)
        j = m.end()
        fields: dict[str, str] = {"_type": kind, "_origin": origin}
        while True:
            fm = re.compile(r"\s*(\w[\w-]*)\s*=\s*").match(text, j)
            if not fm:
                break
            name = fm.group(1).lower()
            j = fm.end()
            if text[j] == "{":
                depth, k = 0, j
                while True:
                    if text[k] == "{":
                        depth += 1
                    elif text[k] == "}":
                        depth -= 1
                        if depth == 0:
                            break
                    k += 1
                value = text[j + 1 : k]
                j = k + 1
            elif text[j] == '"':
                k = text.index('"', j + 1)
                value = text[j + 1 : k]
                j = k + 1
            else:
                vm = re.compile(r"[^,}\s]+").match(text, j)
                value = vm.group(0)
                j = vm.end()
            fields[name] = " ".join(value.split())
            cm = re.compile(r"\s*,").match(text, j)
            if cm:
                j = cm.end()
        entries[key] = fields
        i = j
    return entries


def tex_text(s: str) -> str:
    """Plain text of a BibTeX value: accents, braces, dashes."""
    s = s.replace('\\"o', "ö").replace('\\"u', "ü").replace('\\"a', "ä").replace("\\'e", "é").replace("\\'a", "á")
    s = s.replace("{\\o}", "ø").replace("\\&", "&").replace("\\_", "_").replace("\\%", "%")
    s = re.sub(r"\\textendash\s*", "–", s)
    s = s.replace("---", "—").replace("--", "–")
    s = s.replace("{", "").replace("}", "")
    return s.strip()


def split_authors(raw: str) -> list[tuple[str, str]]:
    """[(last, first)] from a BibTeX author list; a braced name is an institution."""
    people = []
    for name in re.split(r"\s+and\s+", raw):
        name = name.strip()
        if name.startswith("{") and name.endswith("}"):
            people.append((tex_text(name), ""))
        elif "," in name:
            last, first = name.split(",", 1)
            people.append((tex_text(last), tex_text(first)))
        else:
            parts = tex_text(name).split()
            people.append((parts[-1], " ".join(parts[:-1])))
    return people


def initials(first: str) -> str:
    out = []
    for part in first.split():
        if part.startswith("("):
            continue  # a nickname in parentheses, e.g. "Catherine (Kate)"
        sub = [p[0] + "." for p in part.split("-") if p]
        out.append("-".join(sub))
    return " ".join(out)


def authors_long(entry: dict[str, str]) -> str:
    people = split_authors(entry.get("author", entry.get("editor", "")))
    names = [(f"{initials(f)} {l}" if f else l) for l, f in people]
    if len(names) > 6:
        return ", ".join(names[:6]) + " et al."
    if len(names) <= 1:
        return "".join(names)
    return ", ".join(names[:-1]) + " e " + names[-1]


def authors_short(entry: dict[str, str]) -> str:
    people = split_authors(entry.get("author", entry.get("editor", "")))
    lasts = [l for l, _ in people]
    if len(lasts) == 1:
        return lasts[0]
    if len(lasts) == 2:
        return f"{lasts[0]} e {lasts[1]}"
    return f"{lasts[0]} et al."


def format_entry(e: dict[str, str]) -> str:
    esc = html.escape
    parts = [esc(authors_long(e)) + "."]
    title = tex_text(e.get("title", ""))
    kind = e["_type"]
    if kind in ("book",):
        parts.append(f"<em>{esc(title)}</em>.")
    else:
        parts.append(f"«{esc(title)}».")
    venue = e.get("journal") or e.get("booktitle") or e.get("howpublished") or e.get("publisher") or e.get("institution")
    if kind == "book":
        venue = e.get("publisher", "")
    if venue:
        v = esc(tex_text(venue))
        bits = [f"<em>{v}</em>" if kind != "book" else v]
        if e.get("volume") and kind == "article":
            bits.append(f"vol. {esc(e['volume'])}" + (f", n. {esc(e['number'])}" if e.get("number") else ""))
        if e.get("edition"):
            bits.append(esc(tex_text(e["edition"])))
        if e.get("pages"):
            bits.append("pp. " + esc(tex_text(e["pages"])))
        parts.append(("In: " if kind == "inproceedings" else "") + ", ".join(bits) + ".")
    if e.get("year"):
        parts.append(esc(e["year"]) + ".")
    if e.get("doi"):
        doi = e["doi"]
        parts.append(f'doi: <a href="https://doi.org/{esc(doi)}">{esc(doi)}</a>.')
    elif e.get("url"):
        parts.append(f'<a href="{esc(e["url"])}">{esc(e["url"])}</a>.')
    if e.get("note"):
        parts.append(esc(tex_text(e["note"])) + ".")
    mark = ' <span class="course-mark" title="dalle slide del corso">†</span>' if e["_origin"] == "course" else ""
    return " ".join(parts) + mark


# --------------------------------------------------------------------------------------------
# sota.tex -> HTML
# --------------------------------------------------------------------------------------------


def find_group(s: str, start: int) -> tuple[str, int]:
    """Content of the {...} group that opens at s[start], and the index after it."""
    assert s[start] == "{", s[start : start + 30]
    depth = 0
    for k in range(start, len(s)):
        if s[k] == "{":
            depth += 1
        elif s[k] == "}":
            depth -= 1
            if depth == 0:
                return s[start + 1 : k], k + 1
    raise ValueError("unbalanced braces")


def replace_command(s: str, name: str, render) -> str:
    out, i = [], 0
    pat = re.compile(r"\\" + name + r"(?![a-zA-Z])\s*")
    while True:
        m = pat.search(s, i)
        if not m:
            out.append(s[i:])
            return "".join(out)
        out.append(s[i : m.start()])
        if m.end() < len(s) and s[m.end()] == "{":
            arg, i = find_group(s, m.end())
            out.append(render(arg))
        else:
            out.append(render(None))
            i = m.end()


def inline_tex(s: str) -> str:
    s = s.replace("\\&", "\x00AMP\x00")
    s = html.escape(s, quote=False).replace("\x00AMP\x00", "&amp;")
    s = replace_command(s, "citet", lambda a: f'<cite data-mode="t" data-keys="{a}"></cite>')
    s = replace_command(s, "citep", lambda a: f'<cite data-mode="p" data-keys="{a}"></cite>')
    s = replace_command(s, "citealp", lambda a: f'<cite data-mode="p" data-keys="{a}"></cite>')
    s = replace_command(s, "ref", lambda a: f'<a class="xref" href="#{a}"></a>')
    s = replace_command(s, "emph", lambda a: f"<em>{inline_tex_inner(a)}</em>")
    s = replace_command(s, "textbf", lambda a: f"<strong>{inline_tex_inner(a)}</strong>")
    s = replace_command(s, "label", lambda a: "")
    s = s.replace('\\"o', "ö").replace("\\%", "%").replace("\\ ", " ")
    s = re.sub(r"\.\\(?=\s)", ".", s)
    s = s.replace("---", "—").replace("--", "–").replace("~", "\u00a0")
    return " ".join(s.split())


def inline_tex_inner(s: str) -> str:
    # The argument is already escaped and may contain nested commands handled by the outer pass.
    return s


def convert_table(block: str) -> str:
    caption = re.search(r"\\caption\{", block)
    cap_text, _ = find_group(block, caption.end() - 1)
    label = re.search(r"\\label\{([^}]*)\}", block).group(1)
    small = "\\small" in block
    m = re.search(r"\\begin\{tabularx?\}(?:\{[^}]*\})?\{[^}]*\}(.*?)\\end\{tabularx?\}", block, re.S)
    body = m.group(1)
    rows = [r.strip() for r in re.split(r"\\\\", body)]
    rows = [re.sub(r"\\hline", "", r).strip() for r in rows]
    rows = [r for r in rows if r]
    html_rows = []
    for n, row in enumerate(rows):
        cells = re.split(r"(?<!\\)&", row)
        tag = "th" if n == 0 else "td"
        html_rows.append("<tr>" + "".join(f"<{tag}>{inline_tex(c.strip())}</{tag}>" for c in cells) + "</tr>")
    head, rest = html_rows[0], html_rows[1:]
    cls = "table small" if small else "table"
    return (
        f'<figure class="{cls}" id="{label}"><figcaption>{inline_tex(cap_text)}</figcaption>'
        f"<table><thead>{head}</thead><tbody>{''.join(rest)}</tbody></table></figure>"
    )


def convert_sota(tex: str) -> str:
    lines = [re.sub(r"(?<!\\)%.*$", "", ln) for ln in tex.splitlines()]
    tex = "\n".join(lines)
    tex = re.sub(r"\\section\{[^}]*\}\s*\\label\{[^}]*\}", "", tex)
    blocks: list[str] = []

    def stash(html_block: str) -> str:
        blocks.append(html_block)
        return f"\n\n\x00BLOCK{len(blocks) - 1}\x00\n\n"

    tex = re.sub(r"\\begin\{table\}.*?\\end\{table\}", lambda m: stash(convert_table(m.group(0))), tex, flags=re.S)
    tex = re.sub(
        r"\\subsection\{([^}]*)\}\s*\\label\{([^}]*)\}",
        lambda m: stash(f'<h3 id="{m.group(2)}">{inline_tex(m.group(1))}</h3>'),
        tex,
    )
    out = []
    for para in re.split(r"\n\s*\n", tex):
        para = para.strip()
        if not para:
            continue
        bm = re.fullmatch(r"\x00BLOCK(\d+)\x00", para)
        if bm:
            out.append(blocks[int(bm.group(1))])
            continue
        para = re.sub(r"\\paragraph\{([^}]*)\}", lambda m: f"\\textbf{{{m.group(1)}}} ", para)
        out.append(f"<p>{inline_tex(para)}</p>")
    return "\n".join(out)


# --------------------------------------------------------------------------------------------
# Chapters
# --------------------------------------------------------------------------------------------


def md_to_html(text: str) -> str:
    text = re.sub(r"\{cite:([^}]+)\}", lambda m: f'<cite data-mode="p" data-keys="{m.group(1)}"></cite>', text)
    text = re.sub(r"\{citet:([^}]+)\}", lambda m: f'<cite data-mode="t" data-keys="{m.group(1)}"></cite>', text)
    text = re.sub(r"\{ref:([^}]+)\}", lambda m: f'<a class="xref" href="#{m.group(1)}"></a>', text)
    return markdown.markdown(text, extensions=["tables", "fenced_code", "attr_list", "md_in_html", "sane_lists", "smarty"],
                             extension_configs={"smarty": {"smart_quotes": False}})


def number_document(body: str) -> tuple[str, list[tuple[int, str, str, str]]]:
    """Numbers chapters, sections, figures and tables; resolves cross-references. Returns the
    body and the entries of the table of contents: (level, id, number, title)."""
    numbers: dict[str, str] = {}
    toc: list[tuple[int, str, str, str]] = []
    counters = {"c": 0, "s": 0, "ss": 0, "fig": 0, "tab": 0}
    appendix = False
    out = []
    pos = 0
    token = re.compile(r"<h([123])([^>]*)>(.*?)</h\1>|<figure([^>]*)>(.*?)<figcaption>", re.S)
    for m in token.finditer(body):
        out.append(body[pos : m.start()])
        pos = m.end()
        if m.group(1):
            level, attrs, title = int(m.group(1)), m.group(2), m.group(3)
            idm = re.search(r'id="([^"]+)"', attrs)
            hid = idm.group(1) if idm else re.sub(r"\W+", "-", re.sub(r"<[^>]+>", "", title).lower()).strip("-")
            if not idm:
                attrs += f' id="{hid}"'
            plain = re.sub(r"<[^>]+>", "", title)
            if "unnumbered" in attrs:
                if level == 1:
                    toc.append((1, hid, "", plain))
                out.append(f"<h{level}{attrs}>{title}</h{level}>")
                if "appendix-start" in attrs:
                    appendix = True
                    counters["c"] = 0
                continue
            if level == 1:
                counters["c"] += 1
                counters["s"] = counters["ss"] = counters["fig"] = counters["tab"] = 0
                num = chr(64 + counters["c"]) if appendix else str(counters["c"])
                label = f"Appendice {num}" if appendix else f"Capitolo {num}"
                out.append(f'<h1{attrs}><span class="chapnum">{label}</span>{title}</h1>')
            elif level == 2:
                counters["s"] += 1
                counters["ss"] = 0
                num = f"{chr(64 + counters['c']) if appendix else counters['c']}.{counters['s']}"
                out.append(f'<h2{attrs}><span class="num">{num}</span> {title}</h2>')
            else:
                counters["ss"] += 1
                num = f"{chr(64 + counters['c']) if appendix else counters['c']}.{counters['s']}.{counters['ss']}"
                out.append(f'<h3{attrs}><span class="num">{num}</span> {title}</h3>')
            numbers[hid] = num
            if level <= 2:
                toc.append((level, hid, num, plain))
        else:
            attrs = m.group(4)
            kind = "tab" if "table" in attrs else "fig"
            counters[kind] += 1
            chap = chr(64 + counters["c"]) if appendix else str(counters["c"])
            num = f"{chap}.{counters[kind]}"
            idm = re.search(r'id="([^"]+)"', attrs)
            if idm:
                numbers[idm.group(1)] = num
            word = "Tabella" if kind == "tab" else "Figura"
            out.append(f'<figure{attrs}>{m.group(5)}<figcaption><span class="capnum">{word} {num}.</span> ')
    out.append(body[pos:])
    body = "".join(out)

    def xref(m: re.Match) -> str:
        target = m.group(1)
        if target not in numbers:
            print(f"warning: unresolved reference {target}", file=sys.stderr)
            return f'<a class="xref" href="#{target}">??</a>'
        return f'<a class="xref" href="#{target}">{numbers[target]}</a>'

    body = re.sub(r'<a class="xref" href="#([^"]+)"></a>', xref, body)
    return body, toc


def resolve_citations(body: str, bib: dict[str, dict[str, str]]) -> tuple[str, list[str]]:
    order: list[str] = []

    def num(key: str) -> int:
        if key not in bib:
            print(f"warning: unknown citation {key}", file=sys.stderr)
            bib[key] = {"_type": "misc", "_origin": "missing", "title": f"?? {key}"}
        if key not in order:
            order.append(key)
        return order.index(key) + 1

    def cite(m: re.Match) -> str:
        mode, keys = m.group(1), [k.strip() for k in m.group(2).split(",") if k.strip()]
        links = [f'<a href="#ref-{k}">{num(k)}</a>' for k in keys]
        if mode == "t":
            return " ".join(f'{html.escape(authors_short(bib[k]))} [<a href="#ref-{k}">{num(k)}</a>]' for k in keys)
        return "[" + ", ".join(links) + "]"

    body = re.sub(r'<cite data-mode="(\w)" data-keys="([^"]+)"></cite>', cite, body)
    return body, order


def bibliography_html(order: list[str], bib: dict[str, dict[str, str]]) -> str:
    items = "\n".join(f'<li id="ref-{k}" value="{n}">{format_entry(bib[k])}</li>' for n, k in enumerate(order, 1))
    return items


# --------------------------------------------------------------------------------------------
# PDF
# --------------------------------------------------------------------------------------------


def find_chrome() -> str:
    if os.environ.get("CHROME"):
        return os.environ["CHROME"]
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    ]
    for c in candidates:
        if Path(c).exists():
            return c
    for name in ("google-chrome", "chromium", "chromium-browser", "chrome", "msedge"):
        if shutil.which(name):
            return shutil.which(name)
    sys.exit("Chrome or Edge not found: set CHROME to its path")


def print_pdf(html_path: Path, pdf_path: Path) -> None:
    with tempfile.TemporaryDirectory() as profile:
        cmd = [
            find_chrome(), "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--no-first-run",
            f"--user-data-dir={profile}", "--virtual-time-budget=10000",
            f"--print-to-pdf={pdf_path}", html_path.as_uri(),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=180)


def heading_pages(pdf_path: Path, toc: list[tuple[int, str, str, str]]) -> dict[str, int]:
    """Page of each heading, from the links of the table of contents in the PDF."""
    reader = PdfReader(str(pdf_path))
    targets: list[int] = []
    for page in reader.pages:
        for annot in page.get("/Annots", []) or []:
            a = annot.get_object()
            if a.get("/Subtype") != "/Link":
                continue
            dest = a.get("/Dest")
            if dest is None and "/A" in a and a["/A"].get("/S") == "/GoTo":
                dest = a["/A"].get("/D")
            if dest is None:
                continue
            if isinstance(dest, (str, bytes)) or hasattr(dest, "original_bytes"):
                named = reader.named_destinations.get(str(dest))
                if named is None:
                    continue
                targets.append(reader.get_destination_page_number(named) + 1)
            else:
                targets.append(reader._get_page_number_by_indirect(dest[0]) + 1)
        if len(targets) >= len(toc):
            break
    return {entry[1]: page for entry, page in zip(toc, targets)}


# --------------------------------------------------------------------------------------------


def main() -> None:
    bib = parse_bib((REPORT / "references.bib").read_text(encoding="utf-8"), "zotero")
    bib.update(parse_bib((HERE / "course.bib").read_text(encoding="utf-8"), "course"))

    parts = []
    for path in sorted((HERE / "chapters").glob("*.md")):
        chapter = md_to_html(path.read_text(encoding="utf-8"))
        if "<!-- SOTA -->" in chapter:
            sota = convert_sota((REPORT / "sota.tex").read_text(encoding="utf-8"))
            chapter = chapter.replace("<p><!-- SOTA --></p>", sota).replace("<!-- SOTA -->", sota)
        parts.append(f'<section class="chapter">{chapter}</section>')
    body = "\n".join(parts)
    body, toc = number_document(body)
    body, order = resolve_citations(body, bib)
    refs = bibliography_html(order, bib)
    body = body.replace("<!-- BIBLIOGRAPHY -->", f'<ol class="bibliography">{refs}</ol>')

    group = os.environ.get("GROUP", "").strip()
    if not group:
        print("warning: GROUP is not set; the cover says 'Gruppo N'", file=sys.stderr)
    template = (HERE / "template.html").read_text(encoding="utf-8").replace("{{GROUP}}", f"Gruppo {group or 'N'}")
    todos = body.count('class="todo"')
    if todos:
        print(f"warning: {todos} box(es) still to be completed (class=\"todo\")", file=sys.stderr)

    def render(pages: dict[str, int]) -> str:
        rows = []
        for level, hid, num, title in toc:
            page = pages.get(hid, "")
            rows.append(
                f'<li class="toc-l{level}"><a href="#{hid}"><span class="toc-num">{num}</span>'
                f'<span class="toc-title">{html.escape(title)}</span><span class="toc-page">{page}</span></a></li>'
            )
        return template.replace("<!-- TOC -->", "\n".join(rows)).replace("<!-- BODY -->", body)

    OUT_HTML.write_text(render({}), encoding="utf-8")
    print_pdf(OUT_HTML, OUT_PDF)
    pages = heading_pages(OUT_PDF, toc)
    OUT_HTML.write_text(render(pages), encoding="utf-8")
    print_pdf(OUT_HTML, OUT_PDF)
    pages2 = heading_pages(OUT_PDF, toc)
    if pages2 != pages:
        print("warning: page numbers moved between passes; run again", file=sys.stderr)
    n = len(PdfReader(str(OUT_PDF)).pages)
    print(f"{OUT_PDF.relative_to(REPORT.parent.parent)}: {n} pages, {len(order)} references, {len(toc)} TOC entries")


if __name__ == "__main__":
    main()
