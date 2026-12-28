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
  green. See "Prose parity" below for the exact block and punctuation rules.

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
  ordered list of levels must be identical in every language.
* **Blocks** — inside a section a blank line ends the current block (fence
  lines never count as blank). A line that starts a list item (`-`, `*`, `+`
  or `1.`/`1)` plus a space), a table row (`|`), a blockquote (`>`), an HTML
  tag/comment (`<`) or a thematic break (`---`, `***` or `___`, three or more
  with no intervening spaces; the block scanner's spaced `- - -` is not
  recognized here) starts a new block of that kind when it is not already
  continuing one; consecutive list lines, table rows and blockquote lines
  stay in one block; a fence is one block from its opening to its closing
  line. A block is classified `para`, `list`, `table`,
  `quote`, `fence`, `html` or `hr` by its first line. Every block is counted:
  against the reference language (the `default` language of
  `docs/lagrange.toml` when the page has that copy, otherwise the
  alphabetically first `docs/<locale>/` directory present) each language must
  have the same block count (`blocks[i]:got=…,want=…`), the same block-kind
  sequence (`kinds[i]:got=…,want=…`, comma-separated, `none` for an empty
  section), the same total count of list items across the section's `list`
  blocks (`list-items[i]`: lines starting a list marker after leading
  whitespace), and the same total count of table rows across the section's
  `table` blocks (`table-rows[i]`: lines whose stripped form starts with `|`
  and is not the `|---|` delimiter row). Only the counts of list items and
  table rows are compared — their text is not. When the heading lists differ,
  the per-section counts cannot be aligned, so only the heading entries and
  the page's total block count are compared.
* **Terminal punctuation** — a `para` or `quote` block is prose and must be
  non-empty and end with its language's sentence punctuation. Non-empty means
  at least one letter or digit survives stripping HTML comments, inline code
  markers, link targets, emphasis markers and zero-width characters; an
  otherwise empty block (`**`, a lone `—`, a zero-width space) is an `empty`
  entry. The endings are `.!?…` for en, es, fr, ru and ko; `。！？…` for
  zh-Hans, zh-Hant and ja; `.؟!…` for ar; an unknown language accepts the
  union. Before the final character is tested, trailing closing brackets and
  quotes and trailing emphasis/code markers are stripped (`… done.)` passes,
  `… done` fails). Three deliberate exemptions keep the rule about prose: a
  block whose last line is a single bold label line (`**Props**`,
  `**Props** — Name`, `**Definition**: …`, `**Hikari** - …`) is a label; a
  block whose last line ends in `:` or `：` is a lead-in to the block after
  it; and a `para` or `quote` block immediately before a fence is a sentence
  the fence interrupts. List, table, fence, html and hr blocks are still
  counted in the section's blocks and kind sequence but are not tested for
  terminal punctuation (they close in structure, not in a period).
* **Baseline** — `scripts/prose_parity_baseline.json` is a ratchet just like
  `scripts/component_parity_baseline.json`: relative path → language → sorted
  entry list. An entry names the exact deviation (`headings[i]:got=…,`
  `want=…`, `blocks[i]:got=…,want=…`, `kinds[i]:got=…,want=…`,
  `blocks-total:got=…,want=…`, `list-items[i]:got=…,want=…`,
  `table-rows[i]:got=…,want=…`, `punct[i.j]:…`, `empty[i.j]:kind`). A current
  entry absent from the baseline
  fails (`+ …`); a baseline entry the tree no longer reports is printed as
  `ratchet: … 可收紧`; a duplicate baseline entry fails; a non-empty baseline
  over a tree reporting zero gaps is BLIND (the reader, not the tree, broke).
  `--tighten` rewrites the baseline from the tree: a first write is always
  allowed, a later rewrite may only shrink unless `--allow-widen` is passed,
  unreadable pages refuse the write, and `--files` is refused because it would
  drop the other pages from the baseline. `--selftest` pins the rules offline
  before any tree is read.

