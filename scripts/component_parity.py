#!/usr/bin/env python3
"""Vue↔Rust prop parity, held by a ratchet baseline.

    python3 scripts/component_parity.py            # check (the default)
    python3 scripts/component_parity.py check      # same thing, spelled out
    python3 scripts/component_parity.py --tighten  # rewrite the baseline (may only shrink)
    python3 scripts/component_parity.py --selftest # offline, no repository

Every component page that documents BOTH halves (`component.vue` and
`component.rust` in its frontmatter) claims the two are the same component.
This tool reads what each half actually declares — the Vue `props` of the
`defineComponent({ … })` call, the fields of the Rust props struct — and
reports, per page, the Vue props with no Rust field standing beside them.

The Rust half is read from whatever the page names: the `#[component] pub fn`,
the props struct itself (`rust: TooltipProps`), or, through `rust_parts`, the
extra public blocks the page documents (a row, a cell, an item). Every field of
every one of them is a seat for a Vue prop: on the Rust side a documented
`Row`/`Col` pair IS the component's prop surface.

Nothing here re-reads source: `scripts/component_api.py` is imported and its
readers are the only ones used, so the gate can never disagree with the
tables the pages show.

Two names are the same prop when `norm()` makes them equal — camelCase,
kebab-case and snake_case are one spelling of one name — or when both are
v-model seats (`modelValue` / `model` / `value` / `open` / `checked` /
`selected` / `current`): the Vue side binds `v-model`, the Rust side takes
whatever that seat means for the component.

The baseline is the ratchet. `scripts/component_parity_baseline.json` maps a
slug to the props it is allowed to be missing; a page absent from it is
allowed no gaps at all. `check` fails when a page misses something outside
its baseline, and prints `ratchet:` for a page that misses strictly less —
a gap that closed is reported so someone can `--tighten`, never so the pass
is silent.

A source this tool cannot read is never a pass: it names the page and fails,
so a reader that breaks cannot turn every gap into "no gap found".

Exit codes: 0 clean, 1 a new gap, a duplicate baseline entry or an unreadable
source, 2 usage or a tree that cannot be read at all.
"""

from __future__ import annotations

import argparse
import io
import json
import re
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import component_api as ca  # noqa: E402  (the readers: reused, never re-implemented)
import docs_common as dc  # noqa: E402

BASELINE = Path(__file__).resolve().parent / "component_parity_baseline.json"

# The v-model seat: one control point, spelled differently by each side.
# `modelValue` is what Vue binds; the Rust half names the same seat by what it
# holds (`value`, `open`, `checked`, …).
V_MODEL_SEATS = frozenset({"model_value", "model", "value", "open", "checked", "selected", "current"})


def norm(name: str) -> str:
    """camelCase / kebab-case / snake_case → one canonical snake form."""
    s = re.sub(r"[-\s]+", "_", name.strip())
    s = re.sub(r"(?<=[a-z0-9])(?=[A-Z])", "_", s)  # aB → a_B
    s = re.sub(r"(?<=[A-Z])(?=[A-Z][a-z])", "_", s)  # HTTPServer → HTTP_Server
    return s.lower()


def same(vue_name: str, rust_name: str) -> bool:
    """The two spellings name the same field."""
    return norm(vue_name) == norm(rust_name)


def is_seat(name: str) -> bool:
    """The name is one spelling of the v-model seat."""
    return norm(name) in V_MODEL_SEATS


def missing_props(vue_props: list[str], rust_props: list[str]) -> list[str]:
    """The Vue props with no Rust field standing beside them.

    Matching is ONE TO ONE, in two passes:
    1. every prop pairs with the Rust field that normalises to the same name
       (`camelCase` / `kebab-case` / `snake_case` are one spelling);
    2. what is left unpaired may still cross the v-model seat, but a seat is
       one control point — one Rust field absorbs at most one Vue prop, and a
       Vue prop is absorbed by at most one field. Greedy, in declaration order,
       so `["value", "open"]` against `["checked"]` leaves exactly one gap
       (two different Vue props are never two names for one Rust field), while
       `["modelValue", "value"]` against `["open", "value"]` leaves none.
    """
    unmatched_vue = list(vue_props)
    unmatched_rust = list(rust_props)
    for prop in list(unmatched_vue):
        for field in unmatched_rust:
            if same(prop, field):
                unmatched_vue.remove(prop)
                unmatched_rust.remove(field)
                break
    seated_rust = [field for field in unmatched_rust if is_seat(field)]
    for prop in list(unmatched_vue):
        if not is_seat(prop):
            continue
        if seated_rust:
            unmatched_vue.remove(prop)
            seated_rust.pop(0)
    return unmatched_vue


