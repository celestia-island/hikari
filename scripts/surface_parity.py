#!/usr/bin/env python3
"""Page-body parity between the two surface renderers.

    python3 scripts/surface_parity.py --check          # render both, compare
    python3 scripts/surface_parity.py --selftest       # offline, no repository
    python3 scripts/surface_parity.py --rust A --vue B # compare two captures

"Page-body equivalence" is defined in `packages/surface/fixtures/README.md` and
implemented here. In one sentence: after normalization the two trees must be
ISOMORPHIC — the same element sequence, the same tag names in their ORIGINAL
spelling, the same `data-surface-node` seats, the same attribute sets, the
same class sets, the same text — apart from the EXACT differences recorded in
`packages/surface/fixtures/known-divergences.json`.

# How a known divergence is excused

An entry names a normalized `path` and a list of `differences`. Each difference
records what BOTH sides emit there:

    {"kind": "class",  "rust": ["a", "b"], "vue": ["c"]}
    {"kind": "tag",    "rust": "div",       "vue": "svg"}
    {"kind": "attr",   "name": "style",     "rust": "...", "vue": null}
    {"kind": "text",   "rust": "...",       "vue": "..."}
    {"kind": "children", "rust": 1,         "vue": 2}

The comparator compares that path EXACTLY like every other path and drops
only a difference whose signature equals a recorded one. So on a listed path:

* a changed tag, an added attribute, a renamed class word, changed text or a
  changed child count still FAILS unless that precise difference is recorded;
* the recorded values are what the check MATCHES AGAINST, so an entry that
  lies about what it excuses matches nothing and the real difference is
  reported — the `rust` / `vue` fields cannot rot into decoration.

A recorded difference that no longer shows up makes its entry STALE and fails
the check, so an allowance cannot outlive the bug it documents.

## Normalization — the ONLY differences forgiven globally

* tag and attribute NAMES keep their ORIGINAL SPELLING. `html.parser` lowercases
  both, which made `viewBox` and `viewbox` compare EQUAL. They are different
  attribute names in the two documents (and `viewBox` is the SVG one), so that
  equality was a FALSE GREEN: the comparator reported two different pages as the
  same page. The original text is recovered from
  `HTMLParser.get_starttag_text()` and used for the stored names; the control
  `viewbox case` below pins that the pair FAILS;
* comment nodes are dropped — Vue's SSR emits `<!--[-->` / `<!--]-->` / `<!---->`
  around every slot, which is a serialization protocol, not page body;
* EMPTY attribute values are NOT dropped: `disabled=""`, `hidden=""` and
  `aria-hidden=""` are load-bearing too, so presence participates in the
  comparison. The one exemption is `style=""` (Vue writes it for an empty
  style object and it paints nothing), named once in `_NON_RENDERING_EMPTY`;
* attributes are compared as a SET, so source order is irrelevant;
* `class` is split on whitespace, empty tokens dropped, and the rest compared as
  a sorted set, so a class-word reordering is EQUAL (and a renamed class is not);
* text is whitespace-collapsed, and text empty after collapsing is dropped.

Exit codes: 0 the two pages agree, 1 they do not (or a divergence went stale),
2 usage or an unreadable input.
"""

from __future__ import annotations

import argparse
import hashlib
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

# The ONE attribute this comparator treats as a rendering no-op when it is
# EMPTY: Vue writes `style=""` when a component passes an empty style object,
# and an empty style block paints nothing. Every other empty value takes part
# in the comparison — most are boolean/presence attributes (`disabled=""`,
# `hidden=""`, `aria-hidden=""`), and some are load-bearing strings
# (`title=""`, `value=""`, `src=""`), which is why the exemption is a
# one-name set rather than a rule about emptiness.
_NON_RENDERING_EMPTY = frozenset({"style"})


def _style_declarations(value):
    """The `style` declarations of an attribute, as an ORDERED sequence.

    The two renderers write the same declarations through different
    serializers: Vue passes a style OBJECT and its SSR writer joins the
    entries with a trailing semicolon (`width:40px;`), while the vdom joins
    them without one (`width:40px`). Both paint identically — a trailing
    semicolon starts an empty declaration, which CSS ignores — so comparing
    the raw string reported a styling difference where there is none.

    # Why ORDER IS KEPT

    A set or a property map erases the order, and CSS order is meaning:
    `margin:0;margin-top:8px` and `margin-top:8px;margin:0` are different
    pages because `margin` is a SHORTHAND that the later declaration resets.
    Measured: a set called that pair EQUAL. Reproducing the full cascade
    would mean carrying a shorthand/longhand table, which is far beyond what
    a comparator over two renderers' inline styles needs — so the sequence is
    compared as written.

    Only the SEPARATOR convention is forgiven: empty entries (the trailing
    semicolon, and any `;;`) are dropped. Every declaration still has to match
    on name AND value AND position.

    This is deliberately NOT a blanket `style` exemption.
    """
    declarations = []
    for part in value.split(';'):
        part = part.strip()
        if not part:
            continue
        name, _, raw = part.partition(':')
        declarations.append((name.strip(), raw.strip()))
    return declarations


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
        # `class` is a LIST attribute whose value is a token SET, so it is split
        # out of `attrs` and lives in `classes`. It is popped BY ITS STORED NAME,
        # which is the source spelling after the case recovery — spelling the
        # key `"class"` here would miss a document that wrote `CLASS` and leave
        # the same tokens in BOTH `classes` and `attrs`, i.e. compare one value
        # as two.
        raw_class = ""
        for name in [key for key in attrs if key.lower() == "class"]:
            raw_class = attrs.pop(name)
        self.classes = sorted({token for token in raw_class.split() if token})
        # An empty attribute value is NOT ignored: `disabled=""`, `hidden=""` and
        # `aria-hidden=""` are LOAD-BEARING boolean attributes, and dropping them
        # made <button disabled=""> compare equal to an enabled one (measured in
        # review round 2). Presence is part of the page body, so an empty value is
        # kept as an empty string and compared like any other; a name present on
        # one side only is a diff.
        #
        # The one shape that genuinely carries nothing is Vue's `style=""`,
        # emitted when a component hands it an empty style object. That is the
        # whole exemption.
        self.attrs = {
            name: value
            for name, value in attrs.items()
            if not (value == "" and name in _NON_RENDERING_EMPTY)
        }

    @property
    def seat(self):
        return self.attrs.get("data-surface-node")

    def label(self) -> str:
        seat = self.seat
        classes = "".join("." + name for name in self.classes)
        return self.tag + classes + ("[" + seat + "]" if seat else "")


#
# THE CASE PROBLEM. `html.parser` hands the callback a LOWERCASED tag and
# lowercased attribute names, so a renderer that emitted `viewbox` instead of
# `viewBox` compared EQUAL to one that emitted the real one. That is a real
# difference, not a spelling nit: the two documents declare DIFFERENT attribute
# names, and on SVG the conventional one is `viewBox` (a case-sensitive
# camelCase attribute in the SVG namespace). A consumer that repairs the case and
# one that does not are two different documents, so a comparator that cannot tell
# them apart is blind to a whole class of difference between the two renderers. `get_starttag_text()` returns the SOURCE spelling of the tag being
# processed, which is what the recovery below reads. Measured shape:
#
#     handle_starttag('svg', [('viewbox', '0 0 24 24')])   # lowercased
#     get_starttag_text() == '<svg viewBox="0 0 24 24">'    # original
#
# The recovery is deliberately NAME-ONLY. Values are NOT re-read from the raw
# text: `attrs` is the entity-decoded (and quote-normalized) form, and taking
# values from the raw text would compare `&amp;` against `&`.
_OPEN_TAG_RE = re.compile(r"^<\s*([A-Za-z_:][-A-Za-z0-9_:.]*)")
_RAW_ATTR_RE = re.compile(
    r"([^\s/>=]+)"                                     # the name (group 1)
    r"(?:\s*=\s*(?:\"[^\"]*\"|'[^']*'|[^\s>]*))?"   # optional value
)


def _original_spelling(raw):
    """The (tag, {lowercased name: original name}) pair from a start tag's text.

    Returns `(None, {})` when the text is unusable, in which case the caller
    keeps `html.parser`'s lowercased form — the recovery never invents a name.
    """
    if not raw:
        return None, {}
    match = _OPEN_TAG_RE.match(raw)
    if match is None:
        return None, {}
    tag = match.group(1)
    rest = raw[match.end():].rstrip()
    if rest.endswith(">"):
        rest = rest[:-1]
    if rest.endswith("/"):
        rest = rest[:-1]
    names = {}
    for attr in _RAW_ATTR_RE.finditer(rest):
        name = attr.group(1)
        names.setdefault(name.lower(), name)
    return tag, names


