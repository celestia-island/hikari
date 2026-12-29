#!/usr/bin/env python3
"""The live-example gates of the component pages (SPEC §1 / §4.3).

    python3 scripts/docs_fences.py check-tsx   [--files PAGE.md ...] [--all]
    python3 scripts/docs_fences.py check-rust  [--files PAGE.md ...] [--all] [--offline] [--keep]
    python3 scripts/docs_fences.py check-parity[--files PAGE.md ...] [--all]
    python3 scripts/docs_fences.py check-prose [--files PAGE.md ...] [--all] [--selftest]
    python3 scripts/docs_fences.py check-prose-parity [--files PAGE.md ...] [--all] [--tighten] [--allow-widen] [--selftest]
    python3 scripts/docs_fences.py list        [--files PAGE.md ...] [--all]

What is checked
---------------
Fences are read exactly as the lagrange engine reads them (`docs_common`: a
line-for-line port of its block scanner, pinned against that parser's frozen
output), so the bytes checked here are the bytes the site compiles.

* `check-tsx` — every `hikari tsx` example must `export default` a Vue
  component. A module lacking it fails at once; the rest are written verbatim
  to a throwaway package and type-checked with the web package's own
  `vue-tsc` (strict, its tsconfig, its install: `@celestia-island/hikari` and
  subpaths resolve to `packages/vue/src`, `vue` to the very copy the library
  compiles against). Each module's default export is held to the docs shell's
  registry contract (`{ default: Component }`), the way the real build holds
  it — the compiler is the authority, not a regex.
* `check-rust` — every `hikari rust` example is wrapped the way the engine
  wraps it (`let vnode: VNode = { <body> }; vnode.render_to_html()`), built
  in one throwaway workspace whose dependencies are this repository's
  `packages/components` (a path dependency) and the `tairitsu-*` version
  requirements its `Cargo.toml` declares, then executed for its HTML. A
  failed example is isolated by rebuilding its binary alone, so one broken
  fence does not take the others down. Same wrapper, same class names as the
  site.
* `check-parity` — every language variant of a page carries the SAME sequence
  of live fences as the default language's page, byte for byte (the engine
  reuses one compiled example for all nine translations). PROSE IS NOT IN THE
  CONTRACT: when a slice adds a live fence to the default page it must land
  on all nine language pages at once, and the honest way to do that before
  the translations exist is the default language's PROSE alongside the fence
  on the pages that are still English anyway — not a translated fence (which
  would put one language's text inside a byte-compared block), and not a
  translated page with the fence missing (which fails parity). Precedent:
  the `HkAuthHandoff` `screen` section, PR #1754.
* `check-prose` — the prose between fences is TEXT: no line longer than
  `PROSE_MAX_LINE` characters (a locale edit once glued a sentence into an
  18 KB single line and every other gate stayed green); no run of 40
  characters repeating `PROSE_MAX_REPEAT` times or more inside one line (the
  signature of a spliced-together rewrite, scanned at every offset on lines of
  at least 320 characters, because a repeated sentence has a period of its own
  length); and no control character
  (C0 except tab, DEL, C1, U+2028/2029, a BOM anywhere but the line start;
  NBSP, soft hyphen and the zero-width joiners are typography, not control).
  Table rows, headings,
  block quotes and fence MARKERS are exempt from the length rule only; the
  lines inside a fence are read like any other line.
* `check-prose-parity` — the prose around the fences agrees across the nine
  languages: the same heading levels in the same order, the same block count
  and block-kind sequence in every section (with the same list-item and
  table-row counts), and every prose paragraph is non-empty and closes with
  its language's sentence punctuation. A missing paragraph, a duplicated
  paragraph, a paragraph replaced by an HTML comment, a deleted list item or
  table row, a truncated sentence or a section that lost its heading in one
  language fails, even though `check-parity` (which compares fences byte for
  byte) and `check-prose` (which reads each language in isolation) both stay
  green. Its baseline entries name sections by the REFERENCE language's
  heading slug (`blocks[<key>]`, `punct[<key>.<block>]`, `preamble` for the
  preamble), so inserting a section in every language does not shift the
  keys of every following entry. See "Prose parity" below for the exact
  block and punctuation rules.

Scope
-----
By default the gates read the component pages (`docs/<locale>/components/
*.md`). `--files` narrows them to the given pages — a content wave checks its
own files. `--all` reads every markdown file under `docs/`, the legacy
aggregate pages included.

`check-prose-parity` is the exception to the component-page default: it has no
single-language reading to compare, so its default scope is every paired page
of the multilingual docs tree — every `docs/<locale>/<path>` that exists in
two or more languages (components plus design/, guides/, system/, README.md
and SUMMARY.md). `--all` names that same full scope explicitly; `--files`
narrows it to the relative paths of the given files and expands each given
copy to all of its language siblings (a page in one language has nothing to
compare against). Paths that exist in only one language are skipped and
reported as skipped in the run's scope line. Language directories are the
non-hidden subdirectories of `docs/` (today exactly the nine entries of
`docs/lagrange.toml`'s `order`); the `lagrange.toml` default only picks the
reference language when that copy exists.

Prose parity
------------
The document body is read after its frontmatter with the engine's own fence
scanner (`docs_common.scan_fences`), so a `#` inside a fenced block is never a
heading and a blank line inside a fence never splits a block.

* **Sections** — every ATX heading (`#`-`######` with at most three leading
  spaces, followed by space, tab or end of line) outside fences starts a new
  section; everything before the first heading is section 0 (the preamble).
  The heading's translated text is not compared; its *level* is, and the
  ordered list of levels must be identical in every language. An entry names
  a section by a key derived from the REFERENCE language's heading text (a
  slug — see "Baseline" below), never by its ordinal position.
* **Blocks** — inside a section a blank line ends the current block (fence
  lines never count as blank). A line that starts a list item (`-`, `*`, `+`
  or `1.`/`1)` plus a space), a table row (`|`), a blockquote (`>`), an HTML
  tag/comment (`<`, except a Markdown autolink like `<https://…>` or
  `<user@example.com>`, which is inline link text and keeps the paragraph
  together) or a thematic break (`---`, `***` or `___`, three or more
  with no intervening spaces; the block scanner's spaced `- - -` is not
  recognized here) starts a new block of that kind when it is not already
  continuing one; consecutive list lines, table rows and blockquote lines
  stay in one block; a fence is one block from its opening to its closing
  line. A block is classified `para`, `list`, `table`,
  `quote`, `fence`, `html` or `hr` by its first line. Every block is counted:
  against the reference language (the `default` language of
  `docs/lagrange.toml` when the page has that copy, otherwise the
  alphabetically first `docs/<locale>/` directory present) each language must
  have the same block count (`blocks[<key>]:got=…,want=…`), the same block-kind
  sequence (`kinds[<key>]:got=…,want=…`, comma-separated, `none` for an empty
  section), the same total count of list items across the section's `list`
  blocks (`list-items[<key>]`: lines starting a list marker after leading
  whitespace), and the same total count of table rows across the section's
  `table` blocks (`table-rows[<key>]`: lines whose stripped form starts with `|`
  and is not the `|---|` delimiter row). Only the counts of list items and
  table rows are compared — their text is not. When the heading lists differ,
  the per-section counts cannot be aligned, so only the heading entries and
  the page's total block count are compared.
* **Paragraph length ratio** — where the heading lists AND the section's
  block sequence align, every aligned `para`/`quote` pair must carry a
  comparable amount of content: the translation's visible letters/digits
  (markup stripped, per `_prose_alnum_count`) over the reference copy's must
  stay inside `LEN_RATIO_MIN`..`LEN_RATIO_MAX` (0.24..4.0, entry
  `len-ratio[<key>.<j>]:got=<ratio>,want=0.24..4.00` — 1.00 is the ideal, the band
  is what passes). This catches a dropped or duplicated SENTENCE inside one
  paragraph (the length collapses while block counts and the final period
  stay intact) without sentence-level alignment. The bounds are measured on
  this tree (the code's basis: 16206 kinds-aligned, exemption-filtered pairs
  are actually evaluated): the legitimate compression floor is 0.253 for
  zh-Hans/zh-Hant, so the lower bound sits at 0.24
  — 0.013 of margin under the tightest legitimate translation, because at
  the previously considered 0.25 the margin was 0.003, one paraphrase away
  from a false red; every real catch measured so far (menu.md zh-Hant 0.08,
  ko 0.17, logo.md zh-Hans 0.18, a deleted sentence in action-bar.md at
  0.21) keeps at least 0.03 of headroom below 0.24. The other languages'
  in-band minima — es 0.2727, ko 0.3004 — are known undetected
  missing-sentence residuals rather than compression floors, so they are not
  floors to design around. The upper bound has no
  legitimate shape above it on this tree and stays at 4.0. Pairs are skipped
  when either side is empty, punct-exempt (below), followed by a fence, or
  when the reference side holds fewer than `LEN_RATIO_MIN_REF` (8) letters —
  a one-character paragraph's ratio is noise, and punct/empty already judge
  those shapes. The sub-8 guard is a synthetic-shape net, not a today net:
  on this tree ZERO evaluated pairs reach it (3170 aligned pairs carry a
  sub-8-letter reference before the exemptions — 2797 excluding the
  reference language — and none of them survives those filters).
* **Sentence count** — where sections align, both blocks pass the
  terminal-punctuation test (below) and the pair survives the length-ratio
  eligibility filters above, the translation must not carry FEWER sentences
  than the reference: a gap is an entry
  `sentences[<key>.<j>]:got=<got>,want=<want>`. A sentence is a run ending in
  its language's terminator — the same sets as terminal punctuation:
  `.!?…` for en, es, fr, ru, ko; `。！？…` for zh-Hans, zh-Hant, ja;
  `.؟!…` for ar. A sentence boundary is decided by one state machine for
  `!`, `?`, `！`, `？`, `؟` and `…`: consecutive terminators
  (`...`, `?!`, `！？`, `……`) count once; closing brackets/quotes are
  skipped and remembered; a terminator inside quotes followed by more prose is
  not a boundary, so `"?" chip`, `need an account? link`,
  `"which screen is this?":` and their localized forms —
  `「还没有账号？」链接`, `「需要帳號？」連結`, `"هل تحتاج حساباً؟" أو`,
  `"계정이 필요하신가요?" 링크`, `«нужен аккаунт?» или` — stay inside the
  sentence. `…` counts only when it closes a sentence: an enumeration
  (`Pick a, b, … and pass it.`, `أضف العناصر ( … ) التي …`,
  `Элементы ( … ) доходят …`) or a quoted ellipsis (`"…" 트리거`,
  `«Searching…» المترجمة`) is not a sentence end, while
  `前文……下一句。` and `前文…… 下一句。` close one. A non-ASCII letter after
  a boundary follows its case when it has one (`? для` is a continuation,
  `? Это` starts) and can open a sentence without an uppercase signal only
  when it is caseless (CJK, kana, Hangul, Arabic) and not wrapped in quotes.
  Before counting, non-boundary dots are masked out: HTML comments,
  parenthesized quoted literals, inline code spans, images and link targets;
  initialisms (`U.S.`, `p.m.` — kept whole mid-sentence, their final dot kept
  when a sentence really ends, so `The market is in the U.S.` counts one and
  `The U.S. market. Next.` counts two), introductory abbreviations (`E.g.`,
  `i.e.`), label abbreviations (`Dr.`, `Fig.`, `No.`, `pág.` …) and
  sentence-end-capable abbreviations (`etc.`, `vs.`, `art.`, `et al.`,
  `т.д.` — their final dot is kept when a sentence really ends, so
  `Use flags, etc. Then go.` counts two while `etc. and` stays one);
  decimal-endpoint ranges (`0..8`, `2.0..3.0`, `1…4`); decimals and units
  (`1.25rem`, `0.3s`, Arabic-Indic `٠.٥`); and URLs/paths whose body is
  masked while a trailing sentence punctuation is kept (`Open
  https://example.com. Then go.` counts two, `Read /api/v1/users. Then go.`
  counts two). Dotted identifiers (`E.164`, `foo.md`), version numbers
  (`v0.55.635`) and e-mail dots need no mask: the period rule ignores a `.`
  followed by an ASCII letter/digit, so masking them was redundant and was
  dropped. Every mask has a selftest fixture that must fail when the mask is
  neutered.
  The count is a HEURISTIC, not a syntactic parse: a new text shape (a new
  abbreviation, a code-shaped quote) can miscount and needs a fixture in the
  selftest.
  ONLY THE GAP DIRECTION is enforced (`got < want`). The trade-off is
  measured on this tree with this implementation (14258 usable aligned
  pairs; the earlier sent-probe snapshot at 99b74e6c saw 14251):
  strict equality would add 2507 entries over 265 pages, and 97.0% of them
  (2433: ja 1382, ko 1051) are ja/ko pairs splitting one English sentence into
  several — normal translation grammar, not a dropped sentence; a `|Δ|≤1`
  tolerance (1179 entries; ja 718 + ko 453 = 99.3% ja+ko) misses every
  single-sentence deletion; a 50% relative band (1310 entries) catches none of
  the 62 gap-direction hits. The gap direction adds 62 entries over 26 pages:
  47 are real dropped sentences (the L14710 residual — a paragraph that lost
  its final sentence while the closing punctuation stays intact now turns
  red) and 15 are legal two-into-one merges (zh-Hans 7, zh-Hant 3, ko 2,
  ar 1, es 1, fr 1). Those 15 are TRANSLATION-STYLE DIFFERENCES, not
  mistranslation: the baseline records them so the ratchet holds them, and
  they are the honest noise cost of comparing sentence counts without a
  parser. They are `adaptive-dialog.md` [ko]
  `one-contract-two-shells.6`, `attachment-strip.md` [zh-Hans/zh-Hant]
  `getting-started.2`, `collapse.md` [ko] `the-children-twice.0`,
  `data-table.md` [zh-Hans/zh-Hant] `range-selection.0`,
  `expansion-panel.md` [zh-Hans] `controlled-open-the-two-states.1`,
  `notification-bell.md` [zh-Hans] `notificationbell.0`,
  `persistent-toast-group.md` [zh-Hans] `import.3`, `quote.md` [zh-Hans]
  `title-and-description.0`, `table.md` [ar/es/fr]
  `custom-column-headers-2026-12-20-user-ruling.1` and
  `design/dock-placement.md` [zh-Hans/zh-Hant] `the-edge-gap.4`. The entry
  carries got/want, so a further deletion under the same key changes its
  value and lands as a new `+` entry (value drift is the ratchet) — as long
  as both counts stay above zero, because the zero-count guard
  (`got_sentences > 0 and ref_sentences > 0`) skips a block whose count falls
  to 0 (the old line only becomes a ratchet hint; `empty`/`punct` may or may
  not fire). The sentence rule and the length ratio are NOT mutually
  exclusive: one pair can carry both entries (the baseline has one such pair:
  `components/logo.md` [zh-Hans] `interaction.2` with `len-ratio` 0.18 and
  `sentences` got=1,want=2).
  Registered residuals, not bugs: (1) `got > want` is NOT limited — a ja/ko
  sentence split never fails, but a deletion that leaves the split at or
  above the reference count stays green (2445 of 14258 evaluated pairs,
  17.1%; for ja 235 of 1617 pairs, 14.5%, sit at Δ=0), and a reference-side
  (en) sentence deletion lowers `want` instead, silently turning a registered
  gap into a ratchet hint because the reference copy is not direction-limited
  either; (2) a half-sentence cut inside one sentence is invisible here (only a
  length ratio below 0.24 sees it); (3) pages or sections whose
  headings/blocks/kinds do not align never enter the sentence comparison (the
  structural rules own them); (4) skipped shapes and what actually covers them:
  an empty block is recorded by `empty` and a non-exempt block failing the
  terminal-punctuation test by `punct`; the exemption shapes
  (`_prose_len_ratio_exempt`: bold label, link-only, lead-in; and the ja
  short-label, which reaches the sentence loop but is skipped by the
  zero-count guard) and a block immediately before a fence have NO fallback
  rule (their typography / fence interruption is deliberately unjudged by
  sentence counting and by `punct`), and a pair whose reference side holds fewer than
  8 letters is skipped by both the ratio and the sentence count (if its
  punctuation passes, no rule reports it).
* **Terminal punctuation** — a `para` or `quote` block is prose and must be
  non-empty and end with its language's sentence punctuation. Non-empty means
  at least one letter or digit survives stripping HTML comments, inline code
  markers, link targets, emphasis markers and zero-width characters; an
  otherwise empty block (`**`, a lone `—`, a zero-width space) is an `empty`
  entry. The endings are `.!?…` for en, es, fr, ru and ko; `。！？…` for
  zh-Hans, zh-Hant and ja; `.؟!…` for ar; an unknown language accepts the
  union. Before the final character is tested, Markdown link targets are
  replaced by their brackets (so a URL's letters are never the tested
  character), and then trailing closing brackets/quotes and emphasis/code
  markers are stripped (`… done.)` passes, `… [guide](url)` tests the link
  TEXT, `… done` fails). Four deliberate exemptions keep the rule about
  prose: a block whose last line is a single bold label line (`**Props**`,
  `**Props** — Name`, `**Definition**: …`, `**Hikari** - …`) is a label; a
  block whose last line is nothing but Markdown links (a license or
  navigation reference line carries no sentence period) is link-only; a
  block whose last line ends in `:` or `：` is a lead-in to the block after
  it; and — ja only — a SINGLE-LINE paragraph of at most
  `JA_SHORT_LABEL_CHARS` (30) visible letters/digits that carries at least
  one non-ASCII letter, no sentence-final punctuation anywhere and ends on
  no sentence-ending attempt is a short label: the ja docs write section
  lead-ins as bare noun phrases (体言止め), and 91 ja blocks on this tree are
  that shape. Three guards keep the exemption from swallowing prose the
  rule is meant to judge: a purely ASCII block is never a ja label (an
  untranslated English paragraph of at most 30 letters is judged), a
  multiline block is never a label (a clipped paragraph wrapped over two
  lines is judged), and the short-label exemption covers ONLY the terminal
  punctuation test — the block still enters the length-ratio pairing, where
  an at-most-30-letter clipped paragraph against a long reference is caught.
  The bound is a HEURISTIC boundary, not a measured gap: the exempted labels
  top out at 28 letters, while the taigen-dome paragraphs the gate keeps
  (31, 32, 32, 32, 32 and 36 letters) are the SAME legitimate shape — a new
  legitimate 31+ letter label becomes a baseline entry and waits for human
  judgment through the ratchet (a known false-positive surface, not a
  proven-defect line). A ja paragraph that still tries to end a sentence
  (`文です.`) is judged by ja's own set, not exempted. Known ja translation
  debt recorded in the baseline, NOT exempted by this gate:
  `components/auth-handoff.md` (the whole `## The screen is optional` section
  is still English; baseline entry `punct[the-screen-is-optional.0]:'.'`) and
  `system/overview.md` (the `### 7. Render Service (moved to the tairitsu
  packager)` block starting `The hikari-render-service crate has been
  retired. …` is still English; baseline entry
  `punct[7-render-service-moved-to-the-tairitsu-packager.0]:'.'`); both are
  hikari docs translation debt for a docs PR, not gate exceptions. Finally
  a `para` or `quote` block immediately before a fence is a sentence the
  fence interrupts. List, table, fence, html and hr blocks are still
  counted in the section's blocks and kind sequence but are not tested for
  terminal punctuation (they close in structure, not in a period).
* **Language coverage** — the baseline also registers the tree's language
  coverage under the top-level `page-languages` key: page path → sorted
  language list for EVERY page (single-language paths included). On a
  full-tree run the current coverage is compared against it: a language copy
  deleted (`languages: <rel>: lost <lang>`), a page dropped to one language,
  a page deleted, or a brand-new single-language page (`languages: <rel>:
  new single-language page … — register it with --tighten or translate it`)
  all fail — deleting a translation used to only turn the baseline entries
  into ratchet hints or quietly mark the page skipped. Gained coverage is
  informational (`ratchet: languages: <rel>: gained <lang>`) and new paired
  pages pass without an entry. `--tighten` records the current coverage:
  losing registered coverage refuses the write unless `--allow-widen` is
  passed; new pages, gained languages and brand-new single-language pages
  record freely (the flag is for freezing a tree that reads LESS than the
  one the baseline was written from). `--files` runs skip
  the coverage comparison (a selection does not see the whole tree).
* **Baseline** — `scripts/prose_parity_baseline.json` is a ratchet just like
  `scripts/component_parity_baseline.json`: the top-level `entry-key-format`
  marker (`section-slug-v1`), the top-level `page-languages` coverage map
  plus relative path → language → sorted entry list. An entry names the exact
  deviation (`headings[<key>]:got=…,`
  `want=…`, `blocks[<key>]:got=…,want=…`, `kinds[<key>]:got=…,want=…`,
  `blocks-total:got=…,want=…`, `list-items[<key>]:got=…,want=…`,
  `table-rows[<key>]:got=…,want=…`, `len-ratio[<key>.<j>]:got=…,want=…`,
  `sentences[<key>.<j>]:got=…,want=…`, `punct[<key>.<j>]:…`,
  `empty[<key>.<j>]:kind`). The section KEY is derived
  from the REFERENCE language's heading text, not its ordinal: the preamble
  is `preamble`; every heading is a slug of its heading text (NFKC, `*` / `_`
  / backtick stripped, lowercased, runs of non-Unicode-word characters made
  `-`, trimmed, empty falls back to `sec`); a slug that repeats on the page
  takes `#2`/`#3` in order of appearance. A translated section with no
  reference section gets a fallback key from its OWN heading slug behind an
  `own-` prefix (`own-<slug>`, same `#n` suffix), so it can never collide
  with a reference key. The block ordinal `<j>` inside a section and the
  page-wide `blocks-total` stay positional. A baseline whose
  `entry-key-format` marker is missing or different (e.g. an old
  ordinal-keyed file) is refused with exit 2 and the migration instruction
  (`check-prose-parity --tighten --allow-widen` once) instead of printing a
  1527-entry diff. A current
  entry absent from the baseline
  fails (`+ …`); a baseline entry the tree no longer reports is printed as
  `ratchet: … 可收紧`; a duplicate baseline entry fails; a non-empty baseline
  over a tree reporting zero gaps is BLIND (the reader, not the tree, broke).
  `--tighten` rewrites the baseline from the tree: a first write is always
  allowed, a later rewrite may only shrink unless `--allow-widen` is passed
  (shrinking entries and gaining coverage or new single-language pages are
  free; losing coverage or adding entries needs the flag),
  unreadable pages refuse the write, and `--files` is refused because it would
  drop the other pages from the baseline. `--selftest` pins the rules offline
  before any tree is read.
* **Known fragility of the section-slug keys** — section entries name a
  reference heading slug, so a section inserted or deleted IN EVERY LANGUAGE
  leaves every following entry's key unchanged (the measurement on this
  tree: a nine-language synchronous insertion of one clean section produced
  1194 added / 1194 ratchet entries under the old ordinal keys and 0 under
  the slug keys). The remaining failure surfaces are explicit:
  1. Pages whose heading level lists differ (56 pages / 103 language copies
     at the last audit, carrying 498 of the 1527 entries as `headings[...]`)
     still compare headings BY POSITION: the key names the reference section
     the position belongs to, but it is not a semantic pairing, and the
     misalignment itself is not fixed.
  2. Renaming an en heading changes the slug of that section's entries (the
     old key becomes a ratchet hint, the new key a `+`; single-section
     exposure tops out at 24 entries on this tree —
     `components/virtual-keyboard.md` §3 and `components/pagination.md` §10
     across all their languages — and is usually 1–6). It needs one
     `--tighten --allow-widen` and a human look at the diff.
  3. Repeated heading text takes an occurrence suffix (`X` then `X#2`), so
     inserting another same-name heading before one renumbers the later keys
     (23 entries on this tree: `system/animation.md` 10 and
     `system/palette.md` 13).
  4. A block inserted INSIDE a section shifts the `<j>` ordinal of
     `punct[<key>.<j>]` / `len-ratio[<key>.<j>]` /
     `sentences[<key>.<j>]` entries below it (42 block-level entries were
     registered before the sentence rule and it adds 62: 104 of the 1527
     entries, 6.8% — a deliberate trade-off: no block fingerprints).
     `blocks-total` (76 entries) is page-wide and stays stable.
  5. A translated section with no reference section uses an `own-<slug>`
     fallback key; when the reference later grows a heading at that position
     the key becomes the reference slug. That is a real structure change.
  6. Hand-edited / pre-filled baseline entries (the S2-4 asymmetry) are
     unchanged: absorption is set membership in `compare_prose_baseline` and
     `prose_baseline_added`, not a property of the key. Slug keys merely read
     better if someone pre-fills a future gap by section key; the gate is not
     a security boundary.

Exit codes: 0 clean, 1 an example failed (or parity broke, or `check-prose`
found a line too long, a splice or a control character — an unreadable page
counts as a problem there, since the gate is about what the page reads as; or
`check-prose-parity` found a new entry, a lost language copy or an
unregistered single-language page, a duplicate baseline entry or an
unreadable page, reported a BLIND baseline — a non-empty baseline over a tree
reporting zero gaps — or refused a `--tighten` for an unreadable page, a
lost coverage registration or a widening without `--allow-widen`), 2 the gate
could not run (no node / cargo, a dependency that does not build, a missing or
malformed prose-parity baseline, an invalid `--files` path or
`--tighten --files`, or an invalid flag combination).
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

import tomllib

sys.path.insert(0, str(Path(__file__).resolve().parent))

import docs_common as dc
from docs_common import DOCS_DIRNAME, DocError, Site, load_site, rel, tokenize_ts

# The engine's wrapper around a Rust fence body (lagrange
# `src/live/compiler.rs::WRAPPER_HEAD` / `WRAPPER_TAIL`). A body's first line is
# line 6 of the generated file — the offset a compiler diagnostic refers to.
RUST_HEAD = "use hikari_components::*;\nuse hikari_components::prelude::*;\n\nfn main() {\n    let vnode: VNode = {\n"
RUST_TAIL = "    };\n    print!(\"{}\", vnode.render_to_html());\n}\n"
RUST_BODY_FIRST_LINE = 6
MIRRORED_CRATES = ("tairitsu-vdom", "tairitsu-hooks", "tairitsu-macros")

# A demo module must `export default` a Vue component (SPEC §1.1). The
# compiler is the authority; this pre-check only fails sooner and names the
# markdown fence instead of the generated file. Same expression as the docs
# shell's own scan (lagrange `scripts/build-demos.ts`).
HAS_DEFAULT_EXPORT = re.compile(r"(?:^|[^A-Za-z0-9_$])export\s+default\b|\bas\s+default\b")

VUE_TSC = "packages/vue/node_modules/vue-tsc/bin/vue-tsc.js"
VUE_PACKAGE = "packages/vue"
RUN_TIMEOUT_S = 60

_EXIT_ENV = 2  # the gate could not run


# ── the examples of the docs tree ───────────────────────────────────────────


@dataclass
class Example:
    key: str
    kind: str  # "tsx" | "rust"
    source: str
    locations: list[tuple[Path, int]] = field(default_factory=list)  # (file, opening line)

    @property
    def first_line(self) -> str:
        return self.source.split("\n", 1)[0].strip()

    def where(self, root: Path) -> str:
        return f"{rel(self.locations[0][0], root)}:{self.locations[0][1]}"

    def others(self, root: Path) -> str:
        if len(self.locations) < 2:
            return ""
        return "; the same example in " + ", ".join(f"{rel(path, root)}:{line}" for path, line in self.locations[1:])


@dataclass
class PageSet:
    root: Path
    site: Site
    pages: list[Path]  # sorted

    def by_slug(self) -> dict[str, dict[str, Path]]:
        """`relative path inside a language` → language → file."""
        out: dict[str, dict[str, Path]] = {}
        for path in self.pages:
            parts = path.resolve().relative_to(self.root.resolve()).parts
            if len(parts) >= 3 and parts[0] == DOCS_DIRNAME:
                out.setdefault("/".join(parts[2:]), {})[parts[1]] = path
        return out


def page_set(root: Path, files: list[Path] | None, everything: bool) -> PageSet:
    """The pages a gate reads: the component pages by default, the given
    files with `--files`, everything under `docs/` with `--all`."""
    site = load_site(root)
    if files:
        pages = []
        for given in files:
            path = given if given.is_absolute() else Path.cwd() / given
            resolved = path.resolve()
            if not resolved.is_file() or resolved.suffix != ".md" or DOCS_DIRNAME not in resolved.relative_to(root.resolve()).parts[:1]:
                raise DocError("not a markdown file under docs/", path)
            pages.append(resolved)
        return PageSet(root, site, sorted(set(pages)))
    if everything:
        return PageSet(root, site, dc.iter_markdown(root / DOCS_DIRNAME))
    return PageSet(root, site, [p for p in dc.iter_markdown(root / DOCS_DIRNAME) if dc.component_slug(p, root) is not None])


def collect(pages: list[Path], kinds: tuple[str, ...]) -> list[Example]:
    """Every live example of the pages, by first appearance; an example
    written in several files (nine translations) is ONE example with several
    locations."""
    out: dict[str, Example] = {}
    for path in pages:
        for fence in dc.live_fences(path):
            if fence.kind not in kinds:
                continue
            example = out.get(fence.key)
            if example is None:
                example = Example(fence.key, fence.kind, fence.source, [])
                out[fence.key] = example
            example.locations.append((path, fence.line))
    return list(out.values())


def _docs_line(example: Example, body_line: int | None) -> int:
    """The markdown line of a generated-file line: the fence body's first
    line sits right under the opening fence."""
    opening = example.locations[0][1]
    return opening + body_line if body_line is not None else opening


# ── check-tsx ───────────────────────────────────────────────────────────────


def _base_paths(root: Path) -> dict[str, list[str]]:
    """The web package's own tsconfig `paths`, made absolute — the resolution
    the library type-checks with — plus every subpath of the package."""
    config = json.loads((root / VUE_PACKAGE / "tsconfig.json").read_text(encoding="utf-8"))
    base = (root / VUE_PACKAGE).resolve()
    paths = {name: [str(base / target) for target in targets] for name, targets in config.get("compilerOptions", {}).get("paths", {}).items()}
    paths.setdefault("@celestia-island/hikari/*", [str(base / "src/*")])
    return paths


def _write_tsx_package(example_list: list[Example], root: Path, folder: Path) -> None:
    pkg = (root / VUE_PACKAGE).resolve()
    (folder / "demos").mkdir(parents=True)
    (folder / "checks").mkdir(parents=True)
    for example in example_list:
        (folder / "demos" / f"{example.key}.tsx").write_text(example.source + "\n", encoding="utf-8")
        # The docs shell's registry contract: a loader yields `{ default: Component }`.
        (folder / "checks" / f"{example.key}.ts").write_text(
            'import type { Component } from "vue";\n'
            f'import demo from "../demos/{example.key}.tsx";\n'
            "export const loader: () => Promise<{ default: Component }> = async () => ({ default: demo });\n",
            encoding="utf-8",
        )
    config = {
        "extends": str(pkg / "tsconfig.json"),
        "compilerOptions": {
            "paths": _base_paths(root),
            "typeRoots": [str(pkg / "node_modules/@types")],
            # The checks import the demo modules by their `.tsx` names; valid
            # only together with `noEmit`, which the base config sets.
            "allowImportingTsExtensions": True,
        },
        "include": [
            "demos/**/*.tsx",
            "checks/**/*.ts",
            str(pkg / "src/**/*.d.ts"),
            str(pkg / "globals.d.ts"),
        ],
    }
    (folder / "tsconfig.json").write_text(json.dumps(config, indent=2), encoding="utf-8")
    # The package's install, so `vue` resolves to the very copy the library
    # compiles against. This LINK is removed by name before the folder is
    # deleted — the recursive removal must never walk into the install.
    (folder / "node_modules").symlink_to(pkg / "node_modules", target_is_directory=True)


def _discard(folder: Path) -> None:
    link = folder / "node_modules"
    if link.is_symlink():
        link.unlink()
    shutil.rmtree(folder, ignore_errors=True)


_DIAGNOSTIC = re.compile(r"^(.+?)\((\d+),(\d+)\): (?:error|warning) (TS\d+): (.*)$")
_DEMO_FILE = re.compile(r"^[0-9a-f]{16}$")


def parse_tsc_output(output: str) -> list[tuple[str, int, int, str, str]]:
    """`path(line,col): error TS1234: message` — the `--pretty false` shape —
    with each diagnostic's indented continuation lines folded into it."""
    out: list[tuple[str, int, int, str, str]] = []
    for raw in output.splitlines():
        match = _DIAGNOSTIC.match(raw)
        if match:
            out.append((match.group(1).replace("\\", "/"), int(match.group(2)), int(match.group(3)), match.group(4), match.group(5)))
        elif out and raw[:1].isspace() and raw.strip():
            path, line, col, code, message = out[-1]
            out[-1] = (path, line, col, code, f"{message}\n{raw.strip()}")
    return out


