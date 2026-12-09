#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Pack lucide glyph geometry into `LUC1`, the archive `hikari-icons` reads.

The Rust icon crate ships no glyph data of its own: `build.rs` reads the
archive committed at `packages/icons/resources/lucide_icons.dat` and emits the
selected icons as Rust consts. This script writes that archive.

Archive format `LUC1` (gzip, little endian), built to stay a ~70-line reader:

    magic            b"LUC1"                      (4 bytes)
    icon count       u16
    per icon:
      name_len       u8
      name           the `MdiIcon` Display string, e.g. "alert-outline"
      elem_count     u16
      per element:
        tag_len      u8
        tag          b"path" | b"circle" | b"rect" | b"line" | b"polyline" ...
        attr_count   u8
        per attribute:
          key_len    u8
          key        b"d" | b"cx" | b"points" | b"fill" ...
          val_len    u16
          val        UTF-8 attribute value
    viewBox          1 byte marker, then 4 x f32
                     0x01 = present (followed by the numbers)
                     0x00 = the SVG default box, no numbers follow

The record is keyed by the Display string because that is the only string
`get()` is ever called with (`Icon` goes through `IconRef::name`). Two
variants share a Display string with each other (`account`,
`format-list-bulleted`), so 95 variants pack 93 records.

Determinism: records are written in Display-string order, each record's
elements in source order, each element's attributes sorted by key. Two runs
over the same inputs produce byte-identical output, so the committed archive
diffs cleanly instead of churning.

Geometry sources, in priority order:

  1. `icons/lucide/<lucide-name>.svg` - a development checkout of the lucide
     release (the same shape the retired `icons/mdi/` tree had). `--icons-dir`
     overrides the location.
  2. `packages/vue/node_modules/lucide-vue-next/dist/esm/icons/<name>.js` -
     the exact release the Vue package renders with, so the Rust and Vue
     twins draw the same geometry. This is the fallback, and it is what a
     fresh checkout uses (no download step).

`--only node_modules` restricts the source to the node_modules parser; the
golden check in `lucide_map_test.py` runs it that way.

Usage:
    python3 scripts/icons/pack_lucide_data.py
    python3 scripts/icons/pack_lucide_data.py --icons-dir /path/to/lucide/svg
    python3 scripts/icons/pack_lucide_data.py --report