class _Builder(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.root = Node("#document", {}, None)
        self._stack = [self.root]

    def _node(self, tag: str, attrs) -> Node:
        original_tag, original_names = _original_spelling(self.get_starttag_text())
        stored = {}
        for name, value in attrs:
            original = original_names.get(name.lower(), name)
            # A duplicated attribute keeps its FIRST value, as a browser does.
            stored.setdefault(original, value or "")
        return Node(original_tag or tag, stored, self._stack[-1])

    def handle_starttag(self, tag, attrs):
        node = self._node(tag, attrs)
        self._stack[-1].children.append(node)
        # `VOID` membership is decided on the LOWERCASED name: voidness is a
        # property of the element, not of how it was spelled.
        if tag.lower() not in VOID:
            self._stack.append(node)

    def handle_startendtag(self, tag, attrs):
        node = self._node(tag, attrs)
        self._stack[-1].children.append(node)

    def handle_endtag(self, tag):
        # End tags match case-insensitively (HTML's own rule), so `</DIV>` closes
        # a `<div>`. The OPEN tag is what carries the case the comparison is
        # about, and it is recorded there.
        lowered = tag.lower()
        for index in range(len(self._stack) - 1, 0, -1):
            if self._stack[index].tag.lower() == lowered:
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


# ---------------------------------------------------------------------------
# The per-difference allowance
# ---------------------------------------------------------------------------


class Allowance:
    """The exact differences one path is permitted to show."""

    __slots__ = ("path", "reason", "signatures", "used")

    def __init__(self, entry: dict) -> None:
        self.path = entry["path"]
        self.reason = entry["reason"]
        self.signatures = set()
        self.used = set()
        for difference in entry["differences"]:
            self.signatures.add(_signature(difference))

    def excuse(self, difference: dict) -> bool:
        """Is this exact difference recorded? Marks it used when it is."""
        signature = _signature(difference)
        if signature in self.signatures:
            self.used.add(signature)
            return True
        return False

    def stale(self) -> list:
        return [s for s in self.signatures if s not in self.used]


# The difference kinds `load_allowances` accepts, in the list the loader and
# the selftest both read — no second copy to drift.
_SIGNATURE_KINDS = ("tag", "class", "attr", "text", "children", "tail")

# The fields `_signature` reads for each kind. An entry missing one of these
# cannot match anything, so the loader refuses it instead of admitting an entry
# that is dead on arrival.
_SIGNATURE_FIELDS = {
    "tag": ("rust", "vue"),
    "class": ("rust", "vue"),
    "attr": ("name", "rust", "vue"),
    "text": ("rust", "vue"),
    "children": ("rust", "vue"),
    "tail": ("side", "index", "child", "rust", "vue"),
}


def _signature(difference: dict) -> str:
    """A comparable, human-readable identity for one recorded difference."""
    kind = difference["kind"]
    if kind == "tail":
        # The digest is part of the identity: an entry that lies about
        # `rust`/`vue` produces a different signature, matches nothing, and
        # the real difference is reported.
        return "tail %s[%d]: %r %r/%r" % (
            difference["side"],
            difference["index"],
            difference["child"],
            difference.get("rust"),
            difference.get("vue"),
        )
    if kind == "attr":
        return "attr %s: %r / %r" % (difference["name"], difference["rust"], difference["vue"])
    return "%s: %r / %r" % (kind, difference["rust"], difference["vue"])


def load_allowances(path: Path) -> dict:
    """Read the divergence table, validating it as we go."""
    if not path.is_file():
        return {}
    raw = json.loads(path.read_text(encoding="utf-8"))
    entries = raw.get("divergences", [])
    allowances = {}
    for entry in entries:
        for key in ("path", "reason", "differences"):
            if key not in entry:
                raise SystemExit(
                    "error: %s: divergence is missing %r: %s" % (path, key, entry)
                )
        if not isinstance(entry["differences"], list) or not entry["differences"]:
            raise SystemExit(
                "error: %s: %s must record at least one difference"
                % (path, entry["path"]),
            )
        for difference in entry["differences"]:
            kind = difference.get("kind")
            if kind not in _SIGNATURE_KINDS:
                raise SystemExit(
                    "error: %s: %s has unknown difference kind %r"
                    % (path, entry["path"], kind),
                )
            # Every field `_signature` reads must be present. A missing one would
            # raise at comparison time at best, and at worst build a signature the
            # real difference can never equal — an entry that is dead on arrival
            # looks exactly like an entry that is working, until the day it is
            # needed.
            for key in _SIGNATURE_FIELDS[kind]:
                if key not in difference:
                    raise SystemExit(
                        "error: %s: %s records a %s difference without %r"
                        % (path, entry["path"], kind, key),
                    )
        if entry["path"] in allowances:
            raise SystemExit(
                "error: %s: %s appears twice" % (path, entry["path"]),
            )
        allowances[entry["path"]] = Allowance(entry)
    return allowances


def compare(a: Node, b: Node, path: str, diffs, allowances) -> None:
    """Collect every normalized difference between two subtrees.

    The allowance is consulted PER DIFFERENCE, never to skip a path: this
    function compares a listed path exactly as it compares any other, and
    drops only a difference whose signature a recorded entry matches.
    """
    allowance = allowances.get(path)

    def excused(difference: dict) -> bool:
        return allowance is not None and allowance.excuse(difference)

    if a.tag != b.tag:
        if not excused({"kind": "tag", "rust": a.tag, "vue": b.tag}):
            diffs.append("%s: tag %r != %r" % (path, a.tag, b.tag))
        # DELIBERATELY falls through. Excusing the tag says the two elements
        # stand in for one another; it does NOT say their classes, attributes,
        # text or children are uninteresting. Children stay aligned BY INDEX,
        # which is what makes a subtree below an excused tag comparable at all
        # (the retired emptyState allowance used to excuse a differently-named
        # host element; the two sides now both draw `span.hk-icon.hk-icon-32`).
        # Returning here is the round-1 bug: five real injections inside the
        # icon subtree came back green because of exactly this line.

    if a.classes != b.classes:
        rust_only = sorted(set(a.classes) - set(b.classes))
        vue_only = sorted(set(b.classes) - set(a.classes))
        if not excused({"kind": "class", "rust": rust_only, "vue": vue_only}):
            detail = []
            if rust_only:
                detail.append("rust-only " + repr(rust_only))
            if vue_only:
                detail.append("vue-only " + repr(vue_only))
            diffs.append("%s: class set differs (%s)" % (path, ", ".join(detail)))

    for name in sorted(set(a.attrs) | set(b.attrs)):
        left = a.attrs.get(name)
        right = b.attrs.get(name)
        if left == right:
            continue
        # `style` is compared as an ORDERED declaration sequence. The two
        # serializers differ only in the SEPARATOR convention (Vue's SSR joins
        # object entries with a trailing semicolon, the vdom without one), which
        # paints the same — so empty entries are dropped. Every declaration still
        # has to match on name, value AND position: CSS order is meaning, and
        # `margin:0;margin-top:8px` is not `margin-top:8px;margin:0`.
        if (
            name == "style"
            and left is not None
            and right is not None
            and _style_declarations(left) == _style_declarations(right)
        ):
            continue
        if excused({"kind": "attr", "name": name, "rust": left, "vue": right}):
            continue
        diffs.append("%s: attribute %s: %r != %r" % (path, name, left, right))

    if len(a.children) != len(b.children):
        if not excused({"kind": "children", "rust": len(a.children), "vue": len(b.children)}):
            diffs.append(
                "%s: child count %d != %d (%s vs %s)"
                % (
                    path,
                    len(a.children),
                    len(b.children),
                    _describe(a.children),
                    _describe(b.children),
                )
            )
        # Also falls through, ON PURPOSE. A `children` entry means "these two
        # genuinely have different child counts" — a REGISTERED structural
        # difference, not a licence to stop comparing. The alignable prefix is
        # still walked below (zip stops at the shorter side), so deleting a
        # child that both sides shared is still caught by everything after it,
        # and a body that lost a whole subtree still reports the misalignment.
        #`zip` alone would silently compare only the prefix, which is why the
        # count itself is reported first.

    for index, (left, right) in enumerate(zip(a.children, b.children)):
        child_path = "%s > %s" % (path, _child_label(left, right, index))
        if isinstance(left, str) or isinstance(right, str):
            if left == right:
                continue
            child_allowance = allowances.get(child_path)
            difference = {"kind": "text", "rust": left, "vue": right}
            if child_allowance is not None and child_allowance.excuse(difference):
                continue
            diffs.append("%s: text %r != %r" % (child_path, left, right))
            continue
        compare(left, right, child_path, diffs, allowances)

    # The LONGER side's tail. `zip` stops at the shorter side, so a node
    # that lost its last children — or gained some — had everything past the
    # common prefix silently unvisited (measured in review round 3: six
    # injections into a listed parent's tail all came back green). Each
    # unmatched child is compared against NOTHING, which always reports.
    for side, extra in (("vue", b.children), ("rust", a.children)):
        other = a.children if side == "vue" else b.children
        for index in range(len(other), len(extra)):
            child = extra[index]
            digest = _digest(child)
            difference = {
                "kind": "tail",
                "side": side,
                "child": _describe_one(child),
                "index": index,
                "rust": digest if side == "rust" else None,
                "vue": digest if side == "vue" else None,
            }
            if allowance is None or not allowance.excuse(difference):
                diffs.append(
                    "%s: child %d exists only on the %s side (%r)"
                    % (path, index, side.upper(), _describe_one(child))
                )
            # NOTE: the entry binds the child's WHOLE subtree through
            # `_digest` above. A change to its text, its classes or its
            # grandchildren changes the digest, so the entry stops matching
            # and the difference is reported — which is why this loop does
            # not walk the child again. An entry that recorded only the
            # child's NAME could not do that; that was the round-5 finding.


def _digest(node) -> str:
    """A stable digest of one normalized subtree."""
    return hashlib.sha256(_serialize(node).encode("utf-8")).hexdigest()[:16]


def _serialize(node) -> str:
    """Canonical text of a normalized node, for digests, plus a purity guard.

    The encoding lives in [`_serialize_node`]; this wrapper is the guard around
    it, and the guard is not a formality. A digest is taken over a live tree,
    and a field can enter it two ways: through a statement that writes `parts`
    (every one of which is a `DIGEST_FIELDS` row, EXECUTED by
    `_verify_digest_fields`) or through a change to the node itself, which every
    existing statement then reads. The second kind has no statement to register:

        node.attrs.setdefault("zz-injected", "1")

    adds a whole field to every digest, writes no `parts`, calls no `_field(`,
    and stayed green at `selftest: OK (49 controls)`.

    Enumerating the SPELLINGS of that mutation does not converge — `setdefault`,
    `dict.__setitem__(node.attrs, ...)`, `operator.setitem(...)`,
    `node.classes.__iadd__(...)`, `__delitem__` are all the same defect, and a
    whitelist of method names catches only the ones its author thought of. So
    the guard is on the OPERATION, not the spelling: the tree is snapshotted
    before and compared after, and ANY net change raises. There is nothing to
    whitelist, so nothing can be left off a list.
    """
    before = _tree_shape(node)
    text = _serialize_node(node)
    if _tree_shape(node) != before:
        raise _SerializationMutatedInput(
            "_serialize changed the tree it is digesting: a field would reach "
            "the digest without a DIGEST_FIELDS row"
        )
    return text


class _SerializationMutatedInput(AssertionError):
    """`_serialize` wrote to the tree it was digesting."""


def _tree_shape(node):
    """A read-only structural snapshot of one node, for the purity guard.

    Deliberately NOT the digest encoder: the guard must not be able to agree
    with a broken encoder. This reads the same four fields `_serialize_node`
    writes and nothing else, so a mutation to any of them shows up as a
    difference.
    """
    if isinstance(node, str):
        return node
    return (
        node.tag,
        tuple(node.classes),
        tuple(sorted(node.attrs.items())),
        tuple(_tree_shape(child) for child in node.children),
    )


def _serialize_node(node) -> str:
    """The digest text for one node. Call [`_serialize`], not this."""
    if isinstance(node, str):
        return "T" + _field(node)
    # No LENGTH COUNTS: with length-prefixed fields a sequence is already
    # unambiguous (you read len:value repeatedly until the string ends), so a
    # count adds nothing a control could catch — and three count fields were
    # exactly the rows that survived their own deletion during review. Every
    # field below is listed in DIGEST_FIELDS with the control that pins it.
    #
    # Every field carries ITS OWN KIND BYTE, and that is not decoration. Length
    # prefixing makes the encoding injective WITHIN one field, not ACROSS a
    # namespace: the class list and the attribute list are both "a sequence of
    # strings", so `<div class="a b">` and `<div a="b">` used to encode to the
    # same bytes, `[E3:div1:a1:b]`. They are different documents — a class word
    # and an attribute are not interchangeable — so a class -> attribute swap
    # inside a registered tail subtree was excused as "no difference". Measured
    # with an end-to-end `--check` returning `rc=0`; the control is
    # `a class->attribute swap inside a registered tail child still fails`, and
    # the encoder pair is in `_LOSSY_PAIRS`.
    parts = ["E" + _field(node.tag)]
    parts += ["C" + _field(name) for name in node.classes]
    for key, value in sorted(node.attrs.items()):
        parts.append("A" + _field(key))
        parts.append("V" + _field(value))
    parts += ["N" + _serialize_node(child) for child in node.children]
    return "[" + "".join(parts) + "]"


def _field(value: str) -> str:
    """Length-prefixed field, so content cannot forge a field boundary.

    The prefix counts BYTES, not characters. Both counts make the encoding
    SELF-DELIMITING — a reader that slices by the declared length lands on a
    field boundary — so what the byte count actually pins is the FORMAT: the
    number in front of a value must describe the bytes that follow it. It is
    not what makes the digest injective; the length prefix is, under either
    count (a whole-number character count and a byte count both delimit; they
    disagree only about where the next field starts for non-ASCII text).
    `_check_field_is_lossless` pins the injectivity separately, and the kind
    bytes in `_serialize` pin the namespaces apart.
    """
    return str(len(value.encode("utf-8"))) + ":" + value


def _describe_one(child) -> str:
    return child.label() if isinstance(child, Node) else repr(child)


def _child_label(left, right, index: int) -> str:
    for side in (left, right):
        if isinstance(side, Node):
            return side.label()
    return "#text[%d]" % index


def _describe(children) -> str:
    parts = [child.label() if isinstance(child, Node) else repr(child) for child in children]
    return "[" + ", ".join(parts) + "]"




def check(rust_html: str, vue_html: str, allowances) -> int:
    rust = normalize(parse(rust_html))
    vue = normalize(parse(vue_html))

    # The ratchet reads "which signatures matched THIS comparison", so the
    # bookkeeping starts clean. A shared Allowance object is exactly what the
    # selftest reuses across controls, and carrying a match over from an earlier
    # call would make a difference that has since DISAPPEARED still look live —
    # i.e. the report that retires an allowance would be
    # suppressed by an unrelated earlier run.
    for allowance in allowances.values():
        allowance.used.clear()

    diffs = []
    compare(rust, vue, "#document", diffs, allowances)

    # The ratchet: a difference that no longer shows up must be REMOVED, or the
    # allowance quietly widens what every future change may get away with.
    stale = []
    for allowance in allowances.values():
        for signature in allowance.stale():
            stale.append("%s: %s no longer occurs — remove it" % (allowance.path, signature))

    for line in diffs:
        print("diff: " + line)
    for line in stale:
        print("stale: " + line)
    for allowance in allowances.values():
        print("known: %s — %s" % (allowance.path, allowance.reason))

    if diffs or stale:
        print(
            "surface-parity: FAIL (%d diff, %d stale, %d known path(s))"
            % (len(diffs), len(stale), len(allowances))
        )
        return 1
    recorded = sum(len(a.signatures) for a in allowances.values())
    print(
        "surface-parity: OK (0 diff, %d known path(s) / %d recorded difference(s), "
        "%d nodes compared)" % (len(allowances), recorded, _count(rust))
    )
    return 0


def _count(node: Node) -> int:
    return 1 + sum(_count(child) for child in node.children if isinstance(child, Node))



# Every field `_serialize` contributes, paired with the source text whose REMOVAL
# must break a named control.
#
# This table exists because each of these fields was, at some point in review,
# present in the code and invisible to the suite: deleting its pass left every
# control green, so every digest was blind to it. A field cannot be added to
# `_serialize` without a row here, and `selftest` VERIFIES each row by actually
# deleting the text and requiring the named control to fail.
#: The function every `DIGEST_FIELDS` row describes. NOT `_serialize`: that
#: one is the purity guard around the encoder, and it writes no field.
_ENCODER = "_serialize_node"


DIGEST_FIELDS = (
    # One row per field `_serialize` emits: (name, marker, replacement, control).
    # `_check_field_coverage` refuses a table that does not describe the whole
    # field set, and `_verify_digest_fields` EXECUTES every row, so a field
    # cannot be added without the control that pins it.
    (
        "tag",
        "    parts = [\"E\" + _field(node.tag)]",
        "    parts = [\"E\"]",
        "but a grandchild TAG change is reported",
    ),
    (
        "class names",
        '    parts += ["C" + _field(name) for name in node.classes]',
        "",
        # The control that actually fires: a tail child's own class change is
        # caught by the tail ENTRY failing to match (its label moves with it), so
        # the "changed CLASS" control passes for the wrong reason. The grandchild
        # case changes a class the label does not depend on, which is what makes
        # it the honest witness for this field.
        "but a grandchild CLASS change is reported",
    ),
    (
        "attribute NAMES",
        '        parts.append("A" + _field(key))',
        "",
        "a tail child whose ATTRIBUTE is RENAMED is still reported",
    ),
    (
        "attribute VALUES",
        '        parts.append("V" + _field(value))',
        "",
        "a tail child with a changed ATTRIBUTE VALUE is still reported",
    ),
    (
        "children",
        '    parts += ["N" + _serialize_node(child) for child in node.children]',
        "",
        "a tail child with an added GRANDCHILD is still reported",
    ),
    (
        "text",
        "        return \"T\" + _field(node)",
        "        return \"T\"",
        "a tail child with changed TEXT is still reported",
    ),
)


# ---------------------------------------------------------------------------
# Rendering each side
# ---------------------------------------------------------------------------


def render_rust(fixture: Path) -> str:
    command = [
        "cargo", "run", "--quiet", "-p", "hikari-surface",
        "--example", "dump_fixture", "--features", "render", "--", str(fixture.resolve()),
    ]
    result = subprocess.run(command, cwd=REPO_ROOT, capture_output=True, text=True)
    if result.returncode != 0:
        raise SystemExit("error: the Rust render failed:\n" + result.stderr)
    return result.stdout


def render_vue(fixture: Path) -> str:
    """Run the SSR dump test against `fixture`, capturing the page body.

    The fixture travels by ENVIRONMENT (`HIKARI_SURFACE_FIXTURE`), the same way
    the output path does, because the Vue half runs in another process. It used
    to be IGNORED here: `--fixture` reached the Rust renderer while the Vue side
    kept rendering its hard-coded path, so a run over a different fixture
    compared two DIFFERENT documents and reported the difference as a defect.
    `--fixture` is hidden from `--help`, which is what kept that a trap for the
    next reader rather than a live bug.

    # The coupling `--fixture` still carries

    The dump runs INSIDE `HkSurfaceHost.ssr.test.tsx`, which is also the SSR
    gate and therefore asserts on the content it renders ("No channel yet", the
    seat of every component in `batch1`). An alternate fixture that violates one
    of those assertions fails that test, and this function reports it as "the
    Vue render failed" — an SSR-gate failure wearing a render-failure hat, not a
    parity difference. So `--fixture` is usable for any document that keeps the
    SSR gate's own claims true (a variant of `batch1`, a reformatted copy), and
    a genuinely different surface needs the SSR gate's assertions generalised
    first. Stated here because the alternative — a silent, one-sided render — is
    worse than a loud failure with the wrong name.
    """
    handle, name = tempfile.mkstemp(suffix=".surface.html")
    os.close(handle)
    target = Path(name)
    env = dict(
        os.environ,
        HIKARI_SURFACE_DUMP=str(target),
        HIKARI_SURFACE_FIXTURE=str(fixture.resolve()),
    )
    try:
        result = subprocess.run(
            ["./node_modules/.bin/vitest", "run", "src/surface/HkSurfaceHost.ssr.test.tsx"],
            cwd=REPO_ROOT / "packages" / "vue",
            capture_output=True,
            text=True,
            env=env,
        )
        if result.returncode != 0:
            raise SystemExit(
                "error: the Vue render failed. NOTE: the dump runs inside the SSR gate, "
                "so a fixture that breaks THAT test's own content assertions lands "
                "here too;\n" + result.stdout[-4000:]
            )
        try:
            return target.read_text(encoding="utf-8")
        except FileNotFoundError:
            raise SystemExit(
                "error: the Vue dump test ran but wrote nothing — HIKARI_SURFACE_DUMP "
                "did not reach it"
            )
    finally:
        # The temp file is created before the run, so EVERY exit path has to
        # clean it up — including the `SystemExit` above. The old shape put the
        # `finally` on a `try` that the failure path never entered (the
        # `SystemExit` for a non-zero exit was raised BEFORE it), so every
        # failed render left a /tmp/*.surface.html behind (and the CI stray-file
        # check only looks at the fixtures directory).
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
VUE_NEW_TEXT = VUE_SAME.replace("Hello", "Goodbye")

# The exact normalized path of the sample's inner element.
SEAT_PATH = "#document > div.hk-surface > div.gap-4.hk-flex.hk-flex-col[root]"
CARD_PATH = SEAT_PATH + " > p.hk-card"


def _allowance(path, differences, reason="selftest fixture"):
    entry = {"path": path, "reason": reason, "differences": differences}
    return {path: Allowance(entry)}


def selftest() -> int:
    failures = []
    controls = 0

    def expect(
        name: str,
        rust: str,
        vue: str,
        should_pass: bool,
        allowances=None,
        stale: bool = False,
        diff_containing=None,
    ) -> None:
        """One control. `stale` / `diff_containing` assert on the REPORT.

        A control that only looks at the exit code cannot tell "this entry is
        a lie and the real difference was reported" from "this entry is a lie
        and it was dropped anyway": both are a non-zero exit, and the second is
        exactly the defect. `stale` demands the ratchet's own line for it, so
        the entry's LIE is what got reported.
        """
        nonlocal controls
        controls += 1
        buffer = io.StringIO()
        with redirect_stdout(buffer):
            code = check(rust, vue, {} if allowances is None else allowances)
        report = buffer.getvalue()
        if should_pass and code != 0:
            failures.append(name + ": expected EQUAL, got a difference")
        if not should_pass and code == 0:
            failures.append(name + ": expected a DIFFERENCE, got EQUAL")
        if stale:
            if "stale: " not in report:
                failures.append(name + ": expected the entry to be reported STALE, got none")
            elif allowances:
                for path in allowances:
                    if not any(
                        line.startswith("stale: " + path)
                        for line in report.splitlines()
                    ):
                        failures.append(
                            name + ": the stale line does not name " + path
                        )
        if diff_containing is not None and diff_containing not in report:
            failures.append(
                name + ": the report does not mention " + repr(diff_containing)
            )

    # --- four POSITIVE controls: the normalization must not over-report ---
    expect("class-word order", RUST_SAMPLE, VUE_REORDERED, True)
    expect("ssr comments", RUST_SAMPLE, VUE_SAME, True)
    expect("empty style attribute", RUST_SAMPLE, VUE_SAME, True)
    expect(
        "whitespace",
        RUST_SAMPLE.replace("Hello", "Hello "),
        VUE_SAME.replace("Hello", "  Hello"),
        True,
    )

    # --- four NEGATIVE controls: a real regression must be caught ---
    expect("renamed class", RUST_SAMPLE, VUE_RENAMED_CLASS, False)
    expect("extra attribute", RUST_SAMPLE, VUE_EXTRA_ATTR, False)
    expect("missing seat", RUST_SAMPLE, VUE_NO_SEAT, False)
    expect("changed text", RUST_SAMPLE, VUE_NEW_TEXT, False)

    # --- MANDATORY FIX 1: attribute / tag CASE is part of the page body ---
    #
    # `html.parser` lowercases both names, so a comparator that stores what it
    # is handed cannot tell these two apart. Both spellings are real documents
    # and the SVG one is `viewBox`, so the pair MUST fail. (The three controls
    # below are the negative half; the four POSITIVE controls at the top of this
    # function would fail if the recovery over-reported, e.g. by comparing the
    # raw text's quoting.)
    case_upper = (
        '<div class="hk-surface">'
        '<svg viewBox="0 0 24 24" stroke-width="2"><path d="M1 2"/></svg></div>'
    )
    expect("viewBox case (attribute name)", case_upper, case_upper.replace("viewBox", "viewbox"), False)
    expect("viewBox case (the other direction)", case_upper.replace("viewBox", "viewbox"), case_upper, False)
    # An attribute name that only differs by case anywhere on the element, not
    # just SVG's viewBox: the fix is about names in general.
    tagged = '<div class="x" DATA-SURFACE-NODE="root">hi</div>'
    expect("any attribute name case", tagged, tagged.replace("DATA-SURFACE-NODE", "data-surface-node"), False)
    # A TAG name's case is page body too, and it is the same blind spot.
    expect("tag name case", "<div>hi</div>", "<DIV>hi</DIV>", False)
    # ... and the recovery must NOT have made case-sensitive what the format
    # says is insensitive: values stay as the parser decoded them.
    expect(
        "attribute VALUES are not case-folded into a difference",
        '<p title="Mixed">x</p>',
        '<p title="Mixed">x</p>',
        True,
    )

    # --- the per-difference law (S1-2): a listed path is NOT skipped ---
    card_class = _allowance(
        CARD_PATH,
        [{"kind": "class", "rust": ["hk-card"], "vue": ["hk-card-body"]}],
    )
    expect("listed path: the recorded class diff is excused", RUST_SAMPLE, VUE_RENAMED_CLASS, True, card_class)
    # ... but everything else at that same path still bites.
    expect(
        "listed path: changed TEXT still fails",
        RUST_SAMPLE,
        VUE_SAME.replace("Hello", "BROKEN"),
        False,
        _allowance(CARD_PATH, [{"kind": "class", "rust": ["hk-card"], "vue": ["hk-card-body"]}]),
    )
    expect(
        "listed path: an ADDED ATTRIBUTE still fails",
        RUST_SAMPLE,
        VUE_SAME.replace('<p class="hk-card"', '<p class="hk-card" role="alert"'),
        False,
        _allowance(CARD_PATH, [{"kind": "class", "rust": ["hk-card"], "vue": ["hk-card-body"]}]),
    )
    expect(
        "listed path: a CHANGED TAG still fails",
        RUST_SAMPLE,
        VUE_SAME.replace('<p class="hk-card"', '<div class="hk-card"').replace('Hello</p>', "Hello</div>"),
        False,
        _allowance(CARD_PATH, [{"kind": "class", "rust": ["hk-card"], "vue": ["hk-card-body"]}]),
    )
    expect(
        "listed path: changed DESCENDANT text still fails",
        RUST_SAMPLE,
        VUE_SAME.replace("Hello", "Goodbye"),
        False,
        _allowance(SEAT_PATH, [{"kind": "attr", "name": "style", "rust": None, "vue": ""}]),
    )

    # --- MANDATORY FIX 2: per-difference, and the ratchet is per COMPARISON ---
    #
    # An Allowance object carries which signatures it matched. That bookkeeping
    # is what the ratchet reads, so it must belong to ONE comparison: a match
    # left over from an earlier call would make a difference that has since
    # disappeared look live, and the report that retires
    # an allowance) would never come.
    reused = _allowance(CARD_PATH, [{"kind": "class", "rust": ["hk-card"], "vue": ["hk-card-body"]}])
    expect("a reused allowance excuses its recorded difference", RUST_SAMPLE, VUE_RENAMED_CLASS, True, reused)
    expect(
        "the same allowance on a matching page is STALE",
        RUST_SAMPLE,
        VUE_SAME,
        False,
        reused,
        stale=True,
    )

    # --- MANDATORY FIX 2: the recorded values are USED, and a lie is SEEN ---
    #
    # Two independent claims, both required:
    #
    # * a lying entry excuses NOTHING, so the real difference is still reported;
    # * the entry itself is reported STALE, because the difference it records
    #   never occurred. Without the second assertion this control passes on the
    #   first alone, which is what let a stale-proof ratchet regress invisibly.
    lying = _allowance(CARD_PATH, [{"kind": "class", "rust": ["THIS"], "vue": ["IS A LIE"]}])
    expect(
        "a lying entry does not excuse anything",
        RUST_SAMPLE,
        VUE_RENAMED_CLASS,
        False,
        lying,
        stale=True,
        diff_containing="class set differs",
    )
    # A lying entry on a path whose elements AGREE must still fail, on the
    # ratchet alone. This is the shape a hand-edited divergence table produces:
    # an entry left behind after the two sides converged.
    expect(
        "a lying entry on a path with no difference is stale",
        RUST_SAMPLE,
        VUE_SAME,
        False,
        _allowance(CARD_PATH, [{"kind": "class", "rust": ["gone"], "vue": ["also-gone"]}]),
        stale=True,
    )

    # --- A tag difference is excusable, and excuses only itself ---
    expect(
        "an exact tag difference can be recorded",
        RUST_SAMPLE,
        VUE_SAME.replace('<p class="hk-card"', '<div class="hk-card"').replace('Hello</p>', "Hello</div>"),
        True,
        _allowance(CARD_PATH, [{"kind": "tag", "rust": "p", "vue": "div"}]),
    )

    # --- S1-2: a `children` entry must NOT stop the walk ---
    # A dropped child is a real regression whether or not the parent has a
    # recorded child-count difference.
    sample_kids = (
        '<div class="s" data-surface-node="root">'
        '<p class="a">One</p><p class="b">Two</p></div>'
    )
    kids_dropped = (
        '<div class="s" data-surface-node="root">'
        '<p class="b">Two</p></div>'
    )
    expect("a dropped child fails even on a listed parent", sample_kids, kids_dropped, False)
    # ... and a REGISTERED child-count difference is excused, while the
    # surviving prefix is still compared: changing "Two"->"BROKEN" must fail.
    kids_extra = (
        '<div class="s" data-surface-node="root">'
        '<p class="a">One</p><p class="b">Two</p><p class="c">Three</p></div>'
    )
    root_path = "#document > div.s[root]"
    # A `children` entry excuses the COUNT; the unmatched tail is a separate
    # claim that must name WHICH child, or "there are extra children" would
    # silently cover a whole subtree (the round-3 finding).
    count_only = _allowance(
        root_path, [{"kind": "children", "rust": 2, "vue": 3}]
    )
    expect("a child count difference ALONE does not excuse the extra child", sample_kids, kids_extra, False, count_only)
    # The tail entry must carry the child's real digest, so build it from
    # the actual render rather than guessing.
    extra_child = parse(kids_extra).children[0].children[2]
    named_tail = _allowance(
        root_path,
        [
            {"kind": "children", "rust": 2, "vue": 3},
            {
                "kind": "tail",
                "side": "vue",
                "child": "p.c",
                "index": 2,
                "rust": None,
                "vue": _digest(normalize(parse(kids_extra)).children[0].children[2]),
            },
        ],
    )
    expect("a count PLUS the named tail child is excused", sample_kids, kids_extra, True, named_tail)
    # ... and a DIFFERENT extra child is not covered by that name.
    expect(
        "a differently-named tail child is still reported",
        sample_kids,
        kids_extra.replace('<p class="c">', '<p class="z">'),
        False,
        named_tail,
    )
    expect(
        "but a listed child count does not excuse a changed prefix",
        sample_kids,
        kids_extra.replace("One", "BROKEN"),
        False,
        _allowance(root_path, [{"kind": "children", "rust": 2, "vue": 3}]),
    )

    # --- S2-5: an empty BOOLEAN attribute is load-bearing ---
    plain_button = '<div class="wrap"><button class="hk-btn">Go</button></div>'
    disabled_button = '<div class="wrap"><button class="hk-btn" disabled="">Go</button></div>'
    expect("disabled=\"\" is a difference", plain_button, disabled_button, False)
    # `style=""` remains the one non-rendering empty value.
    expect(
        "style=\"\" is not a difference",
        plain_button,
        plain_button.replace('<button class="hk-btn">', '<button class="hk-btn" style="">'),
        True,
    )

    # --- GLYPH controls: the table / loadMore glyphs are real svg CHILDREN ---
    #
    # The three glyph classes this slice closes (table drag grip, table row
    # actions ellipsis, loadMore loading ring) are all element trees in Vue.
    # Each control below drops or re-wraps a glyph; a comparator that only
    # compared the parent tag or the svg's own attributes would call them
    # equal, so these pairs must FAIL. One positive control proves attribute
    # order is still not page body once the children are real elements.
    grip_svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" '
        'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" '
        'class="lucide lucide-grip-vertical-icon lucide-grip-vertical">'
        '<circle cx="9" cy="12" r="1"></circle>'
        '<circle cx="9" cy="5" r="1"></circle>'
        '<circle cx="9" cy="19" r="1"></circle>'
        '<circle cx="15" cy="12" r="1"></circle>'
        '<circle cx="15" cy="5" r="1"></circle>'
        '<circle cx="15" cy="19" r="1"></circle>'
        "</svg>"
    )
    drag = '<span class="hk-table-drag-handle">' + grip_svg + "</span>"
    drag_reordered = '<span class="hk-table-drag-handle">' + grip_svg.replace(
        'width="14" height="14"', 'height="14" width="14"'
    ) + "</span>"
    expect("a real glyph svg is page body (attribute order still normalized)", drag_reordered, drag, True)
    expect(
        "a dropped grip circle is a difference",
        drag,
        drag.replace('<circle cx="15" cy="19" r="1"></circle>', ""),
        False,
    )
    expect(
        "a hand-drawn grip picture is a difference",
        drag,
        drag.replace('<circle cx="9" cy="5" r="1"></circle>', '<circle cx="3.5" cy="3" r="1.2"></circle>'),
        False,
    )
    expect(
        "a dropped grip svg is a difference",
        drag,
        '<span class="hk-table-drag-handle"></span>',
        False,
    )
    ellipsis_svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" '
        'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
        'stroke-linecap="round" stroke-linejoin="round" '
        'class="lucide lucide-ellipsis-icon lucide-ellipsis" aria-hidden="true">'
        '<circle cx="12" cy="12" r="1"></circle>'
        '<circle cx="19" cy="12" r="1"></circle>'
        '<circle cx="5" cy="12" r="1"></circle>'
        "</svg>"
    )
    manage = '<span class="hk-icon-button-icon">' + ellipsis_svg + "</span>"
    expect(
        "a boxed row-actions glyph is a difference",
        manage,
        '<span class="hk-icon-button-icon"><span class="hk-icon">' + ellipsis_svg + "</span></span>",
        False,
    )
    expect(
        "a dropped ellipsis svg is a difference",
        manage,
        '<span class="hk-icon-button-icon"></span>',
        False,
    )
    ring_svg = (
        '<svg class="hk-btn-ring" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">'
        '<circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.8"></circle>'
        '<circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8" '
        'stroke-linecap="round" stroke-dasharray="30 11">'
        '<animateTransform attributeName="transform" type="rotate" from="0 8 8" to="360 8 8" '
        'dur="0.7s" repeatCount="indefinite"></animateTransform></circle></svg>'
    )
    loading_button = '<button class="hk-btn hk-btn-ghost hk-btn-sm hk-btn-loading">' + ring_svg + "Loading…</button>"
    expect(
        "a wrapped loading ring is a difference",
        loading_button,
        loading_button.replace(ring_svg, "<span>" + ring_svg + "</span>"),
        False,
    )
    expect(
        "a dropped loading ring is a difference",
        loading_button,
        loading_button.replace(ring_svg, ""),
        False,
    )
    # --- the style SEPARATOR convention is not a page-body difference ---
    # Vue's SSR joins a style OBJECT's entries and leaves the trailing
    # semicolon; the vdom joins them without one. Same declarations, same
    # paint. Measured on the shipped fixture's `table` kind, where every
    # width-bearing th/td differed by exactly that character.
    expect(
        "a trailing semicolon in style is not a difference",
        '<div class="w"><p style="width:40px">x</p></div>',
        '<div class="w"><p style="width:40px;">x</p></div>',
        True,
    )
    # An ORDER swap is REPORTED. Distinct properties in a different order do
    # paint the same, so this over-reports -- deliberately: reproducing CSS's
    # cascade would mean carrying a shorthand/longhand table (`margin` after
    # `margin-top` resets it), and a comparator that guesses wrong there
    # UNDER-reports, which is the direction that ships a broken page. A false
    # positive is visible and fixable; a false green is not.
    expect(
        "a style declaration ORDER swap is reported (fail-safe)",
        '<div class="w"><p style="width:40px;color:red">x</p></div>',
        '<div class="w"><p style="color:red;width:40px;">x</p></div>',
        False,
    )
    # ...but a different VALUE on the same declaration still fails, so the
    # normalization cannot become a blanket style exemption.
    expect(
        "but a changed style VALUE is still a difference",
        '<div class="w"><p style="width:40px">x</p></div>',
        '<div class="w"><p style="width:41px">x</p></div>',
        False,
    )
    expect(
        "and a dropped style declaration is still a difference",
        '<div class="w"><p style="width:40px;color:red">x</p></div>',
        '<div class="w"><p style="width:40px;">x</p></div>',
        False,
    )

    # --- S1-1: a tag exemption does NOT stop the subtree ---
    # Two hosts with different tag names but isomorphic children: excusing the
    # tag must leave the children compared.
    tag_rust = '<div class="box"><span class="g">A</span><span class="h">B</span></div>'
    tag_vue = '<section class="box"><span class="g">A</span><span class="h">B</span></section>'
    outer_path = "#document > div.box"
    expect(
        "a recorded tag difference is excused, children still compared",
        tag_rust, tag_vue, True,
        _allowance(outer_path, [{"kind": "tag", "rust": "div", "vue": "section"}]),
    )
    expect(
        "but a change INSIDE the excused tag still fails",
        tag_rust,
        tag_vue.replace("B", "BROKEN"),
        False,
        _allowance(outer_path, [{"kind": "tag", "rust": "div", "vue": "section"}]),
    )
    expect(
        "and a same-tag attribute change inside it still fails",
        tag_rust,
        tag_vue.replace('<span class="h">', '<span class="h" role="alert">'),
        False,
        _allowance(outer_path, [{"kind": "tag", "rust": "div", "vue": "section"}]),
    )

    # --- S2: a tail entry binds the child's WHOLE subtree ---
    tail_digest = _digest(normalize(parse(kids_extra)).children[0].children[2])
    tail_entry = _allowance(
        root_path,
        [
            {"kind": "children", "rust": 2, "vue": 3},
            {"kind": "tail", "side": "vue", "child": "p.c", "index": 2,
             "rust": None, "vue": tail_digest},
        ],
    )
    # The unchanged extra child is excused ...
    expect("an unchanged tail child is excused", sample_kids, kids_extra, True, tail_entry)
    # ... but changing anything INSIDE it re-opens the difference.
    expect(
        "a tail child with changed TEXT is still reported",
        sample_kids, kids_extra.replace("Three", "BROKEN"), False, tail_entry,
    )
    expect(
        "a tail child with a changed CLASS is still reported",
        sample_kids, kids_extra.replace('<p class="c">', '<p class="z">'), False, tail_entry,
    )
    expect(
        "a tail child with an added GRANDCHILD is still reported",
        sample_kids, kids_extra.replace("Three</p>", "Three<b>x</b></p>"), False, tail_entry,
    )
    # The two the digest story was MISSING. Both fields are in `_serialize`, but
    # nothing asserted it: deleting the attrs or the classes pass from it left
    # all 33 controls green (measured in review round 6). A digest that ignores
    # a field makes every change to that field invisible inside a registered
    # tail subtree.
    # The VALUE of an existing attribute, not merely the count: the digest keeps
    # a count field even when the per-attribute pass is deleted, so a control
    # that only ADDED an attribute would stay green against that mutation.
    with_attr = kids_extra.replace('<p class="c">', '<p class="c" role="note">')
    with_attr_changed = with_attr.replace('role="note"', 'role="alert"')
    allow_attr = _allowance(
        root_path,
        [
            {"kind": "children", "rust": 2, "vue": 3},
            {"kind": "tail", "side": "vue", "child": "p.c", "index": 2,
             "rust": None,
             "vue": _digest(normalize(parse(with_attr)).children[0].children[2])},
        ],
    )
    expect("a tail child with a matching attribute is excused", sample_kids, with_attr, True, allow_attr)
    expect(
        "a tail child with a changed ATTRIBUTE VALUE is still reported",
        sample_kids, with_attr_changed, False, allow_attr,
    )
    grandchild_ok = kids_extra.replace("Three</p>", 'Three<b class="x">y</b></p>')
    grandchild_other = grandchild_ok.replace('class="x"', 'class="y"')
    allow_grandchild = _allowance(
        root_path,
        [
            {"kind": "children", "rust": 2, "vue": 3},
            {"kind": "tail", "side": "vue", "child": "p.c", "index": 2,
             "rust": None,
             "vue": _digest(normalize(parse(grandchild_ok)).children[0].children[2])},
        ],
    )
    expect("a matching GRANDCHILD subtree is excused", sample_kids, grandchild_ok, True, allow_grandchild)
    expect(
        "but a grandchild CLASS change is reported",
        sample_kids, grandchild_other, False, allow_grandchild,
    )
    # The grandchild's TAG is a separate field of the digest, and it was the last
    # one with no control: deleting the tag pass from `_serialize` left all
    # controls green, and a `<b>` swapped for a `<div>` inside a registered tail
    # child was silently excused (measured in review round 7).
    expect(
        "but a grandchild TAG change is reported",
        sample_kids,
        grandchild_ok.replace("<b class=\"x\">", '<div class="x">').replace("</b>", "</div>"),
        False,
        allow_grandchild,
    )
    # An entry that lies about rust/vue matches nothing.
    lying_tail = _allowance(
        root_path,
        [
            {"kind": "children", "rust": 2, "vue": 3},
            {"kind": "tail", "side": "vue", "child": "p.c", "index": 2,
             "rust": None, "vue": "THIS-IS-A-LIE"},
        ],
    )
    expect("a lying tail entry excuses nothing", sample_kids, kids_extra, False, lying_tail)
    # The attribute NAME is its own field of the digest. Pinning only the
    # value left renaming `role` to `aria-role` inside a registered tail child
    # silently excused (measured in review round 8).
    expect(
        "a tail child whose ATTRIBUTE is RENAMED is still reported",
        sample_kids,
        with_attr.replace('role="note"', 'aria-role="note"'),
        False,
        allow_attr,
    )


    failures.extend(_check_encoding())
    failures.extend(_check_field_is_lossless())
    failures.extend(_check_purity_guard_fires())
    failures.extend(_check_purity_control_is_live())
    failures.extend(_check_tail_excuses_do_not_swallow_a_subtree())
    failures.extend(_check_field_coverage())
    failures.extend(_check_table_size())

    # --- the field -> control table, VERIFIED rather than asserted ---
    #
    # Each row claims "delete this text from the ENCODER and this control fails".
    # A table nobody executes is the same defect this whole comparator keeps
    # unlearning, so every row is run here: patch the source, re-import, re-run
    # the named control, require it to fail, then restore.
    if not os.environ.get("SURFACE_PARITY_MUTANT"):
        # The mutant subprocess sets this: a mutant must not spawn more mutants.
        failures.extend(_verify_digest_fields())

    # --- MANDATORY FIX 3, the namespace half: a class is not an attribute ---
    #
    # The encoder is injective within one field, so the first version of this
    # digest still mapped `class="a b"` and `a="b"` to the SAME bytes: the class
    # list and the attribute list are both sequences of strings. That made a
    # class -> attribute swap invisible inside a registered tail subtree, and
    # the swap IS a page change (a class is styling, an attribute is data).
    #
    # The tail entry is built from the ORIGINAL subtree, so the mutated one can
    # only stay green by colliding with it.
    swapped_ok = kids_extra.replace("Three", '<b class="a b">x</b>')
    swapped_bad = kids_extra.replace("Three", '<b a="b">x</b>')
    allow_swap = _allowance(
        root_path,
        [
            {"kind": "children", "rust": 2, "vue": 3},
            {"kind": "tail", "side": "vue", "child": "p.c", "index": 2,
             "rust": None,
             "vue": _digest(normalize(parse(swapped_ok)).children[0].children[2])},
        ],
    )
    expect(
        "a class->attribute swap inside a registered tail child is excused when identical",
        sample_kids, swapped_ok, True, allow_swap),
    expect(
        "a class->attribute swap inside a registered tail child still fails",
        sample_kids, swapped_bad, False, allow_swap,
    )

    # --- the ratchet ---
    expect(
        "a satisfied entry is stale",
        RUST_SAMPLE,
        VUE_SAME,
        False,
        _allowance(CARD_PATH, [{"kind": "class", "rust": ["a"], "vue": ["b"]}]),
    )


    # --- S2-7: an entry that lies about what it excuses excuses nothing ---
    lying_attr = _allowance(
        CARD_PATH,
        [{"kind": "attr", "name": "role", "rust": "THIS", "vue": "IS A LIE"}],
    )
    expect(
        "a lying attr entry does not excuse a real added attribute",
        RUST_SAMPLE,
        VUE_SAME.replace('<p class="hk-card"', '<p class="hk-card" role="alert"'),
        False,
        lying_attr,
    )
    # ... and the SAME shape with the true values DOES excuse it.
    expect(
        "a truthful attr entry excuses exactly that attribute",
        RUST_SAMPLE,
        VUE_SAME.replace('<p class="hk-card"', '<p class="hk-card" role="alert"'),
        True,
        _allowance(CARD_PATH, [{"kind": "attr", "name": "role", "rust": None, "vue": "alert"}]),
    )

    if failures:
        for failure in failures:
            print("selftest: " + failure)
        print("selftest: FAIL (%d)" % len(failures))
        return 1
    # The count is a pin, not a caption: a control that is deleted entirely
    # (its `expect` call removed) leaves every remaining control green, so the
    # only thing that notices is the number. Round 1 of #1990's review dropped
    # one GLYPH control and the selftest still said OK with one fewer. The
    # expected total moves only when a control is added on purpose, and the
    # commit that moves it says why.
    expected_controls = 61
    if controls != expected_controls:
        print(
            "selftest: FAIL (%d controls, expected %d — a control was added or"
            " removed without updating the pin)" % (controls, expected_controls)
        )
        return 1
    print("selftest: OK (%d controls)" % controls)
    return 0