# ── reading one page ────────────────────────────────────────────────────────


class Unreadable(Exception):
    """A page whose two halves cannot be read: it never counts as parity."""


def read_vue(root: Path, barrel: dict, vue_name: str) -> ca.VueApi:
    """The Vue half of a page, through `component_api`'s own resolution: the
    barrel entry, then its one-hop re-exports when the entry only re-exports."""
    export = (barrel.get(vue_name) or [None])[0]
    source = export.source_path(root) if export else None
    if export is None or source is None:
        raise Unreadable(f"`component.vue` is `{vue_name}`: no barrel export with a resolvable source file")
    try:
        vue = ca.read_vue_component(source.read_text(encoding="utf-8"), source, export.local)
        if vue.problems and vue.problems == ["the module has no `defineComponent({ … })` call"]:
            for follow in ca._follow_reexports(root, source, export.local):
                try:
                    candidate = ca.read_vue_component(follow.read_text(encoding="utf-8"), follow, export.local)
                except OSError:
                    continue
                if not candidate.problems:
                    vue = candidate
                    break
    except OSError as exc:
        raise Unreadable(f"cannot read {dc.rel(source, root)}: {exc}") from exc
    if vue.problems:
        shown = dc.rel(vue.path, root)
        raise Unreadable("; ".join(f"{shown}: {problem}" for problem in vue.problems))
    if vue.props is None:
        raise Unreadable(f"{dc.rel(vue.path, root)}: the `props` option could not be read")
    return vue


def read_rust(root: Path, crate: ca._Crate, names: list[str]) -> list[ca.RustApi]:
    """Every documented Rust block of a page, through `component_api`'s
    readers: the component (`names[0]`) and each extra public block the page
    names in `rust_parts` (a row, a cell, an item).

    A page may also name the props STRUCT itself (`rust: TooltipProps`): there
    is no `#[component] fn` to find then, and the struct is read the same way
    the component's own props struct is — one API for a page, whichever half
    of it the frontmatter points at."""
    return [_read_rust_block(root, crate, name) for name in names]


def _read_rust_block(root: Path, crate: ca._Crate, name: str) -> ca.RustApi:
    found = [item for item in dc.rust_components(root).get(name, []) if item.component_attr]
    if not found:
        return _read_rust_struct(root, crate, name)
    try:
        rust = ca.read_rust_component(root, name, crate)
    except dc.DocError as exc:
        raise Unreadable(exc.message) from exc
    _refuse(root, rust.path, rust.problems, name)
    return rust


def _read_rust_struct(root: Path, crate: ca._Crate, name: str) -> ca.RustApi:
    """A props struct named directly (`#[define_props] pub struct XProps`),
    read through `component_api`'s own struct reader — the same fields and the
    same refusal (`scratch.problems` is where it names a field it could not
    read) — so a shape this tool cannot read is an error, never a short list."""
    scratch = ca.RustApi(Path(name), [])
    for path in crate.paths():
        located = ca._props_struct(crate, crate.tokens(path), name, path, scratch)
        if located is None:
            continue
        _refuse(root, path, scratch.problems, name)
        form, fields, manual = located
        api = ca.RustApi(path, [])
        for item in fields:
            type_text = ca.tokens_text(item.type_tokens)
            default = ca._field_default(crate, item.name, type_text, item.default_attr, item.bare_default, form, manual, path)
            api.props.append(ca.RustProp(item.name, type_text, default, ca.first_sentence(item.doc)))
        return api
    raise Unreadable(f"`{name}` is neither a `#[component] pub fn` nor a `pub struct` in {dc.RUST_COMPONENTS_SRC}")


def _refuse(root: Path, path: Path, problems: list[str], name: str) -> None:
    """An unreadable shape is a failure, never an empty props list."""
    if problems:
        shown = dc.rel(path, root)
        raise Unreadable("; ".join(f"{shown}: `{name}`: {problem}" for problem in problems))


def page_gaps(
    root: Path, pages: dict, barrel: dict, crate: ca._Crate, slug: str
) -> tuple[list[str], str | None]:
    """`(missing, None)` for a page with both halves, or `([], reason)` when the
    page cannot be read. The reason is returned, not raised, so one broken
    page never hides the rest of the report."""
    page = pages[slug]
    fm = page.fm
    vue_name, rust_name = fm.get("vue"), fm.get("rust")
    if not (vue_name and rust_name):
        return [], None  # documents one half only: nothing to compare
    # `rust_parts` are the extra Rust blocks the page documents beside the
    # component (a public row/cell/item) — their fields are seat for a Vue prop
    # too, so the contract is read whole.
    names = [rust_name, *[name for name in (fm.get("rust_parts") or [])]]
    try:
        vue = read_vue(root, barrel, vue_name)
        parts = read_rust(root, crate, names)
    except Unreadable as exc:
        return [], f"{dc.rel(page.path, root)}: {exc}"
    fields = [field.name for api in parts for field in api.props]
    return missing_props([prop.name for prop in vue.props or []], fields), None


