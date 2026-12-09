#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# Mutation anchors (each is a guard whose removal a reviewer must be able to
# observe): MUT:G1 — removing a LUCIDE_MAP row is caught: the exhaustive
# check reds naming the row (with or without the release); when the release
# is present the golden packer also fails (its stderr names the hole);
# MUT:G2 — retargeting a row to another existing lucide module, WITHOUT
# re-packing, is caught: the pin no longer matches the bytes and this check
# reds; MUT:G3 — an MDI1-era blob
# in place of the archive never passes: the golden check reds, and the
# Rust-side `packed_geometry_is_lucide_not_mdi` pin reds with it; MUT:G4 — a
# CONSISTENT retarget (row + re-pack + regenerated pin) is NOT caught here or
# in the Rust twin: both read `lucide_map.py`, so they agree with it by
# construction. That case is a review-read against this file's adjudicated
# rows, not a gate case.
"""Checks for the `MdiIcon` → lucide table and the `LUC1` archive.

Run standalone (`python3 scripts/icons/lucide_map_test.py`) or through cargo:
`packages/icons/tests/lucide_data_tests.rs` re-runs these same checks as Rust
tests, so `cargo test -p hikari-icons` covers them on every gate.

What is checked:

* **exhaustive**: the Display strings parsed out of `mdi_minimal.rs` are
  exactly the keys of `LUCIDE_MAP` (95 variants, 93 Display strings, no hole,
  no extra row);
* **on disk**: every target has a module in the pinned lucide release
  (`packages/vue/package.json` → `lucide-vue-next`);
* **consumed rows**: every `MdiIcon::<Variant>` reference under
  `packages/**` (outside `packages/icons/src/mdi_minimal.rs` itself) resolves
  to a Display string with a row;
* **glyph intent**: the pin table in `packages/icons/tests/lucide_data_tests.rs`
  (`GLYPH_INTENT`, written by `gen_glyph_intent.py`) still equals the geometry
  these modules name for every consumed Display string. An unmapped or
  INCONSISTENT edit — a retarget or a re-pack that left the pin behind. The
  invariant is not "a retarget cannot pass": a consistent retarget (row +
  re-pack + regenerated pin) is green by construction, because every side of
  the comparison reads `lucide_map.py`;
* **golden**: the committed `resources/lucide_icons.dat` is byte-identical to
  what the packer writes when forced onto the node_modules source of truth
  (`--only node_modules`) — ADJ-8: the release the Vue twins render with is
  the one the archive must carry. Only this check needs the pinned release on
  disk, and it reads the workspace-root default release only — an
  `LUCIDE_DIST_DIR` / `LUCIDE_NODE_MODULES` override cannot move it, so a
  doctored tree cannot agree with itself. A bare checkout skips it and says
  so; `LUCIDE_GOLDEN_REQUIRED=1` (a LOCAL opt-in, not set by CI) turns the
  skip into a failure named `GOLDEN-SKIPPED`.
"""
from __future__ import annotations

# This script exists to check a clean tree, so it may not dirty one: importing
# the sibling modules would otherwise leave `scripts/icons/__pycache__` behind.
# (`sys` is what Python loads first, so this is the earliest hook available;
# every subprocess is launched with `-B` for the same reason.)
import sys

sys.dont_write_bytecode = True

import gzip
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
WORKSPACE_ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))

import lucide_map  # noqa: E402
import pack_lucide_data as packer  # noqa: E402

LUCIDE_DIST_DIR = packer.LUCIDE_DIST_DIR
PACKED_ARCHIVE = packer.DEFAULT_OUTPUT
CONSUMED_ROOTS = ("packages",)
SKIP_DIRS = {"node_modules", "target"}


def display_strings() -> set[str]:
    return set(packer.parse_display_names(packer.MDI_MINIMAL_PATH).values())


def check_exhaustive() -> list[str]:
    problems: list[str] = []
    displays = display_strings()
    keys = set(lucide_map.LUCIDE_MAP)
    for display in sorted(displays - keys):
        problems.append(f"Display string '{display}' has no LUCIDE_MAP row")
    for extra in sorted(keys - displays):
        problems.append(f"LUCIDE_MAP row '{extra}' is not a MdiIcon Display string")
    return problems