# The digests above are only as good as the table that pins them, and a table
# nobody executes is decoration. Two layers keep it honest:
#
# * `_control_names()` reads the names the selftest REGISTERS, so a row pointing
#   at a control that does not exist is refused instead of being read as "that
#   control never fired";
# * `_verify_digest_fields()` runs each row's mutation for real and requires a
#   NAMED control to fail (see its own docstring for the three ways a mutation
#   can fail to prove anything).
def _control_names() -> set:
    """Every control name the selftest registers, read from its own calls.

    AST-level, for the same reason `_serialize_statements` is: a regex over
    `expect("...")` would also match the control names inside prose, and a
    table row would then be "verified" against a name that is never run.
    """
    import ast as _ast

    source = Path(__file__).read_text(encoding="utf-8")
    tree = _ast.parse(source)
    function = next(
        (
            node
            for node in _ast.walk(tree)
            if isinstance(node, _ast.FunctionDef) and node.name == "selftest"
        ),
        None,
    )
    if function is None:
        raise AssertionError("selftest is gone")
    names = set()
    for node in _ast.walk(function):
        if not isinstance(node, _ast.Call):
            continue
        func = node.func
        if not (isinstance(func, _ast.Name) and func.id == "expect"):
            continue
        if not node.args:
            continue
        first = node.args[0]
        if isinstance(first, _ast.Constant) and isinstance(first.value, str):
            names.add(first.value)
    return names

