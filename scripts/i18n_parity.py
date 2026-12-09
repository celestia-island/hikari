#!/usr/bin/env python3
"""Vue↔Rust i18n bundle parity, held by a ratchet baseline.

    python3 scripts/i18n_parity.py            # check (the default)
    python3 scripts/i18n_parity.py check      # same thing, spelled out
    python3 scripts/i18n_parity.py --tighten  # rewrite the drift set (may
                                              #   only shrink); the frozen key
                                              #   list only grows, and the
                                              #   rename-pair section is
                                              #   written back verbatim
    python3 scripts/i18n_parity.py --tighten --allow-widen  # bootstrap only:
                                              #   write the drifts the tree
                                              #   carries today (the bootstrap
                                              #   PR's body is the review)
    python3 scripts/i18n_parity.py --selftest # offline, no repository

Every component page that renders in BOTH runtimes pulls its copy from one
of two bundles: the crate reads `packages/i18n/src/locales/<locale>/
components.toml` (`hk.<family>.<key>`), Vue reads `packages/vue/src/i18n/
locales/<locale>/components.json` (`"hikari::<family>.<key>"`). A page that
documents both halves claims the two are the same component, so the copy a
Rust host shows and the copy the Vue app shows must be the same string.
This tool reads both bundles per locale and holds that claim by force.

The Vue side is read the way the RUNTIME reads it
(`packages/vue/src/i18n/context.ts`): a top-level string entry is a flat
leaf, a top-level object entry is a legacy domain section whose direct
entries are spread into the message map. `Object.assign` resolves a shadow
by FILE ORDER — a later entry overwrites an earlier one, and since the flat
leaves are appended after the `components` section, the flat value is what
the runtime shows — so on a shadow conflict this reader keeps the LAST
value it saw (same order) while naming both sides as a problem: the gate
compares the copy the runtime resolves from THIS file. Anything the
runtime would silently skip (null, numbers, booleans at the top level) or
bind uselessly (an object or null as a section's direct entry —
`Object.assign` copies it, so the key can never resolve to a string) is a
problem here, never a pass: those are the exact shapes that once dropped
every flat key to English at runtime. Scope note: the runtime merges
EVERY `*.json` under a locale directory in path order (`import.meta.glob`
keys sort lexicographically; `Object.assign` keeps the later file's
value), so this reader merges the whole directory the same way — a key a
later bundle duplicates from
`components.json` resolves to the LATER file's copy (the live duplicator
today is `platform.json`; `errors` / `time` are section-shaped and
duplicate nothing today), and a shadow whose
two files disagree is a problem unless the baseline `shadows` section
pins that exact disagreement (MUT:S1). The pin exists because the
disagreement is live user-visible truth (the runtime shows the later
value), not approved content: aligning the files retires the pin — the
same reviewed-PR flow that retires a drift pin (MUT:S2).

* every locale directory on one side must exist on the other;
* the SAME-NAME key set — keys whose full name matches once the `hk.` /
  `hikari::` prefix is stripped — must be identical in every locale. A key
  that vanishes from one locale but not its siblings is a rename, not a
  translation;
* that set is FROZEN in the baseline (`keys`): a same-name key that
  disappears from the surface is red until the key has left BOTH bundles
  and a reviewed PR records it in `retired` — a mass rename is one red
  that names every vanished key, so no count can hide (MUT:C1).
  New shared keys join freely and `--tighten` folds them into the frozen
  list; the list never shrinks BY THE TOOL — `--tighten` only grows it
  and never resurrects a retired name. The list is still a reviewed-surface
  contract, not a runtime invariant: a hand edit may REMOVE an entry
  (downgrading that key from surface-frozen to compared-only — its values
  keep being compared either way), and that removal is visible as a
  deleted line in the reviewed diff of whatever PR makes it. The same
  visibility rule covers RENAMES, with one qualifier: when a key is
  renamed on both sides the OLD name trips no net at all (it is gone
  from every bundle), so recording it in `retired` inside the same PR
  that renames it clears the vanished red. That is not "green" for a
  PINNED key: the pin did not follow the rename, so the new name starts
  as an unpinned drift and the PR must either pin it or align it in the
  same change — both lines of the same reviewed diff, and there is no
  earlier head for this gate to remember. What the GATE
  catches on its own is the dishonest direction: a `retired` entry that
  claims a key still carried by either bundle goes red (MUT:C1), and a
  frozen name that vanishes from the surface without a retirement goes
  red per key;
* same-name VALUES must be equal. A differing value is a drift, and drifts
  live in the baseline as `(locale, key) -> crate value` pins with the same
  contract as the in-tree load-more pins: the pin names an ORIGINAL
  divergence, the two sides must still genuinely differ, and any future
  movement on the key — including both sides drifting to the same new
  literal — retires the pin and turns red until `--tighten` shrinks the
  drift set (MUT:C2);
* RENAME PAIRS pinned in the baseline (`pairs`) are checked the way a frozen
  same-name key is, across the name gap. A pair is
  `"<crate_stripped_name>": "<vue_stripped_name>"` — the same component
  bundle under two different names (the crate family `solarLocationSetting`
  is the Vue family `theme.solar`; same string, different name). For EVERY
  locale both trees carry, the crate key must exist (MUT:P1), the vue key
  must exist (MUT:P1), and the two VALUES must be equal (MUT:P2). A side
  that loses the key is red naming the locale, the pair, and which side
  lost it: a rename must land in every locale, on both sides — the same rule
  a same-name key follows, extended across the name gap. The value rule has
  no `drifts` escape on purpose: a pinned pair is an ASSERTION that the two
  names denote one string, and the phase-pinned families were chosen
  because their values are equal in every locale (MAPPING.md §9 第 1 期
  "键段全同，值全等"). A value that drifts therefore reds naming both
  values, and the PR must either ALIGN the copies (the honest fix — these
  are one string) or REMOVE the pair and pin the drift under the vue name
  (an admission that the two names are two strings). Either way it is a
  hand edit in a reviewed diff; there is no third state where a pair is
  pinned AND allowed to disagree.
  Pairs only GROW BY REVIEWED HAND EDIT, exactly like `retired` is only
  retired by hand: `--tighten` writes the section back verbatim and never
  derives it from families (a derived mapping would re-pair whatever the
  crate happens to name alike — a rename would silently follow, which is
  everything an A-project pin exists to stop; MUT:P3). A pair leaves the
  pin only through a `retired_pairs` tombstone — the tombstone names the
  CRATE side of the retired pair, and one whose crate key still lives
  anywhere reds, because a retirement that leaves the key served would be
  a lie (MUT:P5). Deleting a `pairs` entry WITHOUT a tombstone is a hand
  edit a reviewer can see in the diff, but the gate cannot; the tombstone
  is what makes the removal state checkable. Protection is OPT-IN per
  pair: an unpinned cross-name drift reds nowhere, so the pin set is the
  contract, not a derived surface. A pair whose two names are EQUAL is
  corrupt (MUT:P4): same-name keys are already held by `keys` + `drifts`,
  and a self-pair would only let a hand edit claim a same-name key is a
  rename. The bootstrap channel writes `pairs: {}` and no tombstones
  (phase 1 pairs are hand-measured, not auto-derived). The two §9 第 3 期
  unsure pairs — `authSubmitButton.label` → `signIn.submit` and
  `localePicker.label` → `adminHeader.language` — were ruled IN by the user
  (2026-12-10): zero drift in all 11 locales, but the semantic relationship
  is NOT independently verified — the pins hold the strings together, and
  that is all they attest.
  Deleting a pairs ENTRY without a tombstone is visible only in the diff —
  the gate cannot remember a pin that the baseline no longer carries, so a
  family CAN walk out that way and only review catches it (the tombstone
  channel is what makes the removal state checkable; MUT:P5).

Keys with NO name counterpart across the two trees are out of scope here:
that is the rename-family mapping work, not this stop-bleed. Names are
compared as raw strings with no Unicode normalization — a bundle that
changed its encoding form (NFC vs NFD) would read as renamed keys and go
through the mapping work, not silently through this gate. The bundles
are parsed (tomllib / json), not line-grepped, so an escape-sequence
difference between the two formats cannot masquerade as a drift.

Nothing here is allowed to pass on an unreadable input: a bundle that
fails to parse, a non-string value, a locale present on one side only, a
corrupt baseline — each names its file and fails (MUT:C3). The crate
side keeps its `hk.` registration-prefix rule; the Vue side serves every
string leaf under its literal key (the `hikari::` prefix is a
components.json convention, not a runtime one), so a bare Vue key is a
compared leaf, never a skip (MUT:S3).

Exit codes: 0 clean, 1 a parity problem, 2 usage or a tree that cannot be
read at all.
"""

