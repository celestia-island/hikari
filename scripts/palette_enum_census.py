#!/usr/bin/env python3
"""Which hand-written palette `*Class` enums nothing uses any more.

    python3 scripts/palette_enum_census.py

The palette carries 31 hand-written `*Class` enums (74 before the 2026-12
removals; `CodeHighlightClass` came back with the restored code card), a second enum line
parallel to the `include_scss!`-generated ones and -- unlike those -- with
no `ALL`, no sheet pin and no caller inventory. The vue-mirror rewrite moved
most components to `hk-btn`-style literals; the enums that named the older
`hk-button`-style classes stayed behind. This reports, per enum, whether
anything outside `packages/palette/src/classes` still names it.

SCOPE: only enums whose name ends in `Class`. The palette carries 85
`impl UtilityClass` enums; the other 54 -- 53 CSS utility vocabularies
(`Flex`, `Padding`, `ZIndex`, ...) and 1 component class enum without the
suffix (`Footer`, which has a reader) -- are not looked at, and their
readers are not counted here. A census run reading `31 live` says nothing
about any of them. What `live` means here is the mechanism, not a claim
about use: the enum's name occurs as a whole identifier on a `.rs` line
that does not start with `//`, in the files this scan reads (`.rs`/`.md`
under `packages/` and `examples/`, `.md` under `docs/`).
An import, a `<Name>::` use, a bare mention in code and an identifier that
merely shares the spelling all count the same; `.md` prose and `//` lines
are what `comment-only` is. So `live` is an upper bound on "used". (The
five unsuffixed enums retired after #1910 were checked by hand with a
stricter test -- palette-qualified import or `<Name>::` -- because this
scan does not look at them at all.)

The criterion is deliberately NARROW and loud about what it cannot see:

* `dead` -- zero occurrences of the bare identifier in any `.rs` or `.md`
  under `packages/` and `examples/`, and any `.md` under `docs/`, outside
  `palette/src/classes` itself. A `use …::{A, B}` import, a
  `ClassesBuilder::add(X::V)` call and a doc mention all count as uses.
* `comment-only` -- the only occurrences are inside comment lines (`//`,
  `///`, `//!`) or markdown prose. Reported separately: the enum is unused,
  but deleting it means editing the prose that explains why it went.
* `live` -- referenced from code.

What it does NOT decide: that a `dead` enum should be deleted. That needs
`cargo check` on the tree with the enum removed, a look at the sheet it was
paired with, and a call on whether the pairing was the Sort-family shape
(sheet written, component never styled) or merely an unused vocabulary.
What removal involves, measured on a scratch copy: every enum carries TWO
blocks (its `#[derive]` + `impl UtilityClass for X`), some a third
(`impl X { fn all() }`, flagged below), and the `use` / `pub use` lines
that named them go stale -- `cargo check` stays green while the repo's
clippy `-D warnings` turns red, so the removal slice must collect those too.

Exit codes: 0 report produced and `dead` within the baseline; 1 `dead` above
the baseline (a palette enum lost its last reader);
2 the tree cannot be read -- no `palette/src/classes`, no `*Class` enum in
it, or no file outside it to scan (a partial checkout): a report built on a
missing reference side reads as all-dead, which is worse than a refusal, so
the script fails closed there, the way `docs_fences.py` does. All-dead on a
FULL tree is a real answer -- and, since the 2026-12 removal landed with zero
dead, a gate: exit 1 when `dead` exceeds DEAD_BASELINE, so a palette enum that
loses its last reader is named instead of noticed. The constant may only go
DOWN: scripts/tests/palette_enum_census_test.py pins it, so raising it to
silence a fresh dead enum is red. The reference-side guard is about a tree
with no `packages/` at all -- the palette crate's own src/*.rs count as a
reference side, so a palette-only checkout reports honestly rather than
refusing.
"""

from __future__ import annotations
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

def repo_root() -> Path:
    return Path(__file__).resolve().parent.parent

PALETTE_CLASSES = Path("packages/palette/src/classes")
SCAN_ROOTS = ("packages", "examples")
#: Path PARTS skipped, judged relative to the repo root -- an absolute path
#: can legitimately contain any of these (a checkout under /tmp/target/),
#: and filtering on the absolute form silently emptied the scan (rvdecc).
SKIP_PARTS = {"target", "node_modules", ".git", "dist"}
_EXIT_UNREADABLE = 2