Exit codes: 0 clean, 1 an example failed (or parity broke, or `check-prose`
found a line too long, a splice or a control character — an unreadable page
counts as a problem there, since the gate is about what the page reads as; or
`check-prose-parity` found a new entry, a duplicate baseline entry or an
unreadable page, reported a BLIND baseline — a non-empty baseline over a tree
reporting zero gaps — or refused a `--tighten` for an unreadable page or a
widening without `--allow-widen`), 2 the gate could not run (no node / cargo, a
dependency that does not build, a missing or malformed prose-parity baseline,
an invalid `--files` path or `--tighten --files`, or an invalid flag
combination).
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
_CLOSING_PUNCT = ")]}）】」』”’»\"'"
_HTML_COMMENT = re.compile(r"<!--.*?-->", flags=re.S)
_LINK_TARGET = re.compile(r"\]\([^)]*\)")
_QUOTE_PREFIX = re.compile(r"^\s*>\s?")
_TABLE_SEPARATOR = re.compile(r"^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*\|?\s*$")


@dataclass
class ProseBlock:
    """One block of one section: lines verbatim, kind by its first line."""

    kind: str  # para | list | table | quote | fence | html | hr
    lines: list[str]
    start: int  # 1-based line of the first line


@dataclass
class ProseSection:
    """One section: level 0 is the preamble before the first heading."""

    level: int
    heading_line: int | None
    blocks: list[ProseBlock]


def _block_kind(line: str) -> str:
    """The kind a line starts: fence/table/quote/html/hr/list, else para."""
    stripped = line.lstrip()
    if stripped.startswith(("```", "~~~")):
        return "fence"
    if stripped.startswith("|"):
        return "table"
    if stripped.startswith(">"):
        return "quote"
    if stripped.startswith("<!--") or stripped.startswith("<"):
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
    headings: list[tuple[int, int]] = []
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
                headings.append((line_no, level))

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
    for index, (line_no, level) in enumerate(headings):
        end = headings[index + 1][0] - 1 if index + 1 < len(headings) else len(raw_lines)
        blocks = split_blocks(line_no + 1, end) if line_no + 1 <= end else []
        sections.append(ProseSection(level, line_no, blocks))
    return sections


def _strip_prose_markup(text: str) -> str:
    """What a block says once comments, code markers, link targets and emphasis
    markers are removed: used only for the emptiness test."""
    stripped = _HTML_COMMENT.sub("", text)
    stripped = stripped.replace("`", "")
    stripped = _LINK_TARGET.sub("]", stripped)
    return stripped.replace("*", "").replace("_", "")


def _prose_block_is_empty(block: ProseBlock) -> bool:
    """A prose block with no letter or digit at all is an empty paragraph (a
    zero-width line, `****`, a lone dash): nothing for a reader to read."""
    lines = block.lines
    if block.kind == "quote":
        lines = [_QUOTE_PREFIX.sub("", line) for line in lines]
    text = _strip_prose_markup("\n".join(lines))
    for char in "\u200b\ufeff\u200c\u200d":
        text = text.replace(char, "")
    return not any(char.isalnum() for char in text)


