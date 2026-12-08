#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# Mutation anchors (each is a guard whose removal a reviewer must be able to
# observe): MUT:G1 — removing a LUCIDE_MAP row is caught: the exhaustive
# check reds and the golden check reds, because the archive carries exactly
# the mapped names; MUT:G2 — retargeting a row to another existing lucide
# module is caught: the packed bytes change and the golden byte-compare
# reds; MUT:G3 — an MDI1-era blob in place of the archive never passes: the
# golden check reds, and the Rust-side `packed_geometry_is_lucide_not_mdi`
# pin reds with it.
"""Checks for the `MdiIcon` → lucide table and the `LUC1` archive.

Run standalone (`python3 scripts/icons/lucide_map_test.py`) or through cargo:
`scripts/icons/tests/lucide_data_tests.rs` re-runs these same checks as Rust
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
* **golden**: the committed `resources/lucide_icons.dat` is byte-identical to
  what the packer writes when forced onto the node_modules source of truth
  (`--only node_modules`) — ADJ-8: the release the Vue twins render with is
  the one the archive must carry.
"""
from __future__ import annotations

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


def check_consumed_rows() -> list[str]:
    """Every `MdiIcon::<Variant>` used by a consumer has a mapping."""
    problems: list[str] = []
    variants = {v: d for v, d in packer.parse_display_names(packer.MDI_MINIMAL_PATH).items()}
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
                    display = variants.get(variant)
                    if display is None:
                        problems.append(f"{path}: MdiIcon::{variant} is not an enum variant")
                    elif display not in lucide_map.LUCIDE_MAP:
                        problems.append(f"{path}: MdiIcon::{variant} ('{display}') is unmapped")
    return problems


def packed_bytes(*args: str) -> bytes:
    """Run the packer in a subprocess and return what it wrote."""
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "lucide_icons.dat"
        subprocess.run(
            [sys.executable, str(HERE / "pack_lucide_data.py"), "--output", str(out), *args],
            check=True,
            stdout=subprocess.DEVNULL,
        )
        return out.read_bytes()


def check_golden() -> list[str]:
    committed = PACKED_ARCHIVE.read_bytes()
    regenerated = packed_bytes("--only", "node_modules")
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
    problems = check_exhaustive() + check_targets_exist() + check_consumed_rows() + check_golden()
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
    print("  OK — mapping exhaustive, targets on disk, archive golden")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