def _check_encoding() -> list:
    """Pin the SHAPE of `_field`, which every digest depends on.

    Two mutations of `_field` used to leave the whole suite green because the
    digest stayed self-consistent under its own writer: collapsing the prefix to
    a constant, and counting CHARACTERS instead of BYTES. Both are caught here by
    asserting the documented shape directly.

    The shape assertions above are necessary and NOT sufficient, which is why
    `_check_field_is_lossless` exists beside this function: a `_field` that is
    lossy in a way that keeps the `len:value` SHAPE — dropping every value, say —
    passes every check below while the digest collapses. That function is the
    one that pins LOSSLESSNESS.

    Residual boundary, stated so it is not mistaken for total coverage: this
    string has no reader outside this module, so a future consumer that split it
    on the declared lengths would need the same checks.
    """
    failures = []
    if _field('abc') != '3:abc':
        failures.append('_field is not len:value: %r' % _field('abc'))
    if _field('') != '0:':
        failures.append('_field(empty) is not 0:: %r' % _field(''))
    multi = 'éé'
    want = str(len(multi.encode('utf-8'))) + ':' + multi
    if _field(multi) != want:
        failures.append('_field counts characters, not bytes: %r' % _field(multi))
    one = normalize(parse('<div class="c"></div>')).children[0]
    two = normalize(parse('<div class="d"></div>')).children[0]
    if _digest(one) == _digest(two):
        failures.append('a class change did not move the digest')
    return failures