def _prose_block_ends_sentence(block: ProseBlock, lang: str) -> tuple[bool, str]:
    """`(passes, why)` for one prose block's last line: the label and lead-in
    exemptions, then the language's terminal punctuation after closing
    brackets/quotes and emphasis/code markers are stripped."""
    last = block.lines[-1].rstrip()
    if block.kind == "quote":
        last = _QUOTE_PREFIX.sub("", last).rstrip()
    stripped = last.strip()
    if not stripped:
        return False, "empty-line"
    if _PROSE_LABEL.match(stripped):
        return True, "label"
    if stripped.endswith((":", "：")):
        return True, "lead-in"
    candidate = stripped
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
) -> list[str]:
    """Every prose-parity entry one language's page carries: its heading level
    list against the reference, its per-section block counts, block-kind
    sequences, list-item and table-row counts (or total block count when the
    heading lists differ), and its own punctuation/emptiness entries. The
    reference language calls it with its own sections too, so its own
    punctuation is held to the same rule."""
    sections = _split_prose_sections(text)
    if ref_sections is None:
        ref_sections = _split_prose_sections(text if ref_text is None else ref_text)
    entries: list[str] = []
    levels = [section.level for section in sections]
    ref_levels = [section.level for section in ref_sections]
    if levels == ref_levels:
        for index, (section, ref_section) in enumerate(zip(sections, ref_sections)):
            if len(section.blocks) != len(ref_section.blocks):
                entries.append(f"blocks[{index}]:got={len(section.blocks)},want={len(ref_section.blocks)}")
            kinds = [block.kind for block in section.blocks]
            ref_kinds = [block.kind for block in ref_section.blocks]
            if kinds != ref_kinds:
                got = ",".join(kinds) or "none"
                want = ",".join(ref_kinds) or "none"
                entries.append(f"kinds[{index}]:got={got},want={want}")
            got_items = sum(_list_item_count(block) for block in section.blocks if block.kind == "list")
            want_items = sum(_list_item_count(block) for block in ref_section.blocks if block.kind == "list")
            if got_items != want_items:
                entries.append(f"list-items[{index}]:got={got_items},want={want_items}")
            got_rows = sum(_table_row_count(block) for block in section.blocks if block.kind == "table")
            want_rows = sum(_table_row_count(block) for block in ref_section.blocks if block.kind == "table")
            if got_rows != want_rows:
                entries.append(f"table-rows[{index}]:got={got_rows},want={want_rows}")
    else:
        for index in range(min(len(levels), len(ref_levels))):
            if levels[index] != ref_levels[index]:
                entries.append(f"headings[{index}]:got={levels[index]},want={ref_levels[index]}")
        for index in range(len(ref_levels), len(levels)):
            entries.append(f"headings[{index}]:got={levels[index]},want=none")
        for index in range(len(levels), len(ref_levels)):
            entries.append(f"headings[{index}]:got=none,want={ref_levels[index]}")
        got_total = sum(len(section.blocks) for section in sections)
        want_total = sum(len(section.blocks) for section in ref_sections)
        if got_total != want_total:
            entries.append(f"blocks-total:got={got_total},want={want_total}")
    for index, section in enumerate(sections):
        for block_index, block in enumerate(section.blocks):
            if block.kind not in ("para", "quote"):
                continue
            if _prose_block_is_empty(block):
                entries.append(f"empty[{index}.{block_index}]:{block.kind}")
                continue
            # A paragraph right before a fence is a sentence the fence
            # interrupts; its continuation after the fence closes it.
            if block_index + 1 < len(section.blocks) and section.blocks[block_index + 1].kind == "fence":
                continue
            ok, why = _prose_block_ends_sentence(block, lang)
            if not ok:
                entries.append(f"punct[{index}.{block_index}]:{why!r}")
    return entries


def prose_parity_pairs(root: Path, files: list[Path] | None) -> tuple[dict[str, dict[str, Path]], int]:
    """`(relative path → language → file, skipped single-language paths)` for
    every `docs/<locale>/<path>` that exists in two or more languages. With
    `--files` the relative paths are exactly the given files' paths, expanded
    to every language copy on disk."""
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
    return paired, len(candidate_paths) - len(paired)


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
            entries = prose_parity_entries(lang, text, ref_sections=ref_sections)
            if entries:
                gaps.setdefault(rel, {})[lang] = entries
    return gaps, broken, compared_paths, compared_files


def load_prose_parity_baseline(path: Path) -> dict[str, dict[str, list[str]]]:
    """The baseline as `relative path → language → entry list`; a missing or
    malformed baseline is a DocError (exit 2), never an empty allowance."""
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
    for rel, langs in data.items():
        if not isinstance(rel, str) or not isinstance(langs, dict):
            raise DocError("must be a JSON object of page path → language → entry list", path)
        for lang, entries in langs.items():
            if not isinstance(lang, str) or not isinstance(entries, list) or not all(isinstance(entry, str) for entry in entries):
                raise DocError(f"`{rel}` must map each language to a list of entry strings", path)
    return {rel: {lang: list(entries) for lang, entries in langs.items()} for rel, langs in data.items()}