def collect(root: Path) -> tuple[dict[str, list[str]], list[str], int]:
    """Every page's gap set (only the pages that have one), the unreadable
    pages, and how many pages declared both halves.

    Only the default language is walked: it is what decides which component a
    page documents, and every translation receives the same tables."""
    site = ca.load_site(root)
    barrel = ca.barrel_exports(root)
    crate = ca._Crate(root)
    # `errors` so one defective page is reported by name instead of hiding the
    # other seventy: a page the walk cannot read is never a page with no gap.
    page_errors: list[str] = []
    locale_pages = dc.load_pages(root, site, locales=[site.default], errors=page_errors)[site.default]
    gaps: dict[str, list[str]] = {}
    broken: list[str] = list(page_errors)
    compared = 0
    for slug in sorted(locale_pages):
        missing, reason = page_gaps(root, locale_pages, barrel, crate, slug)
        if reason is not None:
            broken.append(reason)
            continue
        if not (locale_pages[slug].fm.get("vue") and locale_pages[slug].fm.get("rust")):
            continue
        compared += 1
        if missing:
            gaps[slug] = missing
    return gaps, broken, compared


# ── the baseline ────────────────────────────────────────────────────────────


def load_baseline(path: Path) -> dict[str, list[str]]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise SystemExit(_usage(f"{path}: no baseline — generate it once with `--tighten`")) from exc
    except (OSError, json.JSONDecodeError) as exc:
        raise SystemExit(_usage(f"{path}: cannot be read: {exc}")) from exc
    if not isinstance(data, dict) or not all(
        isinstance(k, str) and isinstance(v, list) and all(isinstance(p, str) for p in v) for k, v in data.items()
    ):
        raise SystemExit(_usage(f"{path}: must be a JSON object of slug → prop list"))
    return data