def check_tsx(pages: PageSet) -> int:
    root = pages.root
    examples = collect(pages.pages, ("tsx",))
    label = f"{len(pages.pages)} page(s)"
    if not examples:
        print(f"docs_fences: check-tsx OK — no TSX example in {label}")
        return 0
    errors: list[str] = []
    missing = [e for e in examples if not HAS_DEFAULT_EXPORT.search(e.source)]
    for example in missing:
        errors.append(
            f"{example.where(root)}: the TSX example does not `export default` a Vue component "
            f"— it starts `{example.first_line[:60]}`{example.others(root)}"
        )
    examples = [e for e in examples if HAS_DEFAULT_EXPORT.search(e.source)]
    # An icon name outside hikari's registry type-checks and silently draws
    # the `Info` glyph: no compiler will ever flag it, so it is flagged here.
    icons = dc.icon_registry(root)
    for example in examples:
        for line, prop, name in dc.unknown_icon_names(tokenize_ts(example.source), icons) if icons else []:
            errors.append(
                f"{rel(example.locations[0][0], root)}:{_docs_line(example, line)}: `{prop}` name `{name}` is not in hikari's "
                f"icon registry — it would silently render the Info glyph (names: {dc.ICON_REGISTRY}){example.others(root)}"
            )
    node = shutil.which("node")
    vue_tsc = root / VUE_TSC
    if examples:
        if node is None or not vue_tsc.is_file():
            print(
                f"error: check-tsx needs node on PATH and {VUE_TSC} (the web package's install; never `install` into a worktree)",
                file=sys.stderr,
            )
            return _EXIT_ENV
        started = time.time()
        folder = Path(tempfile.mkdtemp(prefix="hikari-docs-tsx-"))
        try:
            _write_tsx_package(examples, root, folder)
            proc = subprocess.run(
                [node, "--max-old-space-size=4096", str(vue_tsc), "--noEmit", "--pretty", "false", "-p", "tsconfig.json"],
                cwd=folder,
                capture_output=True,
                text=True,
                check=False,
            )
            raw = (proc.stdout or "") + (proc.stderr or "")
            diagnostics = parse_tsc_output(raw)
        finally:
            _discard(folder)
        by_key: dict[str, list[str]] = {}
        library: list[str] = []
        for path, line, col, code, message in diagnostics:
            name = Path(path).name
            stem, _, ext = name.rpartition(".")
            if _DEMO_FILE.match(stem) and ext in ("tsx", "ts"):
                example = next(e for e in examples if e.key == stem)
                if ext == "tsx":
                    where = f"{rel(example.locations[0][0], root)}:{_docs_line(example, line)}:{col}"
                    prefix = ""
                else:  # the check file: the default export itself is at fault
                    where = f"{example.where(root)}:1"
                    prefix = "(the default export) "
                by_key.setdefault(stem, []).append(f"{where}: {code}: {prefix}{message}{example.others(root)}")
            else:
                # Shown from the package on: vue-tsc prints it relative to the throwaway package.
                shown = path[path.index("packages/") :] if "packages/" in path else path
                library.append(f"{shown}:{line}:{col}: {code}: {message.splitlines()[0]}")
        for example in examples:
            errors.extend(by_key.get(example.key, []))
        if proc.returncode != 0 and not diagnostics:
            errors.append(f"vue-tsc exited with {proc.returncode} and printed no diagnostic:\n{raw.strip()[-1200:]}")
        if library:
            print(
                f"note: {len(library)} diagnostic(s) in the library's own sources were ignored — this gate judges the examples. "
                "First: " + library[0] + "\n      (the library itself: `pnpm --dir packages/vue lint`)",
                file=sys.stderr,
            )
        print(f"  vue-tsc: {len(examples)} example(s), {len(diagnostics)} diagnostic(s), {time.time() - started:.0f}s", file=sys.stderr)
    for line in errors:
        print(f"error: {line}")
    if errors:
        print(f"docs_fences: check-tsx FAILED — {len(errors)} error(s) in {len(pages.pages)} page(s)")
        return 1
    print(f"docs_fences: check-tsx OK — {len(examples)} TSX example(s) in {label}")
    return 0