def write_prose_parity_baseline(path: Path, gaps: dict[str, dict[str, list[str]]]) -> None:
    body = {
        rel: {lang: sorted(entries) for lang, entries in sorted(langs.items()) if entries}
        for rel, langs in sorted(gaps.items())
        if any(langs.values())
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
) -> int:
    """0 clean, 1 a new/unreadable/duplicate entry, 2 a missing or unusable
    baseline. With `--files` (`scope_filter` = the selected relative paths)
    the baseline entries of the other pages belong to another run and are not
    reported as ratchets or as a BLIND baseline."""
    baseline = load_prose_parity_baseline(baseline_path)
    if scope_filter is not None:
        baseline = {rel: langs for rel, langs in baseline.items() if rel in scope_filter}
    gaps, broken, compared_paths, compared_files = collect_prose_parity(groups, site)
    for line in broken:
        print(f"error: {line}")
    added, tightened, duplicates = compare_prose_baseline(baseline, gaps)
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
) -> int:
    """Rewrite the baseline to the tree as it stands — a human decision, never
    CI. An unreadable page refuses the write (a baseline written now would
    freeze the blindness); a rewrite that would grant an entry the baseline
    does not have needs `--allow-widen`. No baseline yet is a first write."""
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
    old = {} if first_write else load_prose_parity_baseline(baseline_path)
    added = [] if first_write else prose_baseline_added(old, gaps)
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
    write_prose_parity_baseline(baseline_path, gaps)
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
    groups, skipped = prose_parity_pairs(root, files)
    if files:
        scope_note = f"--files selection expanded to every language copy; {skipped} single-language path(s) skipped"
    else:
        scope_note = f"every docs/<locale>/<path> present in 2+ languages; {skipped} single-language path(s) skipped"
    if tighten:
        return tighten_prose_parity(
            groups, site, baseline_path, allow_widen=allow_widen, scope_note=scope_note
        )
    return check_prose_parity(
        groups,
        site,
        baseline_path,
        scope_note=scope_note,
        scope_filter=set(groups) if files else None,
    )


