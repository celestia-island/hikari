#!/usr/bin/env python3
"""Page-body parity between the two surface renderers.

    python3 scripts/surface_parity.py --check          # render both, compare
    python3 scripts/surface_parity.py --selftest       # offline, no repository
    python3 scripts/surface_parity.py --rust A --vue B # compare two captures

"Page-body equivalence" is defined in `packages/surface/fixtures/README.md` and
implemented here. In one sentence: after normalization the two trees must be
ISOMORPHIC — the same element sequence, the same tag names, the same
`data-surface-node` seats, the same attribute sets, the same text — apart from
the entries in `packages/surface/fixtures/known-divergences.json`, each of which
names a normalized path, records what BOTH sides emit there, and is a RATCHET: a
listed divergence that is no longer observable fails the check just as loudly as
a new unlisted one.

Normalization (the only differences the comparison forgives):

* comment nodes are dropped — Vue's SSR emits `<!--[-->` / `<!--]-->` / `<!---->`
  around every slot, which is a serialization protocol, not page body;
* empty attribute values are dropped — Vue writes `style=""` where a component
  passes an empty style object, and an empty attribute has no rendering effect;
* attributes are compared as a SET, so source order is irrelevant;
* `class` is split on whitespace, empty tokens dropped, and the rest compared as
  a sorted set, so a class-word reordering is EQUAL (and a renamed class is not);
* text is whitespace-collapsed, and text empty after collapsing is dropped (Vue
  emits the slot-boundary whitespace as text nodes).

Everything else is compared exactly. That is deliberately stricter than a
screenshot diff and stricter than a string diff: a renamed class, a dropped
attribute, a reordered element or a changed glyph all fail.

Exit codes: 0 the two pages agree, 1 they do not (or a divergence entry went
stale), 2 usage or an unreadable input.
"""

from __future__ import annotations

import argparse
import io
import json
import os
import re
import subprocess
import sys
import tempfile
from contextlib import redirect_stdout
from html.parser import HTMLParser
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
FIXTURE = REPO_ROOT / "packages" / "surface" / "fixtures" / "batch1.surface.json"
DIVERGENCES = REPO_ROOT / "packages" / "surface" / "fixtures" / "known-divergences.json"

VOID = frozenset(
    "area base br col embed hr img input link meta param source track wbr".split()
)


class Node:
    """One normalized element. Text children are plain `str` entries."""

    __slots__ = ("tag", "attrs", "classes", "children", "parent")

    def __init__(self, tag: str, attrs: dict, parent) -> None:
        self.tag = tag
        self.parent = parent
        self.children = []
        raw_class = attrs.pop("class", "")
        self.classes = sorted({token for token in raw_class.split() if token})
        # An empty attribute value carries no rendering information; Vue writes
        # `style=""` whenever a component hands it an empty style object.
        self.attrs = {name: value for name, value in attrs.items() if value != ""}

    @property
    def seat(self):
        return self.attrs.get("data-surface-node")

    def label(self) -> str:
        seat = self.seat
        classes = "".join("." + name for name in self.classes)
        return self.tag + classes + ("[" + seat + "]" if seat else "")


