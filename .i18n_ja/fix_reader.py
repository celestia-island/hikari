#!/usr/bin/env python3
"""Repair / verify the translation reader of `.i18n_ja/assemble.py`.

    python3 .i18n_ja/fix_reader.py            # rewrite the reader, then verify
    python3 .i18n_ja/fix_reader.py --verify   # verify only

Why this exists: the newline literal the reader needs (backslash-n) keeps being
written into `assemble.py` as a REAL newline by the patch path used to edit it,
which silently turns the file into string literals broken across lines that
Python still parses as implicit concatenation. The reader then compares with a
two-character string, every comparison silently fails, and pages assemble into
nonsense. This script writes the reader from literal-safe pieces
(`chr(10)` / `chr(92)`, never a backslash escape) and then proves the result by
running it: one paragraph unit, one two-bullet unit and one heading.

Exit codes: 0 the reader is correct, 1 it is not (and the file was not
rewritten because --verify was given).
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TR_DIR = ROOT / ".i18n_ja" / "tr"
TARGET = ROOT / ".i18n_ja" / "assemble.py"

READER = '''def read_translation(slug: str) -> dict:
    """The translation file: its `#T` title, its `#t` headings, its prose.

    One prose unit per `#h` line; a continuation line (anything that is not a
    directive) joins the unit before it. A paragraph's continuation lines are
    joined with a space; a bullet run's lines stay one line each.
    """
    path = TR_DIR / f"{slug}.ja"
    if not path.is_file():
        raise Bad(f"no translation file {path}")
    text = path.read_text(encoding="utf-8")
    if text.startswith(chr(0xFEFF)):
        text = text[1:]
    title = None
    heads: list[str] = []
    blocks: list[list[str]] = []
    for line in text.splitlines():
        if line.startswith("#T "):
            title = line[3:].strip()
        elif line.startswith("#t "):
            heads.append(line[3:].strip())
        elif line.startswith("#h "):
            blocks.append([line[3:].strip()])
        elif line.strip() == "":
            continue
        elif blocks:
            blocks[-1].append(line.strip())
        else:
            raise Bad(f"{path}: unreadable line {line!r}")
    prose: list[str] = []
    run: list[str] = []
    for block in blocks:
        if all(l.startswith("- ") for l in block):
            if run and len(run) >= 1 and run[-1].startswith("- "):
                run.append(block[0])       # the next bullet of one run
            else:
                if run:
                    prose.append(chr(10).join(run))
                run = [block[0]]           # a new run
            continue
        if run:
            prose.append(chr(10).join(run))
            run = []
        prose.append(" ".join(block))
    if run:
        prose.append(chr(10).join(run))
    if not title:
        raise Bad(f"{path}: no `#T <title>` line")
    return {"title": title, "heads": heads, "prose": prose}


'''


def read_current() -> str:
    return TARGET.read_text(encoding="utf-8")


def verify() -> list[str]:
    """Run the real reader against a synthetic file; report what is wrong."""
    sys.path.insert(0, str(TARGET.parent))
    for mod in [m for m in sys.modules if m == "assemble"]:
        del sys.modules[mod]
    import assemble  # noqa: F401  (imported for its module object)

    problems: list[str] = []
    sample = TR_DIR / "__selftest__.ja"
    lines = [
        "#T Selftest セルフテスト",
        "#t 見出し",
        "#h 最初の段落です。",
        "  続きの行です。",
        "#h - 項目 1",
        "#h - 項目 2",
        "#h 最後の段落です。",
    ]
    sample.write_text(chr(10).join(lines) + chr(10), encoding="utf-8")
    try:
        got = assemble.read_translation("__selftest__")
    finally:
        sample.unlink()
    if got["title"] != "Selftest セルフテスト":
        problems.append(f"title read as {got['title']!r}")
    if got["heads"] != ["見出し"]:
        problems.append(f"headings read as {got['heads']!r}")
    want = ["最初の段落です。 続きの行です。", "- 項目 1" + chr(10) + "- 項目 2", "最後の段落です。"]
    if got["prose"] != want:
        problems.append(f"prose read as {got['prose']!r}, want {want!r}")
    return problems


def rewrite() -> None:
    src = read_current()
    start = src.index("def read_translation(")
    end = src.index("# ── assembly")
    TARGET.write_text(src[:start] + READER + src[end:], encoding="utf-8")


def main(argv: list[str]) -> int:
    if "--verify" not in argv:
        rewrite()
        print(f"rewrote the translation reader of {TARGET.relative_to(ROOT)}")
    problems = verify()
    for p in problems:
        print(f"error: {p}")
    if problems:
        print("fix_reader: FAILED")
        return 1
    print("fix_reader: OK — the reader parses a paragraph, a bullet run and a heading")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