def prose_parity_selftest() -> int:
    """The prose-parity gate's own pins, offline: each rule has a positive and
    a negative fixture (missing/extra paragraph, empty paragraph, missing and
    changed heading, wrong sentence ending per language, exemptions, baseline
    hit/ratchet/widening)."""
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
        ["blocks[2]:got=4,want=5", "kinds[2]:got=list,fence,table,para,want=para,list,fence,table,para"],
    )
    check(
        "an added paragraph changes the block count",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。\n\n", "这一节说明规则。\n\n额外一段。\n\n"), ref_sections=ref_sections),
        ["blocks[2]:got=6,want=5", "kinds[2]:got=para,para,list,fence,table,para,want=para,list,fence,table,para"],
    )
    check(
        "an empty paragraph is caught",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。", "\u200b"), ref_sections=ref_sections),
        ["empty[2.0]:para"],
    )
    check(
        "a markup-only paragraph is empty",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。", "**"), ref_sections=ref_sections),
        ["empty[2.0]:para"],
    )
    check(
        "a paragraph without sentence punctuation is caught",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。", "这一节说明规则"), ref_sections=ref_sections),
        ["punct[2.0]:'则'"],
    )
    check(
        "a paragraph ending in another language's punctuation is caught",
        prose_parity_entries("zh-Hans", zh.replace("这一节说明规则。", "这一节说明规则."), ref_sections=ref_sections),
        ["punct[2.0]:'.'"],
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
        ["kinds[2]:got=list,para,want=para,list"],
    )
    para_ref = "# T\n\n## S\n\nA sentence.\n"
    check(
        "an HTML comment placeholder is not a paragraph",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n<!-- 隐藏的句子。 -->\n",
            ref_sections=_split_prose_sections(para_ref),
        ),
        ["kinds[2]:got=html,want=para"],
    )
    list_ref = "# T\n\n## S\n\n- one\n- two\n- three\n"
    check(
        "a deleted list item changes the list-item count",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n- 一。\n- 二。\n",
            ref_sections=_split_prose_sections(list_ref),
        ),
        ["list-items[2]:got=2,want=3"],
    )
    table_ref = "# T\n\n## S\n\n| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\n"
    check(
        "a deleted table row changes the table-row count",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n| a | b |\n|---|---|\n| 1 | 2 |\n",
            ref_sections=_split_prose_sections(table_ref),
        ),
        ["table-rows[2]:got=2,want=3"],
    )
    nested_ref = "# T\n\n## S\n\n- one\n  - sub one\n  - sub two\n- two\n"
    check(
        "a deleted nested list item changes the list-item count",
        prose_parity_entries(
            "zh-Hans",
            "# T\n\n## S\n\n- 一\n  - 子一\n- 二\n",
            ref_sections=_split_prose_sections(nested_ref),
        ),
        ["list-items[2]:got=3,want=4"],
    )

    # The heading list: missing, level-changed and extra headings.
    head_ref = "# T\n\n## A\n\nOne sentence.\n\n## B\n\nAnother one.\n"
    head_sections = _split_prose_sections(head_ref)
    check(
        "a missing heading is caught",
        prose_parity_entries("en", head_ref.replace("## B\n\n", ""), ref_sections=head_sections),
        ["headings[3]:got=none,want=2"],
    )
    check(
        "a changed heading level is caught",
        prose_parity_entries("en", head_ref.replace("## B", "### B"), ref_sections=head_sections),
        ["headings[3]:got=3,want=2"],
    )
    check(
        "an extra heading is caught",
        prose_parity_entries("en", head_ref + "\n## C\n", ref_sections=head_sections),
        ["headings[4]:got=2,want=none"],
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
            [f"punct[2.0]:{sentence[-1]!r}"],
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
        ["punct[2.0]:'d'"],
    )

    # The baseline ratchet: hit, new entry, closed entry, duplicate, widening.
    old = {"a.md": {"zh-Hans": ["blocks[2]:got=4,want=5"]}}
    check("baseline hit adds nothing", compare_prose_baseline(old, old), ([], [], []))
    changed = {"a.md": {"zh-Hans": ["blocks[2]:got=3,want=5"]}}
    added, tightened, duplicates = compare_prose_baseline(old, changed)
    check("a new entry is flagged", added, ["+ a.md [zh-Hans]: blocks[2]:got=3,want=5"])
    check("a closed entry is reported", tightened, ["ratchet: a.md [zh-Hans]: blocks[2]:got=4,want=5 可收紧"])
    check("no duplicates on a clean baseline", duplicates, [])
    dup = {"a.md": {"zh-Hans": ["blocks[2]:got=4,want=5", "blocks[2]:got=4,want=5"]}}
    check("a duplicate baseline entry is flagged", compare_prose_baseline(dup, old)[2], ["duplicate: a.md [zh-Hans]: blocks[2]:got=4,want=5"])
    check("a new page and a new language are flagged", compare_prose_baseline(old, {"a.md": {"zh-Hans": old["a.md"]["zh-Hans"], "ja": ["blocks[2]:got=4,want=5"]}, "b.md": {"en": ["empty[1.0]:para"]}})[0], [
        "+ a.md [ja]: blocks[2]:got=4,want=5",
        "+ b.md [en]: empty[1.0]:para",
    ])
    check(
        "a baseline rewrite reports what it would add",
        prose_baseline_added(old, {"a.md": {"zh-Hans": ["blocks[2]:got=4,want=5", "punct[2.0]:'。'"]}}),
        ["+ a.md [zh-Hans]: punct[2.0]:'。'"],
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