# ── check-rust ──────────────────────────────────────────────────────────────


def _cargo_requirements(root: Path) -> list[tuple[str, str]]:
    """`(crate, requirement)` of the tairitsu crates `packages/components`
    builds against — read from its manifest, never re-typed here."""
    manifest = tomllib.loads((root / dc.RUST_COMPONENTS_SRC).parent.joinpath("Cargo.toml").read_text(encoding="utf-8"))
    deps = manifest.get("dependencies", {})
    out = []
    for crate in MIRRORED_CRATES:
        spec = deps.get(crate)
        requirement = spec.get("version") if isinstance(spec, dict) else spec
        if not isinstance(requirement, str):
            raise DocError(f"`{crate}` declares no version requirement in packages/components/Cargo.toml")
        out.append((crate, requirement))
    return out


def _write_rust_workspace(examples: list[Example], root: Path, folder: Path) -> None:
    (folder / "src").mkdir(parents=True, exist_ok=True)
    wanted = {f"demo-{e.key}.rs" for e in examples}
    for stale in (folder / "src").glob("*.rs"):  # examples that are gone must not linger as bins
        if stale.name not in wanted:
            stale.unlink()
    for example in examples:
        (folder / "src" / f"demo-{example.key}.rs").write_text(RUST_HEAD + example.source + "\n" + RUST_TAIL, encoding="utf-8")
    components = (root / dc.RUST_COMPONENTS_SRC).parent.resolve()
    deps = [f'hikari-components = {{ path = "{components}" }}'] + [f'{crate} = "{requirement}"' for crate, requirement in _cargo_requirements(root)]
    lines = [
        "# Generated by scripts/docs_fences.py — same shape as lagrange's live-demo workspace.",
        "[package]",
        'name = "hikari-docs-live"',
        'version = "0.0.0"',
        'edition = "2021"',
        "publish = false",
        "",
        # Standalone: without this table cargo would adopt the workspace into the one above it.
        "[workspace]",
        'resolver = "2"',
        "",
        "[profile.dev]",
        "debug = 0",
        "incremental = false",
        "",
        "[dependencies]",
        *deps,
    ]
    for example in examples:
        lines += ["", "[[bin]]", f'name = "demo-{example.key}"', f'path = "src/demo-{example.key}.rs"']
    (folder / "Cargo.toml").write_text("\n".join(lines) + "\n", encoding="utf-8")


def _cargo(workspace: Path, offline: bool, target: Path, *args: str) -> subprocess.CompletedProcess:
    """`cargo build` inside the example workspace. Its own working directory,
    so a repository's `.cargo/config.toml` does not reach a build that must run
    on this host; the target directory is always the cache's, never the
    caller's `$CARGO_TARGET_DIR`; no rustc wrapper."""
    cargo = os.environ.get("CARGO") or shutil.which("cargo")
    if not cargo:
        raise DocError("check-rust needs cargo on PATH")
    env = dict(os.environ)
    env.update(
        {
            "CARGO_TARGET_DIR": str(target),
            "RUSTC_WRAPPER": "",
            "CARGO_BUILD_RUSTC_WRAPPER": "",
            "CARGO_TERM_COLOR": "never",
        }
    )
    return subprocess.run(
        [cargo, "build", "--quiet", "--message-format=json", *(["--offline"] if offline else []), *args],
        cwd=workspace,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )


def _read_cargo(proc: subprocess.CompletedProcess) -> tuple[dict[str, str], list[tuple[str | None, int | None, str]], str]:
    """`(bin name → executable, (demo key, generated line, rendered error) …, human-readable stderr)`."""
    executables: dict[str, str] = {}
    errors: list[tuple[str | None, int | None, str]] = []
    for line in proc.stdout.splitlines():
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        if event.get("reason") == "compiler-artifact" and event.get("executable"):
            executables[event["target"]["name"]] = event["executable"]
        elif event.get("reason") == "compiler-message" and event.get("message", {}).get("level") == "error":
            message = event["message"]
            span = next((s for s in message.get("spans", []) if s.get("is_primary")), {})
            key = None
            name = Path(span.get("file_name", "")).name
            if name.startswith("demo-") and name.endswith(".rs"):
                key = name[5:-3]
            errors.append((key, span.get("line_start"), message.get("rendered") or message.get("message", "")))
    return executables, errors, proc.stderr.strip()


def _tail(text: str, lines: int = 14) -> str:
    kept = text.strip().splitlines()[-lines:]
    return "\n".join("    " + line for line in kept)


def check_rust(pages: PageSet, *, offline: bool, keep: bool, cache: Path | None) -> int:
    root = pages.root
    examples = collect(pages.pages, ("rust",))
    label = f"{len(pages.pages)} page(s)"
    if not examples:
        print(f"docs_fences: check-rust OK — no Rust example in {label}")
        return 0
    started = time.time()
    temporary = None
    if cache is None:
        env_target = os.environ.get("CARGO_TARGET_DIR")
        base = Path(env_target) / "hikari-docs-live" if env_target else None
        if base is None:
            temporary = Path(tempfile.mkdtemp(prefix="hikari-docs-rust-"))
            base = temporary
        cache = base
    workspace = cache / "workspace"
    target = cache / "target"
    cache.mkdir(parents=True, exist_ok=True)
    try:
        _write_rust_workspace(examples, root, workspace)
        try:
            proc = _cargo(workspace, offline, target)
        except DocError as exc:
            print(f"error: {exc}", file=sys.stderr)
            return _EXIT_ENV
        executables, errors, stderr = _read_cargo(proc)
        broken = {key for key, _line, _text in errors if key}
        outside = [(line, text) for key, line, text in errors if key is None]
        if proc.returncode != 0 and (outside or not executables and not broken):
            # Nothing of the examples' own: the dependencies themselves did not build or resolve.
            detail = (outside[0][1] if outside else stderr) or "cargo reported no diagnostic"
            print(f"error: the example workspace did not build — a dependency, not an example:\n{_tail(detail, 20)}", file=sys.stderr)
            print(f"  workspace: {workspace} (kept for inspection)", file=sys.stderr)
            return _EXIT_ENV
        if proc.returncode != 0:
            # Isolation: rebuild each binary the whole-workspace build did not produce.
            for example in examples:
                name = f"demo-{example.key}"
                if name in executables:
                    continue
                one = _cargo(workspace, offline, target, "--bin", name)
                found, more, _ = _read_cargo(one)
                executables.update(found)
                errors.extend(more)
        failures: list[str] = []
        for example in examples:
            name = f"demo-{example.key}"
            executable = executables.get(name)
            if executable is None:
                mine = [text for key, line, text in errors if key == example.key]
                line = next((l for key, l, _t in errors if key == example.key and l), None)
                if not mine:
                    failures.append(f"{example.where(root)}: [compile] did not produce a binary and reported no error{example.others(root)}")
                    continue
                body_line = line - (RUST_BODY_FIRST_LINE - 1) if line else None
                rendered = re.sub(r"(?m)^\s*--> .*$", "", mine[0]).strip()
                failures.append(
                    f"{rel(example.locations[0][0], root)}:{_docs_line(example, body_line)}: [compile] {example.first_line[:70]}"
                    f"{example.others(root)}\n{_tail(rendered)}"
                )
                continue
            try:
                run = subprocess.run([executable], capture_output=True, text=True, timeout=RUN_TIMEOUT_S, check=False)
            except subprocess.TimeoutExpired:
                failures.append(f"{example.where(root)}: [run] no HTML within {RUN_TIMEOUT_S}s{example.others(root)}")
                continue
            if run.returncode != 0:
                failures.append(
                    f"{example.where(root)}: [run] exited with {run.returncode}{example.others(root)}\n{_tail(run.stderr)}"
                )
        for line in failures:
            print(f"error: {line}")
        print(f"  cargo: {len(examples)} example(s), {len(executables)} built, {time.time() - started:.0f}s, target {target}", file=sys.stderr)
        if failures:
            print(f"docs_fences: check-rust FAILED — {len(failures)} failed example(s) in {label}")
            return 1
        print(f"docs_fences: check-rust OK — {len(examples)} Rust example(s) built and rendered in {label}")
        return 0
    finally:
        if temporary is not None and not keep:
            shutil.rmtree(temporary, ignore_errors=True)


# ── check-parity ────────────────────────────────────────────────────────────


def check_parity(pages: PageSet) -> int:
    root = pages.root
    default = pages.site.default
    errors = []
    checked = 0
    for slug_path, variants in sorted(pages.by_slug().items()):
        if len(variants) < 2:
            continue
        checked += 1
        sequences = {lang: [(f.kind, f.source) for f in dc.live_fences(path)] for lang, path in variants.items()}
        reference = default if default in sequences else next(iter(sequences))
        for lang, sequence in sequences.items():
            if lang == reference:
                continue
            expected = sequences[reference]
            if sequence == expected:
                continue
            index = next((i for i, (a, b) in enumerate(zip(sequence, expected)) if a != b), min(len(sequence), len(expected)))
            want = f"#{index + 1} ({expected[index][0]})" if index < len(expected) else "nothing"
            got = f"#{index + 1} ({sequence[index][0]})" if index < len(sequence) else "nothing"
            errors.append(
                f"{rel(variants[lang], root)}: live example {got} differs from the {reference} page's {want} "
                f"({rel(variants[reference], root)}) — the fences must be byte-identical"
            )
    for line in errors:
        print(f"error: {line}")
    if errors:
        print(f"docs_fences: check-parity FAILED — {len(errors)} difference(s) over {checked} page(s) with translations")
        return 1
    print(f"docs_fences: check-parity OK — {checked} page(s) exist in more than one language, every fence identical")
    return 0


# ── check-prose ──────────────────────────────────────────────────────────────

# A prose line longer than this is a rewrite gone wrong, not a sentence (the
# longest honest line in the tree was 1,676 characters when the gate landed).
PROSE_MAX_LINE = 4000
# The smallest fragment a splice duplicates, and how many copies make it a splice.
# A scan runs only on lines of at least WINDOW x REPEAT characters, so the
# step-1 walk below stays cheap (the whole tree reads in about seven seconds).
PROSE_REPEAT_WINDOW = 40
PROSE_MAX_REPEAT = 8


def is_control_char(char: str) -> bool:
    """A character that never belongs in prose: C0 (but not tab), DEL, the C1
    range (NEL included) and the two Unicode line separators a markdown
    renderer silently breaks on. BOM is a control character wherever it
    sits except the very start of a line (docs_common tolerates it there);
    NBSP, soft hyphen, ZWSP and the joiners are legitimate typography and
    stay allowed."""
    code = ord(char)
    return (
        (code < 32 and code != 9)
        or code == 0x7F
        or 0x80 <= code <= 0x9F
        or code in (0x2028, 0x2029, 0xFEFF)
    )


def prose_line_errors(line: str) -> list[str]:
    """The three prose rules for ONE line; empty when it passes."""
    errors: list[str] = []
    stripped = line.lstrip()
    if stripped.startswith(("|", "#", ">")) or stripped.startswith(("```", "~~~")):
        # Table rows, headings, block quotes and fence markers carry structure,
        # not prose, so the LENGTH rule skips them; the repetition and
        # control-character rules still read them (a spliced table cell is a
        # splice).
        length_exempt = True
    else:
        length_exempt = False
    if not length_exempt and len(line) > PROSE_MAX_LINE:
        errors.append(f"line is {len(line)} characters (max {PROSE_MAX_LINE})")
    if len(line) >= PROSE_REPEAT_WINDOW * PROSE_MAX_REPEAT:
        seen: dict[str, int] = {}
        # Step 1: a spliced sentence has a period of its own length (156 in the
        # incident), which a strided scan can walk straight past.
        for start in range(0, len(line) - PROSE_REPEAT_WINDOW + 1):
            window = line[start : start + PROSE_REPEAT_WINDOW]
            seen[window] = seen.get(window, 0) + 1
        worst = max(seen.values(), default=0)
        if worst >= PROSE_MAX_REPEAT:
            errors.append(f"a {PROSE_REPEAT_WINDOW}-character fragment repeats {worst} times (max {PROSE_MAX_REPEAT})")
    for offset, char in enumerate(line):
        code = ord(char)
        if is_control_char(char) and not (offset == 0 and code == 0xFEFF):
            errors.append(f"control character U+{code:04X} at column {offset + 1}")
            break
    return errors


def prose_distinct(length: int) -> str:
    """`length` characters with no 40-character run repeating (base-36 counting)."""
    out = []
    n = 0
    while sum(len(s) for s in out) < length:
        digits = "0123456789abcdefghijklmnopqrstuvwxyz"
        v = n; s = ""
        while True:
            s = digits[v % 36] + s; v //= 36
            if v == 0: break
        out.append(s + " "); n += 1
    return "".join(out)[:length]


def prose_selftest() -> int:
    """The gate's own pins: each rule bites, each exemption holds."""
    cases: list[tuple[str, list[str]]] = [
        ("A plain sentence.", []),
        (prose_distinct(PROSE_MAX_LINE), []),
        (prose_distinct(PROSE_MAX_LINE + 1), ["line is"]),
        # Table rows and headings are exempt from the LENGTH rule only; the
        # repetition rule still reads them (a spliced table cell is a splice).
        ("| " + prose_distinct(PROSE_MAX_LINE + 1) + " |", []),
        ("# " + prose_distinct(PROSE_MAX_LINE + 1), []),
        ("| " + "ue requires ratio; " * 300 + " |", ["repeats"]),
        ("V" + "ue requires ratio; " * 300, ["repeats"]),
        ("a sentence with a" + chr(7) + "bell", ["control character U+0007"]),
        ("a sentence with a	tab", []),
        ("  indented " + chr(27) + "[0m escape", ["control character U+001B"]),
        # splitlines() would have eaten these as line breaks. The split
        # itself is pinned one level up, by ProseGate's vertical-tab fixture
        # (MUT:prose-splitlines): this function only ever sees whole lines.
        ("a vertical" + chr(11) + "tab", ["control character U+000B"]),
        ("a form" + chr(12) + "feed", ["control character U+000C"]),
        ("a group" + chr(29) + "separator", ["control character U+001D"]),
        ("delete " + chr(127), ["control character U+007F"]),
        ("a C1 " + chr(0x85) + "NEL", ["control character U+0085"]),
        ("a line " + chr(0x2028) + "separator", ["control character U+2028"]),
        (chr(0xFEFF) + "leading BOM is allowed", []),
        ("mid" + chr(0xFEFF) + "dle BOM is not", ["control character U+FEFF"]),
        ("a" + chr(0xA0) + "nbsp and a" + chr(0x200B) + "zwsp are typography", []),
        # The incident shape: a sentence repeated 25 times stays under the
        # length cap; only a step-1 scan catches it — MUT:prose-stride-20
        # (a strided window walk) reddens this.
        ("The same sentence over and over again. " * 25, ["repeats"]),
        ("a" * 41 * 96, ["repeats"]),
        # The exact lower bound of the repetition rule, and its off-phase twin
        # (a stride-20 scan used to miss this one).
        ("a" * 39 + "b" + ("a" * 39 + "b") * 7, ["repeats"]),
        ("prefix of twenty char" + ("a" * 39 + "b") * 8, ["repeats"]),
        # 320 characters is the first length the scan runs on; 319 is not read.
        (prose_distinct(319), []),
        # The block quote and the fence MARKER are exempt from the length rule.
        ("> " + prose_distinct(PROSE_MAX_LINE + 1), []),
        ("```tsx " + prose_distinct(PROSE_MAX_LINE), []),
    ]
    failures = 0
    for line, expected in cases:
        problems = prose_line_errors(line)
        got = "; ".join(problems)
        if not all(any(token in problem for problem in problems) for token in expected) or (not expected and problems):
            failures += 1
            print(f"error: prose selftest: {line[:40]!r} -> {got!r}, wanted {expected!r}")
    if failures:
        print(f"docs_fences: check-prose selftest FAILED — {failures} case(s)")
        return 1
    print(f"docs_fences: check-prose selftest OK — {len(cases)} case(s)")
    return 0


def check_prose(pages: PageSet) -> int:
    root = pages.root
    errors = []
    for path in pages.pages:
        try:
            text = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as exc:
            errors.append(f"{rel(path, root)}: cannot read as UTF-8 ({exc.__class__.__name__})")
            continue
        # split on newline only: str.splitlines() also breaks on VT, FF, FS, GS
        # and RS, which would hide exactly the characters this gate hunts.
        for number, line in enumerate(text.split(chr(10)), 1):
            for problem in prose_line_errors(line):
                errors.append(f"{rel(path, root)}:{number}: {problem}")
    for line in errors:
        print(f"error: {line}")
    if errors:
        print(f"docs_fences: check-prose FAILED — {len(errors)} problem(s) in {len(pages.pages)} page(s)")
        return 1
    print(f"docs_fences: check-prose OK — {len(pages.pages)} page(s), every line within {PROSE_MAX_LINE} characters, no splice, no control character")
    return 0


# ── check-prose-parity ──────────────────────────────────────────────────────

PROSE_PARITY_BASELINE = Path(__file__).resolve().parent / "prose_parity_baseline.json"
# The entry-key generation marker in the baseline: section keys are slugs of
# the REFERENCE language's heading texts (`section-slug-v1`), not ordinals.
# A baseline without this exact marker is refused instead of being read as an
# ordinal-keyed file and producing a 1527-entry diff.
ENTRY_KEY_FORMAT_KEY = "entry-key-format"
PROSE_ENTRY_KEY_FORMAT = "section-slug-v1"

