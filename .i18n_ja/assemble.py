#!/usr/bin/env python3
"""Assemble Japanese component pages from the English pages + translation files.

    python3 .i18n_ja/assemble.py <slug> [<slug> ...]
    python3 .i18n_ja/assemble.py <slug> --check
    python3 .i18n_ja/assemble.py --diagnose <slug>

The English page is the skeleton and the only source of structure. Copied byte
for byte, never typed by a translator:

  * the frontmatter, except its `title:` line;
  * every fenced code block (info string, body and the fences themselves),
    `hikari tsx` / `hikari rust` demos and plain `tsx` / `rust` / `text` blocks
    alike;
  * the API block, `<!-- api:start -->` and `<!-- api:end -->` included;
  * every table row (`| … |`), every blank line, every HTML comment.

Translated, from `.i18n_ja/tr/<slug>.ja`:

    #T <english name> <japanese name>   the page's `title:` (body `# ` heading too)
    #t <japanese heading>               one per `##`/`###`/`####` heading, in
                                        document order, EXCLUDING the API
                                        block's own `## API` / `### Vue` / `### Rust`
    #h <japanese prose>                 one per English prose unit, in document
                                        order; a bullet run's translation keeps
                                        exactly one `- ` line per English bullet

A prose unit is a paragraph (one source line) or a bullet run (consecutive
`- ` lines). The translation may wrap a paragraph over several lines; they are
joined with spaces.

Exit codes: 0 wrote (or checked clean), 1 the translation is out of shape.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EN_DIR = ROOT / "docs" / "en" / "components"
JA_DIR = ROOT / "docs" / "ja" / "components"
TR_DIR = ROOT / ".i18n_ja" / "tr"
HEADING = re.compile(r"^(#{1,6})\s+(.*?)\s*$")
NL = chr(10)


class Bad(Exception):
    pass


# ── the English page ────────────────────────────────────────────────────────


def read_page(slug: str) -> dict:
    path = EN_DIR / f"{slug}.md"
    if not path.is_file():
        raise Bad(f"no English page {path}")
    lines = path.read_text(encoding="utf-8").splitlines()
    if not lines or lines[0] != "---":
        raise Bad(f"{path}: no frontmatter")
    close = lines.index("---", 1)
    body = lines[close + 1 :]
    api_start = next((i for i, l in enumerate(body) if l.strip() == "<!-- api:start -->"), None)
    api_end = next((i for i, l in enumerate(body) if l.strip() == "<!-- api:end -->"), None)
    if api_start is not None and api_end is None:
        raise Bad(f"{path}: the API block never closes")
    title = next((l.split(":", 1)[1].strip() for l in lines[1:close] if l.startswith("title:")), "")
    return {"path": path, "fm": lines[: close + 1], "body": body,
            "api": (api_start, api_end), "title": title}


def walk_body(body: list[str], api: tuple) -> list[dict]:
    """Every slot of the body, in order. A slot is one of:

    {"raw": [line, ...]}   copied verbatim (blank lines, table rows, comments,
                           fences, the API block, an untranslated `# ` heading)
    {"title": True}        the body's own `# <english title>` heading
    {"head": "## text"}    a translatable heading
    {"unit": {...}}        a prose unit: a paragraph or a bullet run
    """
    api_start, api_end = api
    slots: list[dict] = []
    i = 0
    while i < len(body):
        line = body[i]
        if api_start is not None and i == api_start:
            slots.append({"raw": body[api_start : api_end + 1]})
            i = api_end + 1
            continue
        if line.startswith("```"):
            j = i + 1
            while j < len(body) and body[j].strip() != "```":
                j += 1
            slots.append({"raw": body[i : j + 1]})
            i = j + 1
            continue
        m = HEADING.match(line)
        if m:
            if len(m.group(1)) >= 2:
                slots.append({"head": line})
            else:
                slots.append({"raw": [line]})
            i += 1
            continue
        if line.strip() == "" or line.lstrip().startswith("|"):
            slots.append({"raw": [line]})
            i += 1
            continue
        if line.lstrip().startswith(("- ", "* ")):
            run = [line]
            j = i + 1
            while j < len(body) and body[j].lstrip().startswith(("- ", "* ")):
                run.append(body[j])
                j += 1
            slots.append({"unit": {"kind": "bullets", "lines": run}})
            i = j
            continue
        slots.append({"unit": {"kind": "paragraph", "lines": [line]}})
        i += 1
    return slots


def split_page(slug: str) -> dict:
    page = read_page(slug)
    slots = walk_body(page["body"], page["api"])
    en_title = "# " + page["title"]
    titled = False
    for slot in slots:
        if slot.get("raw") == [en_title] and not titled:
            slot.pop("raw")
            slot["title"] = True
            titled = True
    heads = [s["head"] for s in slots if "head" in s]
    units = [s["unit"] for s in slots if "unit" in s]
    return {"page": page, "slots": slots, "heads": heads, "units": units, "titled": titled}


# ── the translation file ────────────────────────────────────────────────────


def read_translation(slug: str) -> dict:
    """The translation file: its `#T` title, its `#t` headings, its prose.

    Every `#h` line starts one unit; a line without a directive joins the unit
    before it. Consecutive bullet units are one bullet run; every other unit is
    a paragraph whose lines join with a space.
    """
    path = TR_DIR / f"{slug}.ja"
    if not path.is_file():
        raise Bad(f"no translation file {path}")
    text = path.read_text(encoding="utf-8")
    if text[:1] == chr(0xFEFF):
        text = text[1:]
    title = None
    heads: list[str] = []
    raw_units: list[list[str]] = []
    current: list[str] = []
    for line in text.split(chr(10)):
        if line.startswith("#T "):
            title = line[3:].strip()
        elif line.startswith("#t "):
            heads.append(line[3:].strip())
        elif line.startswith("#h "):
            if current:
                raw_units.append(current)
            current = [line[3:].strip()]
        elif line.strip() == "":
            continue
        elif current:
            current.append(line.strip())
        else:
            raise Bad(f"{path}: unreadable line {line!r}")
    if current:
        raw_units.append(current)
    if not title:
        raise Bad(f"{path}: no `#T <title>` line")
    out_prose = _units_to_prose(raw_units)
    return {"title": title, "heads": heads, "prose": out_prose}


def _units_to_prose(raw_units: list[list[str]]) -> list[str]:
    """The units as prose strings: a bullet run keeps one line per bullet, a
    paragraph's lines join with a space."""
    groups: list[list[str]] = []
    for unit in raw_units:
        bullet = bool(unit) and unit[0][:2] == "- "
        previous_bullet = bool(groups) and groups[-1][0][:2] == "- "
        if bullet and previous_bullet:
            groups[-1].extend(unit)
        else:
            groups.append(list(unit))
    out: list[str] = []
    for group in groups:
        if group[0][:2] == "- ":
            out.append(chr(10).join(group))
        else:
            out.append(" ".join(group))
    return out