# The strings the tail entries rely on the digest to distinguish. Each pair is
# chosen so a LOSSY encoder collides them: a separator-joined encoder collides
# `c|c2` with `c c2`, a value-dropping encoder collides every class set of the
# same size, and a tag-dropping encoder collides two different elements shaped
# the same way.
_LOSSY_PAIRS = (
    # One token whose text forges a separator, versus two tokens.
    ('<div class="c|c2"></div>', '<div class="c c2"></div>'),
    # A field whose value contains the length prefix it carries.
    ('<div class="2:ab"></div>', '<div class="ab"></div>'),
    # Two different tags, otherwise identical.
    ('<div class="x"></div>', '<span class="x"></span>'),
    # Two different attribute names, same value.
    ('<div role="note"></div>', '<div aria-role="note"></div>'),
    # Same name, different value.
    ('<div role="note"></div>', '<div role="alert"></div>'),
    # A CLASS WORD versus an ATTRIBUTE: the two namespaces length-prefix
    # identically, so without a kind byte both documents encoded to the same
    # bytes. Measured end to end: a class -> attribute swap inside a registered
    # tail child made `--check` return rc 0.
    ('<div class="a b"></div>', '<div a="b"></div>'),
    # CASE. The digest itself is case-faithful, but nothing here used to notice
    # a `_field` that lowercased what it encodes: every probe was already
    # lowercase, so that mutation kept the suite green.
    ('<div class="C"></div>', '<div class="c"></div>'),
    ('<div role="NOTE"></div>', '<div role="note"></div>'),
    # Text that forges a field boundary.
    ('<div>a</div>', '<div>a]E0:</div>'),
    # Same tag and classes, different child COUNT (a lost count field looks
    # like this to a reader that has only the values).
    ('<div class="x"><b></b></div>', '<div class="x"></div>'),
)


