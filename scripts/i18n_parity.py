#!/usr/bin/env python3
"""Vue↔Rust i18n bundle parity, held by a ratchet baseline.

    python3 scripts/i18n_parity.py            # check (the default)
    python3 scripts/i18n_parity.py check      # same thing, spelled out
    python3 scripts/i18n_parity.py --tighten  # rewrite the drift set (may only
                                              #   shrink); the floor only grows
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
This tool reads both bundles per locale and holds that claim by force:

* every locale directory on one side must exist on the other;
* the SAME-NAME key set — keys whose full name matches once the `hk.` /
  `hikari::` prefix is stripped — must be identical in every locale. A key
  that vanishes from one locale but not its siblings is a rename, not a
  translation;
* the size of that set is held by a floor in the baseline: a mass rename
  that shrinks the shared surface below the floor turns everything red at
  once. The floor may grow (a genuinely new shared key landed) and never
  shrink; (MUT:C1)
* same-name VALUES must be equal. A differing value is a drift, and drifts
  live in the baseline as `(locale, key) -> crate value` pins with the same
  contract as the in-tree load-more pins: the pin names an ORIGINAL
  divergence, the two sides must still genuinely differ, and any future
  movement on the key — including both sides drifting to the same new
  literal — retires the pin and turns red until `--tighten` shrinks the
  drift set.

Keys with NO name counterpart across the two trees are out of scope here:
that is the rename-family mapping work, not this stop-bleed. The bundles
are parsed (tomllib / json), not line-grepped, so an escape-sequence
difference between the two formats cannot masquerade as a drift.

Nothing here is allowed to pass on an unreadable input: a bundle that
fails to parse, a key missing its prefix, a non-string value, a locale
present on one side only — each names its file and fails.

Exit codes: 0 clean, 1 a parity problem, 2 usage or a tree that cannot be
read at all.
"""

from __future__ import annotations

import argparse
import json
import sys
import tempfile
import tomllib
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
    """Parse one locale's `components.json` into `{stripped name: value}`."""
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        problems.append(f"{path}: unreadable json ({exc})")
        return {}
    if not isinstance(raw, dict):
        problems.append(f"{path}: top level is not an object")
        return {}
    section = raw.get("components")
    if not isinstance(section, dict):
        problems.append(f"{path}: no components object")
        return {}
    out: dict[str, str] = {}
    for key, value in section.items():
        if not key.startswith(VUE_PREFIX):
            problems.append(f"{path}: key {key!r} lacks the {VUE_PREFIX!r} prefix")
            continue
        if not isinstance(value, str):
            problems.append(f"{path}: {key!r} is not a string")
            continue
        out[key[len(VUE_PREFIX):]] = value
    return out


def locale_dirs(tree: Path, problems: list[str]) -> list[str]:
    if not tree.is_dir():
        problems.append(f"{tree}: locale tree missing")
        return []
    return sorted(p.name for p in tree.iterdir() if p.is_dir())


def read_baseline(path: Path, problems: list[str]) -> dict:
    try:
        baseline = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        # Bootstrap shape: no baseline yet means no allowances and floor 0 —
        # every drift goes red until the bootstrap PR writes one. Only a
        # CORRUPT baseline is a problem.
        return {"floor": 0, "drifts": {}}
    except (OSError, json.JSONDecodeError) as exc:
        problems.append(f"{path}: unreadable baseline ({exc})")
        return {"floor": 0, "drifts": {}}
    if not isinstance(baseline, dict) or not isinstance(baseline.get("floor"), int) \
            or not isinstance(baseline.get("drifts"), dict):
        problems.append(f"{path}: baseline shape is not {{floor, drifts}}")
        return {"floor": 0, "drifts": {}}
    for loc, loc_pins in baseline["drifts"].items():
        if not isinstance(loc_pins, dict):
            problems.append(f"{path}: drifts[{loc!r}] is not an object")
            return {"floor": 0, "drifts": {}}
    return baseline


def collect_bundles(
    crate_tree: Path, vue_tree: Path, problems: list[str]
) -> dict[str, tuple[dict[str, str], dict[str, str]]]:
    """Per-locale `(crate map, vue map)` for every locale both trees carry."""
    crate_locs = locale_dirs(crate_tree, problems)
    vue_locs = locale_dirs(vue_tree, problems)
    crate_only = sorted(set(crate_locs) - set(vue_locs))
    vue_only = sorted(set(vue_locs) - set(crate_locs))
    if crate_only or vue_only:
        problems.append(
            f"locale sets differ: crate-only={crate_only} vue-only={vue_only}"
        )
    bundles: dict[str, tuple[dict[str, str], dict[str, str]]] = {}
    for loc in sorted(set(crate_locs) & set(vue_locs)):
        crate = load_crate(crate_tree / loc / "components.toml", problems)
        vue = load_vue(vue_tree / loc / "components.json", problems)
        bundles[loc] = (crate, vue)
    return bundles


