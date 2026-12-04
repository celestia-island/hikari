#!/usr/bin/env python3
"""Build a Japanese component page from an English page + a translation file.

    python3 .i18n_ja/build.py <slug>
    python3 .i18n_ja/build.py --batch <list-file>

The English page is the skeleton and the only source of structure. Copied
byte for byte, never typed by a translator:

  * the frontmatter, except its `title:` line;
  * every fenced code block, fences and info string included;
  * the API block, markers included;
  * every table row, blank line, HTML comment and `# ` title heading.

Translated, from `.i18n_ja/tr/<slug>.ja`:

    #T <english name> <japanese name>   the page's `title:`
    #t <japanese heading>               one per ##/###/#### heading, in
                                        document order, EXCLUDING the API block's
                                        own ## API / ### Vue / ### Rust
    #h <japanese prose>                 one per English prose unit, in document
                                        order; a bullet run's translation keeps
                                        exactly one `- ` line per English bullet

A prose unit is a paragraph (one source line) or a bullet run (consecutive
`- ` lines). A paragraph may be wrapped over several `#h` lines; they join with
a space. Consecutive `- ` lines are one bullet run.

Exit codes: 0 wrote the page, 1 the translation is out of shape.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EN_DIR = ROOT / "docs" / "en" / "components"
JA_DIR = ROOT / "docs" / "ja" / "components"
TR_DIR = ROOT / ".i18n_ja" / "tr"
NL = chr(10)
HEADING = re.compile(r"^(#{1,6})\s+(.*?)\s*$")
FENCE = chr(96) * 3


class Broken(Exception):
    pass


def en_lines(slug: str) -> dict:
    path = EN_DIR / f"{slug}.md"
    if not path.is_file():
        raise Broken(f"no English page {path}")
    lines = path.read_text(encoding="utf-8").split(NL)
    if lines[:1] != ["---"]:
        raise Broken(f"{path}: no frontmatter")
    end = lines.index("---", 1)
    body = lines[end + 1 :]
    api_from = None
    api_to = None
    for k, line in enumerate(body):
        if line.strip() == "<!-- api:start -->":
            api_from = k
        if line.strip() == "<!-- api:end -->":
            api_to = k
    if api_from is not None and api_to is None:
        raise Broken(f"{path}: the API block never closes")
    title = ""
    for line in lines[1:end]:
        if line.startswith("title:"):
            title = line.split(":", 1)[1].strip()
    return {"front": lines[: end + 1], "body": body, "api": (api_from, api_to), "title": title}


def en_slots(slug: str) -> dict:
    """The English page as slots plus the flat list of prose source lines.

    `units` holds one entry per prose unit, each a list of the source lines it
    spans (a paragraph is one line, a bullet run is several).
    `prose_lines` is those same lines flattened, which is exactly the order
    the translation's `#h` lines arrive in.
    """
    page = en_lines(slug)
    body = page["body"]
    api_from, api_to = page["api"]
    heads: list[str] = []
    units: list[list[str]] = []
    prose_lines: list[str] = []
    pieces: list[tuple] = []
    k = 0
    while k < len(body):
        line = body[k]
        if api_from is not None and k == api_from:
            pieces.append(("raw", body[api_from : api_to + 1]))
            k = api_to + 1
            continue
        if line.startswith(FENCE):
            j = k + 1
            while j < len(body) and body[j].strip()[:3] != FENCE:
                j += 1
            pieces.append(("raw", body[k : j + 1]))
            k = j + 1
            continue
        match = HEADING.match(line)
        if match:
            if len(match.group(1)) >= 2:
                heads.append(line)
                pieces.append(("head", len(heads) - 1))
            else:
                pieces.append(("raw", [line]))
            k += 1
            continue
        if line.strip() == "" or line.lstrip().startswith("|"):
            pieces.append(("raw", [line]))
            k += 1
            continue
        if line.lstrip()[:2] in ("- ", "* "):
            run = [line]
            j = k + 1
            while j < len(body) and body[j].lstrip()[:2] in ("- ", "* "):
                run.append(body[j])
                j += 1
            units.append(run)
            prose_lines.extend(run)
            pieces.append(("unit", len(units) - 1))
            k = j
            continue
        units.append([line])
        prose_lines.append(line)
        pieces.append(("unit", len(units) - 1))
        k += 1
    return {"page": page, "pieces": pieces, "heads": heads, "units": units,
            "prose_lines": prose_lines}


def tr_lines(slug: str) -> dict:
    """The translation file as it is written: a title, a heading list and the
    prose pieces in document order."""
    path = TR_DIR / (slug + ".ja")
    if not path.is_file():
        raise Broken("no translation file %s" % path)
    text = path.read_text(encoding="utf-8").replace(chr(0xFEFF), "")
    title = ""
    heads: list[str] = []
    pieces: list[str] = []
    for line in text.split(NL):
        line = line.strip()
        if line == "":
            continue
        if line.startswith("#T "):
            title = line[3:].strip()
        elif line.startswith("#t "):
            heads.append(line[3:].strip())
        elif line.startswith("#h "):
            pieces.append(line[3:].strip())
        else:
            raise Broken("%s: unreadable line %r" % (path, line))
    if not title:
        raise Broken("%s: no `#T <title>` line" % path)
    return {"title": title, "heads": heads, "pieces": pieces}


def tr_slots(slug: str) -> dict:
    """The translation, ready to place: title, heading list, one prose line per
    unit (no bullet-run merging: each source line is its own unit)."""
    raw = tr_lines(slug)
    return {"title": raw["title"], "heads": raw["heads"], "units": [[piece] for piece in raw["pieces"]]}


def build(slug: str) -> str:
    """Assemble the Japanese page. The English page is the skeleton: its
    frontmatter (except `title:`), every fence, the API block, table rows and
    blank lines come from it verbatim; only headings and prose lines are
    replaced, one Japanese line per English prose line."""
    page = en_slots(slug)
    tr = tr_slots(slug)
    if len(tr["heads"]) != len(page["heads"]):
        raise Broken(
            "%d `#t` line(s) for %d heading(s):%s"
            % (
                len(tr["heads"]),
                len(page["heads"]),
                "".join("%s  %d: %s" % (NL, n, h) for n, h in enumerate(page["heads"])),
            )
        )
    mine = tr["units"]
    want = len(page["prose_lines"])
    if len(mine) != want:
        raise Broken(
            "%d prose line(s) for %d English prose line(s):%s"
            % (
                len(mine),
                want,
                "".join("%s  L%d: %s" % (NL, n, l[:70]) for n, l in enumerate(page["prose_lines"])),
            )
        )
    # Group the translation's lines back per unit: a bullet unit takes as many
    # lines as the English run has, a paragraph takes exactly one.
    per_unit: list[list[str]] = []
    at = 0
    for u in page["units"]:
        per_unit.append([m[0] for m in mine[at : at + len(u)]])
        at += len(u)
    for n, (src_lines, got) in enumerate(zip(page["units"], per_unit)):
        for src_line, text in zip(src_lines, got):
            is_bullet_src = src_line.lstrip()[:2] in ("- ", "* ")
            if is_bullet_src != (text[:2] == "- "):
                raise Broken("unit %d: bullet/paragraph mismatch: %r" % (n, text[:60]))

    out_lines: list[str] = []
    for line in page["page"]["front"]:
        out_lines.append("title: " + tr["title"] if line.startswith("title:") else line)
    for kind, value in page["pieces"]:
        if kind == "raw":
            out_lines.extend(value)
        elif kind == "head":
            mark = page["heads"][value].split(" ", 1)[0]
            out_lines.append(mark + " " + tr["heads"][value])
        else:
            for text in per_unit[value]:
                out_lines.append(text)
    # the body's own `# <english title>` heading
    en_title_line = "# " + page["page"]["title"]
    for k, line in enumerate(out_lines):
        if line.rstrip() == en_title_line:
            out_lines[k] = "# " + tr["title"]
            break
    return NL.join(out_lines)


def main(argv: list[str]) -> int:
    args = [a for a in argv[1:] if not a.startswith("--")]
    if not args:
        print(__doc__)
        return 2
    slugs = args
    if "--batch" in argv:
        slugs = []
        for path in args:
            word = path
            slugs.append(word)
    failed = 0
    for slug in slugs:
        try:
            text = build(slug)
        except Broken as exc:
            print("build: %s: %s" % (slug, exc))
            failed += 1
            continue
        target = JA_DIR / (slug + ".md")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")
        print("wrote %s" % target.relative_to(ROOT))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