def _check_field_is_lossless() -> list:
    """`_field` and `_serialize` must not collide two different trees.

    `_check_encoding` pins the `len:value` shape; this pins that the encoding
    CARRIES the content. They are different failures — an encoder can keep the
    shape perfectly and still drop, truncate or mangle what it encodes — and
    only the second one makes the tail entries mean anything.

    The class pair is the one the review rounds measured: with `|`-joined
    classes, `class="c|c2"` encoded identically to `class="c c2"`, so a real
    class change inside a registered tail subtree was digest-invisible. The
    other pairs generalise it — a separator, a forged prefix, a tag, an
    attribute name, an attribute value, a child count.
    """
    failures = []
    for left, right in _LOSSY_PAIRS:
        a = normalize(parse(left)).children[0]
        b = normalize(parse(right)).children[0]
        if _serialize(a) == _serialize(b):
            failures.append(
                '_serialize collides two different trees: %r and %r both encode to %r'
                % (left, right, _serialize(a))
            )
        if _digest(a) == _digest(b):
            failures.append(
                '_digest collides two different trees: %r and %r' % (left, right)
            )
    # The shape is checked by reading the encoding back, which is what a
    # consumer of `len:value` would do: a prefix that does not describe the
    # bytes that follow is a lie even when it is self-consistent.
    for probe in ('', 'a', 'abc', 'é', 'éé', 'c|c2', 'a' * 40):
        encoded = _field(probe)
        if ':' not in encoded:
            failures.append('_field lost its separator: %r' % encoded)
            continue
        prefix, _, body = encoded.partition(':')
        if not prefix.isdigit():
            failures.append('_field prefix is not a byte count: %r' % encoded)
            continue
        if int(prefix) != len(body.encode('utf-8')):
            failures.append(
                '_field prefix %s does not describe the %d bytes after it: %r'
                % (prefix, len(body.encode('utf-8')), encoded)
            )
        if body != probe:
            failures.append('_field dropped the value: %r became %r' % (probe, encoded))
    return failures