from __future__ import annotations

import argparse
import io
import json
import sys
import tempfile
import tomllib
from contextlib import redirect_stdout
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CRATE_TREE = ROOT / "packages" / "i18n" / "src" / "locales"
VUE_TREE = ROOT / "packages" / "vue" / "src" / "i18n" / "locales"
BASELINE = Path(__file__).resolve().parent / "i18n_parity_baseline.json"

CRATE_PREFIX = "hk."
VUE_PREFIX = "hikari::"


def load_crate(path: Path, problems: list[str]) -> dict[str, str]:
    """Parse one locale's `components.toml` into `{stripped name: value}`."""
    try:
        raw = tomllib.loads(path.read_text(encoding="utf-8"))
    except (OSError, tomllib.TOMLDecodeError) as exc:
        problems.append(f"{path}: unreadable toml ({exc})")
        return {}
    section = raw.get("components")
    if not isinstance(section, dict):
        problems.append(f"{path}: no [components] table")
        return {}
    for extra in sorted(set(raw) - {"components"}):
        problems.append(
            f"{path}: unexpected top-level table [{extra}] — the crate side "
            f"declares exactly one [components] table; this one is never compared"
        )
    flat: dict[str, str] = {}

    def walk(node: dict, dotted_prefix: str) -> None:
        for key, value in node.items():
            dotted = f"{dotted_prefix}.{key}" if dotted_prefix else key
            if isinstance(value, dict):
                walk(value, dotted)
            elif isinstance(value, str):
                if not dotted.startswith(CRATE_PREFIX):
                    problems.append(f"{path}: key {dotted!r} lacks the {CRATE_PREFIX!r} prefix")
                else:
                    flat[dotted[len(CRATE_PREFIX):]] = value
            else:
                problems.append(f"{path}: {dotted} is not a string")

    walk(section, "")
    return flat


def load_vue(path: Path, problems: list[str]) -> dict[str, str]:
    """Parse one locale's `components.json` the way the runtime does.

    Mirrors `packages/vue/src/i18n/context.ts` `buildLocaleMessages`: a
    top-level string entry is a flat leaf; a top-level object entry is a
    legacy domain section whose DIRECT entries spread into the map (a
    deeper object would bind an object into the runtime's `Messages` — a
    broken shape, so a problem here). Entries the runtime silently skips
    (null / numbers / booleans) are problems here too, and a key present in
    BOTH shapes with different values names both sides — the runtime keeps
    the flat leaf, silently.
    """
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        problems.append(f"{path}: unreadable json ({exc})")
        return {}
    if not isinstance(raw, dict):
        problems.append(f"{path}: top level is not an object")
        return {}
    out: dict[str, str] = {}

    def leaf(key: str, value: str, origin: str) -> None:
        # The runtime serves every string leaf under the literal key it
        # carries; the `hikari::` prefix is the components.json convention,
        # not a runtime requirement — time.json legitimately serves bare
        # `common.time.*` keys, so a bare key is a served leaf here (its
        # stripped name is the key itself), never a skip (MUT:S3).
        stripped = key[len(VUE_PREFIX):] if key.startswith(VUE_PREFIX) else key
        previous = out.get(stripped)
        if previous is not None and previous != value:
            problems.append(
                f"{path}: {key!r} carries two values — {previous!r} seen "
                f"first, {value!r} later; Object.assign keeps the later one, "
                f"so the compared value is {value!r}"
            )
        # Object.assign resolution is file order; this loop walks the same
        # order, so the overwrite reproduces the runtime's live value.
        out[stripped] = value

    for key, value in raw.items():
        if isinstance(value, str):
            leaf(key, value, "flat")
        elif isinstance(value, dict):
            for sub_key, sub_value in value.items():
                if isinstance(sub_value, str):
                    leaf(sub_key, sub_value, f"section {key!r}")
                elif sub_value is None:
                    problems.append(
                        f"{path}: section {key!r} entry {sub_key!r} is null — "
                        f"Object.assign binds the null, so t() sees a falsy "
                        f"value, never a string"
                    )
                elif isinstance(sub_value, dict):
                    problems.append(
                        f"{path}: section {key!r} entry {sub_key!r} is an "
                        f"object — Object.assign binds the object, so the key "
                        f"can never resolve to a string (t() falls back to "
                        f"English)"
                    )
                else:
                    problems.append(
                        f"{path}: section {key!r} entry {sub_key!r} is of type "
                        f"{type(sub_value).__name__} — Object.assign binds "
                        f"it, so t() never sees a string"
                    )
        elif isinstance(value, list):
            # the runtime reaches this shape through the object arm and
            # spreads it with Object.assign — NOT with Object.entries (that
            # wrapper runs over the domain object, never over the value)
            problems.append(
                f"{path}: {key!r} is a list — Object.assign binds its index "
                f'keys ("0", "1", …) into the message map, so its strings '
                f"land under keys no one looks up"
            )
        else:
            problems.append(
                f"{path}: {key!r} is {type(value).__name__} — the runtime "
                f"skips it silently, which is how flat keys once fell back "
                f"to English"
            )
    return out