class _Builder(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.root = Node("#document", {}, None)
        self._stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = Node(tag, {name: value or "" for name, value in attrs}, self._stack[-1])
        self._stack[-1].children.append(node)
        if tag not in VOID:
            self._stack.append(node)

    def handle_startendtag(self, tag, attrs):
        node = Node(tag, {name: value or "" for name, value in attrs}, self._stack[-1])
        self._stack[-1].children.append(node)

    def handle_endtag(self, tag):
        for index in range(len(self._stack) - 1, 0, -1):
            if self._stack[index].tag == tag:
                del self._stack[index:]
                return
        # A stray close tag: leave the stack alone rather than guessing.

    def handle_data(self, data):
        self._stack[-1].children.append(data)

    def handle_comment(self, data):
        # Vue's SSR slot protocol — never page body.
        return


def parse(markup: str) -> Node:
    builder = _Builder()
    builder.feed(markup)
    builder.close()
    return builder.root


def _collapse(text: str) -> str:
    return re.sub(r"\s+", " ", text.replace("\u00a0", " ")).strip()


def normalize(node: Node) -> Node:
    """Collapse text and drop the whitespace a slot boundary leaves behind."""
    kept = []
    for child in node.children:
        if isinstance(child, str):
            text = _collapse(child)
            if text:
                kept.append(text)
            continue
        normalize(child)
        kept.append(child)
    node.children = kept
    return node


def compare(a: Node, b: Node, path: str, diffs, ignore) -> None:
    """Collect every normalized difference between two subtrees."""
    if path in ignore:
        return
    if a.tag != b.tag:
        diffs.append("%s: tag %r != %r" % (path, a.tag, b.tag))
        return
    if a.classes != b.classes:
        extra = sorted(set(a.classes) - set(b.classes))
        missing = sorted(set(b.classes) - set(a.classes))
        detail = []
        if extra:
            detail.append("rust-only " + repr(extra))
        if missing:
            detail.append("vue-only " + repr(missing))
        diffs.append("%s: class set differs (%s)" % (path, ", ".join(detail)))
    if a.attrs != b.attrs:
        extra = sorted(set(a.attrs) - set(b.attrs))
        missing = sorted(set(b.attrs) - set(a.attrs))
        changed = sorted(
            name for name in set(a.attrs) & set(b.attrs) if a.attrs[name] != b.attrs[name]
        )
        detail = []
        if extra:
            detail.append("rust-only " + repr(extra))
        if missing:
            detail.append("vue-only " + repr(missing))
        for name in changed:
            detail.append("%s: %r != %r" % (name, a.attrs[name], b.attrs[name]))
        diffs.append("%s: attributes differ (%s)" % (path, ", ".join(detail)))

    if len(a.children) != len(b.children):
        diffs.append(
            "%s: child count %d != %d (%s vs %s)"
            % (path, len(a.children), len(b.children),
               _describe(a.children), _describe(b.children))
        )
        return

    for index, (left, right) in enumerate(zip(a.children, b.children)):
        child_path = "%s > %s" % (path, _child_label(left, right, index))
        if isinstance(left, str) or isinstance(right, str):
            if left != right:
                diffs.append("%s: text %r != %r" % (child_path, left, right))
            continue
        compare(left, right, child_path, diffs, ignore)


def _child_label(left, right, index: int) -> str:
    for side in (left, right):
        if isinstance(side, Node):
            return side.label()
    return "#text[%d]" % index


def _describe(children) -> str:
    parts = [child.label() if isinstance(child, Node) else repr(child) for child in children]
    return "[" + ", ".join(parts) + "]"


def collect_paths(node: Node, path: str, out: dict) -> None:
    out[path] = node
    for child in node.children:
        if isinstance(child, Node):
            collect_paths(child, path + " > " + child.label(), out)


def load_divergences(path: Path) -> list:
    if not path.is_file():
        return []
    raw = json.loads(path.read_text(encoding="utf-8"))
    entries = raw.get("divergences", [])
    for entry in entries:
        for key in ("path", "reason", "rust", "vue"):
            if key not in entry:
                raise SystemExit(
                    "error: %s: divergence is missing %r: %s" % (path, key, entry)
                )
    return entries


def check(rust_html: str, vue_html: str, divergences) -> int:
    rust = normalize(parse(rust_html))
    vue = normalize(parse(vue_html))

    ignore = {entry["path"] for entry in divergences}
    diffs = []
    compare(rust, vue, "#document", diffs, ignore)

    # The ratchet: an entry that no longer describes a real divergence silently
    # widens the allowance for every future change, so it must be REMOVED, not
    # carried.
    rust_paths = {}
    vue_paths = {}
    collect_paths(rust, "#document", rust_paths)
    collect_paths(vue, "#document", vue_paths)
    stale = []
    for entry in divergences:
        path = entry["path"]
        if path not in rust_paths and path not in vue_paths:
            stale.append(path + ": neither side has this path any more")
            continue
        if path in rust_paths and path in vue_paths:
            sub = []
            compare(rust_paths[path], vue_paths[path], path, sub, set())
            if not sub:
                stale.append(path + ": both sides now agree — remove the entry")

    for line in diffs:
        print("diff: " + line)
    for line in stale:
        print("stale: " + line)
    stale_paths = {line.split(":")[0] for line in stale}
    for entry in divergences:
        if entry["path"] not in stale_paths:
            print("known: %s — %s" % (entry["path"], entry["reason"]))

    if diffs or stale:
        print(
            "surface-parity: FAIL (%d diff, %d stale, %d known)"
            % (len(diffs), len(stale), len(divergences))
        )
        return 1
    print(
        "surface-parity: OK (0 diff, %d known divergence(s), %d nodes compared)"
        % (len(divergences), _count(rust))
    )
    return 0


def _count(node: Node) -> int:
    return 1 + sum(_count(child) for child in node.children if isinstance(child, Node))


# ---------------------------------------------------------------------------
# Rendering each side
# ---------------------------------------------------------------------------


def render_rust(fixture: Path) -> str:
    command = [
        "cargo", "run", "--quiet", "-p", "hikari-surface",
        "--example", "dump_fixture", "--features", "render", "--", str(fixture),
    ]
    result = subprocess.run(command, cwd=REPO_ROOT, capture_output=True, text=True)
    if result.returncode != 0:
        raise SystemExit("error: the Rust render failed:\n" + result.stderr)
    return result.stdout


def render_vue(fixture: Path) -> str:
    """Run the SSR dump test with `HIKARI_SURFACE_DUMP` pointed at a temp file."""
    handle, name = tempfile.mkstemp(suffix=".surface.html")
    os.close(handle)
    target = Path(name)
    env = dict(os.environ, HIKARI_SURFACE_DUMP=str(target))
    result = subprocess.run(
        ["./node_modules/.bin/vitest", "run", "src/surface/HkSurfaceHost.ssr.test.tsx"],
        cwd=REPO_ROOT / "packages" / "vue",
        capture_output=True,
        text=True,
        env=env,
    )
    if result.returncode != 0:
        raise SystemExit("error: the Vue render failed:\n" + result.stdout[-4000:])
    try:
        return target.read_text(encoding="utf-8")
    except FileNotFoundError:
        raise SystemExit(
            "error: the Vue dump test ran but wrote nothing — HIKARI_SURFACE_DUMP "
            "did not reach it"
        )
    finally:
        target.unlink(missing_ok=True)


# ---------------------------------------------------------------------------
# Self-test: the assertions are about the COMPARATOR, not about hikari
# ---------------------------------------------------------------------------

RUST_SAMPLE = (
    '<div class="hk-surface" data-surface-id="s1">'
    '<div class="hk-flex hk-flex-col gap-4" data-surface-node="root">'
    '<p class="hk-card">Hello</p>'
    "</div></div>"
)

VUE_SAME = (
    '<div class="hk-surface" data-surface-id="s1">'
    '<div class="gap-4 hk-flex hk-flex-col" data-surface-node="root">'
    '<!--[--><p class="hk-card" style="">Hello</p><!--]--><!---->'
    "</div></div>"
)

VUE_REORDERED = VUE_SAME.replace(
    '<div class="gap-4 hk-flex hk-flex-col" data-surface-node="root">',
    '<div class="hk-flex gap-4 hk-flex-col" data-surface-node="root" style="">',
)
VUE_RENAMED_CLASS = VUE_SAME.replace("hk-card", "hk-card-body", 1)
VUE_EXTRA_ATTR = VUE_SAME.replace('data-surface-id="s1"', 'data-surface-id="s1" role="main"')
VUE_NO_SEAT = VUE_SAME.replace('data-surface-node="root"', "")

# The normalized path of the sample's inner element, exactly as
# collect_paths builds it: sorted class words, then the seat in brackets.
SEAT_PATH = "#document > div.hk-surface > div.gap-4.hk-flex.hk-flex-col[root]"


def selftest() -> int:
    failures = []

    def expect(name: str, rust: str, vue: str, should_pass: bool) -> None:
        code = _quiet(rust, vue, [])
        if should_pass and code != 0:
            failures.append(name + ": expected EQUAL, got a difference")
        if not should_pass and code == 0:
            failures.append(name + ": expected a DIFFERENCE, got EQUAL")

    # MUT:class-order — a class-word reordering is NOT a difference.
    expect("class-word order", RUST_SAMPLE, VUE_REORDERED, True)
    # MUT:comment — Vue's SSR slot markers are not page body.
    expect("ssr comments", RUST_SAMPLE, VUE_SAME, True)
    # MUT:empty-attr — `style=""` carries nothing.
    expect("empty style attribute", RUST_SAMPLE, VUE_SAME, True)
    # MUT:whitespace — collapsed whitespace is not a difference.
    expect(
        "whitespace",
        RUST_SAMPLE.replace("Hello", "Hello "),
        VUE_SAME.replace("Hello", "  Hello"),
        True,
    )
    # MUT:class-name — a renamed class WORD is a difference.
    expect("renamed class", RUST_SAMPLE, VUE_RENAMED_CLASS, False)
    # MUT:attr — an added attribute is a difference.
    expect("extra attribute", RUST_SAMPLE, VUE_EXTRA_ATTR, False)
    # MUT:seat — the alignment key itself must be present on both sides.
    expect("missing seat", RUST_SAMPLE, VUE_NO_SEAT, False)
    # MUT:text — a changed text node is a difference.
    expect("changed text", RUST_SAMPLE, VUE_SAME.replace("Hello", "Goodbye"), False)

    # MUT:ratchet — a divergence entry both sides now satisfy is STALE.
    code = _quiet(
        RUST_SAMPLE,
        VUE_SAME,
        [{"path": "#document > div.hk-surface[s1]", "reason": "x", "rust": "", "vue": ""}],
    )
    if code == 0:
        failures.append("ratchet: a satisfied divergence entry must fail as stale")
    # MUT:divergence — an entry that DOES describe a difference suppresses it.
    # The sample below really differs at SEAT_PATH (the Vue side renames a
    # class word), so the entry is doing work rather than merely sitting there.
    code = _quiet(
        RUST_SAMPLE,
        VUE_RENAMED_CLASS,
        [{"path": SEAT_PATH, "reason": "x", "rust": "", "vue": ""}],
    )
    if code != 0:
        failures.append("divergence: a listed path must be skipped")
    # MUT:divergence-path — an entry naming a path neither side has is stale.
    code = _quiet(
        RUST_SAMPLE,
        VUE_SAME,
        [{"path": "#document > p.nope", "reason": "x", "rust": "", "vue": ""}],
    )
    if code == 0:
        failures.append("divergence: an unmatched path must fail as stale")

    if failures:
        for failure in failures:
            print("selftest: " + failure)
        print("selftest: FAIL (%d)" % len(failures))
        return 1
    print("selftest: OK (8 differential controls + 3 ratchet controls)")
    return 0


def _quiet(rust: str, vue: str, divergences) -> int:
    with redirect_stdout(io.StringIO()):
        return check(rust, vue, divergences)


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check", action="store_true", help="render both sides and compare (the default)")
    parser.add_argument("--selftest", action="store_true", help="offline comparator self-test")
    parser.add_argument("--rust", type=Path, help="compare a captured Rust render instead of running it")
    parser.add_argument("--vue", type=Path, help="compare a captured Vue render instead of running it")
    parser.add_argument("--fixture", type=Path, default=FIXTURE, help=argparse.SUPPRESS)
    parser.add_argument("--divergences", type=Path, default=DIVERGENCES, help=argparse.SUPPRESS)
    args = parser.parse_args(argv)

    if args.selftest:
        return selftest()

    if (args.rust is None) != (args.vue is None):
        print("error: --rust and --vue go together")
        return 2

    try:
        divergences = load_divergences(args.divergences)
    except (OSError, json.JSONDecodeError) as error:
        print("error: cannot read %s: %s" % (args.divergences, error))
        return 2

    if args.rust and args.vue:
        try:
            rust_html = args.rust.read_text(encoding="utf-8")
            vue_html = args.vue.read_text(encoding="utf-8")
        except OSError as error:
            print("error: %s" % error)
            return 2
    else:
        if not args.fixture.is_file():
            print("error: %s is not a file" % args.fixture)
            return 2
        rust_html = render_rust(args.fixture)
        vue_html = render_vue(args.fixture)

    return check(rust_html, vue_html, divergences)


if __name__ == "__main__":
    sys.exit(main())