def _writes_parts(node) -> bool:
    """Does this statement ADD to \`parts\` (as opposed to only reading it)?

    \`return "[" + "".join(parts) + "]"` reads it and must not count, or the
    final return would need a row of its own.
    """
    import ast as _ast

    mutators = {"append", "extend", "insert"}
    if isinstance(node, _ast.Assign):
        return any(
            isinstance(target, _ast.Name) and target.id == "parts"
            for target in node.targets
        )
    if isinstance(node, _ast.AugAssign):
        return isinstance(node.target, _ast.Name) and node.target.id == "parts"
    if isinstance(node, _ast.Expr) and isinstance(node.value, _ast.Call):
        call = node.value
        func = call.func
        return (
            isinstance(func, _ast.Attribute)
            and func.attr in mutators
            and isinstance(func.value, _ast.Name)
            and func.value.id == "parts"
        )
    return False



def _serialize_statements() -> list:
    """Every leaf statement in `_serialize` that contributes a field.

    AST-level on purpose. The previous line-shape classifier (`startswith("parts")`
    and contains `_field(`) was bypassed by three ordinary edits, each leaving the
    selftest at OK (39 controls) while the digest really changed:

        (a) if node.children: parts.append(_field(str(len(node.children))))
        (b) width = _field(str(len(node.children)))
            parts.append(width)
        (c) parts.append(_node_extra(node))      # a helper returning _field(...)

    (c) is the sharpest: the `_field` call is not in this function at all, so
    counting `_field` calls cannot see it either. Only "which statements touch
    the output" can.
    """
    import ast as _ast

    source = Path(__file__).read_text(encoding="utf-8")
    tree = _ast.parse(source)
    # The ENCODER, not the guard around it: `_serialize` is the purity wrapper
    # (two `_tree_shape` calls and a raise, none of which contributes a field),
    # and `_serialize_node` is where every field is written.
    function = next(
        (
            node
            for node in _ast.walk(tree)
            if isinstance(node, _ast.FunctionDef) and node.name == _ENCODER
        ),
        None,
    )
    if function is None:
        raise AssertionError(_ENCODER + " is gone")

    # LEAF statements only: a `for`/`if` containing an append is not the unit a
    # row describes.
    leaf_types = (_ast.Expr, _ast.Assign, _ast.AugAssign, _ast.Return)
    contributed = []
    for node in _ast.walk(function):
        if not isinstance(node, leaf_types):
            continue
        segment = _ast.get_source_segment(source, node)
        if segment is None:
            continue
        feeds_a_field = "_field(" in segment or "_serialize(" in segment
        writes_parts = _writes_parts(node)
        # EITHER half is enough. Only the first half misses
        # `parts.append(_node_extra(node))` (the call is elsewhere); only the
        # second misses `width = _field(...)` parked in a local before use.
        if not feeds_a_field and not writes_parts:
            continue
        contributed.append(segment)

    seen, unique = set(), []
    for segment in contributed:
        key = segment.strip()
        if key not in seen:
            seen.add(key)
            unique.append(segment)
    return unique