def load_vue_bundle(
    loc_dir: Path, problems: list[str]
) -> tuple[dict[str, str], dict[str, dict[str, str]]]:
    """Merge EVERY `*.json` bundle under one locale directory the way the
    runtime does.

    `import.meta.glob("./locales/**/*.json")` hands the runtime every
    bundle under the locale — the `**` is RECURSIVE, so this reader
    rglobs the same surface and sorts on the path relative to the locale
    directory. That relative string sort IS the runtime's order: Vite's
    own glob plugin `.sort()`s the matched ABSOLUTE paths
    (`vite/dist/node/chunks/node.js:29569-29577`), and a plain string
    sort on paths sharing the locale-directory prefix orders identically
    to one on the relative remainders — the same comparison, character
    for character. Measured on this repo's tree (Vite 8.2.0 +
    tinyglobby 0.2.17): the runtime resolves
    `["components.json", "components/components.json", "components/x.json"]`
    where the reader's sort returns exactly that. Each bundle feeds the
    same `buildLocaleMessages` loop `load_vue` mirrors per file, and
    `Object.assign` resolves a key that several bundles carry by keeping
    the LAST file's copy. This reader walks the same sorted order into
    one map. A key two files carry with the SAME value merges invisibly
    (harmless duplication, nothing to name); a key two files carry with
    DIFFERENT values is a live shadow — the runtime shows the later
    file's copy — and is returned in the second map so `check` can hold
    it against the baseline `shadows` pins (MUT:S1). Carriers are keyed
    by the path RELATIVE to the locale directory: two nested bundles may
    share a basename, and a pin that merged them would silently drop one
    value (MUT:S5).
    """
    files = sorted(
        loc_dir.rglob("*.json"), key=lambda p: p.relative_to(loc_dir).as_posix()
    )
    if not files:
        problems.append(f"{loc_dir}: no *.json bundle the runtime would merge")
        return {}, {}
    out: dict[str, str] = {}
    carriers: dict[str, dict[str, str]] = {}
    for path in files:
        rel = path.relative_to(loc_dir).as_posix()
        for key, value in load_vue(path, problems).items():
            # Object.assign keeps the later file's copy — the merged map
            # records exactly what the runtime resolves. Whether that
            # disagreement is legal (pinned) or red is `check`'s verdict,
            # decided once against the baseline `shadows` section, so the
            # merge itself reports no shadow problem of its own.
            out[key] = value
            carriers.setdefault(key, {})[rel] = value
    shadows = {
        key: dict(sorted(entries.items()))
        for key, entries in sorted(carriers.items())
        if len(entries) > 1 and len(set(entries.values())) > 1
    }
    return out, shadows


def locale_dirs(tree: Path, problems: list[str]) -> list[str]:
    if not tree.is_dir():
        problems.append(f"{tree}: locale tree missing")
        return []
    return sorted(p.name for p in tree.iterdir() if p.is_dir())


def read_baseline(path: Path, problems: list[str]) -> dict:
    """`{keys, retired, drifts, shadows, pairs}`; a MISSING file bootstraps
    empty."""
    empty = {"keys": [], "retired": [], "drifts": {}, "shadows": {}, "pairs": {},
             "retired_pairs": []}
    try:
        baseline = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        # Bootstrap shape: no baseline yet means no allowances — every drift
        # goes red until the bootstrap PR writes one. Only a CORRUPT
        # baseline is a problem.
        return empty
    except (OSError, json.JSONDecodeError) as exc:
        problems.append(f"{path}: unreadable baseline ({exc})")
        return empty
    shape = {"keys": list, "retired": list, "drifts": dict}
    if not isinstance(baseline, dict) or any(
        not isinstance(baseline.get(field), kind) for field, kind in shape.items()
    ):
        problems.append(
            f"{path}: baseline shape is not "
            f"{{keys, retired, drifts, shadows?, pairs?, retired_pairs?}} "
            f"of (str[], str[], object, object?, object?, list?)"
        )
        return empty
    # A baseline predating the shadows / pairs section reads as "no pins
    # there" — the live cross-file shadows (or the rename families a later
    # PR pins) then surface unpinned and the PR that extends the reader
    # must extend the baseline in the same reviewed act. A PRESENT field
    # with the wrong type is corrupt, not transitional.
    if not isinstance(baseline.get("shadows", {}), dict):
        problems.append(f"{path}: baseline shadows is not an object")
        return empty
    if not isinstance(baseline.get("pairs", {}), dict):
        problems.append(f"{path}: baseline pairs is not an object")
        return empty
    if not isinstance(baseline.get("retired_pairs", []), list):
        problems.append(f"{path}: baseline retired_pairs is not a list")
        return empty
    baseline = {
        **baseline,
        "shadows": baseline.get("shadows", {}),
        "pairs": baseline.get("pairs", {}),
        "retired_pairs": baseline.get("retired_pairs", []),
    }
    foreign = sorted(set(baseline) - set(shape) - {"shadows", "pairs", "retired_pairs"})
    if foreign:
        problems.append(
            f"{path}: unexpected baseline field(s) {foreign} — the frozen key "
            f"list IS the surface guard; a count beside it is a stale contract"
        )
        return empty
    for field in ("keys", "retired"):
        if any(not isinstance(entry, str) for entry in baseline[field]):
            problems.append(f"{path}: baseline {field} carries a non-string entry")
            return empty
    for field in ("drifts", "shadows"):
        for top_key, pins in baseline.get(field, {}).items():
            if not isinstance(pins, dict):
                problems.append(
                    f"{path}: {field}[{top_key!r}] is not an object"
                )
                return empty
    # `pairs` is flat: `{crate_stripped_name: vue_stripped_name}`. A
    # non-string side is corrupt; so is a SELF-PAIR (the two names equal),
    # which would let a hand edit claim a same-name key is a rename when
    # `keys` + `drifts` already hold it (MUT:P4).
    for crate_name, vue_name in baseline["pairs"].items():
        if not isinstance(vue_name, str):
            problems.append(
                f"{path}: pairs[{crate_name!r}] is not a string — a pair maps "
                f"one crate name to one vue name"
            )
            return empty
        if crate_name == vue_name:
            problems.append(
                f"{path}: pairs[{crate_name!r}] is a self-pair — the two sides "
                f"carry the same name, so `keys` + `drifts` already hold it; "
                f"a pair is for a RENAME across different names"
            )
            return empty
    return baseline


def collect_bundles(
    crate_tree: Path, vue_tree: Path, problems: list[str]
) -> tuple[dict[str, tuple[dict[str, str], dict[str, str]]],
           dict[str, dict[str, dict[str, str]]]]:
    """Per-locale `(crate map, vue map)` plus the per-locale cross-file
    shadow map, for every locale both trees carry."""
    crate_locs = locale_dirs(crate_tree, problems)
    vue_locs = locale_dirs(vue_tree, problems)
    crate_only = sorted(set(crate_locs) - set(vue_locs))
    vue_only = sorted(set(vue_locs) - set(crate_locs))
    if crate_only or vue_only:
        problems.append(
            f"locale sets differ: crate-only={crate_only} vue-only={vue_only}"
        )
    bundles: dict[str, tuple[dict[str, str], dict[str, str]]] = {}
    shadows: dict[str, dict[str, dict[str, str]]] = {}
    for loc in sorted(set(crate_locs) & set(vue_locs)):
        crate = load_crate(crate_tree / loc / "components.toml", problems)
        vue, loc_shadows = load_vue_bundle(vue_tree / loc, problems)
        bundles[loc] = (crate, vue)
        if loc_shadows:
            shadows[loc] = loc_shadows
    return bundles, shadows


