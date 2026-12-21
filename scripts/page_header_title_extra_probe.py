#!/usr/bin/env python3
"""Page-header titleExtra optical-centring probe.

    python3 scripts/page_header_title_extra_probe.py --selftest          # offline, stdlib only
    python3 scripts/page_header_title_extra_probe.py --probe [--sheet P] [--json P] [--png P]
    python3 scripts/page_header_title_extra_probe.py --sheet-id [--sheet P]   # the arm's content hash, nothing else

WHY THIS EXISTS
===============
User report 2026-12-21 (chest node dashboard): the 24px HkIconButton in
HkPageHeader's titleExtra slot "sits high" next to the title text. The
flex row already centres every item on ONE axis, so the offset is not a
flex bug: a line box - and the Range.getBoundingClientRect() of the text,
which is the font's content area, not the glyph ink - is centred
(ascent - descent) / 2 above the baseline, while the cap band the eye
reads as "the text" is centred cap-height / 2 above it. On the UI fonts
with a CJK-flavoured vertical metrics table the two centres differ by
a few hundredths of an em - 0.5-1.3px at the 18px title step - enough to
read as "the button is riding high" next to a 14px glyph.

This probe renders the REAL compiled sheets (styles/index.scss + the page
header, icon button and badge sheets) with the exact markup the components
emit, in headless Chrome, and measures for every cell:

  dy_cap      box centre - cap-band centre     (the number the fix targets)
  dy_x        box centre - x-band centre       (reported, not targeted)
  dy_ink      box centre - string ink bbox centre (descenders included)
  dy_content  box centre - (ascent..descent) centre
  dy_range    box centre - Range-rect centre   (REPORTED ONLY - see below)

Sign: NEGATIVE = the box (button / chip) sits ABOVE the title band, which
is the reported defect. --sheet points the probe at another copy of
HkPageHeader.scss, which is how the BEFORE column is produced from the
pristine sheet (git show <base>:packages/vue/src/components/HkPageHeader.scss):
the two runs then differ in that one file and nothing else.

WHAT THE RUN REFUSES. The numbers rest on two things: the baseline (read
from a zero-size inline-block sitting on it - exact by CSS, not an estimate)
and the font's ratios (canvas TextMetrics read at 1000px and scaled, because
Chrome rounds metrics to whole pixels at 18px). instrument_problems() checks
exactly those, plus that a platform face actually resolved; anything wrong
there is a hard exit code 2 with the cells named, so no bad measurement can
be read as a clean one.

The Range rect is deliberately NOT gated. Chrome's text rect and canvas
TextMetrics disagree by ~1.5px on the dense 16px cells; the pixel
cross-check on those cells shows the glyph ink following the baseline probe
to 0.0-0.5px, so the rect is the outlier. The run prints those cells by name
in a "range-rect quirk" line and carries the deviation in the JSON; only
dy_range is affected, and dy_range is in neither the PR's claim nor any gate.

--allow-clip exists for the BEFORE arm: the pristine sheet clips glyph ink
(badly at line-height: 1, and stacked accents at either line-height). Clipping
is fatal by default, and even when allowed the run names every cell.
--reference-json turns the gate into "no cell clips more than that arm"; it
must describe the same cell set and a DIFFERENT sheet, or the run is refused.

WHAT TELLS THE TWO ARMS APART. The sheetId: the sha256 of the compiled CSS,
never a path. The same sheet at another path is the same sheet - and that is
exactly what `git show BASE:HkPageHeader.scss > $ref/HkPageHeader.scss` yields
on a trunk that already contains the change, which is where the just recipe's
default BASE=origin/master points once the PR is merged. With a path string as
the id that comparison used to pass as "no cell clips more than the reference"
while the reference WAS the sheet under test. A reference with this arm's hash,
or without a hash at all, is refused with exit code 2 before a cell renders.
--sheet-id prints the hash and exits, which is how the recipe refuses a
self-comparison before the first Chrome run.

The shipped sheet is held to ZERO clipping, which is why the padding pair is
asymmetric - 0.39em up for a stacked accent (0.359em above the cap line),
0.28em down for a descender (0.235em below the baseline) - with a negative
margin-block-start paying the difference back to keep the band centred.

MANUAL lane (like avatar_ink_probe): needs google-chrome + websocket-client
(+ pillow for --png) + the repo sass shim. Record the table in the PR that
touches .hk-page-header-title-extra.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
VUE_SRC = REPO_ROOT / "packages" / "vue" / "src"
SASS_BIN = Path(os.environ.get(
    "SASS_BIN", str(REPO_ROOT / "packages" / "vue" / "node_modules" / ".bin" / "sass"),
))

# Fixed port + fixed profile: the sanctioned headless pattern (an already
# running instance on this port is reused, never a second one spawned).
CHROME_PORT = 9333
CHROME_PROFILE = Path(tempfile.gettempdir()) / "hikari-ink-probe-profile"

SHEETS = (
    "styles/index.scss",
    "components/HkPageHeader.scss",
    "components/HkIconButton.scss",
    "components/HkBadge.scss",
)

HEADER_SHEET = "components/HkPageHeader.scss"

# The fix every measurement in the PR is about: the title text's own line box
# is trimmed to the cap band (under an engine guard), so the row centre the
# h1 centres everything on IS the band the eye reads as the title.
TRIM_ENTRY = "text-box: trim-both cap alphabetic;"
FIX_BLOCK_BEGIN = "@supports (text-box: trim-both cap alphabetic)"
# Compensation pair, in em: padding buys the clip room the trim takes away
# (descenders below, CJK above), and the margin restores the centring that
# the padding would otherwise move (mt + pt == pb + mb). Selftest pins both.
#: Asymmetric on purpose: the top room has to cover a STACKED accent (0.359em),
#: the bottom room only a descender (0.235em), and `margin-block-start` pays the
#: difference back so the cap band stays on the row centre (mt + pt == pb).
#: The compensated margin box is 0.39 + 0.28 - 0.11 + ~0.75 = 1.31em.
COMP_EM = {"padding-block-start": 0.39, "padding-block-end": 0.28, "margin-block-start": -0.11}

# Mirror of the consumer override that shipped with the report (chest
# GatewayDashboard.scss: '.node-dashboard-header .hk-page-header-title' and
# its '-title-text', both line-height: 1). Wrapper class renamed to the fixture.
CONSUMER_LH1_CSS = (
    ".consumer-lh1 .hk-page-header-title { line-height: 1; }",
    ".consumer-lh1 .hk-page-header-title-text { line-height: 1; }",
)

FIXTURE_CHROME = (
    "html{font-size:16px}",
    "body{margin:0;padding:24px;background:#fff}",
    ".cell{width:480px;margin:0 0 16px}",
    # Zero-size inline-block: its bottom margin edge IS the baseline it sits
    # on, so its rect gives the title baseline at subpixel precision (canvas
    # TextMetrics are integer-rounded at 18px - see MEASURE_JS).
    ".probe-baseline{display:inline-block;width:0;height:0;padding:0;margin:0;vertical-align:baseline}",
)

# Title strings the row must survive. `accents` and `stacked` are the
# glyph-inventory cases: a precomposed accent reaches ~0.20em above the cap
# line and a STACKED one (Vietnamese) ~0.36em, both ABOVE the cap band the
# trim keeps - so they are what the top clip room has to cover.
TITLES = {
    "latin": "Gateway",
    "cjk": "网关节点",
    "accents": "ÁÉÍÓÚ",
    "stacked": "ẤẦẾỐỠ",
    # One title per script the family's locales need, so the clip check covers
    # tall marks (Thai), deep descenders (Cyrillic/Greek tails), square blocks
    # (Hangul) and a right-to-left run - not just Latin capitals.
    "cyrillic": "ЩДЦУ",
    "greek": "ΑΒΓΔ",
    "hangul": "한국어",
    "thai": "ไทย",
    "arabic": "مرحبا",
}
FONT_STACKS = {
    "default": "",  # the component's own stack (reset.scss body rule)
    "notocjk": "'Noto Sans CJK SC', sans-serif",
    "dejavu": "'DejaVu Sans', sans-serif",
    "liberation": "'Liberation Sans', sans-serif",
}

# lucide 'Pencil' (the glyph the reporting consumer renders), 14px, with the
# utility classes the consumer puts on it (inert here: no utility sheet).
PENCIL = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"'
    ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"'
    ' stroke-linejoin="round" class="h-3.5 w-3.5">'
    '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/>'
    '<path d="m15 5 4 4"/></svg>'
)

# Each entry is the DOM the real component emits (HkIconButton.tsx at
# size=24 ghost; HkBadge.tsx default and data-size="sm" data-mono; the
# plain-text chip of docs/en/components/page-header.md). The chip texts also
# carry the baseline probe so their own bands are readable.
CONTENTS = {
    "icon24": (
        '<button type="button" class="hk-icon-button hk-icon-button-24 hk-icon-button-ghost" aria-label="Rename">'
        f'<span class="hk-icon-button-icon">{PENCIL}</span></button>'
    ),
    "badge-md": f'<span class="hk-badge hk-badge-success"><span data-el="dot"></span>stable<span class="probe-baseline"></span></span>',
    "badge-sm": f'<span class="hk-badge hk-badge-muted" data-size="sm" data-mono>7f3a9c<span class="probe-baseline"></span></span>',
    "text": f'<span style="font-size:12px">running<span class="probe-baseline"></span></span>',
}


def matrix() -> list[dict[str, Any]]:
    """The measured cells: 4 contents x 4 stacks x 2 line-heights, plus the
    dense variant and a CJK title for the icon button."""
    cells: list[dict[str, Any]] = []
    for content in CONTENTS:
        for font in FONT_STACKS:
            for lh in ("1.3", "1"):
                cells.append(dict(title="latin", font=font, lh=lh, dense=False, content=content))
    for font in FONT_STACKS:
        cells.append(dict(title="latin", font=font, lh="1.3", dense=True, content="icon24"))
    for lh in ("1.3", "1"):
        cells.append(dict(title="cjk", font="notocjk", lh=lh, dense=False, content="icon24"))
    # Accent inventory: every stack, both line-heights - the trim's top clip
    # room has to cover what the line box used to protect for free.
    for title in ("accents", "stacked", "cyrillic", "greek", "hangul", "thai", "arabic"):
        for font in FONT_STACKS:
            for lh in ("1.3", "1"):
                cells.append(dict(title=title, font=font, lh=lh, dense=False, content="icon24"))
    return cells


def cell_key(c: dict[str, Any]) -> str:
    return "|".join((
        str(c["content"]), str(c["font"]), f"lh{c['lh']}", "dense" if c["dense"] else "plain", str(c["title"]),
    ))


def build_cell(c: dict[str, Any]) -> str:
    """One fixture cell: EXACTLY the markup HkPageHeader.tsx renders (the
    anatomy is pinned by selftest against the TSX source) plus the zero-size
    baseline probe after the title text."""
    root = ["hk-page-header"]
    if c["dense"]:
        root.append("hk-page-header-dense")
    if c["lh"] == "1":
        root.append("consumer-lh1")
    stack = FONT_STACKS[str(c["font"])]
    style = f' style="font-family:{stack}"' if stack else ""
    return (
        f'<div class="cell" data-k="{cell_key(c)}" data-font="{c["font"]}" data-lh="{c["lh"]}"'
        f' data-dense="{int(bool(c["dense"]))}" data-content="{c["content"]}" data-title="{c["title"]}"{style}>'
        f'<div class="{" ".join(root)}"><div class="hk-page-header-main">'
        '<h1 class="hk-page-header-title">'
        f'<span class="hk-page-header-title-text">{TITLES[str(c["title"])]}<span class="probe-baseline"></span></span>'
        f'<span class="hk-page-header-title-extra">{CONTENTS[str(c["content"])]}</span>'
        "</h1></div></div></div>"
    )


def build_page(css: str) -> str:
    """The fixture page: compiled sheets, fixture chrome, the consumer's
    line-height override, then every matrix cell."""
    extra = FIXTURE_CHROME + CONSUMER_LH1_CSS
    return (
        '<!doctype html><html><head><meta charset="utf-8"><style>'
        + css
        + '</style><style>'
        + "".join(extra)
        + "</style></head><body>"
        + "".join(build_cell(c) for c in matrix())
        + "</body></html>"
    )


MEASURE_JS = r"""
(() => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontOf = (cs) => cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
  const center = (r) => r.top + r.height / 2;
  const firstText = (el) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) { if (n.textContent.trim()) return n; }
    return null;
  };
  // Raw geometry of one text node. Chrome rounds canvas TextMetrics to whole
  // pixels, so the font metrics are read at 1000px (0.5/1000 em precision) and
  // scaled offline. The baseline comes from the zero-size inline-block probe
  // that follows the text (its bottom margin edge is the baseline).
  const rawOf = (node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const rr = range.getBoundingClientRect();
    const host = node.parentElement;
    const cs = getComputedStyle(host);
    const size = parseFloat(cs.fontSize);
    ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' 1000px ' + cs.fontFamily;
    const m = ctx.measureText(node.textContent.trim());
    const mH = ctx.measureText('H');
    const mX = ctx.measureText('x');
    const probe = host.querySelector('.probe-baseline');
    return {
      text: node.textContent.trim(), font: fontOf(cs), fontSize: size, lineHeight: cs.lineHeight,
      rangeTop: rr.top, rangeH: rr.height, rangeLeft: rr.left, rangeRight: rr.right,
      baseline: probe ? probe.getBoundingClientRect().bottom : null,
      metrics1000: {
        fontAsc: m.fontBoundingBoxAscent, fontDesc: m.fontBoundingBoxDescent,
        capH: mH.actualBoundingBoxAscent, xH: mX.actualBoundingBoxAscent,
        inkAsc: m.actualBoundingBoxAscent, inkDesc: m.actualBoundingBoxDescent,
      },
    };
  };
  const out = [];
  for (const cell of document.querySelectorAll('.cell[data-k]')) {
    const h1 = cell.querySelector('.hk-page-header-title');
    const text = cell.querySelector('.hk-page-header-title-text');
    const extra = cell.querySelector('.hk-page-header-title-extra');
    const box = extra.firstElementChild;
    const h1r = h1.getBoundingClientRect();
    const br = box.getBoundingClientRect();
    const er = extra.getBoundingClientRect();
    const ecs = getComputedStyle(extra);
    const chipNode = firstText(box);
    out.push({
      k: cell.dataset.k, font: cell.dataset.font, lh: cell.dataset.lh, dense: cell.dataset.dense,
      content: cell.dataset.content, titleKind: cell.dataset.title,
      title: rawOf(firstText(text)),
      // The clip rect the ellipsis container imposes: overflow: hidden clips
      // the glyph ink at the padding box, so the ink of every measured string
      // must fit inside it (that is what the trim's padding pair buys).
      titleBox: (() => { const r = text.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height }; })(),
      boxH: br.height, boxCenter: center(br), boxTop: br.top, boxLeft: br.left, boxRight: br.right,
      h1Top: h1r.top, h1H: h1r.height, extraH: er.height, extraTop: er.top - h1r.top,
      extraPosition: ecs.position, extraInsetBlockStart: ecs.insetBlockStart,
      chip: chipNode ? rawOf(chipNode) : null,
    });
  }
  return out;
})()
"""


def derive(t: dict[str, Any]) -> dict[str, float]:
    """Px geometry of one text node from its RAW readings (every value is a
    viewport y; the metrics are scaled from the 1000px canvas readings)."""
    em = float(t["fontSize"]) / 1000.0
    m = t["metrics1000"]
    font_asc = float(m["fontAsc"]) * em
    font_desc = float(m["fontDesc"]) * em
    cap = float(m["capH"]) * em
    xh = float(m["xH"]) * em
    ink_asc = float(m["inkAsc"]) * em
    ink_desc = float(m["inkDesc"]) * em
    baseline = float(t["baseline"])
    return {
        "baseline": baseline,
        "rangeTop": float(t["rangeTop"]), "rangeH": float(t["rangeH"]),
        "rangeCenter": float(t["rangeTop"]) + float(t["rangeH"]) / 2,
        "fontAsc": font_asc, "fontDesc": font_desc, "capH": cap, "xH": xh,
        "contentTop": baseline - font_asc, "contentBottom": baseline + font_desc,
        "contentCenter": baseline + (font_desc - font_asc) / 2,
        "capCenter": baseline - cap / 2,
        "xCenter": baseline - xh / 2,
        "inkTop": baseline - ink_asc, "inkBottom": baseline + ink_desc,
        "inkCenter": baseline + (ink_desc - ink_asc) / 2,
    }


def deltas(title: dict[str, Any], box_center: float, chip: dict[str, Any] | None) -> dict[str, float]:
    """Box centre minus each title band centre (negative = box ABOVE)."""
    d = {
        "dy_range": box_center - title["rangeCenter"],
        "dy_content": box_center - title["contentCenter"],
        "dy_cap": box_center - title["capCenter"],
        "dy_x": box_center - title["xCenter"],
        "dy_ink": box_center - title["inkCenter"],
    }
    if chip:
        d["chip_dy_cap"] = chip["capCenter"] - title["capCenter"]
        d["chip_dy_baseline"] = chip["baseline"] - title["baseline"]
    return d


def clip_overflow(row: dict[str, Any]) -> dict[str, float]:
    """How far the title's glyph ink escapes its clip rect, in px (0 = the
    trimmed box still has room for the ink it renders)."""
    g = derive(row["title"])
    box = row["titleBox"]
    return {"above": float(box["top"]) - g["inkTop"], "below": g["inkBottom"] - float(box["bottom"])}


def range_deviation(t: dict[str, Any]) -> dict[str, float]:
    """What the browser's own text rect implies about ascent/descent, versus
    what the font metrics say: `above` = (baseline - rangeTop) - ascent and
    `below` = (rangeTop + rangeH - baseline) - descent.

    This is REPORTED, not gated. Chrome's Range rect and canvas TextMetrics
    disagree by ~1.5px on the dense 16px cells (same font, same size class);
    the pixel cross-check on those very cells shows the glyph ink following
    the baseline probe + font metrics to 0.0-0.5px, so the Range rect is the
    outlier and neither of the gated metrics (dy_cap, dy_x, dy_ink, clip)
    touches it. A gate built on it would fail two sound cells and pass a
    broken one whenever the browser happens to agree with the bug."""
    g = derive(t)
    rng_bottom = g["rangeTop"] + g["rangeH"]
    return {
        "above": (g["baseline"] - g["rangeTop"]) - g["fontAsc"],
        "below": (rng_bottom - g["baseline"]) - g["fontDesc"],
    }


#: How far the Range-derived ascent/descent may drift before the run calls a
#: cell out by name. It is also the BASELINE gate: a baseline that is wrong
#: (the probe's own anchor slipping, say) shifts this deviation on EVERY cell,
#: while the one known browser quirk is confined to the dense cells.
RANGE_QUIRK_PX = 1.0
#: The known quirk (Chrome's text rect on the dense 16px cells) reaches 1.48px.
#: Anything past this on a dense cell is no longer the quirk.
DENSE_QUIRK_MAX_PX = 1.6


def baseline_problems(rows: list[dict[str, Any]]) -> list[str]:
    """Reject a run whose BASELINE is wrong, without rejecting the known quirk.

    The probe's numbers are derived from one anchor: the zero-size inline-block
    that marks the baseline. `range_deviation()` is an independent second
    reading of that anchor - the browser's own text rect - so a systematic
    error in the anchor shows up on every cell at once. The one legitimate
    disagreement (Chrome on the dense 16px cells, 1.48px) is confined to dense
    rows and never exceeds DENSE_QUIRK_MAX_PX. Anything else is refused.
    """
    problems: list[str] = []
    for row in rows:
        if row.get("title", {}).get("baseline") is None:
            continue  # instrument_problems() already reports the missing anchor
        dev = range_deviation(row["title"])
        worst = max(abs(dev["above"]), abs(dev["below"]))
        dense = str(row.get("dense")) == "1"
        limit = DENSE_QUIRK_MAX_PX if dense else RANGE_QUIRK_PX
        if worst > limit:
            problems.append(
                f"{row['k']}: baseline disagrees with the browser's text rect by "
                f"{worst:.2f}px (limit {limit}px{' on a dense row' if dense else ''})"
            )
    return problems


def instrument_problems(rows: list[dict[str, Any]]) -> list[str]:
    """Everything that would make the numbers unsound, by row. An empty list
    is the ONLY state in which the run may report; run_probe() turns a
    non-empty list into exit code 2, so a broken measurement can never be
    read as a clean one.

    The checks deliberately do not include the Range rect (see
    range_deviation): what they validate is the baseline probe the numbers are
    actually derived from, the metrics they are scaled with, the face that
    rendered, and the clip invariant the fix promises."""
    problems: list[str] = []
    for row in rows:
        t = row["title"]
        key = row["k"]
        if t.get("baseline") is None:
            problems.append(f"{key}: no baseline probe under the title text")
            continue
        g = derive(t)
        size = float(t["fontSize"])
        if float(t["metrics1000"]["capH"]) <= 0 or float(t["metrics1000"]["xH"]) <= 0:
            problems.append(f"{key}: font reports a zero cap or x height")
        if g["capH"] >= size:
            problems.append(f"{key}: cap height {g['capH']:.2f}px >= font size {size:.0f}px")
        ratio = (g["fontAsc"] + g["fontDesc"]) / size
        if not 0.8 <= ratio <= 1.7:
            problems.append(f"{key}: ascent+descent is {ratio:.2f}em, outside any UI font's band")
        if not row.get("resolvedFont") or row["resolvedFont"] == "none":
            problems.append(f"{key}: no platform font resolved")
    return problems + baseline_problems(rows)


def clip_problems(rows: list[dict[str, Any]]) -> list[str]:
    """Rows whose rendered glyph ink escapes the element's own clip box.

    Separate from instrument_problems() because clipping is a FINDING about
    the sheet under test, not a defect of the measuring: the pristine sheet
    clips (measured at line-height: 1 - that is one of the things this probe
    reports), while the shipped sheet must not. The run treats clipping as
    fatal unless --allow-clip says the arm under test is expected to clip,
    and even then it announces the count and names the cells."""
    out: list[str] = []
    for row in rows:
        clip = clip_overflow(row)
        worst = max(clip["above"], clip["below"])
        if worst > 0:
            out.append(f"{row['k']}: glyph ink escapes the clip box by {worst:.2f}px")
    return out


def clip_regressions(rows: list[dict[str, Any]], reference: dict[str, dict[str, Any]],
                      sheet_id: str, reference_sheet_id: str | None) -> list[str]:
    """Cells whose clip got WORSE than the reference arm (the pristine sheet).

    This is the check the accent/inventory cases need: the trim can never give
    a stacked accent (Vietnamese) the ~0.36em of room above the cap line that a
    full line box did, so a fixed rule cannot be clip-free there - what it can
    be, and must be, is never worse than the sheet it replaces.
    """
    out: list[str] = []
    # A reference that IS this sheet, or that cannot prove it is not, proves
    # nothing (see reference_refusal).
    refused = reference_refusal(sheet_id, reference_sheet_id)
    if refused:
        return refused
    # A reference that does not describe the SAME matrix cannot prove anything:
    # matching what is present and skipping the rest is how a partial reference
    # (say the pre-extension 38-cell JSON against a 94-cell run) passes
    # vacuously. The key sets must be equal.
    missing = sorted(set(row["k"] for row in rows) - set(reference))
    extra = sorted(set(reference) - set(row["k"] for row in rows))
    if missing:
        out.append(f"{len(missing)} cell(s) of this run are absent from the reference: " + ", ".join(missing[:4]))
    if extra:
        out.append(f"{len(extra)} cell(s) of the reference are absent from this run: " + ", ".join(extra[:4]))
    if missing or extra:
        return out
    for row in rows:
        ref = reference[row["k"]]
        # Negative means "this much headroom left" - clamp at zero, otherwise a
        # cell that simply has less headroom than before reads as a regression.
        now = max(0.0, row["clip"]["above"], row["clip"]["below"])
        before = max(0.0, float(ref["clip"]["above"]), float(ref["clip"]["below"]))
        if now - before > 0.05:  # sub-pixel measurement noise, not a regression
            out.append(f"{row['k']}: clips {now:.2f}px, reference {before:.2f}px (+{now - before:.2f})")
    return out


#: An arm's identity is the content of its compiled CSS, as "sha256:<hex>".
#: NOT a path: the same sheet at another path is the same sheet, and the
#: recipe's reference arm is precisely that on a trunk which already contains
#: the change (git show BASE:... > $ref/HkPageHeader.scss with BASE at the
#: trunk). A path-string id let that self-comparison pass as a gate.
SHEET_ID_PREFIX = "sha256:"
SHEET_ID_RE = re.compile(SHEET_ID_PREFIX + r"[0-9a-f]{64}")


def sheet_hash(css: str) -> str:
    """The content identity of a compiled sheet set: sha256 over its bytes."""
    return SHEET_ID_PREFIX + hashlib.sha256(css.encode("utf-8")).hexdigest()


def is_sheet_id(value: Any) -> bool:
    """A whole, well-formed content hash - not merely something that starts
    like one. The refusal below is only as good as this shape check: a
    hand-made `sha256:x` that passed it would be read as another sheet."""
    return isinstance(value, str) and SHEET_ID_RE.fullmatch(value) is not None


def reference_refusal(sheet_id: str, reference_sheet_id: str | None) -> list[str]:
    """Why a reference arm cannot prove anything, or [] when it can.

    Two ways a reference is worthless: it IS this sheet - the same compiled
    CSS, whatever path it came from, which is what a default BASE on a trunk
    that already contains the change produces - or it carries no content hash
    of the right shape (a JSON written before sheetId was a hash, a missing
    key, a hand-made `sha256:x`), so "a different sheet" cannot be established.
    Both are refused, never warned about: a gate that cannot tell a
    self-comparison from a regression is not a gate.
    """
    if not is_sheet_id(reference_sheet_id):
        return [
            f"the reference carries no content hash (sheetId {reference_sheet_id!r}); regenerate it with"
            " this probe - a path label cannot tell a self-comparison from a regression"
        ]
    if sheet_id == reference_sheet_id:
        return [f"the reference describes this same sheet ({sheet_id}); a self-comparison proves nothing"]
    return []


def write_probe_json(json_out: Path, arm: str, sheet_id: str, problems: list[str], clips: list[str],
                     regressions: list[str] | None, rows: list[dict[str, Any]]) -> None:
    """The run's record: `arm` is a human label, `sheetId` the content hash the
    reference check is keyed on. A refused run writes it too, with no rows."""
    json_out.parent.mkdir(parents=True, exist_ok=True)
    json_out.write_text(
        json.dumps(
            {"arm": arm, "sheetId": sheet_id, "instrumentProblems": problems, "clipProblems": clips,
             "clipRegressions": regressions, "rows": rows},
            indent=1), encoding="utf-8")
    print(f"json written: {json_out}")


#: How far a pixel cross-check may disagree with the derived geometry. The
#: measurement is antialias-thresholded, so sub-pixel drift is expected; a
#: systematic error (a wrong baseline, a wrong ascender) is not.
PIXEL_TOLERANCE_PX = 1.5


def pixel_problems(png_path: Path, rows: list[dict[str, Any]]) -> list[str]:
    """Cross-check the derived geometry against the ACTUAL pixels of the
    screenshot, and let it count toward the verdict.

    The canvas readings and the baseline probe could agree with each other and
    both be wrong about what the browser painted; this is the only check that
    looks at the rendered glyphs, so it is part of the gate rather than a
    footnote. Only cells whose ink is unambiguous on white are sampled.
    """
    problems: list[str] = []
    for key in (
        "icon24|notocjk|lh1.3|plain|latin",
        "icon24|liberation|lh1.3|plain|latin",
        "icon24|notocjk|lh1|plain|latin",
        "icon24|liberation|lh1.3|dense|latin",
        "icon24|notocjk|lh1.3|plain|stacked",
    ):
        row = next((r for r in rows if r["k"] == key), None)
        if row is None:
            continue
        sample = pixel_check(png_path, row)
        for field in ("textInkTopMinusInkTop", "textInkBottomMinusInkBottom", "glyphCentreMinusBoxCentre"):
            value = sample.get(field)
            if isinstance(value, (int, float)) and abs(value) > PIXEL_TOLERANCE_PX:
                problems.append(f"{key}: pixel check {field} = {value:+.2f}px (tolerance {PIXEL_TOLERANCE_PX}px)")
    return problems


def exit_code(problems: list[str], clips: list[str], allow_clip: bool,
              regressions: list[str] | None = None) -> int:
    """The run's verdict: 0 only when the instrument is sound AND nothing
    clips - unless the arm under test declared up front that it clips, or a
    reference arm proves nothing got worse.

    `regressions` overrides `clips` when present: with a reference sheet the
    question is no longer "does anything clip" (the pristine sheet does) but
    "did THIS change make any cell clip more than it used to"."""
    if problems:
        return 2
    if regressions is not None:
        return 2 if regressions else 0
    if clips and not allow_clip:
        return 2
    return 0


def nudge_px(row: dict[str, Any]) -> str:
    v = str(row.get("extraInsetBlockStart", ""))
    return v if v else "?"


def compile_sheets(header_sheet: Path | None = None) -> str:
    """Compile the canonical entry plus the three component sheets with the
    repo sass (SASS_BIN may point at any sass-capable shim). `header_sheet`
    swaps in another copy of HkPageHeader.scss - that is the before arm."""
    if not SASS_BIN.exists():
        raise RuntimeError(f"sass binary missing: {SASS_BIN} (pnpm install in packages/vue)")
    if header_sheet is not None:
        header_sheet = header_sheet.resolve()  # @use resolves a relative path against the temp entry, not the cwd
    names = [(header_sheet if (header_sheet and rel == HEADER_SHEET) else VUE_SRC / rel) for rel in SHEETS]
    uses = "".join(f'@use "{name}" as m{i};\n' for i, name in enumerate(names))
    entry = tempfile.NamedTemporaryFile("w", suffix=".scss", delete=False)
    entry.write(uses)
    entry.close()
    try:
        res = subprocess.run(
            [str(SASS_BIN), "--no-source-map", "--load-path", str(VUE_SRC), entry.name],
            capture_output=True, text=True, encoding="utf-8", timeout=180,
        )
    finally:
        Path(entry.name).unlink(missing_ok=True)
    if res.returncode != 0:
        raise RuntimeError(
            f"sass failed ({SASS_BIN}): " + res.stderr[:400].replace("\n", " | ")
            + " | hint: set SASS_BIN=/path/to/.bin/sass to any working shim"
        )
    # Decoded as UTF-8 on purpose: sheet_hash() re-encodes this text, and the
    # hash has to be the hash of the bytes sass wrote, not of whatever the
    # locale would have made of them.
    return res.stdout


def _chrome_running(port: int) -> bool:
    try:
        urllib.request.urlopen(f"http://127.0.0.1:{port}/json/version", timeout=1)
        return True
    except Exception:
        return False


def _ensure_chrome() -> None:
    if _chrome_running(CHROME_PORT):
        return
    subprocess.Popen(
        [
            "google-chrome", "--headless=new", "--no-sandbox", "--disable-gpu",
            "--hide-scrollbars", f"--remote-debugging-port={CHROME_PORT}",
            f"--user-data-dir={CHROME_PROFILE}", "--remote-allow-origins=*",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    deadline = time.time() + 20
    while time.time() < deadline and not _chrome_running(CHROME_PORT):
        time.sleep(0.2)
    if not _chrome_running(CHROME_PORT):
        raise RuntimeError(f"headless chrome did not come up on port {CHROME_PORT}")


def capture(url: str, width: int, height: int, dpr: float, png_path: Path | None = None):
    """Measure every cell + identify the platform fonts that actually
    rendered each title + optional full-page screenshot, in one CDP pass on
    a FRESH tab (pages[0] may be another probe's leftover page)."""
    import websocket

    _ensure_chrome()
    req = urllib.request.Request(f"http://127.0.0.1:{CHROME_PORT}/json/new?about:blank", method="PUT")
    target = json.load(urllib.request.urlopen(req, timeout=5))
    ws = websocket.create_connection(target["webSocketDebuggerUrl"], timeout=60, suppress_origin=True)
    seq = [0]

    def call(method: str, params: dict | None = None):
        seq[0] += 1
        ws.send(json.dumps({"id": seq[0], "method": method, "params": params or {}}))
        while True:
            msg = json.loads(ws.recv())
            if msg.get("id") == seq[0]:
                if "error" in msg:
                    raise RuntimeError(str(msg["error"]))
                return msg.get("result", {})

    try:
        call("Page.enable")
        call("Emulation.setDeviceMetricsOverride",
             {"width": width, "height": height, "deviceScaleFactor": dpr, "mobile": False})
        call("Page.navigate", {"url": url})
        time.sleep(0.9)
        call("Runtime.evaluate", {"expression": "document.fonts.ready.then(() => 1)", "awaitPromise": True})
        # returnByValue hands the array back already deserialized.
        rows = call(
            "Runtime.evaluate", {"expression": MEASURE_JS, "returnByValue": True})["result"]["value"]
        if not isinstance(rows, list) or not rows:
            raise RuntimeError("the fixture page yielded no cells - the measure JS did not run")
        # The honest face identification: CSS.getPlatformFontsForNode names
        # the families that really drew the title glyphs.
        call("DOM.enable")
        call("CSS.enable")
        doc = call("DOM.getDocument", {"depth": -1})
        nodes = call("DOM.querySelectorAll",
                     {"nodeId": doc["root"]["nodeId"], "selector": ".hk-page-header-title-text"})
        for row, node_id in zip(rows, nodes["nodeIds"]):
            res = call("CSS.getPlatformFontsForNode", {"nodeId": node_id})
            row["resolvedFont"] = ", ".join(
                f"{f['familyName']} ({f['glyphCount']} glyph{'s' if f['glyphCount'] != 1 else ''})"
                for f in res.get("fonts", [])
            ) or "none"
        if png_path is not None:
            shot = call("Page.captureScreenshot", {"format": "png", "captureBeyondViewport": True})
            png_path.parent.mkdir(parents=True, exist_ok=True)
            png_path.write_bytes(base64.b64decode(shot["data"]))
        return rows
    finally:
        ws.close()
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{CHROME_PORT}/json/close/{target['id']}", timeout=5)
        except Exception:
            pass


def pixel_check(png_path: Path, row: dict[str, Any], dpr: float = 2.0) -> dict[str, Any]:
    """Cross-check the derived geometry against PIXELS for one icon cell
    (white background, ghost button): the title ink bbox top/bottom must
    match inkTop/inkBottom, and the pencil glyph's ink centre must sit on
    the button box centre (so "box centre" IS the glyph centre)."""
    from PIL import Image  # manual lane only

    im = Image.open(png_path).convert("L")

    def ink_bbox(x0: float, y0: float, x1: float, y1: float, thresh: int = 200):
        crop = im.crop((int(x0 * dpr), int(y0 * dpr), int(x1 * dpr), int(y1 * dpr)))
        px = crop.load()
        w, h = crop.size
        xs: list[int] = []
        ys: list[int] = []
        for yy in range(h):
            for xx in range(w):
                if px[xx, yy] < thresh:
                    xs.append(xx)
                    ys.append(yy)
        if not xs:
            return None
        return (x0 + min(xs) / dpr, y0 + min(ys) / dpr,
                x0 + (max(xs) + 1) / dpr, y0 + (max(ys) + 1) / dpr)

    g = derive(row["title"])
    text_box = ink_bbox(float(row["title"]["rangeLeft"]) - 2, g["inkTop"] - 6,
                        float(row["title"]["rangeRight"]) + 2, g["inkBottom"] + 6)
    btn_box = ink_bbox(float(row["boxLeft"]), float(row["boxTop"]),
                       float(row["boxRight"]), float(row["boxTop"]) + float(row["boxH"]))
    out: dict[str, Any] = {"cell": row["k"]}
    if text_box:
        out["textInkTopMinusInkTop"] = text_box[1] - g["inkTop"]
        out["textInkBottomMinusInkBottom"] = text_box[3] - g["inkBottom"]
    else:
        out["textInk"] = "no ink found"
    if btn_box:
        glyph_center = (btn_box[1] + btn_box[3]) / 2
        out["glyphCentreMinusBoxCentre"] = glyph_center - float(row["boxCenter"])
    else:
        out["glyphInk"] = "no ink found"
    return out


def _free_port() -> int:
    import socket

    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def _serve(directory: Path) -> ThreadingHTTPServer:
    handler = partial(SimpleHTTPRequestHandler, directory=str(directory))
    srv = ThreadingHTTPServer(("127.0.0.1", _free_port()), handler)  # type: ignore[arg-type]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def run_probe(header_sheet: Path | None, json_out: Path | None, png_out: Path | None,
              allow_clip: bool = False, reference: Path | None = None) -> int:
    css = compile_sheets(header_sheet)
    sheet_id = sheet_hash(css)
    arm = f"sheet={header_sheet}" if header_sheet is not None else f"sheet=repo ({HEADER_SHEET})"
    reference_doc: dict[str, Any] | None = None
    if reference is not None:
        reference_doc = json.loads(reference.read_text(encoding="utf-8"))
        refusal = reference_refusal(sheet_id, reference_doc.get("sheetId"))
        if refusal:
            # Refused BEFORE anything is measured: a reference that is this very
            # sheet (or cannot prove it is not) cannot show a regression, and
            # rendering the matrix to reach that conclusion would only invite
            # reading the table as a result.
            print(f"page-header titleExtra probe - {arm} - sheetId {sheet_id}")
            print(f"REFERENCE REFUSED - {reference} - {refusal[0]}")
            if json_out is not None:
                write_probe_json(json_out, arm, sheet_id, [], [], refusal, [])
            return 2
    page = build_page(css)
    tmp = Path(tempfile.mkdtemp(prefix="hk-title-extra-probe-"))
    try:
        (tmp / "index.html").write_text(page, encoding="utf-8")
        srv = _serve(tmp)
        try:
            rows = capture(f"http://127.0.0.1:{srv.server_address[1]}/index.html", 1280, 2600, 2.0, png_out)
        finally:
            srv.shutdown()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print(f"page-header titleExtra probe - {arm} - sign: negative = box ABOVE the title band")
    print(f"sheetId {sheet_id} - sha256 of the compiled CSS; --reference-json must carry a different one")
    print(f"{'cell':44} {'resolved font':28} {'box':>5} {'nudge':>8} {'dy_range':>9} {'dy_content':>10} {'dy_cap':>7}"
          f" {'dy_x':>7} {'dy_ink':>7} {'chip_cap':>8} {'chip_base':>9} {'h1h':>6}")
    quirks: list[str] = []
    for row in rows:
        title = derive(row["title"])
        chip = derive(row["chip"]) if row.get("chip") else None
        row["geometry"] = {"title": title, "chip": chip}
        row["rangeDeviation"] = range_deviation(row["title"])
        row["clip"] = clip_overflow(row)
        quirk = max(abs(row["rangeDeviation"]["above"]), abs(row["rangeDeviation"]["below"]))
        row["rangeQuirkPx"] = quirk
        if quirk > RANGE_QUIRK_PX:
            quirks.append(
                f"{row['k']} (ascent {row['rangeDeviation']['above']:+.2f}px,"
                f" descent {row['rangeDeviation']['below']:+.2f}px)"
            )
        d = deltas(title, float(row["boxCenter"]), chip)
        row["deltas"] = d
        chip_cap = f"{d['chip_dy_cap']:+.2f}" if chip else "-"
        chip_base = f"{d['chip_dy_baseline']:+.2f}" if chip else "-"
        print(
            f"{row['k']:44} {row['resolvedFont'].split(' (')[0][:28]:28} {float(row['boxH']):5.1f} {nudge_px(row):>8}"
            f" {d['dy_range']:+9.2f} {d['dy_content']:+10.2f} {d['dy_cap']:+7.2f} {d['dy_x']:+7.2f} {d['dy_ink']:+7.2f}"
            f" {chip_cap:>8} {chip_base:>9} {float(row['h1H']):6.1f}"
        )
    problems = instrument_problems(rows)
    clips = clip_problems(rows)
    reference_rows: dict[str, dict[str, Any]] | None = None
    regressions: list[str] | None = None
    if reference_doc is not None:
        reference_rows = {row["k"]: row for row in reference_doc.get("rows", [])}
        regressions = clip_regressions(rows, reference_rows, sheet_id, reference_doc.get("sheetId"))
    if quirks:
        # Informational: Chrome's own text rect disagrees with the font box on
        # these cells while the glyph pixels follow the font box (adjudicated
        # by the pixel cross-check below). dy_range carries the deviation; no
        # gated metric does.
        print(
            f"range-rect quirk (informational, dy_range only): {len(quirks)} cell(s) where Chrome's"
            f" text rect implies a different ascent/descent than canvas TextMetrics: " + "; ".join(quirks)
        )
    if problems:
        print(f"INSTRUMENT FAILED - {len(problems)} problem(s); these numbers must not be used:")
        for problem in problems:
            print(f"  - {problem}")
    else:
        print("instrument check: baseline probe, font metrics and resolved face all sound")
    if regressions is not None:
        if regressions:
            print(f"clip REGRESSION against {reference} - {len(regressions)} cell(s) clip more than before:")
            for entry in regressions:
                print(f"  - {entry}")
        elif clips:
            print(
                f"clip check: no cell clips more than the reference arm ({reference.name}); "
                f"{len(clips)} cell(s) still clip (the inventory cases a line-height-trim cannot protect)"
            )
        else:
            print(f"clip check: no cell clips more than the reference arm ({reference.name}), and nothing is clipped")
    elif clips:
        verdict = "announced (--allow-clip)" if allow_clip else "FAILING"
        print(f"clip check {verdict} - glyph ink escapes the overflow:hidden box in {len(clips)} cell(s):")
        for clip in clips:
            print(f"  - {clip}")
    else:
        print("clip check: every measured title's glyph ink fits inside its overflow:hidden box")
    icon = [r for r in rows if r["content"] == "icon24"]
    worst = max(icon, key=lambda r: abs(r["deltas"]["dy_cap"]))
    caps = [r["deltas"]["dy_cap"] for r in icon]
    print(
        f"icon button: worst |dy_cap| = {abs(worst['deltas']['dy_cap']):.2f}px at {worst['k']} ({worst['resolvedFont']});"
        f" dy_cap range [{min(caps):+.2f}, {max(caps):+.2f}]"
    )
    if png_out is not None:
        # The dense cells are included on purpose: Chrome reports a text rect
        # there that disagrees with the font box, and the pixel cross-check is
        # what adjudicates which of the two the glyphs actually follow.
        for key in (
            "icon24|notocjk|lh1.3|plain|latin",
            "icon24|liberation|lh1.3|plain|latin",
            "icon24|notocjk|lh1|plain|latin",
            "icon24|liberation|lh1.3|dense|latin",
            "icon24|notocjk|lh1.3|dense|latin",
        ):
            pick = next((r for r in rows if r["k"] == key), None)
            if pick is not None:
                print("pixel cross-check (" + key + "): " + json.dumps(pixel_check(png_out, pick)))
    if png_out is not None:
        pixel = pixel_problems(png_out, rows)
        if pixel:
            print(f"PIXEL CHECK FAILED - {len(pixel)} disagreement(s) between the metrics and the image:")
            for entry in pixel:
                print(f"  - {entry}")
        else:
            print("pixel check: the rendered glyphs agree with the derived geometry within tolerance")
        problems = problems + pixel
    if json_out is not None:
        write_probe_json(json_out, arm, sheet_id, problems, clips, regressions, rows)
    return exit_code(problems, clips, allow_clip, regressions)