def check_targets_exist() -> list[str]:
    problems: list[str] = []
    for display, target in sorted(lucide_map.LUCIDE_MAP.items()):
        if not (LUCIDE_DIST_DIR / f"{target}.js").exists():
            problems.append(f"'{display}' → '{target}': no {target}.js in {LUCIDE_DIST_DIR}")
    return problems


def consumed_variants() -> list[dict[str, object]]:
    """Every `MdiIcon::<Variant>` reference a consumer under `packages/**` makes.

    One walk, returned as records so both the row check below and
    `gen_glyph_intent.py` read the same notion of "consumed" — a second scan
    with its own skip list would let the two drift.
    """
    records: list[dict[str, object]] = []
    for root_name in CONSUMED_ROOTS:
        root = WORKSPACE_ROOT / root_name
        for dirpath, dirnames, filenames in os.walk(root):
            dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
            for filename in filenames:
                if not filename.endswith(".rs"):
                    continue
                path = Path(dirpath) / filename
                if path == packer.MDI_MINIMAL_PATH:
                    continue
                text = path.read_text(errors="ignore")
                for variant in re.findall(r"MdiIcon::([A-Za-z0-9_]+)", text):
                    records.append({"path": path, "variant": variant})
    return records


def consumed_displays() -> set[str]:
    """The Display strings reached by at least one consumed variant."""
    variants = packer.parse_display_names(packer.MDI_MINIMAL_PATH)
    return {
        variants[record["variant"]]
        for record in consumed_variants()
        if record["variant"] in variants
    }


def check_consumed_rows() -> list[str]:
    """Every `MdiIcon::<Variant>` used by a consumer has a mapping."""
    problems: list[str] = []
    variants = {v: d for v, d in packer.parse_display_names(packer.MDI_MINIMAL_PATH).items()}
    for record in consumed_variants():
        path, variant = record["path"], record["variant"]
        display = variants.get(variant)
        if display is None:
            problems.append(f"{path}: MdiIcon::{variant} is not an enum variant")
        elif display not in lucide_map.LUCIDE_MAP:
            problems.append(f"{path}: MdiIcon::{variant} ('{display}') is unmapped")
    return problems


def check_glyph_intent() -> list[str]:
    """The committed pin block equals the one these modules derive.

    The block is what makes a retarget visible: the Rust twin asserts that
    `get()` serializes exactly the geometry each row names, and it can only do
    that if this side keeps the block in step with the mapping and the lucide
    release. Staleness here is a failure, not a hint — the whole point of a pin
    is that it moves when the source moves.
    """
    import gen_glyph_intent

    rows, _unconsumed = gen_glyph_intent.build_rows()
    expected = gen_glyph_intent.render(rows)
    source = gen_glyph_intent.RUST_TABLE.read_text()
    bounds = gen_glyph_intent.pin_block_bounds(source)
    if bounds is None:
        return [f"{gen_glyph_intent.RUST_TABLE}: no glyph-intent pin block"]
    committed = source[bounds[0] : bounds[1]]
    if committed == expected:
        return []
    return [
        f"{gen_glyph_intent.RUST_TABLE}: the glyph-intent pin block is stale against "
        "lucide_map.py + the pinned lucide release — run "
        "`python3 scripts/icons/gen_glyph_intent.py` (after re-packing) and commit"
    ]


def packed_bytes(*args: str) -> bytes:
    """Run the packer in a subprocess and return what it wrote.

    The child runs with the release overrides REMOVED. It would otherwise
    resolve the same overridden directory this process did, and the golden
    compare would be comparing a tree with itself — the fail-open this helper
    exists to close. `-B` keeps the child from writing `__pycache__` into the
    tree it is checking.
    """
    env = {
        key: value
        for key, value in os.environ.items()
        if key not in ("LUCIDE_DIST_DIR", "LUCIDE_NODE_MODULES")
    }
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "lucide_icons.dat"
        proc = subprocess.run(
            [
                sys.executable,
                "-B",
                str(HERE / "pack_lucide_data.py"),
                "--output",
                str(out),
                *args,
            ],
            check=False,
            env=env,
        )
        if proc.returncode != 0:
            raise subprocess.CalledProcessError(proc.returncode, proc.args)
        return out.read_bytes()