def write_baseline(path: Path, gaps: dict[str, list[str]]) -> None:
    body = {slug: sorted(props) for slug, props in sorted(gaps.items())}
    path.write_text(json.dumps(body, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def _usage(message: str) -> int:
    print(f"error: {message}")
    return 2


# ── the commands ────────────────────────────────────────────────────────────


def check(root: Path, baseline_path: Path = BASELINE) -> int:
    """0 clean, 1 a new gap, a duplicate entry or an unreadable page, 2 no
    baseline / bad tree."""
    baseline = {slug: list(props) for slug, props in load_baseline(baseline_path).items()}
    gaps, broken, compared = collect(root)
    for line in broken:
        print(f"error: {line}")
    added: list[str] = []
    tightened: list[str] = []
    duplicates: list[str] = []
    for slug in sorted(gaps):
        allowed_list = baseline.get(slug, [])
        allowed = set(allowed_list)
        new = [prop for prop in gaps[slug] if prop not in allowed]
        added += [f"+ {slug}.{prop}" for prop in new]
        closed = len(allowed) - len([p for p in gaps[slug] if p in allowed])
        if closed > 0 and not new:
            tightened.append(f"ratchet: {slug} 可收紧 (−{closed})")
        # A MIXED slug's extra entries are named one by one, never a bare
        # count: the "strictly narrower" shape stays green by design — the
        # docstring's "a gap that closed is reported, never so the pass is
        # silent" — but the advisory names every grant that reports nothing.
        for prop in sorted(set(allowed_list) - set(gaps[slug])):
            tightened.append(f"ratchet: {slug}.{prop} 可收紧")
    for slug in sorted(set(baseline) - set(gaps)):
        tightened.append(f"ratchet: {slug} 可收紧 (−{len(baseline[slug])})")
    # Baseline hygiene: a DUPLICATE entry collapses silently in the `allowed`
    # set above and grants nothing — a typo-shaped authoring error with no
    # legitimate semantics — so the check FAILS, named.
    # (MUT:baseline-duplicate pins it; see the selftest's hygiene case.)
    for slug in sorted(baseline):
        seen: set[str] = set()
        for prop in baseline[slug]:
            if prop in seen:
                duplicates.append(f"duplicate: {slug}.{prop}")
            seen.add(prop)
    for line in added:
        print(line)
    for line in tightened:
        print(line)
    for line in duplicates:
        print(line)
    total = sum(len(props) for props in gaps.values())
    if added or broken or duplicates:
        print(
            f"component_parity: FAILED — {len(added)} new gap(s) over {len(broken)} unreadable page(s); "
            f"{compared} page(s) compared, {len(gaps)} with a baseline gap ({total} prop(s)); "
            f"{len(duplicates)} duplicate(s)"
        )
        return 1
    # The floor that keeps the gate VISIBLE. A normaliser broken so that every
    # name equals every other name makes each page look complete: no page can
    # have a gap, so "no new gap" is true and the gate prints OK. A baseline
    # that lists gaps which the tree now reports as zero is exactly that
    # signature — the work is not finished, the READER is broken. The honest
    # "all fixed" path is a tightened empty baseline; that stays green.
    baseline_pages = len(baseline)
    if baseline_pages and not gaps:
        print(
            f"component_parity: BLIND — baseline lists {baseline_pages} page(s) but the tree reports zero gaps"
        )
        return 1
    print(f"component_parity: check OK — {compared} page(s) compared, {len(gaps)} with a known gap ({total} prop(s))")
    return 0


def _count(gaps: dict[str, list[str]]) -> tuple[int, int]:
    return len(gaps), sum(len(props) for props in gaps.values())


def widened(old: dict[str, list[str]], new: dict[str, list[str]]) -> list[str]:
    """The `+ slug.prop` entries the new baseline would ADD over the old one.

    A baseline may only shrink: the gate exists to stop gaps from opening, so a
    rewrite that grants a gap the old baseline did not grant is refused unless a
    human says `--allow-widen` out loud."""
    out: list[str] = []
    for slug in sorted(new):
        allowed = set(old.get(slug, []))
        out += [f"+ {slug}.{prop}" for prop in sorted(new[slug]) if prop not in allowed]
    return out


def tighten(root: Path, baseline_path: Path = BASELINE, *, allow_widen: bool = False) -> int:
    """Rewrite the baseline to the tree as it stands — a human decision, never CI.

    Two refusals, both before anything is written: an unreadable page (a
    baseline written now would freeze blindness) and a rewrite that would GRANT
    a gap the current baseline does not grant (that is the gate opening, not
    closing). The second needs `--allow-widen` to go through, and the reason is
    printed either way."""
    gaps, broken, compared = collect(root)
    for line in broken:
        print(f"error: {line}")
    if broken:
        print(f"component_parity: tighten REFUSED — {len(broken)} unreadable page(s); a baseline written now would freeze the blindness")
        return 1
    # No baseline yet is the FIRST write, not a widening: there is nothing to
    # widen. Only a rewrite over an existing baseline has an old set to exceed.
    first_write = not baseline_path.exists()
    old: dict[str, list[str]] = {} if first_write else load_baseline(baseline_path)
    added = [] if first_write else widened(old, gaps)
    old_pages, old_props = _count(old)
    new_pages, new_props = _count(gaps)
    if added and not allow_widen:
        for line in added:
            print(line)
        print(
            f"component_parity: tighten REFUSED — the rewrite would ADD {len(added)} gap(s) "
            f"({old_pages} page(s)/{old_props} prop(s) → {new_pages}/{new_props}); "
            "fix the gaps instead, or pass --allow-widen if the widening is the point"
        )
        return 1
    write_baseline(baseline_path, gaps)
    print(
        f"component_parity: baseline rewritten — {compared} page(s) compared, "
        f"{old_pages}→{new_pages} page(s) with a gap, {old_props}→{new_props} prop(s) → {baseline_path}"
        + (" (WIDENED: --allow-widen)" if added else "")
    )
    return 0


# ── selftest ────────────────────────────────────────────────────────────────

# The fixtures drive the real readers over a real (temporary) tree: a docs
# page, a Vue barrel and a Rust module, all written to disk, so what is pinned
# is the behaviour the gate has on a repository, not an internal function.
VUE_OK = """
import { defineComponent } from "vue";

export const HkFixture = defineComponent({
  name: "HkFixture",
  props: {
    modelValue: { type: String, default: "" },
    autoGrowMax: { type: Number, default: 0 },
    disabled: { type: Boolean, default: false },
  },
  emits: { "update:modelValue": (value: string) => true },
});
"""

VUE_KEBAB = """
import { defineComponent } from "vue";

export const HkKebab = defineComponent({
  name: "HkKebab",
  props: {
    "scroll-lock": { type: Boolean, default: false },
    "auto-grow-max": { type: Number, default: 0 },
    revealDepth: { type: String, default: "" },
    mustNotSlip: { type: String, default: "" },
  },
});
"""

# One prop the Rust side has a field for (`value`), one it names in another
# spelling (`autoGrowMax` ↔ `auto_grow_max`), and one it does not have at all
# (`extraFlag`): the third is the gap.
VUE_GAP = """
import { defineComponent } from "vue";

export const HkGap = defineComponent({
  name: "HkGap",
  props: {
    modelValue: { type: String, default: "" },
    autoGrowMax: { type: Number, default: 0 },
    extraFlag: { type: Boolean, default: false },
  },
});
"""

# A page whose Vue half the barrel cannot resolve: the gate must name it.
VUE_MISSING = """
import { defineComponent } from "vue";
export const HkOrphan = defineComponent({ name: "HkOrphan", props: { a: { type: String } } });
"""

RUST = """
use leptos::prelude::*;

#[component]
pub fn HkFixture(
    /// The current value.
    #[prop(into)]
    value: Signal<String>,
    /// How far the field grows.
    auto_grow_max: u32,
    /// Whether the control is disabled.
    disabled: bool,
) -> impl IntoView {
    view! { <div /> }
}

#[component]
pub fn HkGap(
    /// The current value.
    value: Signal<String>,
    /// How far the field grows.
    auto_grow_max: u32,
) -> impl IntoView {
    view! { <div /> }
}

#[component]
pub fn HkKebab(
    /// Lock scrolling.
    scroll_lock: bool,
    /// How far the field grows.
    auto_grow_max: u32,
    /// How deep the reveal goes.
    reveal_depth: String,
) -> impl IntoView {
    view! { <div /> }
}
"""

BARREL = """
export { HkFixture } from "./HkFixture";
export { HkGap } from "./HkGap";
export { HkKebab } from "./HkKebab";
"""

PAGE = """---
title: {title}
icon: puzzle
component:
  vue: {vue}
  rust: {rust}
---

# {title}
"""


def _fixture(tmp: Path) -> Path:
    """A miniature repository: `docs/lagrange.toml`, two locales, the pages and
    the two component trees. Only English carries pages — a page set of one
    language is what the gate reads."""
    root = tmp / "repo"
    (root / "docs" / "en" / "components").mkdir(parents=True)
    (root / "docs" / "lagrange.toml").write_text(
        '[languages]\norder = ["en"]\ndefault = "en"\n', encoding="utf-8"
    )
    (root / "packages" / "vue" / "src").mkdir(parents=True)
    (root / "packages" / "vue" / "src" / "index.ts").write_text(BARREL, encoding="utf-8")
    for name, source in (("HkFixture", VUE_OK), ("HkGap", VUE_GAP), ("HkKebab", VUE_KEBAB)):
        (root / "packages" / "vue" / "src" / f"{name}.ts").write_text(source, encoding="utf-8")
    rust = root / "packages" / "components" / "src"
    rust.mkdir(parents=True)
    (rust / "lib.rs").write_text(RUST, encoding="utf-8")
    (root / "Cargo.toml").write_text(
        '[workspace]\nmembers = ["packages/components"]\n', encoding="utf-8"
    )
    (root / "packages" / "components" / "Cargo.toml").write_text(
        '[package]\nname = "fixture-components"\nversion = "0.1.0"\nedition = "2021"\n', encoding="utf-8"
    )
    pages = {
        "fixture-ok": ("HkFixture", "HkFixture"),
        "fixture-gap": ("HkGap", "HkGap"),
        "fixture-kebab": ("HkKebab", "HkKebab"),
    }
    for slug, (vue, rust_name) in pages.items():
        (root / "docs" / "en" / "components" / f"{slug}.md").write_text(
            PAGE.format(title=slug.replace("-", " ").title(), vue=vue, rust=rust_name), encoding="utf-8"
        )
    return root


def _blind_fixture(tmp: Path) -> Path:
    """A one-page repository whose Vue props each have their OWN Rust field.

    That shape is what an equating normaliser blinds: with one field per prop
    every name matches something, so the page reports zero gaps and the gate
    would say OK. (The main fixture keeps unmatched props on purpose, so it
    never reaches the floor.)"""
    root = tmp / "reactor"
    (root / "docs" / "en" / "components").mkdir(parents=True)
    (root / "docs" / "lagrange.toml").write_text('[languages]\norder = ["en"]\ndefault = "en"\n', encoding="utf-8")
    (root / "packages" / "vue" / "src").mkdir(parents=True)
    (root / "packages" / "vue" / "src" / "index.ts").write_text(
        'export { Blind } from "./Blind";\n', encoding="utf-8"
    )
    (root / "packages" / "vue" / "src" / "Blind.ts").write_text(
        VUE_OK.replace("HkFixture", "Blind").replace(
            "modelValue: { type: String, default: \"\" },\n    autoGrowMax: { type: Number, default: 0 },\n    disabled: { type: Boolean, default: false },",
            "probeA: { type: String, default: \"\" },\n    probeB: { type: Number, default: 0 },",
        ),
        encoding="utf-8",
    )
    crate = root / "packages" / "components" / "src"
    crate.mkdir(parents=True)
    (crate / "lib.rs").write_text(
        "#[component]\npub fn Blind(probe_a: String, probe_b: u32) -> impl IntoView {\n    view! { <div /> }\n}\n",
        encoding="utf-8",
    )
    (root / "Cargo.toml").write_text('[workspace]\nmembers = ["packages/components"]\n', encoding="utf-8")
    (root / "packages" / "components" / "Cargo.toml").write_text(
        '[package]\nname = "blind-components"\nversion = "0.1.0"\nedition = "2021"\n', encoding="utf-8"
    )
    (root / "docs" / "en" / "components" / "blind.md").write_text(
        PAGE.format(title="Blind", vue="Blind", rust="Blind"), encoding="utf-8"
    )
    return root


def selftest() -> int:
    """Offline: the real readers over a real tree, with every expectation an
    assertion. Includes the negative control that makes the gate worth having:
    break `norm()` and the equivalent spellings stop matching."""
    global norm

    failures: list[str] = []

    def want(label: str, got, expected) -> None:
        if got != expected:
            failures.append(f"{label}: expected {expected!r}, got {got!r}")

    # norm: the three spellings of one name collapse to one.
    healthy = norm  # the authentic normaliser, kept before any breakage
    want("norm camel", norm("autoGrowMax"), "auto_grow_max")
    want("norm kebab", norm("auto-grow-max"), "auto_grow_max")
    want("norm snake", norm("auto_grow_max"), "auto_grow_max")
    want("norm acronym", norm("HTTPServer"), "http_server")
    want("same kebab/snake", same("scroll-lock", "scroll_lock"), True)
    want("same case-insensitive", norm("AutoGrowMax"), norm("autoGrowMax"))

    # The seat crosses names, but ONE TO ONE: a Rust field is one control
    # point, so it can absorb one Vue prop, never two.
    want("seat modelValue/value", missing_props(["modelValue"], ["value"]), [])
    want("seat modelValue/open", missing_props(["modelValue"], ["open"]), [])
    want("seat value/model", missing_props(["value"], ["model"]), [])
    want("seat is one to one", missing_props(["value", "open"], ["checked"]), ["open"])
    want("seat and name coexist", missing_props(["modelValue", "value"], ["open", "value"]), [])
    want("seat not cross-name", missing_props(["modelValue"], ["autoGrowMax"]), ["modelValue"])
    # `modelValueX` is not the seat (names are compared whole, not by prefix).
    want("seat not prefix", missing_props(["modelValueX"], ["value"]), ["modelValueX"])

    with tempfile.TemporaryDirectory() as tmp:
        root = _fixture(Path(tmp))
        gaps, broken, compared = collect(root)
        want("fixture unreadable", broken, [])
        want("fixture compared", compared, 3)
        # `modelValue` ↔ `value` (a seat) and `autoGrowMax` ↔ `auto_grow_max`
        # (a spelling) are equivalent; `extraFlag` and `mustNotSlip` are not
        # equivalent to anything, so they are the fixture's two known gaps.
        want("fixture gaps", gaps, {"fixture-gap": ["extraFlag"], "fixture-kebab": ["mustNotSlip"]})

        # `tighten` writes the tree as it stands; the same tree then checks
        # green, and the baseline on disk says what collect() found.
        baseline = Path(tmp) / "baseline.json"
        want("tighten exit", tighten(root, baseline), 0)
        want("baseline on disk", load_baseline(baseline), gaps)
        want("check clean exit", check(root, baseline), 0)

        # 1. A NEW gap over the baseline is red, and names the page and prop.
        page = root / "docs" / "en" / "components" / "fixture-ok.md"
        original = page.read_text(encoding="utf-8")
        # The idle page now claims `HkGap`'s Rust half for `HkFixture`'s Vue
        # half: `disabled` has no field there, and the baseline never saw it.
        page.write_text(original.replace("rust: HkFixture", "rust: HkGap"), encoding="utf-8")
        red = _capture(root, baseline)
        want("new gap exit", red[0], 1)
        want("new gap names it", any(line.strip() == "+ fixture-ok.disabled" for line in red[1]), True)
        # Strictly narrower than the baseline: green, but the ratchet is named.
        page.write_text(original, encoding="utf-8")
        write_baseline(baseline, {**gaps, "fixture-kebab": ["goneFlag", "mustNotSlip"]})
        green = _capture(root, baseline)
        want("ratchet exit", green[0], 0)
        want("ratchet names it", any("ratchet: fixture-kebab" in line for line in green[1]), True)

        # A rewrite that would GRANT a gap is refused: the baseline may only
        # shrink (MUT:allow-widen).
        write_baseline(baseline, {"fixture-kebab": ["mustNotSlip"]})
        refused = _capture_tighten(root, baseline)
        want("widen refused exit", refused[0], 1)
        want("widen refused names it", any("+ fixture-gap.extraFlag" in line for line in refused[1]), True)
        want("widen left the baseline alone", load_baseline(baseline), {"fixture-kebab": ["mustNotSlip"]})
        want("widen with --allow-widen", tighten(root, baseline, allow_widen=True), 0)
        write_baseline(baseline, gaps)  # back to the tree as it stands

        # 4. Baseline hygiene: a DUPLICATE entry is a named failure (it would
        #    silently collapse in the allowed set and grant nothing).
        #    (MUT:baseline-duplicate — delete the hygiene block in check() and
        #    this case goes green again.)
        write_baseline(baseline, {**gaps, "fixture-kebab": ["mustNotSlip", "mustNotSlip"]})
        dup = _capture(root, baseline)
        want("duplicate exit", dup[0], 1)
        want(
            "duplicate names it",
            any("duplicate: fixture-kebab.mustNotSlip" in line for line in dup[1]),
            True,
        )

        # 2. A page whose Vue half cannot be resolved is RED, never a pass.
        (root / "packages" / "vue" / "src" / "index.ts").write_text(
            BARREL.replace('export { HkFixture } from "./HkFixture";\n', ""), encoding="utf-8"
        )
        unreadable = _capture(root, baseline)
        want("unreadable exit", unreadable[0], 1)
        want(
            "unreadable names it",
            any("fixture-ok.md" in line and "no barrel export" in line for line in unreadable[1]),
            True,
        )
        (root / "packages" / "vue" / "src" / "index.ts").write_text(BARREL, encoding="utf-8")

        # 5. The "strictly narrower" shape of a MIXED slug stays GREEN by
        #    design, but never silent: each extra entry is named in its own
        #    advisory line. (MUT:baseline-ghost — collapsing the per-entry
        #    advisories back to a bare count reds this case's name-pin.)
        write_baseline(baseline, {**gaps, "fixture-gap": ["extraFlag", "ghostFlag"]})
        ghost = _capture(root, baseline)
        want("narrower exit", ghost[0], 0)
        want(
            "narrower names the extra entry",
            any("ratchet: fixture-gap.ghostFlag 可收紧" in line for line in ghost[1]),
            True,
        )

        # 3. The negative control: break `norm()` and the equivalence fixtures
        #    must go red. A gate whose normaliser is dead compares raw
        #    spellings and misses every gap it exists to catch.
        #
        #    Two kinds of breakage, because they die differently:
        #    * a bad spelling mapping (camel/kebab no longer folds into snake);
        #    * a normaliser that stops telling names apart at all (`"".lower()`
        #      makes every name equal), which shows the other direction — the
        #      gate starts swallowing real gaps.
        breakages = {
            "identity": lambda name: name,  # no folding at all
            "kebab-blind": lambda name: healthy(name.replace("-", "")),  # kebab ≠ snake
            "case-blind": lambda name: healthy(name).replace("_", ""),  # no word boundary
            # every name is every other name ... except the real pages: their
            # own spelling is not uniform either, so a blanket constant is NOT
            # what blinds the real tree (measured: 34 gaps survive). What does
            # is a normaliser that sorts every name into one bucket at
            # normalisation time — every prop of every page then looks the same.
            "everything-equal": lambda name: "",
        }
        # Each breakage is pinned to the page and prop that only the real
        # normaliser (or the seat set) can equate.
        expected_breakage = {
            "identity": ("fixture-ok", "autoGrowMax"),  # camel ↔ snake
            "kebab-blind": ("fixture-kebab", "auto-grow-max"),  # kebab ↔ snake
            "case-blind": ("fixture-ok", "modelValue"),  # no word boundary ⇒ the five seat names collide
            "seat-blind": ("fixture-ok", "modelValue"),  # the v-model seat
            "everything-equal": ("fixture-ok", "disabled"),  # a real gap swallowed (checked below)
        }
        seats = V_MODEL_SEATS
        for label in ("identity", "kebab-blind", "case-blind", "seat-blind"):
            if label == "seat-blind":
                globals()["V_MODEL_SEATS"] = frozenset()
            else:
                globals()["norm"] = breakages[label]
            try:
                broken_gaps = collect(root)[0]
            finally:
                globals()["norm"] = healthy
                globals()["V_MODEL_SEATS"] = seats
            slug, prop = expected_breakage[label]
            want(f"norm broken ({label}) finds a gap", prop in broken_gaps.get(slug, []), True)
        # The opposite failure: a normaliser that equates everything hides the
        # fixture's own gaps instead of finding new ones.
        # (the seat pass is one-to-one now, so it cannot swallow a gap either:
        # each Vue prop still needs its own Rust field).
        globals()["norm"] = breakages["everything-equal"]
        try:
            swallowed = collect(root)[0]
        finally:
            globals()["norm"] = healthy
        want("norm broken (everything-equal) swallows nothing", swallowed, {"fixture-gap": ["extraFlag"], "fixture-kebab": ["mustNotSlip"]})

    # The BLIND floor. It needs a tree where an equating normaliser really DOES
    # retract every gap — one Rust field per Vue prop (the seat pass is one to
    # one, so the fixtures above keep a gap and never reach the floor).
    with tempfile.TemporaryDirectory() as tmp:
        blind_root = _blind_fixture(Path(tmp) / "blind")
        blind_baseline = Path(tmp) / "blind.json"
        write_baseline(blind_baseline, {"blind": ["probeA", "probeB"]})
        globals()["norm"] = breakages["everything-equal"]
        try:
            blind = _capture(blind_root, blind_baseline)
        finally:
            globals()["norm"] = healthy
        want("blind exit", blind[0], 1)
        want("blind names it", any("BLIND" in line for line in blind[1]), True)
        # A tightened EMPTY baseline is the honest "all fixed" state: green.
        write_baseline(blind_baseline, {})
        want("empty baseline is not blind", _capture(blind_root, blind_baseline)[0], 0)
        # The original tree, under the real normaliser: the fixture's two gaps.
        want(
            "norm restored",
            collect(_fixture(Path(tmp) / "restored"))[0],
            {"fixture-gap": ["extraFlag"], "fixture-kebab": ["mustNotSlip"]},
        )

    if failures:
        for failure in failures:
            print(f"SELFTEST FAIL: {failure}")
        print(f"selftest: {len(failures)} failure(s)")
        return 1
    print("selftest: OK (6 equivalence + 5 seat + 6 fixture run + 5 negative controls)")
    return 0


def _capture_tighten(root: Path, baseline: Path) -> tuple[int, list[str]]:
    """`tighten` with stdout captured — the selftest asserts on the refusal
    text a person would read."""
    out = io.StringIO()
    saved = sys.stdout
    sys.stdout = out
    try:
        code = tighten(root, baseline)
    finally:
        sys.stdout = saved
    return code, out.getvalue().splitlines()


def _capture(root: Path, baseline: Path) -> tuple[int, list[str]]:
    """Run `check` over `root` with stdout captured: its exit code and the
    lines it printed — the selftest asserts on what a person would read."""
    out = io.StringIO()
    saved = sys.stdout
    sys.stdout = out
    try:
        code = check(root, baseline)
    finally:
        sys.stdout = saved
    return code, out.getvalue().splitlines()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Check that every page documenting both halves of a component has a Rust field for each Vue prop, against a ratchet baseline"
    )
    parser.add_argument(
        "command",
        nargs="?",
        choices=("check",),
        default="check",
        help="check (the default) fails on a gap outside the baseline",
    )
    parser.add_argument("--tighten", action="store_true", help="rewrite the baseline to the current gaps (may only shrink)")
    parser.add_argument("--allow-widen", action="store_true", help="let --tighten GRANT a gap the baseline does not have")
    parser.add_argument("--selftest", action="store_true", help="offline self-test on inline fixtures")
    parser.add_argument("--root", type=Path, default=dc.repo_root(), help=argparse.SUPPRESS)
    parser.add_argument("--baseline", type=Path, default=BASELINE, help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    if args.allow_widen and not args.tighten:
        print("error: --allow-widen only applies with --tighten")
        return 2
    if args.selftest:
        return selftest()
    root = args.root
    if not root.is_dir():
        print(f"error: {root} is not a directory")
        return 2
    try:
        if args.tighten:
            return tighten(root, args.baseline, allow_widen=args.allow_widen)
        return check(root, args.baseline)
    except SystemExit as exc:
        return exc.code if isinstance(exc.code, int) else 2
    except dc.DocError as exc:
        print(f"error: {exc}")
        return 2


if __name__ == "__main__":
    sys.exit(main())
