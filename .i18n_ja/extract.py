#!/usr/bin/env python3
"""Skeleton extractor for the Japanese translation wave.

    python3 .i18n_ja/extract.py <slug>              # show the page's prose units
    python3 .i18n_ja/extract.py <slug> --source     # show its verbatim source block
    python3 .i18n_ja/extract.py --all --plan        # the batch plan of all 264 pages

Copied from the English page, byte for byte, by `assemble.py`; never typed by
hand: the frontmatter (except `title:`), every fenced code block with its info
string, and the API block with its markers.

What a translator writes is only:

  * the Japanese `title:` — English name + Japanese name (`Button ボタン`);
  * one replacement per `##`/`###`/`####` heading except the API block's own
    `## API` / `### Vue` / `### Rust`, in document order;
  * one replacement per prose unit, in document order, as `#h <text>`. A unit
    is a paragraph (one source line) or a bullet run (consecutive `- ` lines).
    A bullet run's replacement carries one `- ` line per English bullet, in
    the same order, and nothing else; tables inside prose stay verbatim and
    are not units.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EN_DIR = ROOT / "docs" / "en" / "components"
HEADING = re.compile(r"^(#{1,6})\s+(.*?)\s*$")


def skeleton(slug: str) -> dict:
    path = EN_DIR / f"{slug}.md"
    if not path.is_file():
        raise SystemExit(f"no such page: {path}")
    lines = path.read_text(encoding="utf-8").split("\n")
    if lines[0] != "---":
        raise SystemExit(f"{path}: no frontmatter")
    close = lines.index("---", 1)
    fm = lines[: close + 1]
    body = lines[close + 1 :]
    api_start = next((i for i, l in enumerate(body) if l.strip() == "<!-- api:start -->"), None)
    api_end = next((i for i, l in enumerate(body) if l.strip() == "<!-- api:end -->"), None)
    if api_start is not None and api_end is None:
        raise SystemExit(f"{path}: the API block does not close")

    headings: list[dict] = []
    units: list[dict] = []
    i = 0
    current = ""
    order = 0
    while i < len(body):
        line = body[i]
        if api_start is not None and i == api_start:
            i = api_end + 1
            continue
        if line.startswith("```"):
            j = i + 1
            while j < len(body) and body[j].strip() != "```":
                j += 1
            i = j + 1
            continue
        m = HEADING.match(line)
        if m:
            if len(m.group(1)) >= 2:
                headings.append({"line": line, "text": m.group(2), "order": order})
            current = m.group(2)
            i += 1
            continue
        if line.strip() == "":
            i += 1
            continue
        if line.lstrip().startswith("|"):
            i += 1  # a table row: verbatim, not prose
            continue
        if line.lstrip().startswith(("- ", "* ")):
            run = [line]
            j = i + 1
            while j < len(body) and body[j].lstrip().startswith(("- ", "* ")):
                run.append(body[j])
                j += 1
            units.append({"kind": "bullets", "lines": run, "heading": current})
            order += 1
            i = j
            continue
        units.append({"kind": "paragraph", "lines": [line], "heading": current})
        order += 1
        i += 1
    return {"slug": slug, "frontmatter": fm, "body": body, "api": [api_start, api_end],
            "headings": headings, "units": units}


def title_of(slug: str) -> str:
    for line in skeleton(slug)["frontmatter"]:
        if line.startswith("title:"):
            return line.split(":", 1)[1].strip()
    return ""


def show_units(slug: str) -> None:
    sk = skeleton(slug)
    print(f"# {slug}  (en title: {title_of(slug)})")
    print(f"# {len(sk['headings'])} heading slot(s), {len(sk['units'])} prose unit(s) to translate")
    unit_at = {u["heading"]: [] for u in sk["units"]}
    printed = 0
    hi = 0
    # walk the body in order, printing headings and units together
    body = sk["body"]
    api_start, api_end = sk["api"]
    ui = 0
    i = 0
    while i < len(body):
        line = body[i]
        if api_start is not None and i == api_start:
            print("\n<<< API BLOCK — copied verbatim by assemble.py, not translated >>>")
            i = api_end + 1
            continue
        if line.startswith("```"):
            j = i + 1
            while j < len(body) and body[j].strip() != "```":
                j += 1
            print(f"<<< code fence {line} ({j - i - 1} lines) — verbatim >>>")
            i = j + 1
            continue
        m = HEADING.match(line)
        if m:
            if len(m.group(1)) >= 2:
                print(f"\n[heading slot {hi}] {line}")
                hi += 1
            i += 1
            continue
        if line.strip() == "":
            i += 1
            continue
        if line.lstrip().startswith("|"):
            i += 1
            continue
        u = sk["units"][ui]
        print(f"\n[unit {ui}] ({u['kind']}, under “{u['heading']}”)")
        for l in u["lines"]:
            print(f"    {l}")
        ui += 1
        if u["kind"] == "bullets":
            i += len(u["lines"])
        else:
            i += 1
    assert ui == len(sk["units"])


def plan() -> None:
    import tomllib

    groups = {}
    for p in sorted(EN_DIR.glob("*.md")):
        text = p.read_text(encoding="utf-8")
        fm = text.split("---")[1]
        g = lambda k: (re.search(r"^\s+" + k + r":\s*(.+)$", fm, re.M) or [None, None])[1]
        key = (g("layer"), g("group") or "flat")
        groups.setdefault(key, []).append(p.stem)
    tax = tomllib.load(open(ROOT / "docs" / "components.toml", "rb"))
    names = {x["id"]: x["titles"]["en"] for x in tax["layer"]}
    names.update({x["id"]: x["titles"]["en"] for x in tax["group"]})
    order = list(names)
    keys = sorted(groups, key=lambda k: (order.index(k[0]), order.index(k[1]) if k[1] in order else 999))
    total = 0
    for n, k in enumerate(keys, 1):
        label = names.get(k[1], "business layer (flat)")
        print(f"B{n:02d}  {names[k[0]]} / {label}: {len(groups[k])}")
        for s in groups[k]:
            print(f"      {s}")
        total += len(groups[k])
    print(f"total {total} page(s) in {len(keys)} batch(es)")


def main(argv: list[str]) -> int:
    if "--all" in argv and "--plan" in argv:
        plan()
        return 0
    if len(argv) < 2:
        print(__doc__)
        return 2
    slug = argv[1]
    if "--json" in argv:
        out = Path(argv[argv.index("--json") + 1])
        out.write_text(json.dumps(skeleton(slug), ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{slug}: -> {out}")
        return 0
    show_units(slug)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