def check_golden() -> list[str]:
    """The committed archive against the release the Vue twins render with.

    Without that release installed there is nothing to compare against. A
    developer checkout skips (the mapping and on-disk checks above still run);
    with `LUCIDE_GOLDEN_REQUIRED=1` — a LOCAL opt-in, not something CI sets —
    a missing release is
    a failure of its own, named so it cannot be read as a stale archive.
    """
    # the workspace-root default only; overrides do not participate: a golden compare
    # against a developer-supplied directory could agree with a doctored tree.
    golden_dist = packer.default_lucide_dist_dir()
    if not golden_dist.is_dir():
        if os.environ.get("LUCIDE_GOLDEN_REQUIRED") == "1":
            return [
                f"LUCIDE_GOLDEN_REQUIRED=1 but the pinned lucide release is not "
                f"installed: {golden_dist} is missing — the golden compare "
                "cannot run (GOLDEN-SKIPPED)"
            ]
        return []
    committed = PACKED_ARCHIVE.read_bytes()
    try:
        regenerated = packed_bytes("--only", "node_modules")
    except subprocess.CalledProcessError as exc:
        # no fail-open and no bare traceback: a packer failure is a
        # named problem (the child's own reason prints above — its stderr is
        # no longer suppressed)
        return [
            f"the golden packer failed (exit {exc.returncode}) — the committed "
            "archive cannot be compared against the pinned release"
        ]
    if committed == regenerated:
        return []
    return [
        f"{PACKED_ARCHIVE} is stale: {len(committed)} B committed vs "
        f"{len(regenerated)} B regenerated from node_modules — "
        "run `python3 scripts/icons/pack_lucide_data.py` (ADJ-8 golden)"
    ]


def describe_archive(path: Path) -> dict[str, int | str]:
    compressed = path.read_bytes()
    raw = gzip.decompress(compressed)
    count = int.from_bytes(raw[4:6], "little")
    return {
        "magic": raw[:4].decode("ascii"),
        "icons": count,
        "raw_bytes": len(raw),
        "packed_bytes": len(compressed),
    }


def run() -> list[str]:
    """Every check, degraded honestly where the pinned release is absent.

    Without the release the on-disk, glyph-intent and golden checks have no
    source to read: they are reported as skipped, except when
    `LUCIDE_GOLDEN_REQUIRED=1` says this lane must have it. A bare checkout then
    sees a reduced but truthful green, not a traceback.
    """
    problems = check_exhaustive() + check_consumed_rows()
    if LUCIDE_DIST_DIR.is_dir():
        problems += check_targets_exist() + check_glyph_intent()
    # The golden compare reports its own outcome: stale, or skipped while
    # naming the directory it could not find.
    problems += check_golden()
    return problems


def main() -> int:
    problems = run()
    archive = describe_archive(PACKED_ARCHIVE)
    print(
        f"  {archive['icons']} icons · {archive['magic']} · {archive['raw_bytes']} raw B · "
        f"{archive['packed_bytes']} B packed"
    )
    if problems:
        for problem in problems:
            print(f"  FAIL {problem}")
        return 1
    if packer.GOLDEN_LUCIDE_DIST_DIR.is_dir():
        print("  OK — mapping exhaustive, targets on disk, archive golden")
    else:
        print(
            "  OK — mapping exhaustive; golden SKIPPED (no pinned release at "
            f"{packer.GOLDEN_LUCIDE_DIST_DIR})"
        )
    if not LUCIDE_DIST_DIR.is_dir():
        print(
            f"  NOTE: on-disk and glyph-intent checks SKIPPED too — the local "
            f"release dir {LUCIDE_DIST_DIR} is missing"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