def _rel_parts(p: Path, root: Path) -> tuple[str, ...]:
    try:
        return p.relative_to(root).parts
    except ValueError:
        return ()

def _skipped(p: Path, root: Path) -> bool:
    return any(part in SKIP_PARTS for part in _rel_parts(p, root))

def rs_and_md(root: Path) -> list[Path]:
    out: list[Path] = []

    for base in SCAN_ROOTS:
        top = root / base

        if not top.is_dir():
            continue

        for p in sorted(top.rglob("*")):
            if _skipped(p, root):
                continue

            if p.suffix in {".rs", ".md"}:
                out.append(p)

    docs = root / "docs"

    if docs.is_dir():
        for p in sorted(docs.rglob("*.md")):
            if not _skipped(p, root):
                out.append(p)

    return out

def is_palette_classes(p: Path, root: Path) -> bool:
    parts = _rel_parts(p, root)
    return parts[: len(PALETTE_CLASSES.parts)] == PALETTE_CLASSES.parts

def is_comment_line(line: str, suffix: str) -> bool:
    if line.lstrip().startswith("//"):
        return True

    # a trailing `// ...` on a code line is still a code line (the code
    # before it is the reference)
    return suffix == ".md"

@dataclass
class mention:
    path: Path
    line: int
    text: str
    in_comment: bool

@dataclass
class verdict:
    enum: str
    file: Path
    has_all: bool
    uses: list[mention] = field(default_factory = list)

    @property
    def kind(self) -> str:
        if any(not m.in_comment for m in self.uses):
            return "live"

        if self.uses:
            return "comment-only"

        return "dead"

def palette_enums(root: Path) -> list[tuple[str, Path, bool]]:
    out = []
    base = root / PALETTE_CLASSES

    for f in sorted(base.rglob("*.rs")):
        text = f.read_text(encoding = "utf-8", errors = "replace")

        for m in re.finditer(r"^pub enum (\w+Class)\b", text, re.MULTILINE):
            name = m.group(1)
            # the enum's OWN inherent impl block (`impl X {`, not
            # `impl UtilityClass for X {`), found by its closing brace
            head = "impl " + name + " {"
            has_all = False
            k = text.find(head)

            if k >= 0:
                end = text.find("\n}", k)
                block = text[k : end if end >= 0 else len(text)]
                has_all = "fn all(" in block

            out.append((name, f, has_all))

    return out

_IDENT = re.compile(r"[A-Za-z_][A-Za-z0-9_]*")

def index_mentions(names: set[str], files: list[Path], root: Path) -> dict[str, list[mention]]:
    """One pass over every file: every identifier on every line is looked up
    in `names`. A per-name regex sweep read each of the ~2800 files 74 times
    and took ~50 s; this takes well under two."""
    out: dict[str, list[mention]] = {n: [] for n in names}

    for p in files:
        if is_palette_classes(p, root):
            continue

        try:
            lines = p.read_text(encoding = "utf-8", errors = "replace").splitlines()
        except OSError:
            continue

        suffix = p.suffix

        for i, line in enumerate(lines, 1):
            for ident in set(_IDENT.findall(line)):
                if ident in out:
                    out[ident].append(mention(p, i, line.strip()[: 100], is_comment_line(line, suffix)))

    return out

#: The ratchet. `dead` is the only bucket the removal slice moves, and it
#: only ever shrinks: an enum that comes back from the dead is a new use,
#: and one that appears dead for the first time is a regression this pin
#: names. To lower it after a removal batch, edit the constant here AND
#: `COMMITTED_DEAD_BASELINE` in scripts/tests/palette_enum_census_test.py
#: (that test pins the value, so raising it to silence a dead enum is red).
DEAD_BASELINE = 0

#: The enum count this file's own docstring states -- PARSED from the prose,
#: not a second copy, so the docstring is the only place the figure lives.
#: Checked against what the scan found: a removal that forgets the prose
#: reds the run (the 2026-12 removals took 74 -> 36 -> 34 -> 31, and the restored
#: code card took it back to 32, and retiring `FilterClass` (its only reader
#: was this guard-set contract test) took it to 31).
#: Anchored to the opening sentence (multiline, with the `*Class` token) so a
#: later sentence carrying the same words cannot be picked up instead; `or ""`
#: keeps `python -OO` (no `__doc__`) on the -1 refusal path instead of a crash.
_DOC_COUNT = re.search(r"^The palette carries (\d+) hand-written `\*Class` enums", __doc__ or "", re.MULTILINE)
DOCSTRING_ENUM_COUNT = int(_DOC_COUNT.group(1)) if _DOC_COUNT else -1