# The sentence-ending punctuation of each language, as the docs use it: the
# CJK locales close with the fullwidth circle, Korean is written with the ASCII
# period, Arabic also takes its question mark. An unknown language accepts the
# union so a new locale is never silently exempt.
SENTENCE_END = {
    "en": frozenset(".!?…"),
    "es": frozenset(".!?…"),
    "fr": frozenset(".!?…"),
    "ru": frozenset(".!?…"),
    "ko": frozenset(".!?…"),
    "zh-Hans": frozenset("。！？…"),
    "zh-Hant": frozenset("。！？…"),
    "ja": frozenset("。！？…"),
    "ar": frozenset(".؟!…"),
}
DEFAULT_SENTENCE_END = frozenset(".。!?！？؟…")

# The first-line shape of the block kinds that start their own block inside a
# section. `docs_common._atx_level` is the ATX heading test.
_BLOCK_LIST = re.compile(r"^(?:[-*+]|\d+[.)])\s")
_BLOCK_HR = re.compile(r"^(?:-{3,}|\*{3,}|_{3,})\s*$")
_PROSE_LABEL = re.compile(r"^\*\*[^*]+\*\*(?:\s*(?:[—–-]|:|：)\s*.*)?\s*$")
_CLOSING_PUNCT = ")]}］）】」』”’»\"'"
_HTML_COMMENT = re.compile(r"<!--.*?-->", flags=re.S)
_LINK_TARGET = re.compile(r"\]\([^)]*\)")
_LINK_ONLY_LINE = re.compile(r"^(?:\[[^\]]*\]\([^)]*\)\s*)+$")
# A Markdown autolink (`<https://...>`, `<mailto:...>`, `<user@example.com>`)
# is inline link text, not an HTML block: a paragraph that continues with one
# on its next line stays one paragraph instead of splitting into para + html
# (which both broke the block counts when a locale wrapped at a different
# place and reported the pre-link fragment as missing its period).
_AUTOLINK = re.compile(r"<(?:[A-Za-z][A-Za-z0-9+.\-]*://|mailto:|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,})[^>\s]*>")
_QUOTE_PREFIX = re.compile(r"^\s*>\s?")
_TABLE_SEPARATOR = re.compile(r"^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*\|?\s*$")
# A ja SINGLE-LINE paragraph of at most this many visible letters/digits that
# carries at least one non-ASCII letter and no sentence-final punctuation
# anywhere is treated as a label, not a truncated sentence: the ja docs write
# section lead-ins as bare noun phrases, and 91 ja blocks on this tree are
# that typography. A purely ASCII block is never a ja label (an untranslated
# English paragraph of <=30 letters is judged), a multiline block is never a
# label (a clipped paragraph wrapped over two lines is judged), and the
# exemption covers ONLY terminal punctuation: a short-label block still
# enters the length-ratio pairing. The bound is a HEURISTIC boundary, not a
# measured gap: the exempted labels top out at 28 letters, and the retained
# taigen-dome paragraphs (31, 32, 32, 32, 32, 36 letters) are the same
# legitimate shape — a legitimate 31+ letter label lands in the baseline as
# a known false-positive surface and waits for human judgment there. Two ja
# punct baseline entries are known TRANSLATION DEBT, not gate exceptions:
# `components/auth-handoff.md` (`## The screen is optional` is still English)
# and `system/overview.md` (the `### 7. Render Service` block is still
# English).
JA_SHORT_LABEL_CHARS = 30
# The paragraph length-ratio band: a translation carrying less than ~a
# quarter of the reference (en) paragraph's letters/digits, or more than four
# times them, has lost or duplicated content — the signature of a dropped
# sentence or a spliced-in copy — without needing sentence-level alignment.
# The lower bound is 0.24, not 0.25: the measured legitimate floor is 0.253
# (zh-Hans/zh-Hant), and 0.25 would leave a 0.003 margin that a single
# paraphrase could cross. The other languages' in-band minima — es 0.2727,
# ko 0.3004 — are known UNDETECTED missing-sentence residuals rather than
# compression floors, so they are not floors to design around. The real
# catches measured so far sit at 0.08..0.21, so nothing is lost by the
# margin. Pairs whose reference side holds fewer than LEN_RATIO_MIN_REF
# letters are skipped: one character moves a tiny paragraph's ratio by 20%+,
# which is noise, and the punct/empty entries already cover those shapes.
# The guard is a synthetic-shape net, not a today net: on this tree ZERO
# evaluated pairs reach it (3170 aligned pairs carry a sub-8-letter
# reference before the exemptions — 2797 excluding the reference language —
# and none of them survives those filters).
LEN_RATIO_MIN = 0.24
LEN_RATIO_MAX = 4.0
LEN_RATIO_MIN_REF = 8

# The masking shapes of the sentence counter (`_sentence_text`): every entry
# is text whose dots are NOT sentence boundaries and must not be counted as
# terminators. Each replacement leaves `_SENTENCE_PLACEHOLDER` (a
# non-letter), so the `…` lookahead never reads the first letter of a
# placeholder as the start of the next sentence. The counter's own period rule
# already ignores a `.` followed by an ASCII letter/digit (so dotted
# identifiers such as `E.164` / `foo.md`, version numbers, decimals and
# e-mail local dots need no mask); the masks below exist for the shapes that
# rule cannot see: punctuation inside code/comments/quotes, URLs and paths
# ending in sentence punctuation, initialisms and abbreviations, ranges whose
# endpoints are decimals, and non-ASCII decimal digits. Every mask has a
# selftest fixture that must fail when the mask is turned into a no-op; a new
# text shape still needs a new fixture (the count is a heuristic, not a
# parser).
_SENTENCE_PLACEHOLDER = "\x01"
_SENTENCE_IMAGE = re.compile(r"!\[[^\]]*\]\([^)]*\)")
_SENTENCE_PAREN_QUOTE = re.compile(r'([（(]\s*)[“"«]([^”"»]*)[”"»]')
_SENTENCE_CODE_SPAN = re.compile(r"(?<!`)(`+)([\s\S]*?)(?<!`)\1(?!`)")
_SENTENCE_BARE_URL = re.compile(r"\b(?:https?|ftp|mailto|file|data):[^\s<>()\[\]]+")
_SENTENCE_PATH = re.compile(r"(?<![\w])/(?:[\w.-]+/)*[\w.-]+")
_SENTENCE_INITIALISM = re.compile(r"(?<![\w])(?:[A-Za-z]\.){2,}")
_SENTENCE_ABBREV_ALWAYS = re.compile(
    r"(?<![\w])(?:"
    r"(?i:e\.g\.|i\.e\.)|cfr?\.|Mrs\.|Mr\.|Ms\.|Dr\.|Prof\.|approx\.|Fig\.|No\."
    r"|p\.\s*ex\.|p\.\s*ej\.|pág\.|núm\."
    r"|т\.\s*е\.|см\.|напр\.|рис\.|стр\.|г\."
    r")"
)
_SENTENCE_ABBREV_MAY_END = re.compile(
    r"(?<![\w])(?:"
    r"etc\.|vs\.|et\s+al\.|art\.|др\.|т\.\s*д\.|т\.\s*п\."
    r")"
)
_SENTENCE_RANGE = re.compile(
    r"(?<![\w.])\d+(?:[.,]\d+)?(?:%|°)?(?:\.\.|…)\d+(?:[.,]\d+)?(?:%|°)?"
)
_SENTENCE_DECIMAL = re.compile(r"(?<![\w.])\d+(?:[.,]\d+)+(?:[A-Za-z%µ]+)?")
_SENTENCE_MARKS = "!?！？؟"
_SENTENCE_START_QUOTES = "\"“「『"
_SENTENCE_BOUNDARY_PUNCT = ".!?！？。،؛;:"


@dataclass
class ProseBlock:
    """One block of one section: lines verbatim, kind by its first line."""

    kind: str  # para | list | table | quote | fence | html | hr
    lines: list[str]
    start: int  # 1-based line of the first line


@dataclass
class ProseSection:
    """One section: level 0 is the preamble before the first heading.
    `heading_text` is the ATX heading's text after the `#` run (empty for the
    preamble); a section entry KEY is a slug of the REFERENCE language's
    heading text, never the section's ordinal position."""

    level: int
    heading_line: int | None
    blocks: list[ProseBlock]
    heading_text: str = ""


def _block_kind(line: str) -> str:
    """The kind a line starts: fence/table/quote/html/hr/list, else para."""
    stripped = line.lstrip()
    if stripped.startswith(("```", "~~~")):
        return "fence"
    if stripped.startswith("|"):
        return "table"
    if stripped.startswith(">"):
        return "quote"
    if stripped.startswith("<!--") or (stripped.startswith("<") and not _AUTOLINK.match(stripped)):
        return "html"
    if _BLOCK_HR.match(stripped):
        return "hr"
    if _BLOCK_LIST.match(stripped):
        return "list"
    return "para"


def _split_prose_sections(text: str) -> list[ProseSection]:
    """Split the document body after its frontmatter into heading sections and
    partition each section into blocks (see the module docstring for the exact
    boundary rules). Fence lines come from `docs_common.scan_fences`, so the
    headings and blank lines inside a fence are never seen here."""
    raw_lines = [line.removesuffix("\r") for line in text.split("\n")]
    body_line = dc.frontmatter_body_line(text)
    fence_close: dict[int, int] = {}
    fence_lines: set[int] = set()
    for fence in dc.scan_fences(text):
        close = fence.line + fence.code.count("\n") + 1
        fence_close[fence.line] = close
        for line_no in range(fence.line, min(close, len(raw_lines)) + 1):
            fence_lines.add(line_no)
    headings: list[tuple[int, int, str]] = []
    for index in range(body_line, len(raw_lines)):
        line_no = index + 1
        if line_no in fence_lines:
            continue
        raw = raw_lines[index]
        stripped = raw.lstrip(" ")
        if len(raw) - len(stripped) <= 3:
            # `docs_common._atx_level` is the engine's `atx_level` port; reusing
            # it keeps the heading rule identical to the block scanner's.
            level = dc._atx_level(stripped)
            if level:
                headings.append((line_no, level, stripped[level:].strip()))

    def split_blocks(first: int, last: int) -> list[ProseBlock]:
        out: list[ProseBlock] = []
        current: list[str] = []
        current_kind = ""
        current_start = 0

        def flush() -> None:
            nonlocal current, current_kind, current_start
            if current:
                out.append(ProseBlock(current_kind, current, current_start))
                current = []
                current_kind = ""
                current_start = 0

        line_no = first
        while line_no <= last:
            raw = raw_lines[line_no - 1]
            if line_no in fence_close:
                flush()
                close = min(fence_close[line_no], last)
                out.append(ProseBlock("fence", raw_lines[line_no - 1 : close], line_no))
                line_no = close + 1
                continue
            if raw.strip() == "":
                flush()
                line_no += 1
                continue
            kind = _block_kind(raw)
            starts_new = not current
            if current and kind in ("list", "table", "quote", "html", "hr"):
                starts_new = kind != current_kind or kind == "hr"
            elif current and current_kind == "table":
                starts_new = True
            if starts_new:
                flush()
                current = [raw]
                current_kind = kind
                current_start = line_no
            else:
                current.append(raw)
            line_no += 1
        flush()
        return out

    sections: list[ProseSection] = []
    first_heading = headings[0][0] if headings else len(raw_lines) + 1
    preamble = split_blocks(body_line + 1, first_heading - 1) if body_line + 1 <= first_heading - 1 else []
    sections.append(ProseSection(0, None, preamble))
    for index, (line_no, level, heading_text) in enumerate(headings):
        end = headings[index + 1][0] - 1 if index + 1 < len(headings) else len(raw_lines)
        blocks = split_blocks(line_no + 1, end) if line_no + 1 <= end else []
        sections.append(ProseSection(level, line_no, blocks, heading_text))
    return sections


def _prose_section_slug(heading_text: str) -> str:
    """The stable KEY of one section: a slug of the reference language's
    heading text (NFKC, markdown markers stripped, lowercased, runs of
    non-Unicode-word characters made `-`, trimmed; an empty slug falls back
    to `sec`). Heading text is used so a synchronized insertion of a new
    section does not renumber the existing ones."""
    normalized = unicodedata.normalize("NFKC", heading_text)
    normalized = normalized.replace("*", "").replace("_", "").replace("`", "")
    normalized = normalized.lower()
    normalized = re.sub(r"[^\w]+", "-", normalized)
    normalized = normalized.strip("-")
    return normalized or "sec"


def _section_keys(ref_sections: list[ProseSection]) -> list[str]:
    """One key per section of the REFERENCE page: `preamble` for the first
    section, then the heading text's slug. A slug that repeats on the page
    takes an occurrence suffix (`#2`, `#3`) in order of appearance; the
    preamble key counts as already taken so a `Preamble` heading becomes
    `preamble#2` instead of colliding with it."""
    keys = ["preamble"]
    seen = {"preamble": 1}
    for section in ref_sections[1:]:
        base = _prose_section_slug(section.heading_text)
        seen[base] = seen.get(base, 0) + 1
        keys.append(base if seen[base] == 1 else f"{base}#{seen[base]}")
    return keys


def _own_section_keys(
    sections: list[ProseSection], taken: list[str] | tuple[str, ...] = ()
) -> list[str]:
    """Fallback keys for translated sections that have NO reference section:
    the translation's own heading text slugged behind an `own-` prefix (so it
    can never collide with a reference key), with the same occurrence `#n`
    suffix for repeated own headings; a candidate that still collides with a
    reference key (`taken`) or an earlier own key takes the next suffix."""
    keys: list[str] = []
    taken_set = set(taken)
    seen: dict[str, int] = {}
    for section in sections:
        base = f"own-{_prose_section_slug(section.heading_text)}"
        occurrence = seen.get(base, 0) + 1
        candidate = base if occurrence == 1 else f"{base}#{occurrence}"
        while candidate in taken_set or candidate in keys:
            occurrence += 1
            candidate = f"{base}#{occurrence}"
        seen[base] = occurrence
        keys.append(candidate)
    return keys


def _strip_prose_markup(text: str) -> str:
    """What a block says once comments, code markers, link targets and emphasis
    markers are removed: used only for the emptiness test."""
    stripped = _HTML_COMMENT.sub("", text)
    stripped = stripped.replace("`", "")
    stripped = _LINK_TARGET.sub("]", stripped)
    return stripped.replace("*", "").replace("_", "")


def _visible_prose_text(block: ProseBlock) -> str:
    """What a block says to a reader once comments, code markers, link
    targets, emphasis markers, quote prefixes and zero-width characters are
    removed."""
    lines = block.lines
    if block.kind == "quote":
        lines = [_QUOTE_PREFIX.sub("", line) for line in lines]
    text = _strip_prose_markup("\n".join(lines))
    for char in "\u200b\ufeff\u200c\u200d":
        text = text.replace(char, "")
    return text


def _prose_alnum_count(block: ProseBlock) -> int:
    """The block's content length for the length-ratio test: visible letters
    and digits only (whitespace and punctuation are typography, and CJK text
    carries no spaces, so raw character counts would rank languages by their
    script instead of by their content)."""
    return sum(1 for char in _visible_prose_text(block) if char.isalnum())


def _prose_block_is_empty(block: ProseBlock) -> bool:
    """A prose block with no letter or digit at all is an empty paragraph (a
    zero-width line, `****`, a lone dash): nothing for a reader to read."""
    return not any(char.isalnum() for char in _visible_prose_text(block))


def _prose_punct_exempt(block: ProseBlock, lang: str) -> tuple[bool, str]:
    """`(True, why)` when a prose block is deliberately exempt from the
    terminal-punctuation test. Four documented shapes: a single bold label
    line, a line that is nothing but Markdown links (a reference line such as
    a license link carries no sentence period), a lead-in ending in `:`, and
    — ja only — a single-line short label paragraph (`JA_SHORT_LABEL_CHARS`)
    carrying at least one non-ASCII letter. The ja exemption is NOT a
    length-ratio exemption: see `_prose_len_ratio_exempt`."""
    last = block.lines[-1].rstrip()
    if block.kind == "quote":
        last = _QUOTE_PREFIX.sub("", last).rstrip()
    stripped = last.strip()
    if not stripped:
        return False, ""
    if _PROSE_LABEL.match(stripped):
        return True, "label"
    if _LINK_ONLY_LINE.match(stripped):
        return True, "link-only"
    if stripped.endswith((":", "：")):
        return True, "lead-in"
    if lang == "ja" and len(block.lines) == 1:
        visible = _visible_prose_text(block).strip()
        if (
            # E: a purely ASCII block is never a ja label — an untranslated
            # English paragraph of <=30 letters is judged, not exempted.
            any(char.isalpha() and not char.isascii() for char in visible)
            and sum(1 for char in visible if char.isalnum()) <= JA_SHORT_LABEL_CHARS
            and not any(char in SENTENCE_END["ja"] for char in visible)
            # A short paragraph that still TRIES to end a sentence with some
            # punctuation is judged by ja's own set, not exempted: `文です.`
            # (an ASCII period) must stay an entry, `保存` (a bare noun
            # phrase) is the label shape this exemption is for.
            and (not visible or visible[-1] not in DEFAULT_SENTENCE_END)
        ):
            return True, "short-label"
    return False, ""


def _prose_len_ratio_exempt(block: ProseBlock, lang: str) -> bool:
    """Whether a block is out of the LENGTH-RATIO pairing by design: bold
    labels, link-only reference lines and lead-ins are typography-short, so a
    ratio on them is noise. The ja short-label exemption is deliberately NOT
    here (D): it spares only the terminal-punctuation test, so a <=30-letter
    clipped paragraph against a long reference is still caught by the ratio."""
    exempt, why = _prose_punct_exempt(block, lang)
    return exempt and why != "short-label"