def check(
    baseline_path: Path = BASELINE,
    crate_tree: Path = CRATE_TREE,
    vue_tree: Path = VUE_TREE,
) -> tuple[list[str], dict[str, int]]:
    """Every parity problem in the tree, plus the counters for the summary."""
    problems: list[str] = []
    baseline = read_baseline(baseline_path, problems)
    bundles, live_shadows = collect_bundles(crate_tree, vue_tree, problems)

    same_name = {loc: set(c) & set(v) for loc, (c, v) in bundles.items()}
    inventory: set[str] = next(iter(same_name.values()), set())
    # Locale-uniformity, keyed per NAME rather than per reference locale: a
    # name present in some locales but missing in others is a partial rename,
    # and naming the key plus its missing locales cannot depend on which
    # locale happens to sort first (a reference-locale rename would otherwise
    # be the silent direction).
    all_locs = set(same_name)
    coverage: dict[str, set[str]] = {}
    for loc, names in same_name.items():
        for name in names:
            coverage.setdefault(name, set()).add(loc)
    for name in sorted(coverage):
        if len(coverage[name]) != len(all_locs):
            missing = sorted(all_locs - coverage[name])
            problems.append(
                f"{name}: same-name in {len(coverage[name])} locale(s) but "
                f"missing in {missing} — a rename must land in every locale"
            )
    frozen = set(baseline["keys"])
    retired = set(baseline["retired"])
    # "Live" means present on EITHER side: a key retracted from one bundle
    # but still carried by the other is a live key the runtime still reads
    # out of the surviving side, so retiring it must go red (the
    # same-name intersection alone would miss exactly that shape).
    surface: set[str] = set()
    for crate_map, vue_map in bundles.values():
        surface |= set(crate_map) | set(vue_map)
    still_live = sorted(retired & surface)
    if still_live:
        problems.append(
            f"the retired key(s) {still_live} are still same-name on the shared "
            f"surface — a retired entry never exempts a live key's values; "
            f"restore the key, or land the retirement in the same reviewed PR "
            f"that moves it off the surface"
        )
    vanished = sorted(frozen - inventory - retired)
    if vanished:
        problems.append(
            f"same-name surface shrank below the frozen baseline: "
            f"{len(vanished)} key(s) no longer same-name on both sides "
            f"(renamed?) — retire them explicitly or restore them: {vanished}"
        )

    pins = baseline["drifts"]
    for loc in sorted(bundles):
        crate, vue = bundles[loc]
        loc_pins = pins.get(loc, {})
        for key in sorted(same_name[loc]):
            crate_value, vue_value = crate[key], vue[key]
            if crate_value == vue_value:
                if key in loc_pins:
                    problems.append(
                        f"{loc}/{key}: the two sides now agree ({crate_value!r}) "
                        f"— retire the pin"
                    )
                continue
            if key not in loc_pins:
                problems.append(
                    f"{loc}/{key}: unpinned drift crate={crate_value!r} vue={vue_value!r}"
                )
            elif loc_pins[key] != crate_value:
                problems.append(
                    f"{loc}/{key}: the pinned crate value moved "
                    f"({loc_pins[key]!r} -> {crate_value!r}) — the pin no longer "
                    f"describes this drift"
                )
    for loc in sorted(pins):
        if loc not in bundles:
            problems.append(
                f"{baseline_path}: drifts pins locale {loc!r}, which this tree "
                f"no longer carries"
            )
            continue
        for key in sorted(pins[loc]):
            if key in retired:
                # the key was already retired by a reviewed PR: its pins are
                # moot, and leaving them red here would make the message's
                # own promised remedy impossible to apply incrementally
                continue
            if key not in same_name.get(loc, set()):
                problems.append(
                    f"{loc}/{key}: the pinned key is no longer same-name on both "
                    f"sides — restore the key, or retire the pin and the frozen "
                    f"entry in a reviewed PR"
                )

    # Cross-file shadows: a key two bundles carry with different values is
    # live truth the runtime reads (later file wins), so the baseline
    # `shadows` section pins that disagreement and the same three-verb
    # contract as a drift pin applies — unpinned is red, moved is red,
    # aligned-away must retire its pin (MUT:S1, MUT:S2).
    shadow_pins = baseline["shadows"]
    for loc in sorted(live_shadows):
        for key in sorted(live_shadows[loc]):
            live = live_shadows[loc][key]
            pin = shadow_pins.get(loc, {}).get(key)
            if pin is None:
                files = " / ".join(sorted(live))
                problems.append(
                    f"{loc}/{key}: unpinned cross-file shadow {files} — "
                    + " vs ".join(f"{f}={live[f]!r}" for f in sorted(live))
                    + f"; the runtime shows the LAST file's value — align "
                    f"the bundles or pin the shadow in a reviewed PR"
                )
            elif pin != live:
                moved = {
                    f: (pin.get(f), live.get(f))
                    for f in sorted(set(pin) | set(live))
                    if pin.get(f) != live.get(f)
                }
                problems.append(
                    f"{loc}/{key}: the pinned shadow moved ({moved}) — "
                    f"the pin no longer describes this disagreement"
                )
    for loc in sorted(shadow_pins):
        for key in sorted(shadow_pins[loc]):
            if key not in live_shadows.get(loc, {}):
                problems.append(
                    f"{loc}/{key}: the pinned shadow no longer disagrees — the "
                    f"bundles were aligned or the key left a bundle; "
                    f"retire the pin"
                )

    # Rename pairs: `<crate name> -> <vue name>` pinned in the baseline, held
    # in EVERY locale both trees carry. The families were pinned because
    # their values are equal in every locale (MAPPING.md §9 第 1 期), so a
    # pair asserts three things at once — the crate key exists, the vue key
    # exists, and the two values agree — and each assertion reds with its
    # own named message (MUT:P1 missing side, MUT:P2 unequal values). The
    # value rule has NO `drifts` escape: a drift on a pinned pair must be
    # either aligned or the pair REMOVED (which turns the drift into an
    # ordinary same-key question), never pinned-and-allowed-to-disagree.
    pair_pins = baseline["pairs"]
    for crate_key in sorted(pair_pins):
        vue_key = pair_pins[crate_key]
        for loc in sorted(bundles):
            crate, vue = bundles[loc]
            lost = [
                side for side, source, key in (
                    ("crate", crate, crate_key), ("vue", vue, vue_key))
                if key not in source
            ]
            if lost:
                present = [s for s, _src, _k in (
                    ("crate", crate, crate_key), ("vue", vue, vue_key))
                    if s not in lost]
                still = (f"; the {present[0]} side still carries it"
                         if present else "")
                problems.append(
                    f"{loc}: the pinned rename pair {crate_key!r} -> "
                    f"{vue_key!r} lost its {' and '.join(lost)} key{still} — "
                    f"a rename must land in every locale, on both sides; "
                    f"restore it, or drop the pair in a reviewed PR"
                )
                continue
            crate_value, vue_value = crate[crate_key], vue[vue_key]
            if crate_value != vue_value:
                problems.append(
                    f"{loc}: the pinned rename pair {crate_key!r} -> "
                    f"{vue_key!r} no longer agrees — crate={crate_value!r} "
                    f"vue={vue_value!r}; align the copies, or drop the pair "
                    f"in a reviewed PR (a drift on a renamed pair has no "
                    f"same-name pin to ride)"
                )

    # A retired rename pair whose crate key still lives anywhere is the
    # MUT:C1 shape: the tombstone claims the pair left, the crate side still
    # serves it, so the retirement is a lie until the key actually leaves
    # (MUT:P5).
    for name in sorted(baseline.get("retired_pairs", [])):
        still_live = [
            loc for loc in sorted(bundles)
            if name in bundles[loc][0]
        ]
        if still_live:
            problems.append(
                f"the retired rename pair {name!r} is still live in the crate "
                f"bundle in {len(still_live)} locale(s) ({still_live[:3]}…) — "
                f"a retirement claims the pair left the surface; restore it, "
                f"or land the removal in the same reviewed PR that retires it"
            )

    stats = {
        "locales": len(bundles),
        "shared_keys": len(inventory),
        "pins": sum(len(v) for v in baseline["drifts"].values()),
        "shadows": sum(len(v) for v in baseline["shadows"].values()),
        "pairs": len(pair_pins),
    }
    return problems, stats