#: Same for the SCOPE paragraph's figures ("carries 85 ... 53 CSS utility
#: ... 1 component class enum"): parsed, not copied, so the prose is their
#: only home.
_SCOPE_RE = r"carries (\d+)\s+`impl UtilityClass` enums.*?(\d+)\s+CSS utility.*?(\d+)\s+component class enums?"
_SCOPE = re.search(_SCOPE_RE, __doc__ or "", re.DOTALL)
#: (total impl UtilityClass, CSS utility vocabularies, unsuffixed component class enums)
#: -- all three parsed from the SCOPE paragraph. The script holds no copy;
#: the test has its own tree-side figures, which is the ratchet against
#: tree and prose drifting together.
DOCSTRING_SCOPE = (int(_SCOPE.group(1)), int(_SCOPE.group(2)), int(_SCOPE.group(3))) if _SCOPE else (-1, -1, -1)

def _pin_check(dead: list[verdict]) -> int:
    if len(dead) <= DEAD_BASELINE:
        return 0

    print(f"palette_enum_census: {len(dead)} dead enums, baseline {DEAD_BASELINE} -- a palette *Class enum lost its last reader:", file = sys.stderr)

    for r in dead:
        print(f"  {r.enum}", file = sys.stderr)

    return 1

def main() -> int:
    root = repo_root()
    enums = palette_enums(root)

    if not enums:
        print(f"palette_enum_census: no *Class enum under {root / PALETTE_CLASSES} -- tree unreadable or moved", file = sys.stderr)
        return _EXIT_UNREADABLE

    files = rs_and_md(root)

    if not any(not is_palette_classes(p, root) for p in files):
        # No file outside palette/src/classes to scan: every enum would read
        # as dead. Refuse -- a report built on a missing reference side is
        # worse than no report.
        msg = f"palette_enum_census: nothing to scan outside {PALETTE_CLASSES} under {root} -- partial checkout?"
        print(msg, file = sys.stderr)
        return _EXIT_UNREADABLE

    index = index_mentions({n for n, _, _ in enums}, files, root)
    rows = [verdict(n, f.relative_to(root), a, index[n]) for n, f, a in enums]
    by: dict[str, list[verdict]] = {"dead": [], "comment-only": [], "live": []}

    for r in rows:
        by[r.kind].append(r)

    if -1 in DOCSTRING_SCOPE:
        # Same fail-closed shape as the first-line figure: an unreadable SCOPE
        # paragraph is a refusal, not a silent skip.
        msg = "palette_enum_census: the SCOPE paragraph's figures are unreadable -- restore the 'carries N ... CSS utility ... component class enum(s)' sentences"
        print(msg, file = sys.stderr)
        return 1

    if len(rows) != DOCSTRING_ENUM_COUNT:
        # MUT: docstring-count-drift -- the docstring's figure is pinned to the
        # tree: removing an enum without editing the docstring reds this run.
        msg = f"palette_enum_census: found {len(rows)} *Class enums, this file's docstring says {DOCSTRING_ENUM_COUNT} -- edit the docstring's first paragraph"
        print(msg, file = sys.stderr)
        return 1

    print(f"palette *Class enums: {len(rows)}  (live {len(by['live'])}, comment-only {len(by['comment-only'])}, dead {len(by['dead'])})")
    print()
    print("dead -- zero mentions outside palette/src/classes:")

    for r in by["dead"]:
        note = "  (has impl X { fn all() }: remove it too)" if r.has_all else ""
        print(f"  {r.enum:26s} {r.file}{note}")

    print()
    print("comment-only -- unused, but prose names it:")

    for r in by["comment-only"]:
        where = ", ".join(f"{m.path.relative_to(root)}:{m.line}" for m in r.uses[:3])
        note = "  (has impl X { fn all() }: remove it too)" if r.has_all else ""
        print(f"  {r.enum:26s} {where}{note}")

    print()
    print("live -- referenced from code:")

    for r in by["live"]:
        code = [m for m in r.uses if not m.in_comment]
        print(f"  {r.enum:26s} {len(code):3d} code refs  e.g. {code[0].path.relative_to(root)}:{code[0].line}")

    return _pin_check(by["dead"])

if __name__ == "__main__":
    sys.exit(main())