def _prose_block_ends_sentence(block: ProseBlock, lang: str) -> tuple[bool, str]:
    """`(passes, why)` for one prose block's last line: the documented
    exemptions (`_prose_punct_exempt`), then the language's terminal
    punctuation after closing brackets/quotes and emphasis/code markers are
    stripped."""
    exempt, why = _prose_punct_exempt(block, lang)
    if exempt:
        return True, why
    last = block.lines[-1].rstrip()
    if block.kind == "quote":
        last = _QUOTE_PREFIX.sub("", last).rstrip()
    stripped = last.strip()
    if not stripped:
        return False, "empty-line"
    candidate = stripped
    # A trailing Markdown link must never put its URL characters under the
    # punctuation test: strip link targets first, then let the closing
    # bracket/quote loop take the now-final `]` off (`[text](url)` tests the
    # link TEXT, `[text](url).` still ends on the period).
    candidate = _LINK_TARGET.sub("]", candidate)
    changed = True
    while changed and candidate:
        changed = False
        while candidate and candidate[-1] in _CLOSING_PUNCT:
            candidate = candidate[:-1]
            changed = True
        while candidate and candidate[-1] in "*_`":
            candidate = candidate[:-1]
            changed = True
    if not candidate:
        return False, "markup-only"
    endings = SENTENCE_END.get(lang, DEFAULT_SENTENCE_END)
    return candidate[-1] in endings, candidate[-1]


def _mask_sentence_span(match: re.Match[str]) -> str:
    """Mask a URL/path body while keeping its trailing sentence punctuation:
    the mask must never swallow the `.`/`?`/`!` that ends the sentence
    around it, so `Open https://example.com. Then go.` still counts two
    sentences."""
    value = match.group(0)
    trimmed = value.rstrip(".,;:!?…")
    return f" {_SENTENCE_PLACEHOLDER} " + value[len(trimmed):]


def _mask_abbrev_may_end(match: re.Match[str]) -> str:
    """Mask a sentence-end-capable abbreviation (`etc.`, `vs.`, `art.`,
    `et al.`, `т.д.`): keep its final `.` when the next non-space text
    ends the block or opens a new sentence (uppercase letter / opening quote);
    otherwise mask the whole abbreviation so `etc. and` cannot split the
    sentence."""
    text = match.string
    cursor = match.end()
    while cursor < len(text) and text[cursor].isspace():
        cursor += 1
    if cursor >= len(text) or text[cursor].isupper() or text[cursor] in _SENTENCE_START_QUOTES:
        return _SENTENCE_PLACEHOLDER + "."
    return _SENTENCE_PLACEHOLDER


def _sentence_text(block: ProseBlock) -> str:
    """The block's text prepared for `_prose_sentence_count`: HTML comments,
    images, parenthesized quoted literals, inline code spans and link targets
    are masked, URLs and paths are masked with their trailing sentence
    punctuation kept, initialisms (`U.S.`, `p.m.`, final dot kept at a real
    sentence end), introductory/label abbreviations (`E.g.`, `Dr.`, `Fig.`),
    sentence-end-capable abbreviations, decimal ranges
    (`2.0..3.0`) and decimals (`0.3s`, non-ASCII digits) become
    `_SENTENCE_PLACEHOLDER` (quote prefixes stripped first, emphasis / code
    markers and zero-width characters removed as in every other prose
    helper). Dotted identifiers/versions/e-mails need no mask: the counter's
    period rule ignores a `.` followed by an ASCII letter/digit."""
    lines = block.lines
    if block.kind == "quote":
        lines = [_QUOTE_PREFIX.sub("", line) for line in lines]
    text = "\n".join(lines)
    mark = _SENTENCE_PLACEHOLDER
    text = _HTML_COMMENT.sub(" ", text)
    text = _SENTENCE_IMAGE.sub(f" {mark} ", text)
    text = _SENTENCE_PAREN_QUOTE.sub(lambda match: match.group(1) + mark, text)
    text = _SENTENCE_CODE_SPAN.sub(f" {mark} ", text)
    text = _LINK_TARGET.sub("]", text)
    text = _SENTENCE_BARE_URL.sub(_mask_sentence_span, text)
    text = _SENTENCE_PATH.sub(_mask_sentence_span, text)
    text = _SENTENCE_ABBREV_ALWAYS.sub(f" {mark} ", text)
    text = _SENTENCE_INITIALISM.sub(_mask_abbrev_may_end, text)
    text = _SENTENCE_ABBREV_MAY_END.sub(_mask_abbrev_may_end, text)
    text = _SENTENCE_RANGE.sub(f" {mark} ", text)
    text = _SENTENCE_DECIMAL.sub(f" {mark} ", text)
    for char in "`*_\u200b\u200c\u200d\ufeff":
        text = text.replace(char, "")
    return text


def _is_caseless_letter(char: str) -> bool:
    """A letter from a script without letter case (CJK, kana, Hangul, Arabic):
    it can open a sentence without an uppercase signal, but only when no
    closing quote/bracket separates it from the terminator."""
    return char.isalpha() and not char.isascii() and char.lower() == char.upper()


def _next_content_starts_sentence(text: str, cursor: int, *, closed: bool) -> bool:
    """Whether the text at `cursor` — after a terminator, its consecutive run
    and any closing brackets/quotes — opens a new sentence. `closed` says a
    closing quote/bracket sat between the terminator and `cursor`: a quoted
    label (`"need an account?" link`, `"계정이 필요하신가요?" 링크`,
    `… ) التي`) followed by more prose is a continuation, never a new
    sentence. A letter from a cased script follows the uppercase rule (`? для`
    stays inside the sentence, `? Это` opens); a caseless letter (CJK, kana,
    Hangul, Arabic) can open a sentence only when it is not quoted."""
    length = len(text)
    if cursor >= length:
        return True
    char = text[cursor]
    if char.isspace():
        while cursor < length and text[cursor].isspace():
            cursor += 1
        if cursor >= length:
            return True
        char = text[cursor]
        if char in _CLOSING_PUNCT or char in _SENTENCE_BOUNDARY_PUNCT:
            return False
        if char.isupper() or char.isdigit() or char in _SENTENCE_START_QUOTES:
            return True
        if char.isascii():
            return False
        if _is_caseless_letter(char):
            return not closed
        return False
    if char in _CLOSING_PUNCT or char in _SENTENCE_BOUNDARY_PUNCT:
        return False
    if closed:
        return False
    return _is_caseless_letter(char)


def _terminator_ends_sentence(text: str, index: int) -> bool:
    """`!`, `?`, `！`, `？` and `؟` share one sentence-boundary state
    machine: a consecutive run (`?!`, `！？`) counts once, closing
    brackets/quotes are skipped and remembered, and
    `_next_content_starts_sentence` decides whether the rest opens a new
    sentence. `!=`, `?=`, `<=`, `"?" chip`, `need an account? link`,
    `"which screen is this?":` and localized quoted question labels
    (`「还没有账号？」链接`, `«нужен аккаунт?» или`,
    `"계정이 필요하신가요?" 링크`) are not sentence ends."""
    length = len(text)
    cursor = index + 1
    while cursor < length and text[cursor] in _SENTENCE_MARKS:
        cursor += 1
    closed = False
    while cursor < length and text[cursor] in _CLOSING_PUNCT:
        cursor += 1
        closed = True
    return _next_content_starts_sentence(text, cursor, closed=closed)


def _ellipsis_ends_sentence(text: str, index: int) -> bool:
    """`…` shares the boundary state machine: it closes a sentence only when
    the text after it and any closing brackets/quotes ends or opens a new
    sentence. An enumeration (`Pick a, b, … and pass it.`), an enumeration
    followed by Arabic/Russian words (`… ) التي`, `… ) доходят`) or a
    quoted ellipsis (`"…" 트리거`, `«…» بدل`) is not a sentence end;
    `前文……下一句。` is (direct CJK after the ellipsis closes a sentence)."""
    length = len(text)
    cursor = index + 1
    while cursor < length and text[cursor] == "…":
        cursor += 1
    closed = False
    while cursor < length and text[cursor] in _CLOSING_PUNCT:
        cursor += 1
        closed = True
    return _next_content_starts_sentence(text, cursor, closed=closed)


def _prose_sentence_count(block: ProseBlock, lang: str) -> int:
    """How many sentences the block carries in `lang`: its language's
    terminators (`SENTENCE_END`) over `_sentence_text`, with consecutive
    terminators (`...`, `?!`, `……`) counted once, an ASCII `.` never ending
    inside a word/number, and `…`/`!`/`?`/`！`/`？`/`؟` only at a
    real sentence boundary. A heuristic count, not a syntactic parse (see
    `_sentence_text`)."""
    endings = SENTENCE_END.get(lang, DEFAULT_SENTENCE_END)
    text = _sentence_text(block)
    count = 0
    previous_end = False
    length = len(text)
    for index, char in enumerate(text):
        if char not in endings:
            previous_end = False
            continue
        ends = True
        if char == "…":
            ends = _ellipsis_ends_sentence(text, index)
        elif char == ".":
            following = text[index + 1] if index + 1 < length else ""
            if following.isascii() and (following.isalnum() or following == "_"):
                ends = False
        elif char in _SENTENCE_MARKS:
            if char in "!?":
                if index + 1 < length and text[index + 1] == "=":
                    ends = False
                elif index > 0 and text[index - 1] in "<>=!?":
                    ends = False
                else:
                    ends = _terminator_ends_sentence(text, index)
            else:
                ends = _terminator_ends_sentence(text, index)
        if ends and not previous_end:
            count += 1
        previous_end = ends
    return count


def _list_item_count(block: ProseBlock) -> int:
    """How many list items a `list` block holds: lines that start a list marker
    after leading whitespace (nested items included; continuation lines do not
    count)."""
    return sum(1 for line in block.lines if _BLOCK_LIST.match(line.lstrip()))


def _table_row_count(block: ProseBlock) -> int:
    """How many rows a `table` block holds: lines whose stripped form starts
    with `|`, excluding the `|---|` delimiter row (so the header row counts and
    the separator does not)."""
    count = 0
    for line in block.lines:
        stripped = line.strip()
        if stripped.startswith("|") and not _TABLE_SEPARATOR.match(stripped):
            count += 1
    return count


def prose_parity_entries(
    lang: str,
    text: str,
    *,
    ref_sections: list[ProseSection] | None = None,
    ref_text: str | None = None,
    ref_lang: str = "en",
) -> list[str]:
    """Every prose-parity entry one language's page carries: its heading level
    list against the reference, its per-section block counts, block-kind
    sequences, list-item and table-row counts, paragraph length ratios (or
    the total block count when the heading lists differ), sentence-count
    gaps (only when the translation has fewer sentences than the reference),
    and its own punctuation/emptiness entries. The reference language calls
    it with its own sections too, so its own punctuation is held to the same
    rule."""
    sections = _split_prose_sections(text)
    if ref_sections is None:
        ref_sections = _split_prose_sections(text if ref_text is None else ref_text)
    section_keys = _section_keys(ref_sections)
    own_keys = _own_section_keys(sections[len(ref_sections) :], section_keys)
    got_keys = [
        section_keys[index] if index < len(section_keys) else own_keys[index - len(section_keys)]
        for index in range(len(sections))
    ]
    entries: list[str] = []
    levels = [section.level for section in sections]
    ref_levels = [section.level for section in ref_sections]
    if levels == ref_levels:
        for index, (section, ref_section) in enumerate(zip(sections, ref_sections)):
            key = section_keys[index]
            if len(section.blocks) != len(ref_section.blocks):
                entries.append(f"blocks[{key}]:got={len(section.blocks)},want={len(ref_section.blocks)}")
            kinds = [block.kind for block in section.blocks]
            ref_kinds = [block.kind for block in ref_section.blocks]
            if kinds != ref_kinds:
                got = ",".join(kinds) or "none"
                want = ",".join(ref_kinds) or "none"
                entries.append(f"kinds[{key}]:got={got},want={want}")
            if len(section.blocks) == len(ref_section.blocks) and kinds == ref_kinds:
                # The length ratio is only meaningful between FULLY aligned
                # sections: with unequal counts the pairing is guesswork, and
                # with an equal count but a different KIND SEQUENCE the
                # same-index same-kind pairs are DIFFERENT paragraphs (a
                # permutation pairs a translation with unrelated prose; this
                # tree holds 25 such sections). The blocks/kinds entries
                # already name those sections.
                for block_index, (block, ref_block) in enumerate(zip(section.blocks, ref_section.blocks)):
                    if block.kind != ref_block.kind or block.kind not in ("para", "quote"):
                        continue
                    if _prose_block_is_empty(block) or _prose_block_is_empty(ref_block):
                        continue
                    # Blocks exempt from the ratio by shape (bold labels,
                    # lead-ins, link-only lines) are typography-short; the ja
                    # short-label exemption spares only punctuation, so such a
                    # block still enters the ratio below.
                    if block_index + 1 < len(section.blocks) and section.blocks[block_index + 1].kind == "fence":
                        continue
                    if block_index + 1 < len(ref_section.blocks) and ref_section.blocks[block_index + 1].kind == "fence":
                        continue
                    if _prose_len_ratio_exempt(block, lang) or _prose_len_ratio_exempt(ref_block, ref_lang):
                        continue
                    got_chars = _prose_alnum_count(block)
                    ref_chars = _prose_alnum_count(ref_block)
                    if ref_chars < LEN_RATIO_MIN_REF:
                        continue
                    ratio = got_chars / ref_chars
                    if ratio < LEN_RATIO_MIN or ratio > LEN_RATIO_MAX:
                        entries.append(
                            f"len-ratio[{key}.{block_index}]:got={ratio:.2f},want={LEN_RATIO_MIN:.2f}..{LEN_RATIO_MAX:.2f}"
                        )
                    # Sentence count shares the ratio's pairing eligibility
                    # (the loop's filters above) and additionally requires
                    # BOTH blocks to pass the terminal-punctuation test: a
                    # block the punct rule already names has a broken boundary
                    # and counting its sentences would double-flag it. Only
                    # the GAP direction is limited (got < want): ja/ko split
                    # one English sentence into several as normal translation
                    # grammar (ja 1382, ko 1051 pairs on this tree), so strict
                    # equality would flood the baseline with 2507 entries
                    # (97.0% of them ja+ko). The gap direction keeps the 62
                    # honest entries (47 real dropped sentences plus 15 legal
                    # two-into-one merges registered as translation-style
                    # differences); got/want in the entry makes a further
                    # deletion ratchet.
                    block_ends, _ = _prose_block_ends_sentence(block, lang)
                    ref_ends, _ = _prose_block_ends_sentence(ref_block, ref_lang)
                    if block_ends and ref_ends:
                        got_sentences = _prose_sentence_count(block, lang)
                        ref_sentences = _prose_sentence_count(ref_block, ref_lang)
                        if got_sentences > 0 and ref_sentences > 0 and got_sentences < ref_sentences:
                            entries.append(
                                f"sentences[{key}.{block_index}]:got={got_sentences},want={ref_sentences}"
                            )
            got_items = sum(_list_item_count(block) for block in section.blocks if block.kind == "list")
            want_items = sum(_list_item_count(block) for block in ref_section.blocks if block.kind == "list")
            if got_items != want_items:
                entries.append(f"list-items[{key}]:got={got_items},want={want_items}")
            got_rows = sum(_table_row_count(block) for block in section.blocks if block.kind == "table")
            want_rows = sum(_table_row_count(block) for block in ref_section.blocks if block.kind == "table")
            if got_rows != want_rows:
                entries.append(f"table-rows[{key}]:got={got_rows},want={want_rows}")
    else:
        for index in range(min(len(levels), len(ref_levels))):
            if levels[index] != ref_levels[index]:
                entries.append(f"headings[{section_keys[index]}]:got={levels[index]},want={ref_levels[index]}")
        for index in range(len(ref_levels), len(levels)):
            entries.append(f"headings[{got_keys[index]}]:got={levels[index]},want=none")
        for index in range(len(levels), len(ref_levels)):
            entries.append(f"headings[{section_keys[index]}]:got=none,want={ref_levels[index]}")
        got_total = sum(len(section.blocks) for section in sections)
        want_total = sum(len(section.blocks) for section in ref_sections)
        if got_total != want_total:
            entries.append(f"blocks-total:got={got_total},want={want_total}")
    for index, section in enumerate(sections):
        key = got_keys[index]
        for block_index, block in enumerate(section.blocks):
            if block.kind not in ("para", "quote"):
                continue
            if _prose_block_is_empty(block):
                entries.append(f"empty[{key}.{block_index}]:{block.kind}")
                continue
            # A paragraph right before a fence is a sentence the fence
            # interrupts; its continuation after the fence closes it.
            if block_index + 1 < len(section.blocks) and section.blocks[block_index + 1].kind == "fence":
                continue
            ok, why = _prose_block_ends_sentence(block, lang)
            if not ok:
                entries.append(f"punct[{key}.{block_index}]:{why!r}")
    return entries


def prose_parity_pairs(root: Path, files: list[Path] | None) -> tuple[dict[str, dict[str, Path]], dict[str, list[str]]]:
    """`(relative path → language → file, page languages)` for every
    `docs/<locale>/<path>`. The paired map holds the paths that exist in two
    or more languages; the second map records EVERY candidate path's sorted
    language list (single-language paths included) so the baseline can ratchet
    the tree's language coverage. With `--files` the relative paths are
    exactly the given files' paths, expanded to every language copy on disk
    — the coverage map then covers only the selection and the caller must not
    compare it against the tree-wide baseline."""
    docs = root / DOCS_DIRNAME
    docs_root = root.resolve()
    groups: dict[str, dict[str, Path]] = {}
    if files:
        selected: set[str] = set()
        for given in files:
            path = given if given.is_absolute() else Path.cwd() / given
            resolved = path.resolve()
            try:
                parts = resolved.relative_to(docs_root).parts
            except ValueError as exc:
                raise DocError("not a markdown file under docs/<locale>/", resolved) from exc
            if not resolved.is_file() or resolved.suffix != ".md" or len(parts) < 3 or parts[0] != DOCS_DIRNAME:
                raise DocError("not a markdown file under docs/<locale>/", resolved)
            selected.add("/".join(parts[2:]))
        candidate_paths = sorted(selected)
        for rel in candidate_paths:
            variants: dict[str, Path] = {}
            if docs.is_dir():
                for entry in sorted(docs.iterdir(), key=lambda entry: entry.name):
                    if not entry.is_dir() or entry.name.startswith("."):
                        continue
                    candidate = entry / rel
                    if candidate.is_file():
                        variants[entry.name] = candidate
            if variants:
                groups[rel] = variants
    else:
        for path in dc.iter_markdown(docs):
            try:
                parts = path.resolve().relative_to(docs_root).parts
            except ValueError:
                continue
            if len(parts) >= 3 and parts[0] == DOCS_DIRNAME:
                groups.setdefault("/".join(parts[2:]), {})[parts[1]] = path
        candidate_paths = sorted(groups)
    paired = {rel: variants for rel, variants in groups.items() if len(variants) >= 2}
    presence = {rel: sorted(variants) for rel, variants in groups.items()}
    return paired, presence