# ── assembly ────────────────────────────────────────────────────────────────


def assemble(slug: str) -> str:
    page = split_page(slug)
    tr = read_translation(slug)
    heads, units = page["heads"], page["units"]
    if len(tr["heads"]) != len(heads):
        raise Bad(
            f"{len(tr['heads'])} `#t` line(s) for {len(heads)} heading(s):"
            + "".join(f"{NL}  {n}: {h}" for n, h in enumerate(heads))
        )
    if len(tr["prose"]) != len(units):
        raise Bad(
            f"{len(tr['prose'])} prose block(s) for {len(units)} prose unit(s):"
            + "".join(f"{NL}  u{n} {u['kind']}: {u['lines'][0][:70]}" for n, u in enumerate(units))
        )
    rendered: list[list[str]] = []
    for n, (unit, text) in enumerate(zip(units, tr["prose"])):
        lines = text.splitlines()
        if unit["kind"] == "bullets":
            if len(lines) != len(unit["lines"]) or not all(l.startswith("- ") for l in lines):
                raise Bad(
                    f"unit {n} is a {len(unit['lines'])}-bullet run; its translation has "
                    f"{len(lines)} line(s): {text[:80]!r}"
                )
        elif len(lines) != 1:
            raise Bad(f"unit {n} is a paragraph; its translation must be one line: {text[:80]!r}")
        rendered.append(lines)

    out: list[str] = []
    for line in page["page"]["fm"]:
        out.append(f"title: {tr['title']}" if line.startswith("title:") else line)
    hi = ui = 0
    for slot in page["slots"]:
        if "raw" in slot:
            out.extend(slot["raw"])
        elif "title" in slot:
            out.append(f"# {tr['title']}")
        elif "head" in slot:
            out.append(f"{slot['head'].split(' ', 1)[0]} {tr['heads'][hi]}")
            hi += 1
        else:
            out.extend(rendered[ui])
            ui += 1
    return NL.join(out)


# ── CLI ─────────────────────────────────────────────────────────────────────


def diagnose(slug: str) -> None:
    """Why a page and its translation disagree, slot by slot."""
    page = split_page(slug)
    tr = read_translation(slug)
    print(f"# {slug}: {len(tr['heads'])} `#t` / {len(page['heads'])} heading(s), "
          f"{len(tr['prose'])} block(s) / {len(page['units'])} prose unit(s)")
    for k, h in enumerate(page["heads"]):
        got = tr["heads"][k] if k < len(tr["heads"]) else "<missing>"
        print(f"  head {k}: {h!r}  ->  {got[:70]!r}")
    for k, u in enumerate(page["units"]):
        got = tr["prose"][k].replace(NL, " | ") if k < len(tr["prose"]) else "<missing>"
        print(f"  unit {k} ({u['kind']}, {len(u['lines'])} en line(s)): {got[:90]!r}")


def main(argv: list[str]) -> int:
    args = [a for a in argv[1:] if not a.startswith("--")]
    if not args:
        print(__doc__)
        return 2
    if "--diagnose" in argv:
        for slug in args:
            try:
                diagnose(slug)
            except Bad as exc:
                print(f"assemble: {slug}: {exc}")
                return 1
        return 0
    failures = 0
    for slug in args:
        try:
            text = assemble(slug)
        except Bad as exc:
            print(f"assemble: {slug}: {exc}")
            failures += 1
            continue
        if "--check" in argv:
            print(f"assemble: {slug}: OK")
            continue
        target = JA_DIR / f"{slug}.md"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")
        print(f"assembled {target.relative_to(ROOT)}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