# --------------------------------------------------------------------------
# offline selftest
# --------------------------------------------------------------------------

def _tsx_classes(path: Path) -> list[str]:
    """Every static hk-page-header class the component source renders."""
    src = path.read_text(encoding="utf-8")
    return sorted(set(re.findall(r'"(hk-page-header[a-z-]*)"', src)))


MEASURED_PATH_CLASSES = (
    "hk-page-header", "hk-page-header-dense", "hk-page-header-main", "hk-page-header-title",
    "hk-page-header-title-text", "hk-page-header-title-extra",
)


def _raw(baseline: float, size: float, asc: int, desc: int, cap: int, xh: int, ink_asc: int, ink_desc: int,
         range_top: float, range_h: float) -> dict[str, Any]:
    return {
        "baseline": baseline, "fontSize": size, "rangeTop": range_top, "rangeH": range_h,
        "metrics1000": {"fontAsc": asc, "fontDesc": desc, "capH": cap, "xH": xh, "inkAsc": ink_asc, "inkDesc": ink_desc},
    }


def selftest() -> int:
    checks = 0
    failures: list[str] = []

    def ok(cond: bool, what: str) -> None:
        nonlocal checks
        checks += 1
        if not cond:
            failures.append(what)

    # MUT:anatomy - the fixture must render the markup the components emit.
    header_tsx = VUE_SRC / "components" / "HkPageHeader.tsx"
    page = build_page("/*css*/")
    rendered = _tsx_classes(header_tsx)
    for cls in MEASURED_PATH_CLASSES:
        ok(cls in rendered, f"component still renders the measured class {cls}")
        ok(cls in page, f"fixture carries the component class {cls}")
    icon_cell = build_cell(dict(title="latin", font="notocjk", lh="1.3", dense=False, content="icon24"))
    ok('class="hk-icon-button hk-icon-button-24 hk-icon-button-ghost"' in icon_cell,
       "icon cell mirrors HkIconButton size=24 ghost")
    ok('<span class="hk-icon-button-icon">' in icon_cell and "</button>" in icon_cell,
       "icon cell mirrors the icon wrapper")
    ok(re.search(r'class="hk-page-header-title-text">[^<]+<span class="probe-baseline"></span></span>'
                 r'<span class="hk-page-header-title-extra">', icon_cell) is not None,
       "title text (+ baseline probe) precedes titleExtra inside the h1, adjacent")
    ok('class="hk-page-header hk-page-header-dense consumer-lh1"' in build_cell(
        dict(title="latin", font="default", lh="1", dense=True, content="text")),
       "dense + consumer variants ride the root")
    for cls in _tsx_classes(VUE_SRC / "components" / "HkBadge.tsx"):
        ok(cls in page, f"fixture carries the badge class {cls}")
    text_bearing = (len(CONTENTS) - 1) * len(FONT_STACKS) * 2
    ok(page.count('class="probe-baseline"') == len(matrix()) + text_bearing,
       "one baseline probe per title + one per text-bearing chip (icon cells carry none)")
    ok(len(matrix()) == len(CONTENTS) * len(FONT_STACKS) * 2 + len(FONT_STACKS) + 2
       + 7 * len(FONT_STACKS) * 2,
       "matrix size (4 contents + dense + cjk + the seven extra script titles)")
    ok(len({cell_key(c) for c in matrix()}) == len(matrix()), "cell keys are unique")
    ok(all(build_cell(c) in page for c in matrix()), "every matrix cell is on the page")

    # MUT:derive - the scaled metrics: 1000px readings x (size/1000), and the
    # band centres hang off the probed baseline.
    raw = _raw(baseline=123.0, size=18, asc=1160, desc=320, cap=733, xh=522, ink_asc=760, ink_desc=240,
               range_top=102.0, range_h=27.0)
    g = derive(raw)
    ok(abs(g["fontAsc"] - 20.88) < 1e-9 and abs(g["fontDesc"] - 5.76) < 1e-9, "ascent/descent scale with the em")
    ok(abs(g["capCenter"] - (123.0 - 733 * 0.018 / 2)) < 1e-9, "cap centre = baseline - cap/2")
    ok(abs(g["contentCenter"] - (123.0 + (5.76 - 20.88) / 2)) < 1e-9, "content centre = baseline + (d - a)/2")
    ok(abs(g["inkCenter"] - (123.0 + (240 - 760) * 0.018 / 2)) < 1e-9, "ink centre")
    ok(abs(g["rangeCenter"] - 115.5) < 1e-9, "range centre from the rect")

    # MUT:delta - the sign convention: box ABOVE the band is negative.
    title = {"rangeCenter": 12.0, "contentCenter": 12.0, "capCenter": 13.25, "xCenter": 14.6, "inkCenter": 13.5,
             "baseline": 19.85}
    d = deltas(title, 12.0, {"capCenter": 12.4, "baseline": 17.3})
    ok(abs(d["dy_range"]) < 1e-9 and abs(d["dy_cap"] + 1.25) < 1e-9,
       "dy_range ~0 / dy_cap -1.25 for the reported geometry")
    ok(abs(d["dy_x"] + 2.6) < 1e-9 and abs(d["dy_ink"] + 1.5) < 1e-9, "dy_x / dy_ink")
    ok(abs(d["chip_dy_cap"] + 0.85) < 1e-9 and abs(d["chip_dy_baseline"] + 2.55) < 1e-9, "chip deltas")
    ok("chip_dy_cap" not in deltas(title, 12.0, None), "no chip text, no chip delta")

    # MUT:instrument - the Range rect is REPORTED, and the gated checks are the
    # ones the numbers actually rest on: every clause below is a case
    # instrument_problems() has to refuse, and exit_code() has to turn into a
    # non-zero verdict. (The slot-nudge and @supports pins are in the vitest
    # sheet test, not here - this file never reads the stylesheet's guards.)
    # ascent 20.88 / descent 5.76 at 18px -> a matching rect runs 102.12 .. 128.64.
    exact = _raw(123.0, 18, 1160, 320, 733, 522, 760, 240, range_top=123.0 - 20.88, range_h=26.64)
    dev = range_deviation(exact)
    ok(abs(dev["above"]) < 1e-9 and abs(dev["below"]) < 1e-9,
       "a Range rect that matches the font box shows zero deviation")
    off = range_deviation(_raw(123.0, 18, 1160, 320, 733, 522, 760, 240, range_top=95.0, range_h=26.64))
    ok(abs(off["above"] - 7.12) < 1e-9, "a Range rect 7px high is reported as +7.12px of ascent deviation")
    ok(RANGE_QUIRK_PX == 1.0 and abs(off["above"]) > RANGE_QUIRK_PX, "the quirk threshold names such a cell")

    # The clip box a sound row needs: it must contain the ink, i.e. 109.32 .. 127.32 here.
    sound_boxes = {"top": 105.0, "bottom": 130.0, "h": 25.0}
    sound = [{"k": "c1", "title": dict(raw, baseline=123.0), "resolvedFont": "Liberation Sans (3 glyphs)",
              "titleBox": sound_boxes}]
    ok(instrument_problems(sound) == [], "a sound row raises nothing")
    ok(exit_code([], [], False) == 0, "sound + no clipping -> exit 0")
    def _bad(**patch):
        row = {"k": "c1", "title": dict(raw, baseline=123.0), "resolvedFont": "Liberation Sans (3 glyphs)",
               "titleBox": sound_boxes}
        row.update(patch)
        return row
    cases = {
        "missing baseline probe": _bad(title=dict(raw, baseline=None)),
        "zero cap height": _bad(title=dict(raw, metrics1000=dict(raw["metrics1000"], capH=0))),
        "cap taller than the font": _bad(title=dict(raw, metrics1000=dict(raw["metrics1000"], capH=1000))),
        "impossible ascent+descent": _bad(title=dict(raw, metrics1000=dict(raw["metrics1000"], fontAsc=2000))),
        "no resolved face": _bad(resolvedFont="none"),
    }
    for label, row in cases.items():
        ok(instrument_problems([row]) != [], f"{label} is refused")
    ok(exit_code(instrument_problems(list(cases.values())), [], False) == 2,
       "any instrument problem -> exit 2, never 0")

    # Clipping is a finding, not a measuring defect: fatal on a sheet that
    # promises not to clip, announced-but-allowed on the pristine arm.
    clipping = [_bad(titleBox={"top": 999.0, "bottom": 1000.0, "h": 1.0})]
    ok(clip_problems(sound) == [], "the sound row does not clip")
    ok(clip_problems(clipping) and "c1" in clip_problems(clipping)[0],
       "a row whose ink escapes is named in the clip list")
    ok(instrument_problems(clipping) == [], "clipping alone is not an instrument problem")
    ok(exit_code([], clip_problems(clipping), False) == 2, "clipping fails the run by default")
    ok(exit_code([], clip_problems(clipping), True) == 0, "--allow-clip announces it and passes")

    # MUT:clip-regression - with a reference arm the question becomes "did any
    # cell get worse", which is the only clip promise the trim can keep for the
    # accent inventory.
    # `before_id` / `after_id` are two DIFFERENT content hashes: the only state
    # in which the row comparison means anything (see MUT:sheet-id below).
    before_id, after_id = sheet_hash(".pristine{}"), sheet_hash(".trimmed{}")
    clipped = {"k": "c1", "clip": {"above": 0.06, "below": -1.0}}
    reference = {"c1": {"clip": {"above": 0.28, "below": -1.0}}}
    ok(clip_regressions([clipped], reference, after_id, before_id) == [],
       "clipping less than the reference is not a regression")
    worse = {"c1": {"clip": {"above": 0.42, "below": -1.0}}}
    flagged = clip_regressions([{"k": "c1", "clip": {"above": 0.42, "below": -1.0}}], reference,
                               after_id, before_id)
    ok(len(flagged) == 1 and "c1" in flagged[0], "clipping more than the reference is reported by key")
    ok(exit_code([], ["c1 clips"], False, []) == 0,
       "a reference arm with no regression passes even though cells still clip")
    ok(exit_code([], ["c1 clips"], False, flagged) == 2, "a regression still fails")
    ok(clip_regressions([{"k": "c1", "clip": {"above": 0, "below": -1}}], worse, after_id, before_id) == [],
       "a cell that stopped clipping has no regression")
    # A reference that does not describe the same matrix proves nothing: a
    # partial reference (the old 38-cell JSON against a 94-cell run) used to
    # pass vacuously.
    ok(clip_regressions([{"k": "c1", "clip": {"above": 0.4, "below": -1}}],
                        {"c1": {"clip": {"above": 0.0, "below": -1}}},
                        after_id, before_id) == ["c1: clips 0.40px, reference 0.00px (+0.40)"],
       "with two different hashes the rows are what is compared")
    partial = clip_regressions([{"k": "c1", "clip": {"above": 0.4, "below": -1}},
                                {"k": "c2", "clip": {"above": 0.4, "below": -1}}],
                               {"c1": {"clip": {"above": 0.0, "below": -1}}}, after_id, before_id)
    ok(partial and "absent from the reference" in partial[0],
       "a reference missing cells is refused, not skipped")
    ok(clip_regressions([{"k": "c1", "clip": {"above": 0.0, "below": -1}}],
                        {"c1": {"clip": {"above": 0.0, "below": -1}},
                         "c2": {"clip": {"above": 0.0, "below": -1}}}, after_id, before_id) != [],
       "a reference with cells this run does not have is refused too")
    ok(exit_code([], [], False, partial) == 2, "a mismatched reference fails the run")

    # MUT:sheet-id - an arm is identified by the CONTENT of its compiled CSS,
    # never by its path. `git show BASE:... > $ref/HkPageHeader.scss` on a trunk
    # that already contains the change hands the recipe the very sheet under
    # test at another path; with a path string as the id, that self-comparison
    # passed as "no cell clips more than the reference" - the reference WAS the
    # sheet. Every clause below is a shape of that pass, and each must be a
    # refusal that exit_code() turns into 2 - except the one shape that may be
    # compared: a reference carrying ANOTHER hash.
    ok(SHEET_ID_RE.fullmatch(sheet_hash("a{x}")) is not None, "sheetId is sha256:<64 hex>")
    ok(sheet_hash("a{x}") == sheet_hash("a{x}"), "the same CSS has the same sheetId")
    ok(sheet_hash("a{x}") != sheet_hash("a{y}"), "different CSS has a different sheetId")
    same = reference_refusal(sheet_hash("a{x}"), sheet_hash("a{x}"))
    ok(len(same) == 1 and "same sheet" in same[0], "a reference with this arm's hash is refused as a self-comparison")
    ok(reference_refusal(after_id, before_id) == [], "a reference with another hash is usable")
    ok(reference_refusal(after_id, None) != [], "a reference without a sheetId is refused")
    legacy = reference_refusal(after_id, "sheet=repo (components/HkPageHeader.scss)")
    ok(legacy and "no content hash" in legacy[0],
       "a path-label sheetId (a JSON from before the hash) is refused - it cannot prove a different sheet")
    # Guarded on both sides: with the no-hash branch mutated away, this must
    # print as a NAMED failure, not crash the selftest before its summary.
    ok(bool(legacy) and bool(same) and legacy[0] != same[0], "the two refusals name different causes")
    for fake in ("sha256:x", SHEET_ID_PREFIX + "0" * 63, SHEET_ID_PREFIX + "A" * 64, " " + SHEET_ID_PREFIX + "0" * 64):
        refused = reference_refusal(after_id, fake)
        ok(bool(refused) and "no content hash" in refused[0],
           f"a hand-made sheetId {fake!r} is refused - the hash shape is checked whole, not by prefix")
    # The shape of the live issue: this run's own rows as its reference. Row
    # by row nothing clips more than itself, so without the hash that is a
    # vacuous exit 0; with it, exit 2.
    own_rows = [{"k": "c1", "clip": {"above": 0.0, "below": -1}}]
    own_reference = {row["k"]: row for row in own_rows}
    own = clip_regressions(own_rows, own_reference, before_id, before_id)
    ok(own and "same sheet" in own[0] and exit_code([], [], False, own) == 2,
       "a sheet compared with its own rows exits 2, not the vacuous 0")
    ok(exit_code([], [], False, clip_regressions(own_rows, own_reference, before_id, after_id)) == 0,
       "the same rows under another sheet's hash are an ordinary (passing) comparison")

    # MUT:baseline - a baseline that is wrong must be refused. A drift shifts
    # the deviation on EVERY cell; the known dense quirk stays under its cap.
    drifted = [{"k": f"c{i}", "dense": "0", "title": dict(raw, baseline=123.0 + 5.0)} for i in range(4)]
    ok(baseline_problems(drifted) != [], "a 5px baseline drift is refused on every row")
    quirk = [{"k": "d1", "dense": "1", "title": dict(raw, baseline=123.0)}]
    quirk_row = dict(quirk[0], title=_raw(123.0, 18, 1160, 320, 733, 522, 760, 240,
                                          range_top=123.0 - 20.88 - 1.48, range_h=26.64))
    quirk_row = dict(quirk_row, resolvedFont="Liberation Sans (4 glyphs)",
                     titleBox={"top": 105.0, "bottom": 130.0, "h": 25.0})
    ok(baseline_problems([quirk_row]) == [], "the known 1.48px dense quirk is tolerated")
    too_much = dict(quirk_row, title=_raw(123.0, 18, 1160, 320, 733, 522, 760, 240,
                                          range_top=123.0 - 20.88 - 2.0, range_h=26.64))
    ok(baseline_problems([too_much]) != [], "a dense row past 1.6px is refused")
    ok(instrument_problems([quirk_row]) == [], "the quirk alone is not an instrument problem")

    # MUT:trim - the fix must still be the guarded line-box trim, and the
    # compensation must still satisfy the centring invariant. Anything else
    # (a missing trim, an unguarded trim, or a broken compensation) reddens
    # here; the slot-nudge and @supports-containment pins live in the vitest
    # sheet test, which is where the compiled CSS is read.
    sheet = (VUE_SRC / "components" / "HkPageHeader.scss").read_text(encoding="utf-8")
    ok(FIX_BLOCK_BEGIN in sheet, f"the fix lives under {FIX_BLOCK_BEGIN}")
    ok(TRIM_ENTRY in sheet, "the sheet declares the trim")
    ok(re.search(r"\.hk-page-header-title-text\s*\{[^}]*overflow:\s*hidden", sheet, re.S) is not None,
       "the title text keeps its ellipsis container (overflow: hidden)")
    def em_decl(text: str, name: str) -> float | None:
        """A block-start/end declaration in em, or a unitless 0 (legal CSS)."""
        found = re.search(rf"\b{name}:\s*(-?[\d.]+)(em)?", text)
        if not found:
            return None
        value = float(found.group(1))
        if found.group(2) is None and value != 0:
            raise ValueError(f"{name} must be declared in em, got a unitless {value}")
        return value

    comp: dict[str, float] = {}
    for name in COMP_EM:
        value = em_decl(sheet, name)
        if value is not None:
            comp[name] = value
    ok(all(abs(comp[name] - COMP_EM[name]) < 1e-9 for name in comp if name in COMP_EM),
       f"the sheet's values match the documented COMP_EM {COMP_EM}")
    ok(set(comp) == set(COMP_EM), f"the compensation pair is declared in em: {sorted(comp)}")
    if set(comp) == set(COMP_EM):
        ok(abs(comp["margin-block-start"] + comp["padding-block-start"] - comp["padding-block-end"]) < 1e-9,
           "mt + pt == pb + mb keeps the trimmed cap band on the row centre")
        # Measured needs (probe matrix, 18px): descenders reach 0.235em below
        # the baseline; CJK ink 0.11em and precomposed accents 0.203em above the
        # cap line; stacked accents 0.359em. The pair is ASYMMETRIC because the
        # top need is larger, and the floors are the measured break-evens: a
        # sheet that shrinks either side back towards 0.15/0.2 fails here.
        ok(comp["padding-block-end"] >= 0.235, "bottom clip room covers a UI-font descender (0.235em)")
        ok(comp["padding-block-start"] >= 0.36,
           "top clip room covers a stacked accent without clipping (0.359em measured)")
        ok(comp["padding-block-start"] >= comp["padding-block-end"],
           "top room is the larger side (stacked accents are the tall case)")
        row_em = comp["padding-block-start"] + comp["padding-block-end"] + comp["margin-block-start"] + 0.75
        ok(row_em <= 24 / 18, f"compensated margin box {row_em:.2f}em stays under the 24px/18px icon box")

    # MUT:consumer - the line-height override mirrors the reporting consumer.
    consumer_css = "".join(CONSUMER_LH1_CSS)
    ok(".hk-page-header-title { line-height: 1; }" in consumer_css
       and ".hk-page-header-title-text { line-height: 1; }" in consumer_css,
       "consumer override shape")

    print(f"page-header-title-extra selftest: {'OK' if not failures else 'FAIL'} ({checks} checks)")
    for f in failures:
        print("  - " + f)
    return 1 if failures else 0


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    # One mode per invocation. --sheet-id next to --probe used to print the
    # hash and exit 0, the measurement silently dropped; argparse now refuses
    # the pair (exit 2, usage on stderr).
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--selftest", action="store_true", help="offline, stdlib only")
    mode.add_argument("--probe", action="store_true", help="headless Chrome matrix")
    mode.add_argument("--sheet-id", action="store_true",
                      help="compile the sheets and print their content hash (sheetId) instead of measuring")
    ap.add_argument("--sheet", metavar="PATH", type=Path, help="measure another HkPageHeader.scss copy (before arm)")
    ap.add_argument("--json", metavar="PATH", type=Path, help="write the rows as JSON")
    ap.add_argument(
        "--reference-json",
        metavar="PATH",
        type=Path,
        help="a previous --json run to compare clip amounts against; only cells that got worse fail - "
             "refused (exit 2) when its sheetId is this run's hash or is missing",
    )
    ap.add_argument("--png", metavar="PATH", type=Path, help="full-page screenshot + pixel cross-check")
    ap.add_argument(
        "--allow-clip",
        action="store_true",
        help="the arm under test is expected to clip glyph ink (the pristine sheet does at line-height: 1); still announced",
    )
    args = ap.parse_args(argv)
    try:
        if args.selftest:
            return selftest()
        if args.sheet_id:
            print(sheet_hash(compile_sheets(args.sheet)))
            return 0
        if args.probe:
            return run_probe(args.sheet, args.json, args.png, args.allow_clip, args.reference_json)
    except (RuntimeError, ImportError, OSError) as exc:
        print(f"{type(exc).__name__}: {exc}", file=sys.stderr)
        return 2
    ap.print_help()
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
