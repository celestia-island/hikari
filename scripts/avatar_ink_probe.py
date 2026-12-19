#!/usr/bin/env python3
"""Avatar letter-fallback ink-centering probe.

    python3 scripts/avatar_ink_probe.py --selftest            # offline, stdlib only
    python3 scripts/avatar_ink_probe.py --probe               # full desktop matrix (needs chrome)
    python3 scripts/avatar_ink_probe.py --selfie out.html     # emit the phone self-test page
    python3 scripts/avatar_ink_probe.py --measure-phone S.PNG # measure a selfie screenshot

WHY THIS EXISTS
===============
The single-letter avatar fallback (HkAvatarButton's 28px trigger, the 32px
identity chip, HkAvatar's 32/40/48 chips, the 36px menu-identity row) is
centered by flex + the 2026-11-08 `text-box: trim-both cap alphabetic`
guard (#1177). A 2026-12-18 phone screenshot measured the glyph ink
0.82 CSS px BELOW the disc centre, and the CSS-string contract tests
cannot see rendering at all — they pass while the pixels sit off-centre.
This probe is the measuring instrument the contract tests lack.

MEASURED FACTS (2026-12-18, Chrome 155 desktop, real compiled sheets)
---------------------------------------------------------------------
* On the two height:100%-anatomy grammars (the 28px trigger, the 32px
  chip) the `text-box` guard is a PIXEL NO-OP: with the @supports blocks
  stripped the ink centroid is identical on every stack measured (the
  adv seat cross-checked with ImageChops: seven trim/notrim pairs, zero
  differing pixels). The trim moves line-box EDGES, not the glyph, and
  the surrounding anatomy re-centers around the stationary glyph —
  computed style changes, pixels do not.
* On the two auto-height grammars (HkAvatar, menu identity) the arms can
  DIVERGE per stack (notrim-dejavu menu reads 1.5px BELOW trim-dejavu
  menu), and the menu fallback is LOW-CONTRAST ink (70%-alpha primary
  on a 10%-alpha disc), so its absolute numbers carry the widest bars.
  Treat per-glyph menu numbers as indicative until the instrument grows
  a contrast knob.
* What DOES move the ink is the RESOLVED FONT: the stack falls through
  -apple-system/Segoe UI/... to whatever the OS actually has, and the
  per-font ink offsets differ by ~0.3px (Liberation -0.07, DejaVu -0.32,
  Noto Sans CJK -0.39 on the 28px trigger at dpr 3.625; negative = ink
  ABOVE centre). A host without a named family silently resolves to its
  generic fallback — the roboto row on a Roboto-less CI box IS the
  generic row, so a stack whose named family is absent carries no
  independent information. Five stacks, three distinct metric classes
  on the reference host.
* NO desktop combination measured reproduces the screenshot’s +0.82px
  DOWN: the full matrix (four grammars x five stacks x five glyphs)
  spans -1.28..+0.22, with the trigger and chip rows inside -0.4..0 and
  the auto-height grammars reaching the tails. The remaining variable
  lives in the phone environment itself — that is what `--selfie` /
  `--measure-phone` are for: the same instrument, pointed at the device
  that showed the symptom.
HOW IT MEASURES
===============
Every fixture page carries CALIBRATION DISCS in the same screenshot: a
dot placed at a KNOWN offset (-6/-3/0/+3/+6 px) inside an identical
disc. The measurer must reproduce those known offsets within +/-0.05px
before any avatar number is trusted — a run that cannot calibrate fails
rather than reports. Avatar cells sit at arbitrary subpixel phases and
cells share whatever subpixel phase their page row lands on, and the
same grammar re-measured on shifted phases moved its MEAN by up to
~0.2px - so the MEAN averages glyph shape, NOT phase, and table values
over the inscribed circle (inset 0.92r so the antialiased rim and the
page background cannot leak into the fill estimate — the fill is the
median INSIDE the circle, never outside it).

The phone selfie page adds a DPR RULER (ten 100-CSS-px blocks): the
ruler's pixel length in the screenshot gives the device scale, so
`--measure-phone` needs no assumed DPR.

COMPONENT MARKUP MIRRORED (do not paraphrase — the rects must be the
components' own):
  HkAvatarButton        button.s-admin-header-avatar > span.s-user-avatar
  identity chip         span.s-user-avatar-chip > span.s-user-avatar
  HkAvatar md           div.hk-avatar.hk-avatar-md > span.hk-avatar-fallback
  HkMenuIdentityItem    div.hk-menu-identity-item__avatar > span.hk-menu-identity-item__fallback

 REQUIREMENTS: --probe needs google-chrome on PATH, pillow and
 websocket-client importable, and the repo's own sass binary
 (packages/vue/node_modules/.bin/sass). --selftest needs none of these.

Exit codes: 0 clean (or selftest OK), 1 a measurement/calibration
failure, 2 usage or an environment the mode cannot run in.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import re
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
VUE_SRC = REPO_ROOT / 'packages' / 'vue' / 'src'
# The repo-local shim is the first choice; a host with several checkouts can
# point SASS_BIN at any sass-capable shim (the shim only `require`s its own
# node_modules, so a pruned tree makes the repo-local shim fail with a node
# module error that says nothing about sass).
SASS_BIN = Path(os.environ.get(
    'SASS_BIN',
    str(REPO_ROOT / 'packages' / 'vue' / 'node_modules' / '.bin' / 'sass'),
))

CHROME_PORT = 9333  # fixed port + fixed profile: the sanctioned headless pattern
CHROME_PROFILE = Path(tempfile.gettempdir()) / 'hikari-ink-probe-profile'
CALIB_OFFSETS = (-6.0, -3.0, 0.0, 3.0, 6.0)
CALIB_TOLERANCE = 0.05
GLYPHS = ('D', 'E', 'H', 'I', 'O')

# Timeline step numbers (HkTimeline data-el=num, 24px indicator): the
# digits ride the same ink-centring canvas as the avatar initial
# (hikari #2004 family), measured on their own row - digit ink metrics
# differ from letters.
TL_GLYPHS = ('1', '2', '3', '4')

# Stacks the canvas variant measures (mirror of FONT_STACKS names).
CANVAS_STACKS = (
    ('notocjk', "'Noto Sans CJK SC', sans-serif"),
    ('dejavu', "'DejaVu Sans', sans-serif"),
    ('liberation', "'Liberation Sans', sans-serif"),
    ('roboto', "'Roboto', sans-serif"),
)
# Each entry is a full RULE: the avatar grammars are the atoms whose ink we
# measure, so the override must land on the glyph-bearing elements and their
# containers. (A bare font list is not CSS and would be dropped silently —
# every page would then measure the default stack and look font-invariant.)
_FONT_TARGETS = (
    '.s-user-avatar', '.s-user-avatar-chip', '.s-admin-header-avatar',
    '.hk-avatar', '.hk-avatar-fallback',
    '.hk-menu-identity-item__avatar', '.hk-menu-identity-item__fallback',
)
FONT_STACKS = tuple(
    (name, ', '.join(_FONT_TARGETS) + ' {font-family: ' + fam + ' !important}')
    for name, fam in (
        ('notocjk', "'Noto Sans CJK SC', sans-serif"),
        ('dejavu', "'DejaVu Sans', sans-serif"),
        ('liberation', "'Liberation Sans', sans-serif"),
        ('roboto', "'Roboto', sans-serif"),
        ('hikari-varsans', 'var(--font-sans)'),
    )
)

# ---------------------------------------------------------------- styling

def strip_supports(css: str) -> str:
    """Remove every real `@supports (...) { ... }` block.

    The no-trim arm of the matrix simulates engines older than the
    `text-box` shorthand (Chromium <133 / Safari <18.2 / Firefox <154):
    with the guard stripped, every fallback keeps the base flex anatomy.

    Comments are removed wholesale first (they render nothing), so prose
    that quotes `@supports` — with or without a parenthesised condition —
    can never steer the at-rule scan.
    """
    # CSS comments are removed FIRST. A comment may quote `@supports (...)`
    # with the parenthesised condition of a real at-rule, and the scan below
    # cannot tell quoted prose from code (rv1995-adv S2-4: such a comment
    # made the stripper eat the rules that followed it). Comments render
    # nothing, so removing them cannot change what the stripped sheet does.
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out: list[str] = []
    i = 0
    while True:
        m = re.search(r'@supports\s*\(', css[i:])
        if m is None:
            out.append(css[i:])
            return ''.join(out)
        at = i + m.start()
        out.append(css[i:at])
        open_at = css.index('{', at)
        depth = 0
        j = open_at
        while j < len(css):
            if css[j] == '{':
                depth += 1
            elif css[j] == '}':
                depth -= 1
                if depth == 0:
                    break
            j += 1
        i = j + 1


def _avatar_cells(prefix: str) -> list[str]:
    """The four component grammars, one cell per glyph, markup mirrored."""
    cells: list[str] = []
    # Timeline step numbers: 24px indicator discs, the same ink-centring
    # draw (HkInkText/HkTimeline, 12-19 device report - digits sat low in
    # the flex circle on the affected phones).
    for stack_name, _stack_font in CANVAS_STACKS:
        for g in TL_GLYPHS:
            cells.append(
                f'<div class="cell"><canvas class="hk-avatar-ink-canvas" '
                f'data-k="tlnum-{prefix}-{stack_name}-{g}" data-g="{g}" data-stack="{stack_name}" data-css="24" '
                f'width="100" height="100" style="width:24px;height:24px;display:block"></canvas></div>'
            )

    # Canvas-variant cells close the fixture after the four text grammars:
    # the ink-centring gate for the canvas mechanism (rv2004-seam - canvas
    # numbers quoted for the slice must be reproducible from a
    # tree-contained instrument, not a /tmp prototype). The draw script at
    # the end of the page paints each backing store with the SAME ink-box
    # centring avatarInk.ts ships.
    for g in GLYPHS:
        cells.append(
            f'<div class="cell"><button class="s-admin-header-avatar" data-k="trigger-{prefix}-{g}" '
            f'data-c="{g}"><span class="s-user-avatar">{g}</span></button></div>'
        )
    for g in GLYPHS:
        cells.append(
            f'<div class="cell"><span class="s-user-avatar-chip" data-k="chip-{prefix}-{g}" '
            f'data-c="{g}"><span class="s-user-avatar">{g}</span></span></div>'
        )
    for g in GLYPHS:
        cells.append(
            f'<div class="cell"><div class="hk-avatar hk-avatar-md" data-k="hkavatar-{prefix}-{g}" '
            f'data-c="{g}"><span class="hk-avatar-fallback">{g}</span></div></div>'
        )
    for g in GLYPHS:
        cells.append(
            f'<div class="cell"><div class="hk-menu-identity-item__avatar" data-k="menu-{prefix}-{g}" '
            f'data-c="{g}"><span class="hk-menu-identity-item__fallback">{g}</span></div></div>'
        )
    # Canvas-variant cells: the ink-centring gate for the canvas mechanism
    # (rv2004-seam — canvas numbers quoted for the slice must be reproducible
    # from a tree-contained instrument, not a /tmp prototype). The draw
    # script at the end of the page paints each backing store with the SAME
    # ink-box centring avatarInk.ts ships.
    for stack_name, _stack_font in CANVAS_STACKS:
        for g in GLYPHS:
            cells.append(
                f'<div class="cell"><canvas class="hk-avatar-ink-canvas" '
                f'data-k="canvas-{prefix}-{stack_name}-{g}" data-g="{g}" data-stack="{stack_name}" '
                f'width="100" height="100" style="width:28px;height:28px;display:block"></canvas></div>'
            )
    return cells


def _calib_cells() -> list[str]:
    """Calibration discs: a dot at a KNOWN offset inside an identical disc."""
    cells = []
    for n, off in enumerate(CALIB_OFFSETS):
        top = 14.0 + off - 3.0  # dot top so the dot centre sits at 14+off
        cells.append(
            f'<div class="cell"><div class="calib" data-k="calib-{n}" data-c="{off:+.0f}">'
            f'<span class="dot" style="top:{top:.1f}px"></span></div></div>'
        )
    return cells


def _canvas_draw_js() -> str:
    """The in-page paint for canvas/tlnum cells (shared by build_page and build_selfie)."""
    fonts = json.dumps({name: font for name, font in CANVAS_STACKS})
    body_lines = [
        "  (function () {",
        "    var FONTS = %FONTS%;",
        "    var nodes = document.querySelectorAll('canvas[data-g]');",
        "    Array.prototype.forEach.call(nodes, function (cv) {",
        "      var g = cv.getAttribute('data-g');",
        "      var stack = cv.getAttribute('data-stack');",
        "      var font = FONTS[stack];",
        "      if (!font) return;",
        "      var cssSize = parseFloat(cv.getAttribute('data-css')) || 28;",
        "      var ratio = cv.width / cssSize;   // backing store over the cell css size",
        "      var ctx = cv.getContext('2d');",
        "      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);",
        "      ctx.font = '700 12px ' + font;",
        "      ctx.fillStyle = '#1a5bb9';",
        "      ctx.textAlign = 'center';",
        "      ctx.textBaseline = 'alphabetic';",
        "      var m = ctx.measureText(g);",
        "      var mid = cssSize / 2;",
        "      var baseline = mid + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;",
        "      var x = mid - ((m.actualBoundingBoxRight || 0) - (m.actualBoundingBoxLeft || 0)) / 2;",
        "      ctx.fillText(g, x, baseline);",
        "    });",
        "  })();",
    ]
    return "\n".join(body_lines).replace("%FONTS%", fonts)
def build_page(css: str, font_css: str = '', prefix: str = 'a') -> str:
    """One fixture page: calibration discs first, then the four grammars."""
    cells = _calib_cells() + _avatar_cells(prefix)
    # The canvas cells draw themselves in-page with the SAME ink-box
    # centring avatarInk.ts ships (rv2004-seam: tree-contained numbers).
    draw_js = _canvas_draw_js()
    return (
        '<!doctype html><html><head><meta charset="utf-8"><style>'
        + css
        + '</style><style>'
        + font_css
        + '</style><style>'
        + FIXTURE_CHROME
        + '</style></head><body>'
        + ''.join(cells)
        + '<script>' + draw_js + '</scr' + 'ipt>'
        + '</body></html>'
    )


FIXTURE_CHROME = (
    'html{font-size:16px}'
    'body{margin:0;padding:12px;background:#fff;display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start}'
    '.cell{width:44px;height:44px;display:flex;align-items:center;justify-content:center;flex:0 0 auto}'
    'button.s-admin-header-avatar{border:0}'  # belt-and-braces; reset.scss already zeroes it
    '.calib{width:28px;height:28px;border-radius:50%;background:#dde6ff;position:relative;overflow:hidden}'
    '.calib .dot{position:absolute;left:11px;width:6px;height:6px;border-radius:1px;background:#1a5bb9}'
)


def _selfie_grid(cells_html, manifest):
    """Place one html chunk per cell on a deterministic absolute grid.

    The grid IS the measurement contract: the manifest records the exact
    wrapper rect for every cell, so --measure-phone can measure each disc
    without parsing layout. 7 columns x 48px inside the 360px body, one
    52px row per band, starting under the howto line.
    """
    out = []
    col_w, row_h, cols, top = 48, 52, 7, 64
    for i, cell in enumerate(cells_html):
        col = i % cols
        row = i // cols
        x = 10 + col * col_w
        y = top + row * row_h
        out.append(f'<div style="position:absolute;left:{x}px;top:{y}px;width:44px;height:44px">{cell}</div>')
        kmatch = re.search(r'data-k="([^"]+)"', cell)
        manifest.append({
            "k": kmatch.group(1) if kmatch else "cell-%d" % i,
            "x": x, "y": y, "w": 44, "h": 44,
        })
    return "".join(out)


def build_selfie(css: str) -> str:
    """The phone self-test page: fixed-width column, ruler + calibration + avatars.

    Cells sit on a deterministic absolute grid and the cell rects are
    embedded as a JSON manifest (id=cell-manifest), so --measure-phone can
    measure every disc from a plain full-page screenshot.
    """
    manifest = []
    cells_html = _calib_cells() + _avatar_cells("s")
    grid = _selfie_grid(cells_html, manifest)
    manifest_json = json.dumps(manifest)
    draw_js = _canvas_draw_js()
    chrome = [
        "body{margin:0;padding:8px;background:#fff;width:360px;position:relative;height:560px}",
        ".ruler{display:flex;height:24px;margin-bottom:8px}",
        ".ruler span{width:100px;flex:0 0 100px}",
        ".ruler span:nth-child(odd){background:#000}.ruler span:nth-child(even){background:#fff;border:1px solid #ddd;border-width:1px 0}",
        ".howto{font:12px/1.4 sans-serif;color:#555;margin:4px 0 8px}",
        ".cell,.calib-wrap{display:inline-flex}",
        ".cell{width:44px;height:44px;margin:0;display:inline-flex;align-items:center;justify-content:center}",
        ".calib{width:28px;height:28px;border-radius:50%;background:#dde6ff;position:relative;overflow:hidden;margin:0;display:inline-block}",
        ".calib .dot{position:absolute;left:11px;width:6px;height:6px;border-radius:1px;background:#1a5bb9}",
    ]
    parts = [
        '<!doctype html><html><head><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<style>' + css + '</style><style>',
        "\n".join(chrome),
        '</style></head><body>',
        '<div class="ruler">' + '<span></span>' * 10 + '</div>',
        '<p class="howto">整页截图（要含顶部黑白尺与所有圆），发给 probe 量。</p>',
        grid,
        '<script type="application/json" id="cell-manifest">' + manifest_json + '</' + "script>",
        '<script>' + draw_js + '</' + "script>",
        '</body></html>',
    ]
    return "".join(parts)


def _parse_selfie_manifest(html_text: str) -> list:
    """Read the embedded cell manifest back out of a --selfie page."""
    m = re.search(
        r'<script type="application/json" id="cell-manifest">(.*?)</script>',
        html_text, re.S)
    if not m:
        return []
    return json.loads(m.group(1))


def _ink_bbox_grey(pixels, width, rect, scale, contrast=30.0):
    """Ink bbox CENTRE per rect (scaled device px in), css offset out (x, y).

    Grayscale variant of the canvas-measurement rule: fill = median of the
    inscribed disc, ink = |pixel - fill| > contrast, offset = bbox centre -
    rect centre. The bbox centre is what the canvas maths centres; a
    darkness centroid would read a digit 1 as low (the stem bias).
    """
    rx, ry, rw, rh = rect
    x0 = int(rx * scale) - 1
    y0 = int(ry * scale) - 1
    x1 = int((rx + rw) * scale) + 2
    y1 = int((ry + rh) * scale) + 2
    x0c, y0c = max(0, x0), max(0, y0)
    x1c, y1c = min(width, x1), min(len(pixels) // max(width, 1), y1)
    if x1c <= x0c or y1c <= y0c:
        return None
    cx_dev = (rx + rw / 2.0) * scale
    cy_dev = (ry + rh / 2.0) * scale
    r_dev = min(rw, rh) / 2.0 * scale * 0.92
    r2 = r_dev * r_dev
    pts = []
    for yy in range(y0c, y1c):
        dy = yy + 0.5 - cy_dev
        base = yy * width
        for xx in range(x0c, x1c):
            dx = xx + 0.5 - cx_dev
            if dx * dx + dy * dy > r2:
                continue
            pts.append((xx + 0.5, yy + 0.5, pixels[base + xx]))
    if not pts:
        return None
    inside = sorted(v for _, _, v in pts)
    fill = inside[len(inside) // 2]
    ink = [(px, py) for px, py, v in pts if abs(fill - v) > contrast]
    if len(ink) < 12:
        return None
    bx = (min(p[0] for p in ink) + max(p[0] for p in ink)) / 2.0
    by = (min(p[1] for p in ink) + max(p[1] for p in ink)) / 2.0
    return (bx - cx_dev) / scale, (by - cy_dev) / scale
def compile_sheets() -> str:
    """Compile the canonical entry plus the two component sheets with the repo sass."""
    if not SASS_BIN.exists():
        raise RuntimeError(f'sass binary missing: {SASS_BIN} (pnpm install in packages/vue)')
    uses = ''.join(
        f'@use "{VUE_SRC / rel}" as m{i};\n'
        for i, rel in enumerate(
            ('styles/index.scss', 'components/HkAvatar.scss', 'components/HkMenuIdentityItem.scss')
        )
    )
    entry = tempfile.NamedTemporaryFile('w', suffix='.scss', delete=False)
    entry.write(uses)
    entry.close()
    try:
        res = subprocess.run(
            [str(SASS_BIN), '--no-source-map', '--load-path', str(VUE_SRC), entry.name],
            capture_output=True, text=True, timeout=180,
        )
    finally:
        Path(entry.name).unlink(missing_ok=True)  # rv1995-seam: tmp scss leaked every run
    if res.returncode != 0:
        raise RuntimeError(
            f'sass failed ({SASS_BIN}): ' + res.stderr[:400].replace(chr(10), ' | ')
            + ' | hint: set SASS_BIN=/path/to/.bin/sass to any working shim')
    return res.stdout




def _ink_bbox(pixels, width, height, cells, dpr):
    """Ink bounding-box centre per cell, in CSS px relative to the cell centre.

    The canvas maths centres the ink BOX (baseline = mid + (asc - desc)/2),
    so the box centre is the honest comparator; the darkness centroid that
    ink_offsets returns carries glyph-shape bias (a digit 1 leans on its
    long stem) and reads a centred digit as low.
    """
    out = []
    for (x, y, w, h) in cells:
        cx_css = x + w / 2.0
        cy_css = y + h / 2.0
        r_in = min(w, h) / 2.0 * 0.92
        x0 = int((cx_css - r_in) * dpr) - 1
        y0 = int((cy_css - r_in) * dpr) - 1
        x1 = int((cx_css + r_in) * dpr) + 2
        y1 = int((cy_css + r_in) * dpr) + 2
        x0c, y0c = max(0, x0), max(0, y0)
        x1c, y1c = min(width, x1), min(height, y1)
        if x1c <= x0c or y1c <= y0c:
            out.append(None)
            continue
        cx_dev = cx_css * dpr
        cy_dev = cy_css * dpr
        r2 = (r_in * dpr) ** 2
        pts = []
        for jj in range(y0c, y1c):
            dy = jj + 0.5 - cy_dev
            base = jj * width
            for ii in range(x0c, x1c):
                dx = ii + 0.5 - cx_dev
                if dx * dx + dy * dy > r2:
                    continue
                pts.append((ii + 0.5, jj + 0.5, pixels[base + ii]))
        if not pts:
            out.append(None)
            continue
        inside = sorted(v for _, _, v in pts)
        fill = inside[len(inside) // 2]
        ink = [(px, py) for px, py, v in pts if fill - v > 12]
        if not ink:
            out.append(None)
            continue
        bx = sum(p[0] for p in ink) / len(ink) - cx_dev
        by = sum(p[1] for p in ink) / len(ink) - cy_dev
        # bbox centre in device px, back to css
        bx_min = min(p[0] for p in ink)
        bx_max = max(p[0] for p in ink)
        by_min = min(p[1] for p in ink)
        by_max = max(p[1] for p in ink)
        bbox_cx_dev = (bx_min + bx_max) / 2.0
        bbox_cy_dev = (by_min + by_max) / 2.0
        out.append(((bbox_cx_dev - cx_dev) / dpr, (bbox_cy_dev - cy_dev) / dpr))
    return out

# ---------------------------------------------------------------- measuring

def ink_offsets(pixels, width, height, cells, dpr):
    """Darkness-weighted ink centroid per cell, in CSS px relative to the cell centre.

    `pixels` is a flat row-major luminance list (0-255). Each cell is
    (x, y, w, h) in CSS px. Three anti-leak rules:
    * only the inscribed circle (inset 0.92r) participates, so the page
      background beyond the rim can never become the fill reference —
      that exact leak once turned every offset into the distance to the
      page edge;
    * the crop is taken with floor/ceil MARGINS around the continuous
      device-space circle, and the mask is tested against the CONTINUOUS
      centre — rounding the crop origin would shift the mask against the
      true centre and bias every reading by up to half a device pixel;
    * every above-zero darkness pixel contributes its row weight - no
      peak threshold, so partially covered antialiasing rows count on
      BOTH edges symmetrically (a threshold clips whichever edge is
      more fractional and drags the centroid);
    """
    out = []
    for (x, y, w, h) in cells:
        cx_css = x + w / 2.0
        cy_css = y + h / 2.0
        r_in = min(w, h) / 2.0 * 0.92
        x0 = int((cx_css - r_in) * dpr) - 1
        y0 = int((cy_css - r_in) * dpr) - 1
        x1 = int((cx_css + r_in) * dpr) + 2
        y1 = int((cy_css + r_in) * dpr) + 2
        x0c, y0c = max(0, x0), max(0, y0)
        x1c, y1c = min(width, x1), min(height, y1)
        if x1c <= x0c or y1c <= y0c:
            out.append(None)
            continue
        cx_dev = cx_css * dpr
        cy_dev = cy_css * dpr
        r2 = (r_in * dpr) ** 2
        inside = []
        for jj in range(y0c, y1c):
            dy = jj + 0.5 - cy_dev
            base = jj * width
            for ii in range(x0c, x1c):
                dx = ii + 0.5 - cx_dev
                if dx * dx + dy * dy <= r2:
                    inside.append(pixels[base + ii])
        if not inside:
            out.append(None)
            continue
        inside.sort()
        fill = inside[len(inside) // 2]
        peak = 0.0
        rows = []
        for jj in range(y0c, y1c):
            dy = jj + 0.5 - cy_dev
            base = jj * width
            row_ink = 0.0
            row_wt = 0.0
            for ii in range(x0c, x1c):
                dx = ii + 0.5 - cx_dev
                if dx * dx + dy * dy > r2:
                    continue
                d = fill - pixels[base + ii]
                if d > peak:
                    peak = d
                if d > 0:
                    row_ink += d * (jj + 0.5)
                    row_wt += d
            rows.append((row_ink, row_wt))
        if peak <= 0:
            out.append(None)
            continue
        num = 0.0
        den = 0.0
        for (row_ink, row_wt) in rows:
            use = row_wt  # full row weight; per-pixel partial rows split between edges
            if use <= 0:
                continue
            num += row_ink
            den += use
        if den <= 0:
            out.append(None)
            continue
        cy_dev_ink = num / den
        out.append((cy_dev_ink - cy_dev) / dpr)
    return out


def calibration_ok(offsets, verbose=lambda s: None) -> bool:
    """Every known-offset disc must come back within tolerance.

    Short and empty lists fail the gate: zip() would silently stop at the
    shorter side and turn a partial calibration into a pass (rv1995-adv
    S1-3, fail-open)."""
    if len(offsets) != len(CALIB_OFFSETS):
        verbose(f'calibration needs {len(CALIB_OFFSETS)} discs, got {len(offsets)}')
        return False
    for off, got in zip(CALIB_OFFSETS, offsets):
        if got is None:
            verbose(f'calibration disc {off:+.0f}: not measurable')
            return False
        if abs(got - off) > CALIB_TOLERANCE:
            verbose(f'calibration disc {off:+.0f}: measured {got:+.3f} (err {got - off:+.3f})')
            return False
    return True


# ---------------------------------------------------------------- chrome plumbing

def _free_port() -> int:
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return int(s.getsockname()[1])


def _chrome_running(port: int) -> bool:
    try:
        urllib.request.urlopen(f'http://127.0.0.1:{port}/json/version', timeout=1)
        return True
    except Exception:
        return False


def capture_page(url: str, png_path: Path, width: int, height: int, dpr: float,
                 evals: dict[str, str] | None = None,
                 faces_for: list[str] | None = None):
    """Screenshot + element rects (+ optional real font faces) in one CDP pass."""
    import base64
    import websocket

    if not _chrome_running(CHROME_PORT):
        subprocess.Popen(
            [
                'google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu',
                '--hide-scrollbars', f'--remote-debugging-port={CHROME_PORT}',
                f'--user-data-dir={CHROME_PROFILE}', '--remote-allow-origins=*',
                'about:blank',
            ],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        deadline = time.time() + 20
        while time.time() < deadline and not _chrome_running(CHROME_PORT):
            time.sleep(0.2)
        if not _chrome_running(CHROME_PORT):
            raise RuntimeError('headless chrome did not come up on port %d' % CHROME_PORT)
    # A fresh tab per capture (rv1995-adv S3-1 / rv1995-seam S2): pages[0]
    # may be someone else's leftover page, and two probes sharing one tab
    # navigate each other mid-screenshot. The tab is closed in finally.
    req = urllib.request.Request(
        f'http://127.0.0.1:{CHROME_PORT}/json/new?about:blank', method='PUT')
    target = json.load(urllib.request.urlopen(req, timeout=5))
    ws = websocket.create_connection(target['webSocketDebuggerUrl'], timeout=60, suppress_origin=True)
    seq = [0]

    def call(method, params=None):
        seq[0] += 1
        ws.send(json.dumps({'id': seq[0], 'method': method, 'params': params or {}}))
        while True:
            msg = json.loads(ws.recv())
            if msg.get('id') == seq[0]:
                if 'error' in msg:
                    raise RuntimeError(str(msg['error']))
                return msg.get('result', {})

    try:
        call('Page.enable')
        call('Emulation.setDeviceMetricsOverride',
             {'width': width, 'height': height, 'deviceScaleFactor': dpr, 'mobile': False})
        call('Page.navigate', {'url': url})
        time.sleep(0.9)
        call('Runtime.evaluate',
             {'expression': 'document.fonts.ready.then(() => 1)', 'awaitPromise': True})
        sel = (
            'JSON.stringify([...document.querySelectorAll("[data-k]")].map(el => {'
            '  const r = el.getBoundingClientRect();'
            '  return { k: el.dataset.k, c: el.dataset.c, x: r.x, y: r.y, w: r.width, h: r.height };'
            '}))'
        )
        rects = json.loads(call(
            'Runtime.evaluate',
            {'expression': sel, 'returnByValue': True})['result']['value'])
        evaled = {}
        for name, expr in (evals or {}).items():
            res = call('Runtime.evaluate', {'expression': expr, 'returnByValue': True})
            evaled[name] = res['result']['value']
        faces = {}
        if faces_for:
            # The honest face identification: CSS.getPlatformFontsForNode
            # reports the platform families that actually rendered the
            # glyphs (the advance-width heuristic only proves a substitution
            # happened, not which face landed).
            call('DOM.enable')
            call('CSS.enable')
            doc = call('DOM.getDocument', {'depth': -1})
            doc_id = doc['root']['nodeId']
            nodes = call('DOM.querySelectorAll',
                         {'nodeId': doc_id, 'selector': '[data-k]'})
            node_for = {}
            for node_id in nodes['nodeIds']:
                attrs = call('DOM.getAttributes', {'nodeId': node_id})['attributes']
                pairs = dict(zip(attrs[::2], attrs[1::2]))
                key = pairs.get('data-k')
                if key:
                    node_for[key] = node_id
            for key in faces_for:
                node_id = node_for.get(key)
                if node_id is None:
                    faces[key] = None
                    continue
                res = call('CSS.getPlatformFontsForNode', {'nodeId': node_id})
                faces[key] = [
                    {'family': f['familyName'], 'glyphs': f['glyphCount'],
                     'isRounded': f.get('isRounded', False)}
                    for f in res['fonts']
                ]
        shot = call('Page.captureScreenshot', {'format': 'png'})
        png_path.parent.mkdir(parents=True, exist_ok=True)
        png_path.write_bytes(base64.b64decode(shot['data']))
        return rects, evaled, faces
    finally:
        ws.close()
        try:
            urllib.request.urlopen(
                f'http://127.0.0.1:{CHROME_PORT}/json/close/{target["id"]}', timeout=5)
        except Exception:
            pass


class _DirServer:
    def __init__(self, root: Path):
        handler = _partial(SimpleHTTPRequestHandler, directory=str(root))
        self.port = _free_port()
        self.srv = ThreadingHTTPServer(('127.0.0.1', self.port), handler)
        import threading
        self.thread = threading.Thread(target=self.srv.serve_forever, daemon=True)
        self.thread.start()

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.srv.shutdown()


from functools import partial as _partial  # noqa: E402  (kept next to _DirServer)


def run_probe(dpr: float) -> int:
    """Compile, render, calibrate, measure, report. Returns a process exit code."""
    try:
        from PIL import Image
    except ImportError:
        print('probe needs pillow (pip install pillow)', file=sys.stderr)
        return 2
    css = compile_sheets()
    stripped = strip_supports(css)
    # rv1995-seam S1-C: the no-trim arm is only a faithful old-engine
    # simulation if the stripper really removed every live text-box
    # declaration; this check used to live in --selftest, where it
    # silently vanished on hosts without the repo sass.
    if 'text-box' in stripped:
        print('strip_supports left live text-box declarations:', file=sys.stderr)
        return 1
    workdir = Path(tempfile.mkdtemp(prefix='ink-probe-run-'))
    pages = {}
    for name, font_css in FONT_STACKS:
        pages[f'trim-{name}'] = build_page(css, font_css, f'trim-{name}')
        pages[f'notrim-{name}'] = build_page(stripped, font_css, f'notrim-{name}')
    for name, html in pages.items():
        (workdir / f'{name}.html').write_text(html)
    failures = 0
    font_availability = None
    try:
        with _DirServer(workdir) as srv:
            print('%-22s %14s %14s %14s %14s' % ('page', 'trigger', 'chip', 'hkavatar', 'menu'))
            for name in pages:
                png = workdir / f'{name}.png'
                # rv1995-seam/adv S2-1: document.fonts.check asks the FontFaceSet,
                # not the system catalogue, and answers TRUE for any unregistered
                # family (a bogus name measures the same as Roboto on a host
                # without it). Resolution is therefore proven by advance-width
                # difference: ten capital Ms through the named family vs the
                # generic monospace fallback differ by whole pixels when - and
                # only when - a real face substituted.
                fams = ('Noto Sans CJK SC', 'DejaVu Sans', 'Liberation Sans', 'Roboto')
                font_check = ('(function(){var c=document.createElement("canvas").getContext("2d");'
                              'function w(f){c.font="700 12px "+f;return c.measureText("MMMMMMMMMM").width;}'
                              'return {' + ', '.join(f'"{fam}": Math.abs(w("{fam}")-w("monospace"))>0.5' for fam in fams) + '};})()')
                # rv1995 TODO closed: the real face identification per text
                # grammar representative (CSS.getPlatformFontsForNode),
                # replacing the advance-width guess with the actual face.
                face_keys = [f'{kind}-{name}-{g}' for kind, g in
                             (("trigger", "D"), ("hkavatar", "H"), ("menu", "I"))]
                rects, evaled, faces = capture_page(
                    f'http://127.0.0.1:{srv.port}/{name}.html', png, 620, 420, dpr,
                    evals={'fonts': font_check}, faces_for=face_keys)
                for fk, fonts_list in sorted(faces.items()):
                    if fonts_list is None:
                        print(f'font-face {fk}: node not found', file=sys.stderr)
                        continue
                    parts = " + ".join(
                        f'{f["family"]} ({f["glyphs"]} glyphs)' for f in fonts_list)
                    print(f'font-face {fk}: {parts}')
                im = Image.open(png).convert('L')
                w, h = im.size
                pixels = list(im.getdata())
                by_key = {r['k']: r for r in rects}
                calib_cells = [
                    (by_key[f'calib-{n}']['x'], by_key[f'calib-{n}']['y'],
                     by_key[f'calib-{n}']['w'], by_key[f'calib-{n}']['h'])
                    for n in range(len(CALIB_OFFSETS))
                ]
                if font_availability is None and evaled.get('fonts'):
                    font_availability = evaled['fonts']
                calib = ink_offsets(pixels, w, h, calib_cells, dpr)
                if not calibration_ok(calib, verbose=lambda s: print('  ' + s)):
                    print(f'{name:22}  CALIBRATION FAILED - numbers not trustworthy')
                    failures += 1
                    continue
                row = []
                for kind in ('trigger', 'chip', 'hkavatar', 'menu'):
                    keys = [f'{kind}-{name}-{g}' for g in GLYPHS]
                    missing = [k for k in keys if k not in by_key]
                    # rv1995-seam S2-6: pair glyphs with values before
                    # filtering Nones, or the spread print labels later
                    # glyphs with earlier names.
                    pairs = []
                    for k, g in zip(keys, GLYPHS):
                        if k not in by_key:
                            continue
                        v = ink_offsets(pixels, w, h, [(by_key[k]['x'], by_key[k]['y'],
                                                        by_key[k]['w'], by_key[k]['h'])], dpr)[0]
                        if v is not None:
                            pairs.append((g, v))
                    if missing or not pairs:
                        row.append('n/a'.rjust(14))
                        # rv1995-adv S2-2: an unmeasurable grammar is a
                        # measurement failure (rc=1), not a quieter row.
                        failures += 1
                        if missing:
                            print(f'  {name}/{kind}: missing cells {missing}')
                        continue
                    got = [v for _, v in pairs]
                    mean = sum(got) / len(got)
                    spread = max(got) - min(got)
                    row.append(f'{mean:+.2f} n={len(got)}'.rjust(14))
                    if spread > 0.3:
                        print(f'  {name}/{kind}: glyph spread {spread:.3f}px',
                              ' '.join(f'{c}:{v:+.2f}' for c, v in pairs))
                print(f'{name:22} ', end='')
                print(*[f'{c:>14}' for c in row])
                # Canvas variant: same instrument, same cells-one-per-glyph
                # discipline, reported per stack (rv2004-seam: the canvas
                # mechanism's numbers must be tree-reproducible, not /tmp-only).
                for stack_name, _font in CANVAS_STACKS:
                    ckeys = [f'canvas-{name}-{stack_name}-{g}' for g in GLYPHS]
                    cmissing = [k for k in ckeys if k not in by_key]
                    cpairs = []
                    for k, g in zip(ckeys, GLYPHS):
                        if k not in by_key:
                            continue
                        cell = by_key[k]
                        v = ink_offsets(pixels, w, h, [(cell['x'], cell['y'], cell['w'], cell['h'])], dpr)[0]
                        if v is not None:
                            cpairs.append((g, v))
                    if cmissing or not cpairs:
                        print(f'canvas-{stack_name:9} missing {cmissing or "all"}')
                        failures += 1
                        continue
                    cvals = [v for _, v in cpairs]
                    cmean = sum(cvals) / len(cvals)
                    cspread = max(cvals) - min(cvals)
                    print(f'canvas-{stack_name:9} mean {cmean:+.2f} n={len(cvals)} spread {cspread:.3f}')
                for stack_name, _font in CANVAS_STACKS:
                    tlkeys = [f'tlnum-{name}-{stack_name}-{g}' for g in TL_GLYPHS]
                    tlmissing = [k for k in tlkeys if k not in by_key]
                    tlbbox = {}
                    for k, g in zip(tlkeys, TL_GLYPHS):
                        if k not in by_key:
                            continue
                        tcell = by_key[k]
                        # BBox centre, not centroid: the canvas maths
                        # centres the ink BOX; a digit's darkness centroid
                        # carries shape bias (the 1's long stem pulls it
                        # down) and would read a centred digit as low.
                        tb = _ink_bbox(pixels, w, h, [(tcell['x'], tcell['y'], tcell['w'], tcell['h'])], dpr)[0]
                        if tb is not None:
                            tlbbox[g] = tb
                    if tlmissing or not tlbbox:
                        print(f'tlnum-{stack_name:8} missing {tlmissing or "all"}')
                        failures += 1
                        continue
                    tvals = []
                    for g, tb in tlbbox.items():
                        if tb is None:
                            continue
                        tvals.append(tb[1])
                    tmean = sum(tvals) / len(tvals)
                    tspread = max(tvals) - min(tvals)
                    print(f'tlnum-{stack_name:8} mean {tmean:+.2f} n={len(tvals)} spread {tspread:.3f}')
        if failures:
            # rv1995-seam S2-4: the failure path cleans up like the happy one.
            print('probe: %d page(s) failed calibration or had unmeasurable grammars' % failures,
                  file=sys.stderr)
            return 1
    finally:
        shutil.rmtree(workdir, ignore_errors=True)
    if font_availability is not None:
        absent = [k for k, v in font_availability.items() if not v]
        if absent:
            # rv1995-adv S2-1: the advance-width probe is a resolution
            # check, not a platform-face identification; which exact face
            # answered needs CSS.getPlatformFontsForNode (a known TODO).
            print('font resolution: %s did not substitute a real face -'
                  ' their rows ride the generic fallback' % ', '.join(absent))
        else:
            print('font resolution: every named family substituted a real face')
    print('probe: OK (calibrated; see table above - negative = ink above centre)')
    return 0


# ---------------------------------------------------------------- selfie measuring

def measure_phone(png_path: Path) -> int:
    """Measure a --selfie screenshot: scale from the ruler, then every cell.

    Ruler calibration first (trust gate), then the embedded cell manifest
    drives a per-disc ink-bbox-centre measurement. Reports per grammar band
    and flags any glyph whose centre sits past 0.3 css px from its disc.
    """
    try:
        from PIL import Image
    except ImportError:
        print('measuring needs pillow (pip install pillow)', file=sys.stderr)
        return 2
    html_text = Path(str(png_path) + ".html")
    if html_text.exists():
        manifest = _parse_selfie_manifest(html_text.read_text())
    else:
        # the companion html may live next to the page source under the same
        # stem the selfie was written to; otherwise nothing to measure against
        alt = Path(str(png_path).replace(".png", ".html"))
        manifest = _parse_selfie_manifest(alt.read_text()) if alt.exists() else []
    if not manifest:
        print('no cell manifest (regenerate the selfie with this probe version)',
              file=sys.stderr)
        return 1
    im = Image.open(png_path).convert("L")
    w, h = im.size
    pixels = list(im.getdata())
    scan_row = None
    for row in range(0, min(h, 200)):
        dark = sum(1 for col in range(w) if pixels[row * w + col] < 128)
        if dark > w * 0.1:
            scan_row = row
            break
    if scan_row is None:
        print('no ruler row found (screenshot must include the black/white ruler)', file=sys.stderr)
        return 1
    best = 0
    for row in range(scan_row, min(scan_row + int(h * 0.05), h)):
        run = 0
        longest = 0
        for col in range(w):
            if pixels[row * w + col] < 128:
                run += 1
                longest = max(longest, run)
            else:
                run = 0
        best = max(best, longest)
    if best < 50:
        print('ruler too small to read', file=sys.stderr)
        return 1
    scale = best / 100.0  # device px per CSS px
    if not (1.0 <= scale <= 6.0):
        print(f'ruler read {best}px -> scale {scale:.2f} is outside 1.0..6.0;',
              'the screenshot probably does not start with the ruler', file=sys.stderr)
        return 1
    print(f'ruler: {best} device px / 100 css px -> scale {scale:.4f}')
    bands: dict = {}
    misses: list = []
    for cell in manifest:
        got = _ink_bbox_grey(pixels, w,
                             (cell["x"], cell["y"], cell["w"], cell["h"]), scale)
        if got is None:
            misses.append(cell["k"])
            continue
        band = cell["k"].split("-")[0]
        bands.setdefault(band, []).append((cell["k"], got[0], got[1]))
    worst = 0.0
    # the calib band IS the known-offset evidence; keep it out of the gate
    for band in sorted(b for b in bands if b != "calib"):
        entries = bands[band]
        xs = [abs(e[1]) for e in entries]
        ys = [abs(e[2]) for e in entries]
        mx = max(max(xs), max(ys))
        worst = max(worst, mx)
        flag = "  <-- OFF" if mx > 0.3 else ""
        detail = " ".join(f"{k.split(chr(45))[-1]}:({x:+.2f},{y:+.2f})" for k, x, y in entries)
        print(f'{band:9} n={len(entries)} max|off| {mx:.2f} css{flag}')
        print(f'    {detail}')
    if misses:
        print(f'unmeasurable cells ({len(misses)}): {misses[:6]}', file=sys.stderr)
        return 1
    if worst > 0.6:  # bbox noise floor: ~0.3 on 28px chips, ~0.6 on the 36px menu disc
        print(f'probe: worst glyph {worst:.2f} css px off centre - above the 0.6 gate',
              file=sys.stderr)
        return 1
    print(f'probe: all {sum(len(v) for v in bands.values())} glyphs within the 0.6 css px gate')
    return 0
# ---------------------------------------------------------------- selftest

def selftest() -> int:
    """Offline: the stripper, the fixture anatomy, the centroid math, the calibration gate."""
    checks = 0

    # 1. the stripper removes real at-rules but not prose that says @supports.
    # a prose comment QUOTING a parenthesised @supports must not steer the
    # at-rule scan (rv1995-adv S2-4); comments are removed wholesale first.
    sample = ('a{x:y}\n'
              '/* @supports (text-box: trim-both cap alphabetic) prose */\n'
              'victim{k:v}\n'
              '@supports (x: y){b{c:d}}\n'
              'e{f:g}')
    stripped = strip_supports(sample)
    assert 'b{c:d}' not in stripped, 'real @supports block survived'
    assert 'a{x:y}' in stripped and 'e{f:g}' in stripped, 'stripper ate non-block rules'
    assert '@supports' not in stripped, 'comment prose survived the strip'
    assert 'victim{k:v}' in stripped and '/*' not in stripped, (
        'scanner consumed the victim rule or left a dangling comment',
        'fragment (rv1995-mut: prestrip-removal is otherwise a hollow pin)')
    checks += 1

    # 2. fixture anatomy: the four grammars, mirrored markup, calibration present.
    page = build_page('/*css*/')
    for needle in (
        'button class="s-admin-header-avatar" data-k="trigger-a-D"',
        'span class="s-user-avatar-chip" data-k="chip-a-D"',
        'div class="hk-avatar hk-avatar-md" data-k="hkavatar-a-D"',
        'class="hk-menu-identity-item__avatar" data-k="menu-a-D"',
        # glyph-bearing inner spans (rv1995-mut S2-A): the CSS hits these
        # classes; a renamed inner span must not pass silently.
        '<span class="s-user-avatar">',
        '<span class="hk-avatar-fallback">',
        '<span class="hk-menu-identity-item__fallback">',
        'class="calib" data-k="calib-0"',
    ):
        assert needle in page, f'fixture lost {needle}'
    # rv1995-mut S2-A': presence of the shared s-user-avatar needle cannot
    # tell which of the trigger/chip cells lost the class; the count is
    # the oracle (one glyph-bearing inner span in each).
    assert page.count('<span class="s-user-avatar">') == 2 * len(GLYPHS),         'trigger and chip must each carry one glyph-bearing inner span'
    # rv1995-seam S1-A: data-k once collided across glyphs and the
    # reporter last-write-wins dict silently measured 2 of 20 cells;
    # every rendered cell must carry a key of its own.
    import re as _re
    keys = _re.findall(r'data-k="([^"]+)"', page)
    dup = sorted(set(k for k in keys if keys.count(k) > 1))
    assert len(keys) == len(set(keys)), f'data-k collided: {dup}'
    assert page.count('data-c="D"') == 4, 'each grammar must render D once'
    twice = build_page('/*css*/')
    assert twice == page, 'fixture generation is not deterministic'
    checks += 1

    # 3. the centroid math on a synthetic disc: ink rectangle at known offsets.
    size = 48
    dpr = 2.0
    for truth in (-6.0, -3.0, 0.0, 3.0, 6.0):
        px = [255.0] * (size * size)
        # disc fill 220 inside a radius-21-device-px circle centred at device (27,27);
        # the measured cell is the css rect (3,3,21,21) -> device (6,6,42,42).
        for jj in range(size):
            for ii in range(size):
                dx = ii + 0.5 - 27.0
                dy = jj + 0.5 - 27.0
                if dx * dx + dy * dy <= 21.0 ** 2:
                    px[jj * size + ii] = 220.0
        # An asymmetric rim arc (top half only) lives between the 0.92 mask
        # and the drawn disc edge: a measurement mask inflated past 0.92
        # swallows it, the extra darkness sits ABOVE centre, and the centroid
        # leaves the tolerance - the offline guard for the rim-leak incident
        # recorded in the docstring (rv1995-mut S2-B).
        for jj in range(size):
            for ii in range(size):
                dx = ii + 0.5 - 27.0
                dy = jj + 0.5 - 27.0
                rr = (dx * dx + dy * dy) ** 0.5
                if dy < 0 and 19.6 <= rr <= 20.4:
                    px[jj * size + ii] = 60.0
        dot_top = int(round(27.0 + truth * dpr - 6.0))
        for jj in range(dot_top, dot_top + 12):
            for ii in range(23, 31):
                px[jj * size + ii] = 60.0
        got = ink_offsets(px, size, size, [(3.0, 3.0, 21.0, 21.0)], dpr)[0]
        assert got is not None and abs(got - truth) <= 0.05, f'centroid off: {got} vs {truth}'
    checks += 1

    # 4. the calibration gate actually rejects a lying run.
    assert calibration_ok(list(CALIB_OFFSETS)), 'exact calibration must pass'
    assert not calibration_ok([o + 0.5 for o in CALIB_OFFSETS]), '0.5px drift must fail'
    assert not calibration_ok([None] * len(CALIB_OFFSETS)), 'unmeasurable must fail'
    checks += 1

    # 5. canvas fixture cells exist and the FONTS literal is valid JSON
    #    (rv2004-adv S0: a hand-concatenated literal broke the injected
    #    <script> at the family-internal comma and silenced every canvas
    #    cell - the selftest must catch that without a browser).
    page = build_page('/* css */', prefix='trim-x')
    import re as _re2
    canvas_keys = _re2.findall(r'data-k="(canvas-[^"]+)"', page)
    assert len(canvas_keys) == len(CANVAS_STACKS) * len(GLYPHS), canvas_keys[:3]
    tl_keys = [k for k in keys if k.startswith('tlnum-')]
    assert len(tl_keys) == len(CANVAS_STACKS) * len(TL_GLYPHS), tl_keys[:3]
    mfonts = _re2.search(r'var FONTS = (\{[^;]+\});', page)
    assert mfonts, 'FONTS literal missing from the fixture page'
    import json as _json
    parsed = _json.loads(mfonts.group(1))
    assert parsed['notocjk'] == "'Noto Sans CJK SC', sans-serif", parsed
    checks += 1

    # 5. selfie page carries the ruler and the how-to.
    selfie = build_selfie('/*css*/')
    assert 'class="ruler"' in selfie and '整页截图' in selfie
    assert selfie.count('<span></span>') == 10, 'ruler must be ten 100px blocks'
    checks += 1

    # 6. the canvas draw builder inlines the font table and drops the placeholder.
    dj = _canvas_draw_js()
    assert "%FONTS%" not in dj, "FONTS placeholder survived the draw builder"
    assert "canvas[data-g]" in dj and "Noto Sans CJK SC" in dj, "draw script lost its selector or fonts"
    checks += 1
    # 7. the selfie manifest round-trips through the generated page.
    spage = build_selfie("/*css*/")
    scells = _parse_selfie_manifest(spage)
    assert len(scells) >= 56, "selfie manifest too thin"
    assert all(c["w"] == 44 and c["h"] == 44 for c in scells), "wrapper rects"
    checks += 1
    # 8. _ink_bbox_grey finds an off-centre dark digit on a light disc.
    _w, _h = 60, 60
    _px = [235] * (_w * _h)
    for yy in range(20, 36):
        for xx in range(28, 33):
            _px[yy * _w + xx] = 110
    _got = _ink_bbox_grey(_px, _w, (0, 0, _w, _h), 1.0)
    assert _got is not None, "bbox measure missed the glyph"
    assert abs(_got[0]) < 0.6 and abs(_got[1] + 2.0) < 1.2, "bbox centre drifted"
    checks += 1
    print(f'avatar-ink-probe selftest: OK (n={checks})')
    return 0


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('--selftest', action='store_true', help='offline, stdlib only')
    ap.add_argument('--probe', action='store_true', help='full desktop matrix (needs chrome)')
    ap.add_argument('--selfie', metavar='PATH', help='write the phone self-test page')
    ap.add_argument('--measure-phone', metavar='PNG', help='measure a selfie screenshot')
    ap.add_argument('--dpr', type=float, default=3.625, help='device pixel ratio for --probe')
    args = ap.parse_args(argv)
    try:
        if args.selftest:
            return selftest()
        if args.probe:
            return run_probe(args.dpr)
        if args.selfie:
            css = compile_sheets()
            Path(args.selfie).write_text(build_selfie(css))
            print(f'selfie page written: {args.selfie}')
            return 0
        if args.measure_phone:
            return measure_phone(Path(args.measure_phone))
    except (RuntimeError, ImportError, OSError) as exc:
        # rv1995-seam S1-B: a missing sass binary, an unusable chrome, a bad
        # path - environment the mode cannot run in is rc=2 with one clean
        # stderr line, not a raw traceback pretending to be a failure (rc=1).
        print(f'{type(exc).__name__}: {exc}', file=sys.stderr)
        return 2
    ap.print_help()
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