"""
from __future__ import annotations

import argparse
import gzip
import json
import os
import re
import struct
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from lucide_map import LUCIDE_MAP  # noqa: E402

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent.parent


def default_lucide_dist_dir(workspace_root: Path = WORKSPACE_ROOT) -> Path:
    """The pinned release's icon modules under the workspace root — no overrides.

    This is the ONLY directory the golden compare trusts. A path derived from
    the workspace root is what a reviewer reading this file can account for; an
    environment-supplied directory can be a different (or doctored) copy of the
    release, and a golden compare run against that copy would be comparing the
    archive with itself.
    """
    return (
        workspace_root
        / "packages"
        / "vue"
        / "node_modules"
        / "lucide-vue-next"
        / "dist"
        / "esm"
        / "icons"
    )


def _lucide_dist_dir(workspace_root: Path = WORKSPACE_ROOT) -> Path:
    """The release directory the LOCAL checks read — default, or an override.

    `LUCIDE_DIST_DIR` (that release's own `dist/esm/icons`) and
    `LUCIDE_NODE_MODULES` (the `node_modules` holding `lucide-vue-next`) are
    developer conveniences for a checkout whose release is not installed in
    place. They are validated (a typo cannot silently point at a different
    release) and they announce themselves, but they do NOT reach the golden
    compare: see [`default_lucide_dist_dir`].
    """
    override = os.environ.get("LUCIDE_DIST_DIR")
    if override:
        dist = Path(override).expanduser()
        if not (dist / "lucide-vue-next").is_dir():
            raise SystemExit(
                f"LUCIDE_DIST_DIR={override} is not a lucide-vue-next dist directory"
            )
        resolved = dist / "lucide-vue-next" / "dist" / "esm" / "icons"
    else:
        node_modules = os.environ.get("LUCIDE_NODE_MODULES")
        root = (
            Path(node_modules).expanduser()
            if node_modules
            else workspace_root / "packages" / "vue" / "node_modules"
        )
        resolved = root / "lucide-vue-next" / "dist" / "esm" / "icons"
    default = default_lucide_dist_dir(workspace_root)
    if resolved != default:
        print(
            f"  WARNING: lucide release overridden to {resolved} "
            f"(default {default}) — the golden compare still uses the default",
            file=sys.stderr,
        )
    return resolved


DEFAULT_ICONS_DIR = WORKSPACE_ROOT / "icons" / "lucide"
DEFAULT_OUTPUT = WORKSPACE_ROOT / "packages" / "icons" / "resources" / "lucide_icons.dat"
MDI_MINIMAL_PATH = WORKSPACE_ROOT / "packages" / "icons" / "src" / "mdi_minimal.rs"

# The local checks (exhaustive / on-disk / glyph-intent) read this; the golden
# compare uses `default_lucide_dist_dir()` instead, which no environment
# variable can move.
LUCIDE_DIST_DIR = _lucide_dist_dir()
GOLDEN_LUCIDE_DIST_DIR = default_lucide_dist_dir()

MAGIC = b"LUC1"
# The SVG attribute every lucide element carries for Vue's keyed diff. It is a
# reconciliation hint that never reaches the DOM, ~30 % of the attribute bytes,
# and meaningless to a Rust renderer.
DROPPED_ATTRIBUTES = {"key"}
VIEW_BOX_PRESENT = 0x01
VIEW_BOX_DEFAULT = 0x00
SVG_NS = "{http://www.w3.org/2000/svg}"


# -- Display strings out of the enum -------------------------------------


def parse_display_names(mdi_minimal_path: Path) -> dict[str, str]:
    """`variant -> Display string`, in source order (95 variants, 93 distinct)."""
    variants: dict[str, str] = {}
    in_display = False
    for line in mdi_minimal_path.read_text().splitlines():
        stripped = line.strip()
        if "impl std::fmt::Display for MdiIcon" in stripped:
            in_display = True
            continue
        if not in_display:
            continue
        if stripped == "}" and "=>" not in stripped:
            in_display = False
            continue
        if "=>" not in stripped or "write!" not in stripped:
            continue
        variant = stripped.split("::")[1].split(" ")[0]
        start = stripped.find('write!(f, "') + len('write!(f, "')
        end = stripped.find('")', start)
        if variant and end > start:
            variants[variant] = stripped[start:end]
    return variants


# -- geometry sources ----------------------------------------------------


def _clean(attributes: dict[str, str]) -> list[tuple[str, str]]:
    return sorted(
        (key, value)
        for key, value in attributes.items()
        if key not in DROPPED_ATTRIBUTES and value is not None
    )


def parse_svg_file(svg_path: Path) -> tuple[list[float] | None, list[tuple[str, list]]]:
    """One `<name>.svg` -> (viewBox or None, [(tag, [(k, v), ...]), ...])."""
    root = ET.parse(str(svg_path)).getroot()
    view_box = root.get("viewBox")
    box = [float(part) for part in view_box.split()] if view_box else None
    elements: list[tuple[str, list]] = []
    for child in root:
        tag = child.tag[len(SVG_NS) :] if child.tag.startswith(SVG_NS) else child.tag
        if tag in ("title", "desc", "metadata", "style"):
            continue
        elements.append((tag, _clean(dict(child.attrib))))
    return box, elements


# lucide writes attribute keys bare (`{ d: "..." }`); quoting them makes the
# node list plain JSON. `(?<=[{,])` keeps the rule off string contents and off
# the `tag` slot's value.
_QUOTE_BARE_KEYS = re.compile(r"(?<=[{,])\s*([A-Za-z_][A-Za-z0-9_-]*)\s*:")


def _matching_bracket(source: str, start: int, module_path: Path) -> int:
    """Index of the `]` closing the `[` at `start`, quote- and escape-aware."""
    quote: str | None = None
    depth = 0
    index = start
    while index < len(source):
        character = source[index]
        if quote is not None and character == "\\":
            index += 2  # an escaped character never closes the string
            continue
        index += 1
        if quote is not None:
            if character == quote:
                quote = None
            continue
        if character in ('"', "'"):
            quote = character
        elif character == "[":
            depth += 1
        elif character == "]":
            depth -= 1
            if depth == 0:
                return index - 1
    raise ValueError(f"{module_path}: unterminated node list")


def parse_lucide_module(module_path: Path) -> list[tuple[str, list]]:
    """One `dist/esm/icons/<name>.js` -> [(tag, [(k, v), ...]), ...].

    The module is `createLucideIcon("name", [["tag", { k: "v" }], ...])`: the
    node list is JSON except that lucide writes the attribute keys bare
    (`{ d: "..." }`), so they are quoted before `json.loads`. Only string
    attribute values are carried — which is every attribute lucide ships — and
    a non-string, a missing quote or an unbalanced list raises instead of
    silently dropping geometry.
    """
    source = module_path.read_text()
    start = source.find("createLucideIcon(")
    if start < 0:
        raise ValueError(f"{module_path}: no createLucideIcon(...) call")
    start = source.index("[", start + len("createLucideIcon("))
    end = _matching_bracket(source, start, module_path)
    nodes = json.loads(_QUOTE_BARE_KEYS.sub(r'"\1":', source[start : end + 1]))

    elements: list[tuple[str, list]] = []
    for node in nodes:
        tag, attrs = node[0], node[1]
        clean = {}
        for key, value in attrs.items():
            if key in DROPPED_ATTRIBUTES:
                continue
            if not isinstance(value, str):
                raise ValueError(f"{module_path}: attribute '{key}' is not a string")
            clean[key] = value
        elements.append((tag, _clean(clean)))
    if not elements:
        raise ValueError(f"{module_path}: parsed zero elements")
    return elements


def lucide_geometry(
    lucide_name: str, icons_dir: Path | None
) -> tuple[list[float] | None, list[tuple[str, list]]]:
    """(viewBox, elements): the dev SVG tree when it has the icon, else the
    lucide release the Vue package pins."""
    if icons_dir is not None:
        svg_path = icons_dir / f"{lucide_name}.svg"
        if svg_path.exists():
            return parse_svg_file(svg_path)
    module_path = LUCIDE_DIST_DIR / f"{lucide_name}.js"
    if not module_path.exists():
        raise FileNotFoundError(f"lucide has no icon named '{lucide_name}' ({module_path})")
    return None, parse_lucide_module(module_path)


# -- wire format ---------------------------------------------------------


def _count(value: int, width: int, what: str) -> bytes:
    limit = 0xFF if width == 1 else 0xFFFF
    if value > limit:
        raise ValueError(f"{what} too long for a u{width * 8}: {value}")
    return struct.pack("<B" if width == 1 else "<H", value)


def _blob(value: str, width: int, what: str) -> bytes:
    raw = value.encode("utf-8")
    return _count(len(raw), width, what) + raw


def pack_record(name: str, view_box: list[float] | None, elements: list) -> bytes:
    buf = bytearray()
    buf += _blob(name, 1, "icon name")
    buf += _count(len(elements), 2, "element count")
    for tag, attributes in elements:
        buf += _blob(tag, 1, "element tag")
        buf += _count(len(attributes), 1, "attribute count")
        for key, value in attributes:
            buf += _blob(key, 1, "attribute key")
            buf += _blob(value, 2, "attribute value")
    if view_box is None:
        buf += bytes([VIEW_BOX_DEFAULT])
    else:
        buf += bytes([VIEW_BOX_PRESENT])
        buf += struct.pack("<4f", *view_box)
    return bytes(buf)


def build_archive(
    display_names: list[str], icons_dir: Path | None
) -> tuple[bytes, dict]:
    records: list[bytes] = []
    stats: dict = {
        "elements": 0,
        "attributes": 0,
        "max_elements": 0,
        "sources": {"svg": 0, "node_modules": 0},
    }
    for display in display_names:
        lucide = LUCIDE_MAP.get(display)
        if lucide is None:
            raise ValueError(f"no mapping for Display string '{display}' in lucide_map.py")
        from_svg = icons_dir is not None and (icons_dir / f"{lucide}.svg").exists()
        view_box, elements = lucide_geometry(lucide, icons_dir)
        stats["sources"]["svg" if from_svg else "node_modules"] += 1
        stats["elements"] += len(elements)
        stats["attributes"] += sum(len(attributes) for _, attributes in elements)
        stats["max_elements"] = max(stats["max_elements"], len(elements))
        records.append(pack_record(display, view_box, elements))
    raw = bytearray(MAGIC)
    raw += struct.pack("<H", len(records))
    for record in records:
        raw += record
    return bytes(raw), stats


def write_archive(output: Path, raw: bytes) -> bytes:
    # mtime=0: the gzip header must not carry the run's clock, or the committed
    # archive would change on every pack.
    compressed = gzip.compress(raw, compresslevel=9, mtime=0)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(compressed)
    return compressed


def main() -> int:
    parser = argparse.ArgumentParser(description="Pack lucide glyph geometry into LUC1")
    parser.add_argument("--icons-dir", type=Path, default=DEFAULT_ICONS_DIR)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument(
        "--only",
        choices=["svg", "node_modules"],
        default=None,
        help="restrict the geometry source (the golden check runs 'node_modules')",
    )
    parser.add_argument("--report", action="store_true", help="print stats and exit")
    args = parser.parse_args()

    icons_dir = None if args.only == "node_modules" else args.icons_dir
    if icons_dir is not None and not icons_dir.is_dir():
        icons_dir = None

    variants = parse_display_names(MDI_MINIMAL_PATH)
    displays = sorted(set(variants.values()))
    print(f"  {len(variants)} MdiIcon variants -> {len(displays)} Display strings")

    raw, stats = build_archive(displays, icons_dir)
    if args.report:
        print(
            f"  elements/icon {stats['elements'] / len(displays):.2f} "
            f"(max {stats['max_elements']}), attributes {stats['attributes']}"
        )
        return 0

    compressed = write_archive(args.output, raw)
    print(
        f"  Sources: {stats['sources']['svg']} SVG, "
        f"{stats['sources']['node_modules']} node_modules"
    )
    print(f"  Raw size: {len(raw)} bytes")
    print(f"  Packed:   {len(compressed)} bytes")
    print(f"  Output:   {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