def collect_prose_parity(groups: dict[str, dict[str, Path]], site: Site) -> tuple[dict[str, dict[str, list[str]]], list[str], int, int]:
    """`(gaps, broken, compared paths, compared files)` over the paired pages.
    `gaps[relative path][language]` is that language's entry list; the
    reference language (`site.default` when present, else the first language)
    is also tested for its own punctuation and emptiness."""
    gaps: dict[str, dict[str, list[str]]] = {}
    broken: list[str] = []
    compared_paths = 0
    compared_files = 0
    for rel in sorted(groups):
        variants = groups[rel]
        compared_paths += 1
        compared_files += len(variants)
        ref_lang = site.default if site.default in variants else sorted(variants)[0]
        try:
            ref_text = variants[ref_lang].read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as exc:
            broken.append(f"docs/{ref_lang}/{rel}: cannot read as UTF-8 ({exc.__class__.__name__})")
            continue
        ref_sections = _split_prose_sections(ref_text)
        for lang in sorted(variants):
            path = variants[lang]
            if lang == ref_lang:
                text = ref_text
            else:
                try:
                    text = path.read_text(encoding="utf-8")
                except (OSError, UnicodeDecodeError) as exc:
                    broken.append(f"docs/{lang}/{rel}: cannot read as UTF-8 ({exc.__class__.__name__})")
                    continue
            entries = prose_parity_entries(lang, text, ref_sections=ref_sections, ref_lang=ref_lang)
            if entries:
                gaps.setdefault(rel, {})[lang] = entries
    return gaps, broken, compared_paths, compared_files


PAGE_LANGUAGES_KEY = "page-languages"


def presence_losses(old: dict[str, list[str]], new: dict[str, list[str]]) -> list[str]:
    """The `languages: …` lines a coverage rewrite would LOSE (a language
    copy deleted, a page deleted, or a page dropped to one language). This is
    the widening half of the coverage ratchet: recording it needs
    `--allow-widen`, because it freezes a tree that reads less than the one
    the baseline was written from."""
    out: list[str] = []
    for rel in sorted(old):
        lost = sorted(set(old[rel]) - set(new.get(rel, [])))
        if lost:
            out.append(f"languages: {rel}: lost {','.join(lost)}")
    return out


def presence_registrations(old: dict[str, list[str]], new: dict[str, list[str]]) -> list[str]:
    """The brand-new single-language pages. Registration, not widening: the
    page did not exist when the baseline was written, so recording it is the
    `--tighten` path the failure message names — no flag needed (a check
    still fails on it until that tighten runs)."""
    out: list[str] = []
    for rel, langs in sorted(new.items()):
        if len(langs) == 1 and rel not in old:
            out.append(
                f"languages: {rel}: new single-language page (docs/{langs[0]}/{rel}) — "
                "register it with --tighten or translate it"
            )
    return out


def presence_baseline_added(
    old: dict[str, list[str]], new: dict[str, list[str]]
) -> list[str]:
    """Everything a check fails on: the coverage losses plus the brand-new
    single-language pages (`presence_losses` + `presence_registrations`)."""
    return presence_losses(old, new) + presence_registrations(old, new)


def presence_ratchet(old: dict[str, list[str]], new: dict[str, list[str]]) -> list[str]:
    """The coverage GAINS: a translation added to a page, a single-language
    page that grew its translations, or a new paired page. Informational —
    the next `--tighten` records them. A brand-new single-language page is
    not a gain (it is already flagged as unregistered)."""
    out: list[str] = []
    for rel in sorted(new):
        if rel not in old and len(new[rel]) == 1:
            continue
        gained = sorted(set(new[rel]) - set(old.get(rel, [])))
        if gained:
            out.append(f"ratchet: languages: {rel}: gained {','.join(gained)}")
    return out


def load_prose_parity_baseline(
    path: Path, *, allow_legacy: bool = False
) -> tuple[dict[str, dict[str, list[str]]], dict[str, list[str]]]:
    """`(pages, page languages)` from the baseline: the page map as
    `relative path → language → entry list`, plus the registered coverage map
    under the top-level `page-languages` key (a missing key — a baseline from
    before the coverage ratchet existed — reads as an empty map). The
    top-level `entry-key-format` marker must equal `PROSE_ENTRY_KEY_FORMAT`;
    a baseline without it (an old ordinal-keyed file) is a DocError carrying
    the migration instruction, not a silent 1527-entry diff. `allow_legacy`
    lets `--tighten` READ the old file so the migration rewrite can compare
    its coverage and then write the new format. A missing or malformed
    baseline is a DocError (exit 2), never an empty allowance."""
    try:
        raw = path.read_text(encoding="utf-8")
    except FileNotFoundError as exc:
        raise DocError("no prose parity baseline — generate it once with `check-prose-parity --tighten`", path) from exc
    except (OSError, UnicodeDecodeError) as exc:
        raise DocError(f"cannot read: {exc}", path) from exc
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise DocError(f"invalid JSON: {exc}", path) from exc
    if not isinstance(data, dict):
        raise DocError("must be a JSON object of page path → language → entry list", path)
    raw_format = data.pop(ENTRY_KEY_FORMAT_KEY, None)
    if raw_format != PROSE_ENTRY_KEY_FORMAT and not allow_legacy:
        raise DocError(
            f"entry-key format {raw_format!r} is not {PROSE_ENTRY_KEY_FORMAT!r} — "
            "migrate the baseline once with `check-prose-parity --tighten --allow-widen`",
            path,
        )
    raw_presence = data.pop(PAGE_LANGUAGES_KEY, {})
    if not isinstance(raw_presence, dict) or not all(
        isinstance(rel, str) and isinstance(langs, list) and all(isinstance(lang, str) for lang in langs)
        for rel, langs in raw_presence.items()
    ):
        raise DocError(f"`{PAGE_LANGUAGES_KEY}` must map each page path to a list of language names", path)
    for rel, langs in data.items():
        if not isinstance(rel, str) or not isinstance(langs, dict):
            raise DocError("must be a JSON object of page path → language → entry list", path)
        for lang, entries in langs.items():
            if not isinstance(lang, str) or not isinstance(entries, list) or not all(isinstance(entry, str) for entry in entries):
                raise DocError(f"`{rel}` must map each language to a list of entry strings", path)
    pages = {rel: {lang: list(entries) for lang, entries in langs.items()} for rel, langs in data.items()}
    presence = {rel: list(langs) for rel, langs in raw_presence.items()}
    return pages, presence


