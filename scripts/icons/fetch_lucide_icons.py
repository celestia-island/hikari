#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Hikari Lucide Icons Fetcher

Downloads the Lucide SVG icons from GitHub into the development SVG tree
that `pack_lucide_data.py` prefers when it is present:

    icons/lucide/<name>.svg

Nothing reads that tree automatically: the committed archive
(`packages/icons/resources/lucide_icons.dat`) is what a build uses, and the
packer falls back to the pinned release in
`packages/vue/node_modules/lucide-vue-next/dist/esm/icons/` when the tree is
absent. Fetch, then repack — `just fetch-icons` does both.

Note: the SVGs come from lucide's `main` branch and a checkout's pinned
release can be older; the golden check (`lucide_map_test.py`) compares the
packed archive against the pinned release, so repack from node_modules (or
re-pin) rather than mixing the two.
"""

import json
import urllib.request
import io
import sys
from pathlib import Path
from typing import Dict
from concurrent.futures import ThreadPoolExecutor, as_completed

# Set UTF-8 encoding for stdout on Windows
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# Concurrency settings
MAX_WORKERS = 10

# GitHub API endpoints
GITHUB_API = "https://api.github.com/repos/lucide-icons/lucide/contents/icons"
GITHUB_RAW = "https://raw.githubusercontent.com/lucide-icons/lucide/main/icons"

# Output path: the development SVG tree, relative to this file's repo root.
WORKSPACE_ROOT = Path(__file__).resolve().parent.parent.parent
OUTPUT_DIR = WORKSPACE_ROOT / "icons" / "lucide"

# SVG compression options
COMPRESS_SVG = True  # Remove unnecessary whitespace and newlines


def download_svg(icon_name: str) -> str | None:
    """Download a single SVG icon from GitHub"""
    url = f"{GITHUB_RAW}/{icon_name}.svg"

    try:
        request = urllib.request.Request(
            url,
            headers={
                'Accept': 'application/vnd.github.raw',
                'User-Agent': 'Hikari-Icon-Generator/1.0'
            }
        )
        with urllib.request.urlopen(request, timeout=10) as response:
            return response.read().decode('utf-8')
    except Exception:
        return None


def compress_svg(svg_content: str) -> str:
    """Compress SVG by removing unnecessary whitespace"""
    # Remove extra whitespace between tags
    compressed = re.sub(r'>\s+<', '><', svg_content)
    # Remove leading/trailing whitespace
    compressed = compressed.strip()
    return compressed


def fetch_icon_list() -> list[str]:
    """Fetch all icon names from Lucide GitHub API"""
    print("Fetching icon list from GitHub...")
    try:
        request = urllib.request.Request(
            GITHUB_API,
            headers={
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': 'Hikari-Icon-Generator/1.0'
            }
        )
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.loads(response.read().decode('utf-8'))

            # Extract icon names (remove .svg extension)
            icons = [item['name'].replace('.svg', '') for item in data if item['name'].endswith('.svg')]
            icons.sort()

            print(f"  OK: Found {len(icons)} icons")
            return icons
    except Exception as e:
        print(f"  ERROR: Failed to fetch icon list: {e}")
        raise


def main():
    """Main generation workflow"""
    print("=" * 60)
    print("Hikari Lucide Icons Fetcher")
    print("=" * 60)

    # Create output directory
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    # Fetch icon list
    icons = fetch_icon_list()

    # Download all SVG icons with concurrency
    print(f"\nDownloading {len(icons)} SVG icons (with {MAX_WORKERS} workers)...")
    svg_map = {}
    failed_icons = []
    completed = 0

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        # Submit all download tasks
        future_to_icon = {
            executor.submit(download_svg, icon_name): icon_name
            for icon_name in icons
        }

        # Process completed downloads
        for future in as_completed(future_to_icon):
            icon_name = future_to_icon[future]
            completed += 1

            if completed % 50 == 0:
                print(f"  Progress: {completed}/{len(icons)}")

            try:
                svg_content = future.result()
                if svg_content:
                    if COMPRESS_SVG:
                        svg_content = compress_svg(svg_content)
                    svg_map[icon_name] = svg_content
                else:
                    failed_icons.append(icon_name)
            except Exception:
                failed_icons.append(icon_name)

    if failed_icons:
        print(f"\nWARNING: Failed to download {len(failed_icons)} icons:")
        for icon in failed_icons[:10]:
            print(f"    - {icon}")
        if len(failed_icons) > 10:
            print(f"    ... and {len(failed_icons) - 10} more")

    print(f"  OK: Successfully downloaded {len(svg_map)} icons")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    for icon_name, svg_content in svg_map.items():
        (OUTPUT_DIR / f"{icon_name}.svg").write_text(svg_content, encoding="utf-8")

    print(f"\nWrote {len(svg_map)} SVGs to {OUTPUT_DIR}")
    print("Next: python3 scripts/icons/pack_lucide_data.py")


if __name__ == "__main__":
    main()
