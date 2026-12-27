#!/usr/bin/env python3
"""The live-example gates of the component pages (SPEC §1 / §4.3).

    python3 scripts/docs_fences.py check-tsx   [--files PAGE.md ...] [--all]
    python3 scripts/docs_fences.py check-rust  [--files PAGE.md ...] [--all] [--offline] [--keep]
    python3 scripts/docs_fences.py check-parity[--files PAGE.md ...] [--all]
    python3 scripts/docs_fences.py check-prose [--files PAGE.md ...] [--all]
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

Scope
-----
By default the gates read the component pages (`docs/<locale>/components/
*.md`). `--files` narrows them to the given pages — a content wave checks its
own files. `--all` reads every markdown file under `docs/`, the legacy
aggregate pages included.

Exit codes: 0 clean, 1 an example failed (or parity broke, or `check-prose`
found a line too long, a splice or a control character — an unreadable page
counts as a problem there, since the gate is about what the page reads as),
2 the gate could not run (no node / cargo, a dependency that does not build).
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


# ── list ────────────────────────────────────────────────────────────────────


def list_fences(pages: PageSet) -> int:
    root = pages.root
    for path in pages.pages:
        for fence in dc.live_fences(path):
            print(f"{rel(path, root)}:{fence.line}  {fence.kind:<4} {fence.key}  {fence.source.splitlines()[0][:70] if fence.source else ''}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="The live-example gates of the component pages")
    parser.add_argument("command", choices=("check-tsx", "check-rust", "check-parity", "check-prose", "list"))
    parser.add_argument("--files", nargs="*", type=Path, default=None, help="only these pages (any language's copy)")
    parser.add_argument("--all", action="store_true", help="read every markdown file under docs/, legacy pages included")
    parser.add_argument("--offline", action="store_true", help="check-rust: pass --offline to cargo")
    parser.add_argument("--keep", action="store_true", help="check-rust: keep a throwaway workspace (one no CARGO_TARGET_DIR or --cache-dir names)")
    parser.add_argument("--cache-dir", type=Path, default=None, help="check-rust: keep the example workspace and its build cache here")
    parser.add_argument("--root", type=Path, default=dc.repo_root(), help=argparse.SUPPRESS)
    parser.add_argument("--selftest", action="store_true", help="check-prose: pin the rules against fixed cases, before the tree is read")
    args = parser.parse_args(argv)
    if args.selftest and args.command != "check-prose":
        parser.error("--selftest belongs to check-prose only")
    try:
        if args.command == "check-prose" and args.selftest:
            # Before page_set: the selftest must run on a tree that is
            # itself unreadable, which is when it is most wanted.
            return prose_selftest()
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