def write_prose_parity_baseline(
    path: Path, gaps: dict[str, dict[str, list[str]]], presence: dict[str, list[str]]
) -> None:
    body: dict = {
        ENTRY_KEY_FORMAT_KEY: PROSE_ENTRY_KEY_FORMAT,
        PAGE_LANGUAGES_KEY: {rel: sorted(langs) for rel, langs in sorted(presence.items())},
        **{
            rel: {lang: sorted(entries) for lang, entries in sorted(langs.items()) if entries}
            for rel, langs in sorted(gaps.items())
            if any(langs.values())
        },
    }
    path.write_text(json.dumps(body, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def compare_prose_baseline(
    baseline: dict[str, dict[str, list[str]]], gaps: dict[str, dict[str, list[str]]]
) -> tuple[list[str], list[str], list[str]]:
    """`(added lines, ratchet lines, duplicate lines)` — the exact comparison
    `check-prose-parity` prints. Added entries fail; closed entries only print
    a ratchet line; duplicate baseline entries fail."""
    added: list[str] = []
    tightened: list[str] = []
    duplicates: list[str] = []
    for rel in sorted(gaps):
        allowed_langs = baseline.get(rel, {})
        for lang in sorted(gaps[rel]):
            allowed = set(allowed_langs.get(lang, []))
            for entry in gaps[rel][lang]:
                if entry not in allowed:
                    added.append(f"+ {rel} [{lang}]: {entry}")
        for lang in sorted(allowed_langs):
            current = set(gaps[rel].get(lang, []))
            for entry in sorted(allowed_langs[lang]):
                if entry not in current:
                    tightened.append(f"ratchet: {rel} [{lang}]: {entry} 可收紧")
    for rel in sorted(baseline):
        if rel in gaps:
            continue
        for lang in sorted(baseline[rel]):
            for entry in sorted(baseline[rel][lang]):
                tightened.append(f"ratchet: {rel} [{lang}]: {entry} 可收紧")
    for rel in sorted(baseline):
        for lang in sorted(baseline[rel]):
            seen: set[str] = set()
            for entry in baseline[rel][lang]:
                if entry in seen:
                    duplicates.append(f"duplicate: {rel} [{lang}]: {entry}")
                seen.add(entry)
    return added, tightened, duplicates


def prose_baseline_added(
    old: dict[str, dict[str, list[str]]], new: dict[str, dict[str, list[str]]]
) -> list[str]:
    """The `+ path [lang]: entry` lines a baseline rewrite would ADD; a
    baseline may only shrink unless `--allow-widen` is said out loud."""
    out: list[str] = []
    for rel in sorted(new):
        for lang in sorted(new[rel]):
            allowed = set(old.get(rel, {}).get(lang, []))
            for entry in new[rel][lang]:
                if entry not in allowed:
                    out.append(f"+ {rel} [{lang}]: {entry}")
    return out


def _prose_parity_counts(gaps: dict[str, dict[str, list[str]]]) -> tuple[int, int]:
    return len(gaps), sum(len(entries) for langs in gaps.values() for entries in langs.values())


def check_prose_parity(
    groups: dict[str, dict[str, Path]],
    site: Site,
    baseline_path: Path = PROSE_PARITY_BASELINE,
    *,
    scope_note: str = "every docs/<locale>/<path> present in 2+ languages",
    scope_filter: set[str] | None = None,
    presence: dict[str, list[str]] | None = None,
) -> int:
    """0 clean, 1 a new/unreadable/duplicate entry or a lost language copy,
    2 a missing or unusable baseline. With `--files` (`scope_filter` = the
    selected relative paths) the baseline entries of the other pages belong to
    another run and are not reported as ratchets or as a BLIND baseline, and
    the coverage map (`presence`) is not compared either — a selection does
    not see the whole tree."""
    baseline, baseline_presence = load_prose_parity_baseline(baseline_path)
    if scope_filter is not None:
        baseline = {rel: langs for rel, langs in baseline.items() if rel in scope_filter}
    gaps, broken, compared_paths, compared_files = collect_prose_parity(groups, site)
    for line in broken:
        print(f"error: {line}")
    added, tightened, duplicates = compare_prose_baseline(baseline, gaps)
    if presence is not None:
        added = added + [f"+ {line}" for line in presence_baseline_added(baseline_presence, presence)]
        tightened = tightened + presence_ratchet(baseline_presence, presence)
    for line in added:
        print(line)
    for line in tightened:
        print(line)
    for line in duplicates:
        print(line)
    gap_pages, gap_entries = _prose_parity_counts(gaps)
    scope = (
        f"{compared_paths} paired path(s) / {compared_files} file(s) compared "
        f"(scope: {scope_note})"
    )
    if added or broken or duplicates:
        print(
            f"docs_fences: check-prose-parity FAILED — {len(added)} new entry(s), {len(broken)} unreadable page(s), "
            f"{len(duplicates)} duplicate(s); {scope}; {gap_pages} page(s) with a known gap ({gap_entries} entry(s))"
        )
        return 1
    baseline_pages = len([rel for rel, langs in baseline.items() if any(langs.values())])
    if baseline_pages and not gaps:
        print(f"docs_fences: check-prose-parity BLIND — baseline lists {baseline_pages} page(s) but the tree reports zero gaps")
        return 1
    print(f"docs_fences: check-prose-parity OK — {scope}; {gap_pages} page(s) with a known gap ({gap_entries} entry(s))")
    return 0


def tighten_prose_parity(
    groups: dict[str, dict[str, Path]],
    site: Site,
    baseline_path: Path = PROSE_PARITY_BASELINE,
    *,
    allow_widen: bool = False,
    scope_note: str = "every docs/<locale>/<path> present in 2+ languages",
    presence: dict[str, list[str]] | None = None,
) -> int:
    """Rewrite the baseline to the tree as it stands — a human decision, never
    CI. An unreadable page refuses the write (a baseline written now would
    freeze the blindness); a rewrite that would grant an entry the baseline
    does not have, or LOSE coverage the baseline registered (a deleted
    translation, a page dropped to one language, a deleted page), needs
    `--allow-widen`. New coverage and new single-language pages record
    without a flag. No baseline yet is a first write. An old baseline whose
    `entry-key-format` marker differs is read through `allow_legacy` only so
    this rewrite can migrate it (its entries all count as additions, so the
    migration needs `--allow-widen`)."""
    gaps, broken, compared_paths, compared_files = collect_prose_parity(groups, site)
    for line in broken:
        print(f"error: {line}")
    if broken:
        print(
            f"docs_fences: check-prose-parity tighten REFUSED — {len(broken)} unreadable page(s); "
            "a baseline written now would freeze the blindness"
        )
        return 1
    first_write = not baseline_path.exists()
    old, old_presence = ({}, {}) if first_write else load_prose_parity_baseline(baseline_path, allow_legacy=True)
    # Widening is content (a gap entry the baseline does not have) plus
    # coverage LOSSES. Registering a brand-new single-language page is
    # neither: the page did not exist at baseline time, so recording it is
    # the registration path the failure message names — flag-free.
    added = [] if first_write else prose_baseline_added(old, gaps)
    if not first_write and presence is not None:
        added = added + presence_losses(old_presence, presence)
    old_pages, old_entries = _prose_parity_counts(old)
    new_pages, new_entries = _prose_parity_counts(gaps)
    if added and not allow_widen:
        for line in added:
            print(line)
        print(
            f"docs_fences: check-prose-parity tighten REFUSED — the rewrite would ADD {len(added)} entry(s) "
            f"({old_pages} page(s)/{old_entries} entry(s) → {new_pages}/{new_entries}); "
            "fix the gaps instead, or pass --allow-widen to widen on purpose"
        )
        return 1
    write_prose_parity_baseline(baseline_path, gaps, presence or {})
    print(
        f"docs_fences: check-prose-parity baseline rewritten — {compared_paths} paired path(s)/{compared_files} file(s) "
        f"compared (scope: {scope_note}); {old_pages}→{new_pages} page(s) with a gap, "
        f"{old_entries}→{new_entries} entry(s) → {baseline_path}"
        + (" (WIDENED: --allow-widen)" if added else "")
    )
    return 0


def run_prose_parity(
    root: Path,
    files: list[Path] | None,
    *,
    tighten: bool,
    allow_widen: bool,
    baseline_path: Path,
) -> int:
    if tighten and files:
        raise DocError("--tighten reads the whole tree; --files would drop the other pages from the baseline")
    site = load_site(root)
    groups, presence = prose_parity_pairs(root, files)
    skipped = len(presence) - len(groups)
    if files:
        scope_note = f"--files selection expanded to every language copy; {skipped} single-language path(s) skipped"
    else:
        scope_note = f"every docs/<locale>/<path> present in 2+ languages; {skipped} single-language path(s) skipped"
    if tighten:
        return tighten_prose_parity(
            groups, site, baseline_path, allow_widen=allow_widen, scope_note=scope_note, presence=presence
        )
    return check_prose_parity(
        groups,
        site,
        baseline_path,
        scope_note=scope_note,
        scope_filter=set(groups) if files else None,
        presence=None if files else presence,
    )


def prose_parity_selftest() -> int:
    """The prose-parity gate's own pins, offline: each rule has a positive and
    a negative fixture (missing/extra paragraph, empty paragraph, missing and
    changed heading, wrong sentence ending per language, exemptions, sentence
    count gap direction and its masking shapes, baseline hit/ratchet/widening)."""
    failures = 0
    cases = 0

    def check(name: str, got: object, want: object) -> None:
        nonlocal failures, cases
        cases += 1
        if got != want:
            failures += 1
            print(f"error: prose-parity selftest: {name}: got {got!r}, wanted {want!r}")

    # One clean page shape in all nine languages: title, section, paragraph,
    # list, fence containing a fake heading, table, closing paragraph.
    normal = {
        "en": "# Demo\n\n## Shape\n\nThe section explains the rule.\n\n- A list item\n\n```text\n# not a heading\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nA closing sentence.\n",
        "es": "# Demo\n\n## Shape\n\nLa sección explica la regla.\n\n- Un elemento de lista\n\n```text\n# not a heading\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nUna frase final.\n",
        "fr": "# Demo\n\n## Shape\n\nLa section explique la règle.\n\n- Un élément de liste\n\n```text\n# not a heading\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nUne phrase finale.\n",
        "ru": "# Demo\n\n## Shape\n\nРаздел объясняет правило.\n\n- Элемент списка\n\n```text\n# not a heading\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nЗаключительное предложение.\n",
        "ko": "# Demo\n\n## Shape\n\n섹션은 규칙을 설명합니다.\n\n- 목록 항목\n\n```text\n# not a heading\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n마지막 문장.\n",
        "zh-Hans": "# Demo\n\n## Shape\n\n这一节说明规则。\n\n- 一个列表项\n\n```text\n# not a heading\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n一句结尾的话。\n",
        "zh-Hant": "# Demo\n\n## Shape\n\n這一節說明規則。\n\n- 一個清單項目\n\n```text\n# not a heading\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n一句結尾的話。\n",
        "ja": "# Demo\n\n## Shape\n\nこの節は規則を説明します。\n\n- リスト項目\n\n```text\n# not a heading\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n最後の文です。\n",
        "ar": "# Demo\n\n## Shape\n\nهذا القسم يشرح القاعدة.\n\n- عنصر قائمة\n\n```text\n# not a heading\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nجملة أخيرة.\n",
    }
    ref_sections = _split_prose_sections(normal["en"])
    for lang, text in normal.items():
        check(f"normal nine-language page ({lang})", prose_parity_entries(lang, text, ref_sections=ref_sections), [])

    zh = normal["zh-Hans"]
    check(
        "a deleted paragraph changes the block count",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。\n\n", ""), ref_sections=ref_sections),
        ["blocks[shape]:got=4,want=5", "kinds[shape]:got=list,fence,table,para,want=para,list,fence,table,para"],
    )
    check(
        "an added paragraph changes the block count",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。\n\n", "这一节说明规则。\n\n额外一段。\n\n"), ref_sections=ref_sections),
        ["blocks[shape]:got=6,want=5", "kinds[shape]:got=para,para,list,fence,table,para,want=para,list,fence,table,para"],
    )
    check(
        "an empty paragraph is caught",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。", "\u200b"), ref_sections=ref_sections),
        ["empty[shape.0]:para"],
    )
    check(
        "a markup-only paragraph is empty",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。", "**"), ref_sections=ref_sections),
        ["empty[shape.0]:para"],
    )
    check(
        "a paragraph without sentence punctuation is caught",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。", "这一节说明规则"), ref_sections=ref_sections),
        ["punct[shape.0]:'则'"],
    )
    check(
        "a paragraph ending in another language's punctuation is caught",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。", "这一节说明规则."), ref_sections=ref_sections),
        ["punct[shape.0]:'.'"],
    )
    check(
        "a fake heading inside a fence is ignored",
        prose_parity_entries(
            "zh-Hans",
            zh.replace("```text\n# not a heading\n```", "```text\n# 假标题\n## 假标题\n```"),
            ref_sections=ref_sections,
        ),
        [],
    )

    # Block kinds, list items and table rows are compared per section too, not
    # only the block count.
    kind_ref = "# T\n\n## S\n\nA sentence.\n\n- item\n"
    check(
        "a same-count para/list swap changes the kind sequence",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n- 项。\n\n一句话。\n",
            ref_sections=_split_prose_sections(kind_ref),
        ),
        ["kinds[s]:got=list,para,want=para,list"],
    )
    para_ref = "# T\n\n## S\n\nA sentence.\n"
    check(
        "an HTML comment placeholder is not a paragraph",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n<!-- 隐藏的句子。 -->\n",
            ref_sections=_split_prose_sections(para_ref),
        ),
        ["kinds[s]:got=html,want=para"],
    )
    list_ref = "# T\n\n## S\n\n- one\n- two\n- three\n"
    check(
        "a deleted list item changes the list-item count",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n- 一。\n- 二。\n",
            ref_sections=_split_prose_sections(list_ref),
        ),
        ["list-items[s]:got=2,want=3"],
    )
    table_ref = "# T\n\n## S\n\n| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\n"
    check(
        "a deleted table row changes the table-row count",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n| a | b |\n|---|---|\n| 1 | 2 |\n",
            ref_sections=_split_prose_sections(table_ref),
        ),
        ["table-rows[s]:got=2,want=3"],
    )
    nested_ref = "# T\n\n## S\n\n- one\n  - sub one\n  - sub two\n- two\n"
    check(
        "a deleted nested list item changes the list-item count",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n- 一\n  - 子一\n- 二\n",
            ref_sections=_split_prose_sections(nested_ref),
        ),
        ["list-items[s]:got=3,want=4"],
    )

    # The heading list: missing, level-changed and extra headings.
    head_ref = "# T\n\n## A\n\nOne sentence.\n\n## B\n\nAnother one.\n"
    head_sections = _split_prose_sections(head_ref)
    check(
        "a missing heading is caught",
        prose_parity_entries("en", head_ref.replace("## B\n\n", ""), ref_sections=head_sections),
        ["headings[b]:got=none,want=2"],
    )
    check(
        "a changed heading level is caught",
        prose_parity_entries("en", head_ref.replace("## B", "### B"), ref_sections=head_sections),
        ["headings[b]:got=3,want=2"],
    )
    check(
        "an extra heading is caught",
        prose_parity_entries("en", head_ref + "\n## C\n", ref_sections=head_sections),
        ["headings[own-c]:got=2,want=none"],
    )

    # Each language's own terminal punctuation, positive and negative.
    punctuation_cases = [
        ("en", "Sentence."),
        ("es", "Frase."),
        ("fr", "Phrase."),
        ("ru", "Фраза."),
        ("ko", "문장."),
        ("zh-Hans", "句子。"),
        ("zh-Hant", "句子。"),
        ("ja", "文です。"),
        ("ar", "جملة."),
        ("ar", "سؤال؟"),
    ]
    for lang, sentence in punctuation_cases:
        doc = f"# T\n\n## S\n\n{sentence}\n"
        check(
            f"terminal punctuation accepted ({lang}: {sentence[-1]})",
            prose_parity_entries(lang, doc, ref_sections=_split_prose_sections(doc)),
            [],
        )
    wrong_cases = [
        ("en", "句子。"),
        ("zh-Hans", "句子."),
        ("zh-Hant", "句子."),
        ("ja", "文です."),
        ("ko", "문장。"),
        ("ar", "جملة。"),
    ]
    for lang, sentence in wrong_cases:
        doc = f"# T\n\n## S\n\n{sentence}\n"
        check(
            f"terminal punctuation rejected ({lang}: {sentence[-1]})",
            prose_parity_entries(lang, doc, ref_sections=_split_prose_sections(doc)),
            [f"punct[s.0]:{sentence[-1]!r}"],
        )

    # Exemptions: bold labels, lead-ins, a paragraph before a fence, structural
    # blocks, and a closing quote/bracket after the period.
    exemptions = (
        "# T\n\n## S\n\n**Props**\n\n**Props** — `Demo`\n\n**Definition**: a value\n\n"
        "Lead in:\n\n- an item (with a note)\n\n- item two\n\nBefore a fence\n\n"
        "```text\ncode\n```\n\nAfter the fence (done.)\n\n> A quoted sentence.\n\n"
        "| a | b |\n|---|---|\n| 1 | 2 |\n"
    )
    check(
        "labels, lead-ins, fences, lists, tables and closing brackets pass",
        prose_parity_entries("en", exemptions, ref_sections=_split_prose_sections(exemptions)),
        [],
    )
    quote_bad = "# T\n\n## S\n\n> A quoted sentence without an end\n"
    check(
        "a blockquote without sentence punctuation is caught",
        prose_parity_entries("en", quote_bad, ref_sections=_split_prose_sections(quote_bad)),
        ["punct[s.0]:'d'"],
    )

    # The paragraph length ratio: a dropped sentence collapses the length
    # while block counts and the final period stay intact; the band catches
    # it without sentence-level alignment. (The nine-language `normal` page
    # above doubles as the floor positive: its tightest translation sits at
    # 0.28 of the reference, inside the band.)
    ratio_ref = "# T\n\n## S\n\nThe component resolves its breakpoints at runtime and renders the matching branch on every update.\n"
    ratio_sections = _split_prose_sections(ratio_ref)
    check(
        "a translation that lost most of its paragraph is caught by the length ratio",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n组件按断点渲染。\n",
            ref_sections=ratio_sections,
            ref_lang="en",
        ),
        ["len-ratio[s.0]:got=0.08,want=0.24..4.00"],
    )
    check(
        "a translation far longer than its reference is caught by the length ratio",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n这一句话把完整的说明都写进来了所以长度超标很多倍所以又要再抓一次了。\n",
            ref_sections=_split_prose_sections("# T\n\n## S\n\nGo and run.\n"),
            ref_lang="en",
        ),
        ["len-ratio[s.0]:got=4.12,want=0.24..4.00"],
    )
    check(
        "a lead-in with a much shorter translation is not a length-ratio hit",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n配置项如下：\n",
            ref_sections=_split_prose_sections("# T\n\n## S\n\nHere is everything to configure for this component:\n"),
            ref_lang="en",
        ),
        [],
    )

    # A Markdown autolink is inline link text: a paragraph that continues
    # with one stays ONE paragraph, and a real HTML tag still starts an html
    # block.
    autolink_ref = "# T\n\n## S\n\nThe framework hosts the components; see\n<https://github.com/example/project> for the current API. Nothing else changed here.\n"
    check(
        "a paragraph continuing with an autolink stays one paragraph",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n框架承载了这些组件的宿主职责；详情见当前 API 文档页面。除此之外这里没有任何其他变化。\n",
            ref_sections=_split_prose_sections(autolink_ref),
            ref_lang="en",
        ),
        [],
    )
    check(
        "a real HTML tag still starts an html block",
        prose_parity_entries(
            "en",
            "# T\n\n## S\n\nA sentence.\n<div>placeholder</div>\n",
            ref_sections=_split_prose_sections("# T\n\n## S\n\nA sentence.\n"),
            ref_lang="en",
        ),
        ["blocks[s]:got=2,want=1", "kinds[s]:got=para,html,want=para"],
    )

    # A link-only line is a reference, not a sentence; a sentence that merely
    # ENDS with a link is still judged (by its link text, never the URL).
    license_line = "# T\n\n## S\n\n[Synthetic Source License (SySL), Version 1.0](../../../LICENSE)\n"
    check(
        "a link-only paragraph is exempt from terminal punctuation",
        prose_parity_entries("en", license_line, ref_sections=_split_prose_sections(license_line)),
        [],
    )
    check(
        "a sentence ending with a link is judged by its link text",
        prose_parity_entries(
            "en",
            "# T\n\n## S\n\nDownload the guide [here](guide.md)\n",
            ref_sections=_split_prose_sections("# T\n\n## S\n\nDownload the guide [here](guide.md)\n"),
        ),
        ["punct[s.0]:'e'"],
    )

    # The ja short-label exemption is ja-only and never swallows a wrong
    # sentence ending (`文です.` above already pins that path).
    ja_label = "# T\n\n## S\n\n小さな導入\n"
    check(
        "a short ja label paragraph is exempt",
        prose_parity_entries("ja", ja_label, ref_sections=_split_prose_sections(ja_label)),
        [],
    )
    en_lead = "# T\n\n## S\n\nA short lead\n"
    check(
        "the short-label exemption does not apply to en",
        prose_parity_entries("en", en_lead, ref_sections=_split_prose_sections(en_lead)),
        ["punct[s.0]:'d'"],
    )
    ja_long = "# T\n\n## S\n\nリストの枝は二つ、それぞれの枝は独立に畳みと展開を持って画面の幅に従って切り替わります\n"
    check(
        "a long ja paragraph without sentence punctuation is still caught",
        prose_parity_entries("ja", ja_long, ref_sections=_split_prose_sections(ja_long)),
        ["punct[s.0]:'す'"],
    )
    # The ja label bound is pinned from BOTH sides: 26 letters is a legitimate
    # label (exempt — the bound must not tighten below it), 34 letters is past
    # JA_SHORT_LABEL_CHARS (entry — the bound must not loosen past it).
    ja_label_26 = "# T\n\n## S\n\nリストの枝は二つ、それぞれの枝は独立に畳みと展開を持つ\n"
    check(
        "a 26-letter ja label stays exempt (bound not tightened below it)",
        prose_parity_entries("ja", ja_label_26, ref_sections=_split_prose_sections(ja_label_26)),
        [],
    )
    ja_para_34 = "# T\n\n## S\n\nリストの枝は二つ、それぞれの枝は独立に畳みと展開を持って画面で切替わる\n"
    check(
        "a 34-letter ja paragraph is past the label bound (bound not loosened)",
        prose_parity_entries("ja", ja_para_34, ref_sections=_split_prose_sections(ja_para_34)),
        ["punct[s.0]:'る'"],
    )
    # E: a short-label block must carry at least one non-ASCII letter. A pure
    # ASCII block of <=30 letters is judged (punct red), while the mixed
    # `行: MenuItem と SubMenu` shape keeps its label exemption.
    ja_ascii = "# T\n\n## S\n\nSee the guide\n"
    check(
        "a pure-ASCII short block is not a ja label (E)",
        prose_parity_entries("ja", ja_ascii, ref_sections=_split_prose_sections(ja_ascii)),
        ["punct[s.0]:'e'"],
    )
    ja_mixed = "# T\n\n## S\n\n行: MenuItem と SubMenu\n"
    check(
        "a ja label carrying an ASCII identifier stays exempt (E)",
        prose_parity_entries("ja", ja_mixed, ref_sections=_split_prose_sections(ja_mixed)),
        [],
    )
    # H: the short-label exemption is single-line only — a wrapped/clipped
    # paragraph is judged, a single-line label stays exempt.
    ja_multiline = "# T\n\n## S\n\n短い行\nもう一行\n"
    check(
        "a multiline ja block is not a short label (H)",
        prose_parity_entries("ja", ja_multiline, ref_sections=_split_prose_sections(ja_multiline)),
        ["punct[s.0]:'行'"],
    )
    ja_one_line = "# T\n\n## S\n\n短い行\n"
    check(
        "a single-line ja label stays exempt (H)",
        prose_parity_entries("ja", ja_one_line, ref_sections=_split_prose_sections(ja_one_line)),
        [],
    )
    # D: the ja short-label exemption spares only punctuation; the block still
    # enters the length-ratio pairing — an 11-letter label against an 83-letter
    # reference is caught, the same label against a 22-letter reference passes.
    check(
        "a short ja label still participates in the length ratio (D)",
        prose_parity_entries(
            "ja",
            "# T\n\n## S\n\nこの設定は省略できます\n",
            ref_sections=_split_prose_sections(
                "# T\n\n## S\n\nThe component resolves its breakpoints at runtime and renders the matching branch on every update.\n"
            ),
            ref_lang="en",
        ),
        ["len-ratio[s.0]:got=0.13,want=0.24..4.00"],
    )
    check(
        "an in-band short ja label passes both rules (D)",
        prose_parity_entries(
            "ja",
            "# T\n\n## S\n\nこの設定は省略できます\n",
            ref_sections=_split_prose_sections("# T\n\n## S\n\nThis option can be omitted.\n"),
            ref_lang="en",
        ),
        [],
    )
    # The length ratio skips tiny references: one character moves a 5-letter
    # paragraph's ratio by 20%+, so `Go run.` against a far longer translation
    # is deliberately not a len-ratio hit. Measured on the real tree: 3170
    # aligned pairs have a reference side under 8 letters (2797 excluding the
    # en-vs-en reference itself) and none of them reaches this guard — every
    # such pair is absorbed by the paragraph exemptions above.
    check(
        "a tiny reference paragraph is skipped by the length ratio",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n这一句话把完整的说明都写进来了所以长度超标很多倍所以又要再写一次才能够超过限度。\n",
            ref_sections=_split_prose_sections("# T\n\n## S\n\nGo run.\n"),
            ref_lang="en",
        ),
        [],
    )
    # A section with an EQUAL block count but a different KIND SEQUENCE is
    # not comparable either: same-index same-kind pairs would pair a
    # translation with unrelated prose (a permutation), so the whole section
    # skips the ratio and only the kinds entry fires.
    check(
        "a kinds-mismatched section skips the length ratio entirely",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n一句。\n\n> 这其实是一段被挪成引注的很长说明文字。\n\n对应段落。\n\n```text\n码\n```\n",
            ref_sections=_split_prose_sections(
                "# T\n\n## S\n\nThe opening paragraph of this section carries most of the explanatory content and context.\n\nShort tail.\n\nThe closing paragraph is longer again so the shape is comparable.\n\n```text\nx\n```\n"
            ),
            ref_lang="en",
        ),
        ["kinds[s]:got=para,quote,para,fence,want=para,para,para,fence"],
    )

    # The sentence count: only the gap direction (got < want) is limited. The
    # missing-sentence fixture, the equal fixture, the ja split shape (legal
    # got > want), the punct-failing skip and the slug key each pin one edge.
    sentence_ref = "# T\n\n## S\n\nThe component resolves its breakpoints at runtime and renders the matching branch on every update. It keeps the layout stable when the window is resized.\n"
    sentence_sections = _split_prose_sections(sentence_ref)
    check(
        "a translation that dropped a sentence is caught by the sentence count",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n组件在运行时解析断点并在每次更新时渲染对应的分支，而且窗口尺寸变化时仍然保持布局稳定。\n",
            ref_sections=sentence_sections,
            ref_lang="en",
        ),
        ["sentences[s.0]:got=1,want=2"],
    )
    check(
        "a translation with the same sentence count passes",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n组件在运行时解析断点并在每次更新时渲染对应的分支。窗口尺寸变化时仍然保持布局稳定。\n",
            ref_sections=sentence_sections,
            ref_lang="en",
        ),
        [],
    )
    split_ref = "# T\n\n## S\n\nThe component resolves its breakpoints at runtime and renders the matching branch on every update.\n"
    check(
        "a ja translation splitting one sentence into several passes (gap-only)",
        prose_parity_entries(
            "ja",
            "# T\n\n## S\n\nコンポーネントは実行時にブレークポイントを解決します。更新のたびに対応する分岐を描画します。画面幅の変化にも追従します。\n",
            ref_sections=_split_prose_sections(split_ref),
            ref_lang="en",
        ),
        [],
    )
    check(
        "a translation with more sentences than the reference is not a gap",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n第一句。第二句。\n",
            ref_sections=_split_prose_sections("# T\n\n## S\n\nOne sentence.\n"),
            ref_lang="en",
        ),
        [],
    )
    check(
        "a block failing terminal punctuation is not also counted",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n组件在运行时解析断点。渲染对应的分支而且更新时保持不变\n",
            ref_sections=_split_prose_sections(
                "# T\n\n## S\n\nThe component resolves its breakpoints at runtime. It renders the matching branch on every update.\n"
            ),
            ref_lang="en",
        ),
        ["punct[s.0]:'变'"],
    )
    check(
        "a sentence gap is keyed by the reference section slug",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## 形状\n\n组件在运行时解析断点并在每次更新时渲染对应的分支，而且窗口尺寸变化时仍然保持布局稳定。\n",
            ref_sections=_split_prose_sections(
                "# T\n\n## Shape Guide\n\nThe component resolves its breakpoints at runtime and renders the matching branch on every update. It keeps the layout stable when the window is resized.\n"
            ),
            ref_lang="en",
        ),
        ["sentences[shape-guide.0]:got=1,want=2"],
    )
    # A localized quoted question label (`「还没有账号？」链接`,
    # `"هل تحتاج حساباً؟" أو`, `"계정이 필요하신가요?" 링크`,
    # `«нужен аккаунт?» или`) must not hide a dropped sentence: the equal-count
    # translation passes and the one shortened by one sentence is caught.
    localized_ref = "# T\n\n## S\n\nThe footer holds a \"need an account?\" link or a locale picker. The page above is the shell.\n"
    localized_sections = _split_prose_sections(localized_ref)
    check(
        "a dropped sentence behind a localized quoted label is still caught",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n页脚插槽是放「还没有账号？」链接或语言选择器的地方。\n",
            ref_sections=localized_sections,
            ref_lang="en",
        ),
        ["sentences[s.0]:got=1,want=2"],
    )
    check(
        "the localized quoted label is not counted and the equal count passes",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n页脚插槽是放「还没有账号？」链接或语言选择器的地方。页面以上是外壳。\n",
            ref_sections=localized_sections,
            ref_lang="en",
        ),
        [],
    )
    # The counting shapes: one fixture per mask (turning any mask into a no-op
    # must fail at least one of these), plus the boundary state machine:
    # consecutive terminators count once; `…`, `!`, `?` and their fullwidth/Arabic
    # equivalents close only at a real boundary; quoted labels and enumerated
    # ellipses in CJK/Hangul/Arabic/Russian are not sentence ends.
    def sentence_count(text: str, lang: str = "en") -> int:
        block = _split_prose_sections(f"# T\n\n## S\n\n{text}\n")[2].blocks[0]
        return _prose_sentence_count(block, lang)

    sentence_shapes = [
        ("version, unit and abbreviation dots do not split", "The release v0.55.635 ships at 1.25rem with a 0.3s fade, e.g. `a.b` and https://example.com/x.y (see foo.md).", "en", 1),
        ("a decimal and a question/answer pair count as sentences", "Is this on? Yes. It runs at 0.5s.", "en", 3),
        ("a quoted UI label followed by a colon is not a sentence end", 'The mount answers "which screen is this?": mount it once. The label is a "?" chip.', "en", 2),
        ("a quoted UI label followed by a lowercase word is not a sentence end", 'A quoted label: "need an account?" link, then end.', "en", 1),
        ("the simplified Chinese quoted question label does not count", "页脚插槽是放「还没有账号？」链接或语言选择器的地方。", "zh-Hans", 1),
        ("the traditional Chinese quoted question label does not count", "頁腳插槽是放「需要帳號？」連結或語言選擇器的地方。", "zh-Hant", 1),
        ("the Arabic quoted question label does not count", 'رابط "هل تحتاج حساباً؟" أو منتقي اللغة.', "ar", 1),
        ("the Korean quoted question label does not count", '"계정이 필요하신가요?" 링크.', "ko", 1),
        ("the Russian quoted question label does not count", "ссылка «нужен аккаунт?» или переключатель языка.", "ru", 1),
        ("a comparison operator is not a sentence end", "Compare a != b when the check fails. Then continue.", "en", 2),
        ("?= comparison is not a sentence end", "What?=x is fine. Done.", "en", 2),
        ("a three-dot run counts once", "Wait... Then go.", "en", 2),
        ("a two-character !? run counts once", "Is it on?! Yes.", "en", 2),
        ("a question mark at the end of the block closes a sentence", "Is this on?", "en", 1),
        ("an uppercase initialism does not split", "The U.S. market. Next.", "en", 2),
        ("an initialism at the end of a block keeps its dot", "The market is in the U.S.", "en", 1),
        ("an initialism before a new sentence keeps its dot", "The market is in the U.S. Then go.", "en", 2),
        ("a p.m. initialism at the end of a block keeps its dot", "The market is at 5 p.m.", "en", 1),
        ("an uppercase E.g. does not split", "E.g. This works. Next.", "en", 2),
        ("a sentence-end-capable abbreviation keeps its final dot", "Use flags, etc. Then go.", "en", 2),
        ("a mid-sentence etc. is masked", "Use flags, etc. and more.", "en", 1),
        ("the word art. at sentence end counts", "This is an art. Next.", "en", 2),
        ("a label abbreviation is masked", "Dr. Smith arrived. Next.", "en", 2),
        ("a numbered label abbreviation is masked", "See Fig. 2 now.", "en", 1),
        ("ranges, dotted identifiers and versions do not split", "Ranges 0..8 and 1…4 stay. Dotted E.164 and HkDataTable.rangeSelect stay. Done.", "en", 3),
        ("a decimal-endpoint range does not split", "Use 2.0..3.0 range. Next.", "en", 2),
        ("an email address does not split", "Send mail to a.b@example.com and end.", "en", 1),
        ("a URL keeps its sentence-final dot", "Open https://example.com. Then go.", "en", 2),
        ("a URL query body is masked", "Open https://example.com/search?q=...&x=1 today.", "en", 1),
        ("a path keeps its sentence-final dot", "Read /api/v1/users. Then go.", "en", 2),
        ("a path body is masked", "Read /api/./v1 here.", "en", 1),
        ("multi-backtick code spans mask their dots", "Call ``run.`` once.", "en", 1),
        ("HTML comments mask their dots", "The note <!-- hidden. --> stays.", "en", 1),
        ("an image masks its alt dots", "The label ![alt.](pic) stays.", "en", 1),
        ("a link target is masked", "See [the guide](./about.md) there.", "en", 1),
        ("the Arabic-Indic decimal dot does not split", "تبلغ ٠.٥ ثانية.", "ar", 1),
        ("a parenthesized quoted literal masks its ellipsis", "The note (“see v1.0 ...”) stays.", "en", 1),
        ("an enumeration ellipsis does not close a sentence", "Pick a, b, … and pass it. Done.", "en", 2),
        ("an ellipsis before an Arabic enumeration word does not close", "أضف العناصر ( … ) التي تظهر هنا.", "ar", 1),
        ("a quoted Arabic ellipsis does not close", "البحث «Searching…» المترجمة هنا.", "ar", 1),
        ("a quoted Korean ellipsis does not close", '"…" 트리거.', "ko", 1),
        ("an ellipsis before a Russian enumeration word does not close", "Элементы ( … ) доходят до конца.", "ru", 1),
        ("CJK terminators count separately", "第一句。第二句！第三句？", "zh-Hans", 3),
        ("a CJK sentence after an ellipsis is counted", "前文…… 下一句。", "zh-Hans", 2),
        ("a CJK sentence directly after an ellipsis is counted", "前文……下一句。", "zh-Hans", 2),
        ("an ellipsis at the end of a block closes a sentence", "It ends…", "en", 1),
        ("a lowercase Russian word after ? is a continuation", "Это? для примера.", "ru", 1),
        ("an uppercase Russian word after ? starts a sentence", "Это? Да.", "ru", 2),
        ("an Arabic question mark ends a sentence", "جملة؟ سؤال.", "ar", 2),
    ]
    for name, text, lang, want in sentence_shapes:
        check(f"sentence count shape: {name}", sentence_count(text, lang), want)
    check("an unknown language uses the union terminator set", sentence_count("第一句。Second.", "xx"), 2)

    # The ratchet keeps got/want in the entry, so a further deletion lands as
    # a new `+` and the old value is a ratchet hint.
    old_sentence = {"a.md": {"zh-Hans": ["sentences[s.0]:got=2,want=3"]}}
    added_sentence, tightened_sentence, _ = compare_prose_baseline(
        old_sentence, {"a.md": {"zh-Hans": ["sentences[s.0]:got=1,want=3"]}}
    )
    check(
        "a changed sentence count is a new entry",
        added_sentence,
        ["+ a.md [zh-Hans]: sentences[s.0]:got=1,want=3"],
    )
    check(
        "the old sentence count entry is a ratchet hint",
        tightened_sentence,
        ["ratchet: a.md [zh-Hans]: sentences[s.0]:got=2,want=3 可收紧"],
    )

    # The section keys: a section inserted in EVERY language leaves the key of
    # the following sections unchanged; renaming an en heading changes only
    # that section's key; a repeated heading takes an occurrence suffix.
    sync_ref = "# T\n\n## A\n\nFirst.\n\n## B\n\nSecond.\n\nThird.\n"
    sync_zh = "# T\n\n## 甲\n\n第一句。\n\n## 乙\n\n第二句。\n"
    before_insert = prose_parity_entries("zh-Hans", sync_zh, ref_sections=_split_prose_sections(sync_ref))
    check(
        "a gap is keyed by the section's en heading, not its position",
        before_insert,
        ["blocks[b]:got=1,want=2", "kinds[b]:got=para,want=para,para"],
    )
    inserted_ref = "# T\n\n## A\n\nFirst.\n\n## Inserted\n\n## B\n\nSecond.\n\nThird.\n"
    inserted_zh = "# T\n\n## 甲\n\n第一句。\n\n## 插入\n\n## 乙\n\n第二句。\n"
    check(
        "a section inserted in every language leaves the following keys unchanged",
        prose_parity_entries("zh-Hans", inserted_zh, ref_sections=_split_prose_sections(inserted_ref)),
        before_insert,
    )
    renamed_ref = "# T\n\n## A\n\nFirst.\n\n## Beta\n\nSecond.\n\nThird.\n"
    check(
        "renaming an en heading changes only that section's key",
        prose_parity_entries("zh-Hans", sync_zh, ref_sections=_split_prose_sections(renamed_ref)),
        ["blocks[beta]:got=1,want=2", "kinds[beta]:got=para,want=para,para"],
    )
    dup_ref = "# T\n\n## Note\n\nFirst.\n\n## Note\n\nSecond.\n\nThird.\n"
    dup_zh = "# T\n\n## 注\n\n第一句。\n\n## 注二\n\n第二句。\n"
    check(
        "repeated en headings take #2 occurrence suffixes",
        _section_keys(_split_prose_sections(dup_ref))[2:],
        ["note", "note#2"],
    )
    check(
        "an entry on a repeated heading takes the occurrence suffix",
        prose_parity_entries("zh-Hans", dup_zh, ref_sections=_split_prose_sections(dup_ref)),
        ["blocks[note#2]:got=1,want=2", "kinds[note#2]:got=para,want=para,para"],
    )

    # The baseline ratchet: hit, new entry, closed entry, duplicate, widening.
    old = {"a.md": {"zh-Hans": ["blocks[shape]:got=4,want=5"]}}
    check("baseline hit adds nothing", compare_prose_baseline(old, old), ([], [], []))
    changed = {"a.md": {"zh-Hans": ["blocks[shape]:got=3,want=5"]}}
    added, tightened, duplicates = compare_prose_baseline(old, changed)
    check("a new entry is flagged", added, ["+ a.md [zh-Hans]: blocks[shape]:got=3,want=5"])
    check("a closed entry is reported", tightened, ["ratchet: a.md [zh-Hans]: blocks[shape]:got=4,want=5 可收紧"])
    check("no duplicates on a clean baseline", duplicates, [])
    dup = {"a.md": {"zh-Hans": ["blocks[shape]:got=4,want=5", "blocks[shape]:got=4,want=5"]}}
    check("a duplicate baseline entry is flagged", compare_prose_baseline(dup, old)[2], ["duplicate: a.md [zh-Hans]: blocks[shape]:got=4,want=5"])
    check("a new page and a new language are flagged", compare_prose_baseline(old, {"a.md": {"zh-Hans": old["a.md"]["zh-Hans"], "ja": ["blocks[shape]:got=4,want=5"]}, "b.md": {"en": ["empty[sec.0]:para"]}})[0], [
        "+ a.md [ja]: blocks[shape]:got=4,want=5",
        "+ b.md [en]: empty[sec.0]:para",
    ])
    check(
        "a baseline rewrite reports what it would add",
        prose_baseline_added(old, {"a.md": {"zh-Hans": ["blocks[shape]:got=4,want=5", "punct[shape.0]:'。'"]}}),
        ["+ a.md [zh-Hans]: punct[shape.0]:'。'"],
    )

    # The language-coverage ratchet: losses and brand-new single-language
    # pages fail, gains are informational, identical maps add nothing.
    coverage = {"a.md": ["en", "zh-Hans"], "b.md": ["en"]}
    check("identical coverage adds nothing", presence_baseline_added(coverage, coverage), [])
    check(
        "a lost language copy is flagged",
        presence_baseline_added(coverage, {"a.md": ["en"], "b.md": ["en"]}),
        ["languages: a.md: lost zh-Hans"],
    )
    check(
        "a deleted page is flagged",
        presence_baseline_added(coverage, {"b.md": ["en"]}),
        ["languages: a.md: lost en,zh-Hans"],
    )
    check(
        "a new single-language page is flagged",
        presence_baseline_added(coverage, {**coverage, "c.md": ["ja"]}),
        ["languages: c.md: new single-language page (docs/ja/c.md) — register it with --tighten or translate it"],
    )
    check(
        "a new paired page is not flagged",
        presence_baseline_added(coverage, {**coverage, "c.md": ["en", "ja"]}),
        [],
    )
    check(
        "gained coverage is a ratchet, not a failure",
        presence_ratchet(coverage, {**coverage, "a.md": ["en", "ja", "zh-Hans"]}),
        ["ratchet: languages: a.md: gained ja"],
    )
    check(
        "a new single-language page is not also reported as a gain",
        presence_ratchet(coverage, {**coverage, "c.md": ["ja"]}),
        [],
    )
    check(
        "a tightened rewrite refuses to lose coverage",
        presence_baseline_added(coverage, {"a.md": ["en"], "b.md": ["en"]}),
        ["languages: a.md: lost zh-Hans"],
    )
    # The tighten contract splits the two halves: a LOSS is the widening half
    # (needs --allow-widen), a brand-new single-language page is registration
    # (--tighten records it WITHOUT the flag — that is what the failure
    # message promises). Folding registrations back into presence_losses
    # flips the first case; dropping them from presence_registrations flips
    # the second.
    check(
        "the widen half is losses only — a new single-language page is not in it",
        presence_losses(coverage, {**coverage, "c.md": ["ja"]}),
        [],
    )
    check(
        "the registration half carries the tighten instruction",
        presence_registrations(coverage, {**coverage, "c.md": ["ja"]}),
        ["languages: c.md: new single-language page (docs/ja/c.md) — register it with --tighten or translate it"],
    )
    check(
        "the widen half names the loss",
        presence_losses(coverage, {"a.md": ["en"], "b.md": ["en"]}),
        ["languages: a.md: lost zh-Hans"],
    )
    check(
        "check fails on both halves combined",
        presence_baseline_added(coverage, {"a.md": ["en"], "b.md": ["en"], "c.md": ["ja"]}),
        [
            "languages: a.md: lost zh-Hans",
            "languages: c.md: new single-language page (docs/ja/c.md) — register it with --tighten or translate it",
        ],
    )

    if failures:
        print(f"docs_fences: check-prose-parity selftest FAILED — {failures} case(s) of {cases}")
        return 1
    print(f"docs_fences: check-prose-parity selftest OK — {cases} case(s)")
    return 0