def check(
    baseline_path: Path = BASELINE,
    crate_tree: Path = CRATE_TREE,
    vue_tree: Path = VUE_TREE,
) -> tuple[list[str], dict[str, int]]:
    """Every parity problem in the tree, plus the counters for the summary."""
    problems: list[str] = []
    baseline = read_baseline(baseline_path, problems)
    bundles = collect_bundles(crate_tree, vue_tree, problems)

    same_name = {loc: set(c) & set(v) for loc, (c, v) in bundles.items()}
    inventory: set[str] = next(iter(same_name.values()), set())
    for loc in sorted(same_name):
        if same_name[loc] != inventory:
            problems.append(
                f"{loc}: same-name key set differs from the other locales: "
                f"missing={sorted(inventory - same_name[loc])} "
                f"extra={sorted(same_name[loc] - inventory)}"
            )
    floor = baseline["floor"]
    if len(inventory) < floor:
        problems.append(
            f"same-name inventory {len(inventory)} fell below the baseline floor "
            f"{floor} — the shared surface shrank (mass rename?)"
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
            if key not in same_name.get(loc, set()):
                problems.append(
                    f"{loc}/{key}: the pinned key is no longer same-name on both "
                    f"sides — retire the pin"
                )

    stats = {
        "locales": len(bundles),
        "shared_keys": len(inventory),
        "pins": sum(len(v) for v in baseline["drifts"].values()),
    }
    return problems, stats


def current_drifts(
    crate_tree: Path, vue_tree: Path, problems: list[str]
) -> tuple[dict[str, dict[str, str]], set[str]]:
    """The drift set the tree carries right now, plus the same-name inventory."""
    bundles = collect_bundles(crate_tree, vue_tree, problems)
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
    return drifts, inventory


def tighten_at(
    baseline_path: Path, crate_tree: Path, vue_tree: Path, allow_widen: bool = False
) -> int:
    """Rewrite the baseline: drift set may only shrink, floor only grows.

    `allow_widen` is the bootstrap channel: it writes the drifts the tree
    carries today (growing the pin set), which is how the initial baseline
    lands — its PR body carries the review, the flag never rides in a
    maintenance PR. (MUT:C7)
    """
    problems: list[str] = []
    old = read_baseline(baseline_path, problems)
    old_pins = sum(len(v) for v in old["drifts"].values())
    drifts, inventory = current_drifts(crate_tree, vue_tree, problems)
    if problems:
        for problem in problems:
            print(problem)
        print("i18n_parity: tighten refused — the tree itself has problems")
        return 1
    grew = {
        loc: {k: v for k, v in loc_drifts.items()
              if old["drifts"].get(loc, {}).get(k) != v}
        for loc, loc_drifts in drifts.items()
    }
    grew = {loc: entries for loc, entries in grew.items() if entries}
    if grew and not allow_widen:
        for loc, entries in sorted(grew.items()):
            for key in sorted(entries):
                print(f"{loc}/{key}: new or moved drift — a reviewed PR must pin "
                      f"it, --tighten never absorbs one")
        print("i18n_parity: tighten refused — the drift set would grow")
        return 1
    floor = max(old["floor"], len(inventory))
    new_pins = sum(len(v) for v in drifts.values())
    marker = " (WIDENED: --allow-widen)" if grew else ""
    baseline_path.write_text(
        json.dumps({"floor": floor, "drifts": drifts}, ensure_ascii=False,
                   indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    print(
        f"i18n_parity: baseline rewritten — {old_pins}→{new_pins} drift(s) "
        f"pinned, floor {old['floor']}→{floor} → {baseline_path}{marker}"
    )
    return 0


def run_selftest() -> int:
    """Offline fixtures: every rule bites, and every allowance is narrow."""
    failures: list[str] = []

    def scenario(name: str, crate_files: dict[str, str], vue_files: dict[str, str],
                 baseline: dict, expect: str | None) -> list[str]:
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
    # Clean tree, one shared key, floor met.
    scenario("clean", {"en/components.toml": TOML.format(k="btn.ok", v="OK")},
             {"en/components.json": JSONF.format(k="btn.ok", v="OK")},
             {"floor": 1, "drifts": {}}, None)
    # Unpinned drift bites.
    scenario("unpinned-drift", {"en/components.toml": TOML.format(k="btn.ok", v="OK")},
             {"en/components.json": JSONF.format(k="btn.ok", v="Okay")},
             {"floor": 1, "drifts": {}}, "unpinned drift")
    # A pinned divergence passes while the two sides still differ.
    scenario("pinned-drift", {"en/components.toml": TOML.format(k="btn.ok", v="OK")},
             {"en/components.json": JSONF.format(k="btn.ok", v="Okay")},
             {"floor": 1, "drifts": {"en": {"btn.ok": "OK"}}}, None)
    # Alignment retires the pin: both sides agreeing is red while pinned.
    scenario("aligned-pin", {"en/components.toml": TOML.format(k="btn.ok", v="OK")},
             {"en/components.json": JSONF.format(k="btn.ok", v="OK")},
             {"floor": 1, "drifts": {"en": {"btn.ok": "OK"}}}, "retire the pin")
    # A pin whose crate literal moved no longer describes the drift.
    scenario("moved-pin", {"en/components.toml": TOML.format(k="btn.ok", v="OK2")},
             {"en/components.json": JSONF.format(k="btn.ok", v="Okay")},
             {"floor": 1, "drifts": {"en": {"btn.ok": "OK"}}}, "no longer describes")
    # A locale on one side only is red.
    scenario("missing-locale",
             {"en/components.toml": TOML.format(k="a.b", v="x"),
              "fr/components.toml": TOML.format(k="a.b", v="y")},
             {"en/components.json": JSONF.format(k="a.b", v="x")},
             {"floor": 1, "drifts": {}}, "locale sets differ")
    # A mass rename below the floor is red.
    scenario("below-floor", {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json": JSONF.format(k="a.c", v="x")},
             {"floor": 1, "drifts": {}}, "below the baseline floor")
    # Non-uniform same-name sets across locales are red: fr carries a.c on
    # BOTH sides, en carries neither — the intersection keeps a.c only in fr.
    scenario("non-uniform",
             {"en/components.toml": TOML.format(k="a.b", v="x"),
              "fr/components.toml": '[components]\nhk.a.b = "y"\nhk.a.c = "z"\n'},
             {"en/components.json": JSONF.format(k="a.b", v="x"),
              "fr/components.json":
                  '{"components": {"hikari::a.b": "y", "hikari::a.c": "z"}}\n'},
             {"floor": 1, "drifts": {}}, "same-name key set differs")
    # Unparseable vue bundle is red, never a pass. (MUT:C3)
    scenario("bad-json", {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json": "{ not json"},
             {"floor": 0, "drifts": {}}, "unreadable json")
    # A key without its prefix is red on both formats.
    scenario("bare-crate-key", {"en/components.toml": '[components]\na.b = "x"\n'},
             {"en/components.json": JSONF.format(k="a.b", v="x")},
             {"floor": 0, "drifts": {}}, "lacks the")
    scenario("bare-vue-key", {"en/components.toml": TOML.format(k="a.b", v="x")},
             {"en/components.json": '{"components": {"a.b": "x"}}\n'},
             {"floor": 0, "drifts": {}}, "lacks the")
    # Escape sequences parse per format: a TOML-escaped quote equals the JSON
    # quote once parsed — not a drift.
    scenario("escape-parity",
             {"en/components.toml": '[components]\nhk.a.b = "say \\"hi\\""\n'},
             {"en/components.json": '{"components": {"hikari::a.b": "say \\"hi\\""}}\n'},
             {"floor": 1, "drifts": {}}, None)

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
        baseline_path.write_text(json.dumps({"floor": 1, "drifts": {}}))
        if tighten_at(baseline_path, crate_tree, vue_tree) == 0:
            failures.append("tighten-new-drift: tighten should have refused")
        # bootstrap: --allow-widen writes today's drifts.
        baseline_path.write_text(json.dumps({"floor": 1, "drifts": {}}))
        if tighten_at(baseline_path, crate_tree, vue_tree, allow_widen=True) != 0:
            failures.append("tighten-widen: bootstrap should have written")
        after = json.loads(baseline_path.read_text())
        if after != {"floor": 1, "drifts": {"en": {"a.b": "OK"}}}:
            failures.append(f"tighten-widen: unexpected baseline {after}")
        # ...and shrinks a retired drift while never lowering the floor.
        (vue_tree / "en" / "components.json").write_text(JSONF.format(k="a.b", v="OK"))
        if tighten_at(baseline_path, crate_tree, vue_tree) != 0:
            failures.append("tighten-shrink: tighten should have rewritten")
        after = json.loads(baseline_path.read_text())
        if after != {"floor": 1, "drifts": {}}:
            failures.append(f"tighten-shrink: unexpected baseline {after}")
        # a widened floor never falls back
        (crate_tree / "en" / "components.toml").write_text(
            '[components]\nhk.a.b = "OK"\nhk.a.c = "X"\n')
        (vue_tree / "en" / "components.json").write_text(
            '{"components": {"hikari::a.b": "OK", "hikari::a.c": "X"}}\n')
        if tighten_at(baseline_path, crate_tree, vue_tree) != 0:
            failures.append("tighten-floor-grow: should have rewritten")
        after = json.loads(baseline_path.read_text())
        if after["floor"] != 2:
            failures.append(f"tighten-floor-grow: floor did not grow: {after}")

    if failures:
        for failure in failures:
            print(failure)
        print(f"i18n_parity: selftest FAILED ({len(failures)} scenario(s))")
        return 1
    print("i18n_parity: selftest OK (12 fixture scenarios + tighten "
          "refuse/widen/shrink/floor-grow)")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("mode", nargs="?", default="check", choices=["check"])
    parser.add_argument("--tighten", action="store_true",
                        help="rewrite the baseline (drifts may only shrink, "
                             "floor only grows)")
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
        f"{stats['shared_keys']} same-name key(s), {stats['pins']} drift(s) pinned"
    )
    return 0 if not problems else 1


if __name__ == "__main__":
    sys.exit(main())