def current_drifts(
    crate_tree: Path, vue_tree: Path, problems: list[str]
) -> tuple[dict[str, dict[str, str]], set[str], dict[str, dict[str, dict[str, str]]]]:
    """The drift set, the same-name inventory, and the live cross-file
    shadow map the tree carries right now."""
    bundles, shadows = collect_bundles(crate_tree, vue_tree, problems)
    same_name = {loc: set(c) & set(v) for loc, (c, v) in bundles.items()}
    drifts: dict[str, dict[str, str]] = {}
    for loc in sorted(bundles):
        crate, vue = bundles[loc]
        loc_drifts = {
            key: crate[key] for key in sorted(same_name[loc]) if crate[key] != vue[key]
        }
        if loc_drifts:
            drifts[loc] = loc_drifts
    inventory: set[str] = set()
    for entries in same_name.values():
        inventory |= entries
    return drifts, inventory, shadows


def tighten_at(
    baseline_path: Path, crate_tree: Path, vue_tree: Path, allow_widen: bool = False
) -> int:
    """Rewrite the baseline: the drift set may only shrink; the frozen key
    list only grows.

    The `pairs` section is written back VERBATIM (MUT:P3): rename pairs are a
    hand-measured mapping, so `--tighten` never derives them from what the
    trees happen to name alike — a derived mapping would follow a rename
    instead of freezing it. A bootstrap (`allow_widen`) starts them empty
    for the same reason; phase-1 pairs are added by hand in a reviewed diff.

    `allow_widen` is the bootstrap channel and is guarded to be exactly that:
    it refuses whenever the baseline path is occupied (a file — or even a
    dangling symlink), so a maintenance PR cannot use it to absorb a red
    tree — deleting the baseline is itself a reviewed act. (MUT:C7)
    """
    if allow_widen and (baseline_path.exists() or baseline_path.is_symlink()):
        # lexists semantics: a DANGLING symlink at the baseline path must
        # not reopen the channel — the path is occupied even though the
        # target is gone, and exists() alone follows the link.
        print(
            f"i18n_parity: tighten refused — --allow-widen is the bootstrap "
            f"channel and {baseline_path} is already occupied (a file, or "
            f"even a dangling symlink); hand-pin new drifts in a reviewed "
            f"PR "
            f"instead"
        )
        return 1
    problems: list[str] = []
    old = read_baseline(baseline_path, problems)
    old_pins = sum(len(v) for v in old["drifts"].values())
    drifts, inventory, live_shadows = current_drifts(crate_tree, vue_tree, problems)
    if problems:
        for problem in problems:
            print(problem)
        print("i18n_parity: tighten refused — the tree itself has problems")
        return 1
    if not allow_widen:
        # The one refusal a tighten needs: the tree is red for a reason a
        # tighten may not rewrite over. A drift the two sides aligned away
        # (a retirement) — or a cross-file shadow the bundles aligned away —
        # is the only red it answers; a NEW drift, a NEW shadow, a moved
        # pin, a vanished key, a still-live retired key all block here — and
        # the blocking problems name themselves, so a new drift is still
        # named per key, never silently absorbed.
        all_problems, _stats = check(baseline_path, crate_tree, vue_tree)
        retirement = [p for p in all_problems if p.endswith("retire the pin")]
        if retirement:
            for problem in retirement:
                print(f"i18n_parity: answering {problem}")
        blocking = [p for p in all_problems if p not in retirement]
        if blocking:
            for problem in blocking:
                print(problem)
            print(
                f"i18n_parity: tighten refused — {len(blocking)} blocking "
                f"problem(s) above; the tree is red for reasons a tighten "
                f"may not rewrite over (align the drifts, or restore / "
                f"explicitly retire the keys in a reviewed PR)"
            )
            return 1
    grew = {
        loc: {k: v for k, v in loc_drifts.items()
              if old["drifts"].get(loc, {}).get(k) != v}
        for loc, loc_drifts in drifts.items()
    }
    grew = {loc: entries for loc, entries in grew.items() if entries}
    keys = sorted(set(old["keys"]) | inventory)
    new_pins = sum(len(v) for v in drifts.values())
    marker = " (WIDENED: --allow-widen)" if grew else ""
    baseline_path.write_text(
        json.dumps(
            {"drifts": drifts, "keys": keys,
             "retired": old["retired"], "shadows": live_shadows,
             "pairs": old["pairs"],
             "retired_pairs": old.get("retired_pairs", [])},
            ensure_ascii=False, indent=2, sort_keys=True,
        ) + "\n",
        encoding="utf-8",
    )
    print(
        f"i18n_parity: baseline rewritten — {old_pins}→{new_pins} drift(s) "
        f"pinned, {len(old['keys'])}→{len(keys)} frozen key(s), "
        f"{len(old['pairs'])} rename pair(s) kept → "
        f"{baseline_path}{marker}"
    )
    return 0