# ── list ────────────────────────────────────────────────────────────────────


def list_fences(pages: PageSet) -> int:
    root = pages.root
    for path in pages.pages:
        for fence in dc.live_fences(path):
            print(f"{rel(path, root)}:{fence.line}  {fence.kind:<4} {fence.key}  {fence.source.splitlines()[0][:70] if fence.source else ''}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="The live-example gates of the component pages")
    parser.add_argument("command", choices=("check-tsx", "check-rust", "check-parity", "check-prose", "check-prose-parity", "list"))
    parser.add_argument("--files", nargs="*", type=Path, default=None, help="only these pages (any language's copy)")
    parser.add_argument("--all", action="store_true", help="read every markdown file under docs/, legacy pages included")
    parser.add_argument("--offline", action="store_true", help="check-rust: pass --offline to cargo")
    parser.add_argument("--keep", action="store_true", help="check-rust: keep a throwaway workspace (one no CARGO_TARGET_DIR or --cache-dir names)")
    parser.add_argument("--cache-dir", type=Path, default=None, help="check-rust: keep the example workspace and its build cache here")
    parser.add_argument("--root", type=Path, default=dc.repo_root(), help=argparse.SUPPRESS)
    parser.add_argument("--selftest", action="store_true", help="check-prose / check-prose-parity: pin the rules against fixed cases, before the tree is read")
    parser.add_argument("--tighten", action="store_true", help="check-prose-parity: rewrite the baseline to the current gaps (may only shrink)")
    parser.add_argument("--allow-widen", action="store_true", help="check-prose-parity: let --tighten add entries the baseline does not have")
    parser.add_argument("--baseline", type=Path, default=PROSE_PARITY_BASELINE, help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    if args.selftest and args.command not in ("check-prose", "check-prose-parity"):
        parser.error("--selftest belongs to check-prose / check-prose-parity only")
    if args.tighten and args.command != "check-prose-parity":
        parser.error("--tighten belongs to check-prose-parity only")
    if args.allow_widen and not args.tighten:
        parser.error("--allow-widen only applies with --tighten")
    try:
        if args.selftest and args.command == "check-prose":
            # Before page_set: the selftest must run on a tree that is
            # itself unreadable, which is when it is most wanted.
            return prose_selftest()
        if args.selftest and args.command == "check-prose-parity":
            return prose_parity_selftest()
        if args.command == "check-prose-parity":
            return run_prose_parity(
                args.root,
                args.files,
                tighten=args.tighten,
                allow_widen=args.allow_widen,
                baseline_path=args.baseline,
            )
        pages = page_set(args.root, args.files, args.all)
        if args.command == "check-tsx":
            return check_tsx(pages)
        if args.command == "check-rust":
            return check_rust(pages, offline=args.offline, keep=args.keep, cache=args.cache_dir)
        if args.command == "check-parity":
            return check_parity(pages)
        if args.command == "check-prose":
            return check_prose(pages)
        return list_fences(pages)
    except DocError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return _EXIT_ENV


if __name__ == "__main__":
    sys.exit(main())