def _check_table_size() -> list:
    """`DIGEST_FIELDS` must have exactly one row per contributing statement.

    Both directions matter and both were holes:
      * a statement with no row  -> a field nobody describes (see
        `_serialize_statements` for the three edits the old line classifier let
        through);
      * a row with no statement  -> the row silently stops testing anything, and
        deleting it was invisible.
    """
    failures = []
    statements = _serialize_statements()
    if len(DIGEST_FIELDS) != len(statements):
        failures.append(
            "DIGEST_FIELDS has %d rows but %s has %d contributing statements"
            % (len(DIGEST_FIELDS), _ENCODER, len(statements))
        )
    return failures


def _check_field_coverage() -> list:
    """Every statement that feeds the digest must be described by a row.

    AST-level, not line-shaped: `if cond: parts.append(...)`, a value parked in a
    local first, and `parts.append(helper(node))` are all "one line that starts
    with a local name", and all three used to pass while adding a real field.
    """
    failures = []
    markers = {marker.strip() for _, marker, _, _ in DIGEST_FIELDS}
    for statement in _serialize_statements():
        if statement.strip() not in markers:
            failures.append("DIGEST_FIELDS has no row for: %s" % statement.strip())
    return failures

def _check_purity_guard_fires() -> list:
    """The purity guard must actually refuse a mutation, in any spelling.

    The guard is what stands between an unregistered field and
    every digest, so the control runs it against a mutating worker and requires
    the refusal. The probe mutates through `dict.__setitem__` on purpose: that
    is the spelling a method-name whitelist missed, and a guard that only
    knows `setdefault` would pass this test by accident if the test used
    `setdefault`.

    Gutting the comparison in `_serialize` — deleting the two `_tree_shape`
    calls, or the `raise` — makes this control fail, which is what makes it
    load-bearing rather than decorative.
    """
    failures = []
    node = normalize(parse('<div class="x"><b class="y">t</b></div>')).children[0]
    original = _serialize_node

    def mutating(target):
        # The bypass, spelled the way a whitelist does not see it. Text
        # children are not nodes, so only element frames get the injection.
        if not isinstance(target, str):
            dict.__setitem__(target.attrs, "zz-injected", "1")
        return original(target)

    globals()["_serialize_node"] = mutating
    try:
        _serialize(node)
    except _SerializationMutatedInput:
        pass
    else:
        failures.append(
            "the purity guard did not fire on a `dict.__setitem__` mutation, "
            "so an unregistered field can enter every digest"
        )
    finally:
        globals()["_serialize_node"] = original
    return failures

def _check_purity_control_is_live() -> list:
    """`_check_purity_guard_fires` must be able to fail.

    A control nobody can fail is indistinguishable from a control that cannot
    fail — the failure mode this whole comparator keeps unlearning. So this runs
    the purity control against a `_serialize` with the guard REMOVED and requires
    it to report. Replacing that control's body with `return []` (or deleting it
    and calling nothing) makes this function the thing that goes red.
    """
    failures = []
    guarded = _serialize
    globals()["_serialize"] = _serialize_node  # the encoder alone: no guard
    try:
        report = _check_purity_guard_fires()
    finally:
        globals()["_serialize"] = guarded
    if not report:
        failures.append(
            "the purity control stayed green with the guard REMOVED, so it "
            "pins nothing"
        )
    return failures

def _check_tail_excuses_do_not_swallow_a_subtree() -> list:
    """A known-divergence entry must excuse exactly what it records.

    The comparator's contract is that a listed path is compared LIKE ANY OTHER
    and only a difference whose signature matches a recorded one is dropped —
    so an injected difference ANYWHERE inside an excused (sub)tree must still
    fail, and an entry whose recorded values never occur must go stale.

    The `selftest` controls below assert both at the level of one injected
    difference, and this function asserts the STRUCTURAL precondition that
    makes them meaningful: `compare()` has no early return other than the
    `excused` predicate, so there is no code path that skips a subtree. Without
    that check the controls could all pass while a `children` or `tag` entry
    quietly returned early for some shape the controls do not happen to use.
    """
    import ast as _ast

    failures = []
    source = Path(__file__).read_text(encoding="utf-8")
    tree = _ast.parse(source)
    function = next(
        (
            node
            for node in _ast.walk(tree)
            if isinstance(node, _ast.FunctionDef) and node.name == "compare"
        ),
        None,
    )
    if function is None:
        failures.append("compare is gone")
        return failures
    returns = [node for node in _ast.walk(function) if isinstance(node, _ast.Return)]
    extra = [
        node
        for node in returns
        if _ast.get_source_segment(source, node)
        not in ("return allowance is not None and allowance.excuse(difference)",)
    ]
    if extra:
        failures.append(
            "compare() returns early at %s — an allowance would skip a subtree"
            % ", ".join(str(node.lineno) for node in extra)
        )
    # Every difference kind the loader accepts must have a signature shape and a
    # required-field list, or a recorded entry could never match and the loader's
    # vocabulary would be a lie. Read from the SAME tuple the loader uses, so a
    # kind added to one and not the other fails here instead of drifting.
    for kind in _SIGNATURE_KINDS:
        if kind not in _SIGNATURE_FIELDS:
            failures.append("difference kind %r has no required-field row" % kind)
    for kind in _SIGNATURE_FIELDS:
        if kind not in _SIGNATURE_KINDS:
            failures.append("difference kind %r is described but never accepted" % kind)
    return failures


def _verify_digest_fields() -> list:
    """Prove DIGEST_FIELDS: deleting any field must make a NAMED control fail.

    Two bugs this function had, both fixed here:

    * The marker text also appears in the table itself, and `str.replace(.., 1)`
      patched the FIRST occurrence — which was the table row, not `_serialize`.
      The mutant was therefore identical to the original and every row reported
      "left the suite GREEN". The patch is now applied INSIDE the function body.
    * The pass criterion was "non-zero exit", which a crash satisfies just as well
      as a caught difference (an IndentationError exits non-zero with no failure
      line). The criterion is now a NAMED control failure.
    """
    failures = []
    source = Path(__file__).read_text(encoding="utf-8")
    body_start = source.index("def " + _ENCODER + "(")
    body_end = source.index("def _field(")
    # The mutant runs the SAME selftest, so the named control must be REGISTERED
    # before it can be required: a typo in a row's control name would otherwise
    # read as "the control never fired" instead of "no such control".
    known = _control_names()
    for name, marker, replacement, note in DIGEST_FIELDS:
        if note not in known:
            failures.append(
                "digest field %r names the control %r, which the selftest never runs"
                % (name, note)
            )
            continue
        body = source[body_start:body_end]
        if marker not in body:
            failures.append(
                "digest field %r: its source text is gone, so nothing verifies it" % name
            )
            continue
        patched = source[:body_start] + body.replace(marker, replacement, 1) + source[body_end:]
        with tempfile.TemporaryDirectory() as scratch:
            mutant = Path(scratch) / "surface_parity_mutant.py"
            mutant.write_text(patched, encoding="utf-8")
            result = subprocess.run(
                [sys.executable, str(mutant), "--selftest"],
                capture_output=True,
                text=True,
                timeout=120,
                env=dict(os.environ, SURFACE_PARITY_MUTANT="1"),
            )
        # Three ways a mutation can fail to prove anything, told apart:
        #
        # * the patch did not land (`patched == source`) — the row is dead;
        # * the mutant CRASHED, so its non-zero exit measures nothing;
        # * the suite stayed GREEN.
        #
        # The pass criterion is a NAMED control failure, not merely a non-zero
        # exit: a crash exits non-zero with no failure line, and a mutant that
        # dies on an IndentationError would read as a caught difference.
        #
        # Which control notices is recorded rather than demanded — removing a
        # digest field usually trips the digest-mismatch controls before the one
        # the row names, and requiring the exact name was how the first version
        # of this table reported false failures. The row's `note` is therefore a
        # PREDICTION checked against a mutant that really ran: it must appear
        # among the controls the mutant busts, and a name the selftest does not
        # register is refused above instead of being read as "never fired".
        if patched == source:
            failures.append(
                "digest field %r: the recorded source text did not land where it "
                "claims, so the mutant is the original" % name
            )
            continue
        caught = [
            line[len("selftest: "):].split(":")[0]
            for line in result.stdout.splitlines()
            if line.startswith("selftest: ") and ": expected" in line
        ]
        if result.returncode != 0 and not caught:
            failures.append(
                "digest field %r: the mutant CRASHED instead of failing a control "
                "(%s)" % (name, (result.stderr.strip().splitlines() or ["no stderr"])[-1])
            )
            continue
        if not caught:
            failures.append(
                "digest field %r: deleting it left every control green" % name
            )
            continue
        if note not in caught:
            failures.append(
                "digest field %r: the row predicts %r, but the mutant only busts %r"
                % (name, note, sorted(set(caught)))
            )
    return failures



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
        allowances = load_allowances(args.divergences)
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

    return check(rust_html, vue_html, allowances)


if __name__ == "__main__":
    sys.exit(main())