def run_selftest() -> int:
    """Offline fixtures: every rule bites, and every allowance is narrow."""
    failures: list[str] = []
    ran: list[str] = []

    def scenario(name: str, crate_files: dict[str, str], vue_files: dict[str, str],
                 baseline: dict, expect: str | None) -> list[str]:
        ran.append(name)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            crate_tree = root / "crate"
            vue_tree = root / "vue"
            for rel, text in crate_files.items():
                path = crate_tree / rel
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(text, encoding="utf-8")
            for rel, text in vue_files.items():
                path = vue_tree / rel
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(text, encoding="utf-8")
            baseline_path = root / "baseline.json"
            baseline_path.write_text(json.dumps(baseline, ensure_ascii=False),
                                     encoding="utf-8")
            problems, _stats = check(baseline_path, crate_tree, vue_tree)
            hit = any(expect in p for p in problems) if expect else not problems
            if not hit:
                failures.append(f"{name}: expected {expect or 'clean'}, got {problems}")
            return problems

    TOML = '[components]\nhk.{k} = "{v}"\n'
    JSONF = '{{"components": {{"hikari::{k}": "{v}"}}}}\n'
    # Clean tree, one shared key (nested shape), key frozen.
    scenario("clean", {"en/components.toml": TOML.format(k="btn.ok", v="OK")},
             {"en/components.json": JSONF.format(k="btn.ok", v="OK")},
             {"keys": ["btn.ok"], "retired": [], "drifts": {}}, None)
    # The FLAT leaf shape counts: a same-name pair where the vue key sits at
    # the top level is compared exactly like the nested one.
    scenario("flat-leaf-parity",
             {"en/components.toml": TOML.format(k="loadMore.loading", v="加载中…")},
             {"en/components.json": '{"hikari::loadMore.loading": "正在加载…"}\n'},
             {"keys": [], "retired": [], "drifts": {}}, "unpinned drift")
    # Unpinned drift bites.
    scenario("unpinned-drift", {"en/components.toml": TOML.format(k="btn.ok", v="OK")},
             {"en/components.json": JSONF.format(k="btn.ok", v="Okay")},
             {"keys": ["btn.ok"], "retired": [], "drifts": {}},
             "unpinned drift")
    # A pinned divergence passes while the two sides still differ.
    scenario("pinned-drift", {"en/components.toml": TOML.format(k="btn.ok", v="OK")},
             {"en/components.json": JSONF.format(k="btn.ok", v="Okay")},
             {"keys": ["btn.ok"], "retired": [],
              "drifts": {"en": {"btn.ok": "OK"}}}, None)
    # Alignment retires the pin: both sides agreeing is red while pinned.
    scenario("aligned-pin", {"en/components.toml": TOML.format(k="btn.ok", v="OK")},
             {"en/components.json": JSONF.format(k="btn.ok", v="OK")},
             {"keys": ["btn.ok"], "retired": [],
              "drifts": {"en": {"btn.ok": "OK"}}}, "retire the pin")
    # A pin whose crate literal moved no longer describes the drift.
    scenario("moved-pin", {"en/components.toml": TOML.format(k="btn.ok", v="OK2")},
             {"en/components.json": JSONF.format(k="btn.ok", v="Okay")},
             {"keys": ["btn.ok"], "retired": [],
              "drifts": {"en": {"btn.ok": "OK"}}}, "no longer describes")
    # A locale on one side only is red.
    scenario("missing-locale",
             {"en/components.toml": TOML.format(k="a.b", v="x"),
              "fr/components.toml": TOML.format(k="a.b", v="y")},
             {"en/components.json": JSONF.format(k="a.b", v="x")},
             {"keys": ["a.b"], "retired": [], "drifts": {}},
             "locale sets differ")
    # A mass rename is many per-key reds: the frozen list names the key.
    scenario("renamed-away", {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json": JSONF.format(k="a.c", v="x")},
             {"keys": ["a.b"], "retired": [], "drifts": {}},
             "no longer same-name on both sides")
    # A cardinality-preserving rename cannot hide: the frozen key list bites
    # where a bare count would pass (MUT:C1's whole point).
    scenario("count-preserving-rename",
             {"en/components.toml": TOML.format(k="a.b", v="x"),
              "fr/components.toml": TOML.format(k="a.b", v="y")},
             {"en/components.json": JSONF.format(k="a.z", v="x"),
              "fr/components.json": JSONF.format(k="a.z", v="y")},
             {"keys": ["a.b"], "retired": [], "drifts": {}},
             "no longer same-name on both sides")
    # Non-uniform same-name sets across locales are red: fr carries a.c on
    # BOTH sides, en carries neither — the intersection keeps a.c only in fr.
    scenario("non-uniform",
             {"en/components.toml": TOML.format(k="a.b", v="x"),
              "fr/components.toml": '[components]\nhk.a.b = "y"\nhk.a.c = "z"\n'},
             {"en/components.json": JSONF.format(k="a.b", v="x"),
              "fr/components.json":
                  '{"components": {"hikari::a.b": "y", "hikari::a.c": "z"}}\n'},
             {"keys": ["a.b"], "retired": [], "drifts": {}},
             "must land in every locale")
    # Unparseable vue bundle is red, never a pass. (MUT:C3)
    scenario("bad-json", {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json": "{ not json"},
             {"keys": [], "retired": [], "drifts": {}}, "unreadable json")
    # The crate side keeps its `hk.` registration-prefix rule: a bare
    # crate key is never compared, it is a problem.
    scenario("bare-crate-key", {"en/components.toml": '[components]\na.b = "x"\n'},
             {"en/components.json": JSONF.format(k="a.b", v="x")},
             {"keys": [], "retired": [], "drifts": {}}, "lacks the")
    # The Vue side serves every string leaf under its literal key — a bare
    # (unprefixed) key joins the comparison surface verbatim, so a bare key
    # the crate also declares is a compared same-name pair, and a drift on
    # it is named (time.json's bare `common.time.*` keys are the real-tree
    # proof this rule exists).
    scenario("bare-vue-key", {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json": '{"components": {"a.b": "y"}}\n'},
             {"keys": [], "retired": [], "drifts": {}}, "unpinned drift")
    # A value the runtime would silently skip (null / number / bool / nested
    # object past one level) is a problem here, never a pass.
    scenario("skipped-null",
             {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json": '{"components": {"hikari::a.b": "x"}, "hikari::a.c": null}\n'},
             {"keys": [], "retired": [], "drifts": {}},
             "skips it silently")
    scenario("extra-crate-table",
             {"en/components.toml":
                  '[components]\nhk.a.b = "x"\n[other]\nhk.a.c = "y"\n'},
             {"en/components.json": JSONF.format(k="a.b", v="x")},
             {"keys": [], "retired": [], "drifts": {}},
             "unexpected top-level table")
    scenario("deep-nesting",
             {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json":
                  '{"components": {"hikari::a.b": "x", "hikari::a.c": {"deep": "y"}}}\n'},
             {"keys": [], "retired": [], "drifts": {}},
             "Object.assign")
    # The same key in BOTH shapes with different values: Object.assign keeps
    # whichever comes later in the file (today: the flat leaf), and the gate
    # names both sides — the compared value must be the one the runtime shows.
    scenario("shadow-conflict",
             {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json":
                  '{"components": {"hikari::a.b": "nested"}, "hikari::a.b": "flat"}\n'},
             {"keys": [], "retired": [], "drifts": {}}, "two values")
    # A cross-file shadow (two bundles carry one key with different values)
    # is red until the baseline `shadows` section pins that disagreement —
    # unpinned names both files and values. (MUT:S1)
    scenario("cross-file-shadow",
             {"en/components.toml": TOML.format(k="a.b", v="new")},
             {"en/components.json": JSONF.format(k="a.b", v="old"),
              "en/platform.json": '{"hikari::a.b": "new"}\n'},
             {"keys": ["a.b"], "retired": [], "drifts": {},
              "shadows": {}},
             "unpinned cross-file shadow")
    # ...and a pinned shadow whose files were aligned answers `--tighten`:
    # the pin retires exactly like an aligned drift pin. (MUT:S2)
    scenario("shadow-retire",
             {"en/components.toml": TOML.format(k="a.b", v="old")},
             {"en/components.json": JSONF.format(k="a.b", v="old"),
              "en/platform.json": '{"hikari::a.b": "old"}\n'},
             {"keys": ["a.b"], "retired": [], "drifts": {},
              "shadows": {"en": {"a.b": {"components.json": "old",
                                         "platform.json": "new"}}}},
             "retire the pin")
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        vue_file = root / "vue" / "en" / "components.json"
        vue_file.parent.mkdir(parents=True)
        vue_file.write_text(
            '{"components": {"hikari::a.b": "nested"}, "hikari::a.b": "flat"}\n',
            encoding="utf-8")
        loaded = load_vue(vue_file, [])
        if loaded.get("a.b") != "flat":
            failures.append(
                f"shadow-resolution: reader stored {loaded.get('a.b')!r}, "
                f"the runtime resolves the flat leaf")
    # CROSS-FILE resolution: the merged map must carry the LATER bundle's
    # copy. This is the guard that fails loudly if anyone flips the merge
    # order — every current multi-carried name is crate-disjoint, so a
    # flipped order would otherwise stay green on the real tree.
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        vue_dir = root / "vue" / "en"
        vue_dir.mkdir(parents=True)
        (vue_dir / "components.json").write_text(
            JSONF.format(k="a.b", v="early"), encoding="utf-8")
        (vue_dir / "platform.json").write_text(
            '{"hikari::a.b": "late"}\n', encoding="utf-8")
        loaded, shadows = load_vue_bundle(vue_dir, [])
        if loaded.get("a.b") != "late":
            failures.append(
                f"cross-file-resolution: reader stored {loaded.get('a.b')!r}, "
                f"the runtime resolves the later bundle's copy")
        if shadows.get("a.b") != {"components.json": "early",
                                  "platform.json": "late"}:
            failures.append(
                f"cross-file-resolution: shadow map {shadows.get('a.b')!r} "
                f"does not name both carriers")
        # Basename collision across nested bundles (MUT:S5): two sub-bundles
        # may share a filename — the carrier keys are full relative paths,
        # so both values survive into the shadow map.
        (vue_dir / "nest1").mkdir()
        (vue_dir / "nest2").mkdir()
        (vue_dir / "nest1" / "same.json").write_text(
            '{"hikari::c.d": "one"}\n', encoding="utf-8")
        (vue_dir / "nest2" / "same.json").write_text(
            '{"hikari::c.d": "two"}\n', encoding="utf-8")
        loaded2, shadows2 = load_vue_bundle(vue_dir, [])
        # The merged value must be the LAST-sorting carrier's copy — this is
        # the assertion that fails if anyone flips the merge order (the
        # shadow map alone is order-invariant here: both carriers sort
        # before nothing, so reversed order preserves the map).
        if loaded2.get("c.d") != "two":
            failures.append(
                f"basename-collision: merged value {loaded2.get('c.d')!r}, "
                f"the runtime resolves the last-sorting carrier's copy")
        if shadows2.get("c.d") != {"nest1/same.json": "one",
                                   "nest2/same.json": "two"}:
            failures.append(
                f"basename-collision: shadow map {shadows2.get('c.d')!r} "
                f"merged two distinct nested carriers")
    # A retired key may leave the surface without turning everything red —
    # and its stale pins are moot: the message's promised remedy ("retire
    # the pin and the frozen entry") must be applicable incrementally. A
    # retired key that is STILL live goes red instead (retired-still-live).
    scenario("retired-key-leaves",
             {"en/components.toml": TOML.format(k="a.new", v="x")},
             {"en/components.json": JSONF.format(k="a.new", v="x")},
             {"keys": ["a.old"], "retired": ["a.old"],
              "drifts": {"en": {"a.old": "old"}}}, None)
    scenario("retired-still-live",
             {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json": "{}\n"},
             {"keys": ["a.b"], "retired": ["a.b"],
              "drifts": {"en": {"a.b": "x"}}}, "still same-name on the shared")
    # Escape sequences parse per format: a TOML-escaped quote equals the JSON
    # quote once parsed — not a drift.
    scenario("escape-parity",
             {"en/components.toml": '[components]\nhk.a.b = "say \\"hi\\""\n'},
             {"en/components.json": '{"components": {"hikari::a.b": "say \\"hi\\""}}\n'},
             {"keys": ["a.b"], "retired": [], "drifts": {}}, None)
    # A FOREIGN baseline field (e.g. a stale count contract) is red, never
    # silently ignored.
    scenario("foreign-baseline-field",
             {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json": JSONF.format(k="a.b", v="x")},
             {"stale_count": 1, "keys": ["a.b"], "retired": [], "drifts": {}},
             "unexpected baseline field")
    # A pinned rename pair whose two keys exist everywhere with equal
    # values is green — the pair itself is the only claim it makes.
    scenario("pinned-pair",
             {"en/components.toml": TOML.format(k="crate.fam.a", v="Same")},
             {"en/components.json": JSONF.format(k="vue.fam.a", v="Same")},
             {"keys": [], "retired": [], "drifts": {},
              "pairs": {"crate.fam.a": "vue.fam.a"}}, None)
    # ...but a pair whose VUE side lost the key in one locale is red,
    # naming the locale, the pair, and the side that lost it (MUT:P1).
    scenario("pair-lost-vue-side",
             {"en/components.toml": TOML.format(k="crate.fam.a", v="Same"),
              "fr/components.toml": TOML.format(k="crate.fam.a", v="Idem")},
             {"en/components.json": JSONF.format(k="vue.fam.a", v="Same"),
              "fr/components.json": JSONF.format(k="vue.fam.other", v="Idem")},
             {"keys": [], "retired": [], "drifts": {},
              "pairs": {"crate.fam.a": "vue.fam.a"}},
             "lost its vue key")
    # ...and the mirror: the CRATE side lost it — one direction alone would
    # leave the other silent.
    scenario("pair-lost-crate-side",
             {"en/components.toml": TOML.format(k="crate.fam.a", v="Same"),
              "fr/components.toml": TOML.format(k="crate.fam.other", v="Idem")},
             {"en/components.json": JSONF.format(k="vue.fam.a", v="Same"),
              "fr/components.json": JSONF.format(k="vue.fam.a", v="Idem")},
             {"keys": [], "retired": [], "drifts": {},
              "pairs": {"crate.fam.a": "vue.fam.a"}},
             "lost its crate key")
    # A pinned pair whose values drift is red NAMING BOTH VALUES — there is
    # no drifts escape for a pair; it is aligned or dropped (MUT:P2).
    scenario("pair-value-drift",
             {"en/components.toml": TOML.format(k="crate.fam.a", v="Same")},
             {"en/components.json": JSONF.format(k="vue.fam.a", v="Different")},
             {"keys": [], "retired": [], "drifts": {},
              "pairs": {"crate.fam.a": "vue.fam.a"}},
             "no longer agrees")
    # A self-pair (both names equal) is a corrupt baseline: same-name keys
    # are held by `keys` + `drifts`, so a pair there is a hand edit wearing
    # a rename's clothes (MUT:P4).
    # MUT:P5 — a retired rename pair whose crate key still lives anywhere
    # reds: the tombstone claims the pair left, the crate still serves it.
    scenario("retired-pair-still-live",
             {"en/components.toml": TOML.format(k="old.fam.a", v="Same")},
             {"en/components.json": JSONF.format(k="vue.fam.a", v="Same")},
             {"keys": [], "retired": [], "drifts": {}, "shadows": {},
              "pairs": {}, "retired_pairs": ["old.fam.a"]},
             "still live in the crate bundle")
    # ...and an honest retirement (the crate key is really gone) is green.
    scenario("retired-pair-honest",
             {"en/components.toml": TOML.format(k="other.key", v="X")},
             {"en/components.json": JSONF.format(k="vue.fam.a", v="Same")},
             {"keys": [], "retired": [], "drifts": {}, "shadows": {},
              "pairs": {}, "retired_pairs": ["old.fam.a"]},
             None)
    scenario("pair-self-pair",
             {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json": JSONF.format(k="a.b", v="x")},
             {"keys": ["a.b"], "retired": [], "drifts": {},
              "pairs": {"a.b": "a.b"}}, "is a self-pair")

    # tighten refuses to absorb a NEW drift...
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        crate_tree = root / "crate"
        vue_tree = root / "vue"
        (crate_tree / "en").mkdir(parents=True)
        (vue_tree / "en").mkdir(parents=True)
        (crate_tree / "en" / "components.toml").write_text(TOML.format(k="a.b", v="OK"))
        (vue_tree / "en" / "components.json").write_text(JSONF.format(k="a.b", v="Okay"))
        baseline_path = root / "baseline.json"
        baseline_path.write_text(json.dumps(
            {"keys": [], "retired": [], "drifts": {}}))
        if tighten_at(baseline_path, crate_tree, vue_tree) == 0:
            failures.append("tighten-new-drift: tighten should have refused")
        # bootstrap: --allow-widen writes today's drifts AND folds the frozen
        # key list in (grow-only). The guard requires the tree to have NO
        # baseline, so bootstrap removes it — deleting a baseline is itself
        # a reviewed act.
        baseline_path.unlink(missing_ok=True)
        if tighten_at(baseline_path, crate_tree, vue_tree, allow_widen=True) != 0:
            failures.append("tighten-widen: bootstrap should have written")
        after = json.loads(baseline_path.read_text())
        if after != {"keys": ["a.b"], "retired": [],
                     "drifts": {"en": {"a.b": "OK"}}, "shadows": {},
                     "pairs": {}, "retired_pairs": []}:
            failures.append(f"tighten-widen: unexpected baseline {after}")
        # the bootstrap channel is guarded: with a baseline present it refuses,
        # so a maintenance PR cannot launder a red tree through --allow-widen
        if tighten_at(baseline_path, crate_tree, vue_tree, allow_widen=True) == 0:
            failures.append("tighten-widen-guard: existing baseline must refuse widen")
        # ...and shrinks a retired drift; the frozen key list holds.
        (vue_tree / "en" / "components.json").write_text(JSONF.format(k="a.b", v="OK"))
        if tighten_at(baseline_path, crate_tree, vue_tree) != 0:
            failures.append("tighten-shrink: tighten should have rewritten")
        after = json.loads(baseline_path.read_text())
        if after != {"keys": ["a.b"], "retired": [], "drifts": {},
                     "shadows": {}, "pairs": {}, "retired_pairs": []}:
            failures.append(f"tighten-shrink: unexpected baseline {after}")
        # new keys join the frozen list
        (crate_tree / "en" / "components.toml").write_text(
            '[components]\nhk.a.b = "OK"\nhk.a.c = "X"\n')
        (vue_tree / "en" / "components.json").write_text(
            '{"components": {"hikari::a.b": "OK", "hikari::a.c": "X"}}\n')
        if tighten_at(baseline_path, crate_tree, vue_tree) != 0:
            failures.append("tighten-keys-grow: should have rewritten")
        after = json.loads(baseline_path.read_text())
        if after["keys"] != ["a.b", "a.c"]:
            failures.append(f"tighten-keys-grow: keys did not grow: {after}")
        # ...and a pinned rename pair SURVIVES a tighten byte for byte: the
        # section is a hand-measured mapping, never derived from the tree
        # (MUT:P3). The trees rename alike here, so a derived section would
        # have re-paired them — verbatim is the only honest write.
        pair_baseline = {**after, "pairs": {"crate.fam.a": "vue.fam.a"}}
        baseline_path.write_text(json.dumps(pair_baseline), encoding="utf-8")
        (crate_tree / "en" / "components.toml").write_text(
            '[components]\nhk.a.b = "OK"\nhk.a.c = "X"\n'
            'hk.crate.fam.a = "Same"\n')
        (vue_tree / "en" / "components.json").write_text(
            '{"components": {"hikari::a.b": "OK", "hikari::a.c": "X", '
            '"hikari::vue.fam.a": "Same"}}\n')
        if tighten_at(baseline_path, crate_tree, vue_tree) != 0:
            failures.append("tighten-pairs-verbatim: should have rewritten")
        after = json.loads(baseline_path.read_text())
        if after["pairs"] != {"crate.fam.a": "vue.fam.a"}:
            failures.append(
                f"tighten-pairs-verbatim: pairs changed: {after.get('pairs')}")
        # a tree red for a NON-retirement reason (a vanished key) refuses to
        # be rewritten over: the rename must be restored or retired in a
        # reviewed PR
        (crate_tree / "en" / "components.toml").write_text(
            '[components]\nhk.a.b = "OK"\nhk.a.z = "X"\n')
        (vue_tree / "en" / "components.json").write_text(
            '{"components": {"hikari::a.b": "OK", "hikari::a.z": "X"}}\n')
        buffer = io.StringIO()
        with redirect_stdout(buffer):
            code = tighten_at(baseline_path, crate_tree, vue_tree)
        if code != 1 or "may not rewrite over" not in buffer.getvalue():
            failures.append(f"tighten-red-tree: should refuse on vanished keys: {buffer.getvalue()}")
        # the bootstrap guard is lexists-shaped: a DANGLING symlink at the
        # baseline path must not reopen the channel (exists() alone follows
        # the link and reports False)
        baseline_path.unlink(missing_ok=True)
        baseline_path.symlink_to(baseline_path.parent / "ghost.json")
        if tighten_at(baseline_path, crate_tree, vue_tree, allow_widen=True) == 0:
            failures.append("tighten-widen-symlink: dangling symlink must refuse widen")
        baseline_path.unlink()

    if failures:
        for failure in failures:
            print(failure)
        print(f"i18n_parity: selftest FAILED ({len(failures)} scenario(s))")
        return 1
    print(f"i18n_parity: selftest OK ({len(ran)} fixture scenarios + tighten "
          "refuse/widen/shrink/frozen-keys-grow/pairs-verbatim/"
          "retired-still-live/red-tree-refusal)")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("mode", nargs="?", default="check", choices=["check"])
    parser.add_argument("--tighten", action="store_true",
                        help="rewrite the baseline (drifts may only shrink; "
                             "refuse/widen/shrink/frozen-keys-grow/red-tree-refusal)")
    parser.add_argument("--allow-widen", action="store_true",
                        help="with --tighten: bootstrap channel, write the "
                             "drifts the tree carries today")
    parser.add_argument("--selftest", action="store_true",
                        help="offline fixture battery, no repository needed")
    _args = parser.parse_args(argv)
    if _args.selftest:
        return run_selftest()
    if _args.tighten:
        return tighten_at(BASELINE, CRATE_TREE, VUE_TREE, _args.allow_widen)
    problems, stats = check()
    for problem in problems:
        print(problem)
    verdict = "check OK" if not problems else f"FAILED ({len(problems)} problem(s))"
    print(
        f"i18n_parity: {verdict} — {stats['locales']} locale(s) compared, "
        f"{stats['shared_keys']} same-name key(s), {stats['pins']} drift(s) "
        f"pinned, {stats['shadows']} shadow(s) pinned, {stats['pairs']} "
        f"rename pair(s) pinned"
    )
    return 0 if not problems else 1


if __name__ == "__main__":
    sys.exit(main())
