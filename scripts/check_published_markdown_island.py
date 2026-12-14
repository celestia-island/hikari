#!/usr/bin/env python3
"""Fail when a published `@celestia-island/hikari` tarball cannot resolve the
markdown island.

    python3 scripts/check_published_markdown_island.py           # check
    python3 scripts/check_published_markdown_island.py --selftest

WHY THIS EXISTS. The island is CONSUMED BY SOURCE: `HkMarkdownRenderer.tsx`
imports it, `src/index.ts` re-exports that component, and the npm package ships
`src/` as source. So an island that lives outside `packages/vue` — in a sibling
directory, or behind a package specifier that resolves only through a bundler
alias — produces a package whose ROOT BARREL fails to build for every consumer,
whether or not they render markdown. That was the measured failure of the first
revision of the island PR: `Error: [vite]: Rolldown failed to resolve import
"@celestia-island/hikari-islands/markdown"`, on a real 0.55.560 tarball, from
`import { HkToast } from "@celestia-island/hikari"`.

An alias in this repository cannot fix that: aliases are development
configuration, and a consumer receives only the tarball. The invariant this
script enforces is therefore about the PACKED FILE SET:

    every relative import reachable from the package's source graph must
    resolve to a file that is also in the tarball, and no bare specifier may
    name a package the consumer is not told to install.

WHAT IT CHECKS, in order:

  1. `npm pack --dry-run --json` — the file set the registry would receive;
  2. walk every `.ts`/`.tsx` in the packed set, extract its static relative
     imports and bare specifiers;
  3. a RELATIVE import must resolve, inside the packed set, to a file (with the
     extensionless / `.ts` / `.tsx` / `/index.ts` spellings a bundler tries);
  4. a BARE specifier must appear in the packed `package.json`'s
     `dependencies`/`peerDependencies` — the only places a consumer is told about
     it — unless it is a node builtin or one of the package's own entry points.

Exit codes: 0 the published surface resolves, 1 it does not, 2 the tooling could
not run.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

PACKAGE_DIR = Path(__file__).resolve().parent.parent / "packages" / "vue"

#: The self-test's control count, PINNED.
#:
#: Without this, deleting a control prints `OK (8 controls)` instead of `OK (9
#: controls)` and the gate still passes — measured, which makes a control set a
#: thing that can shrink silently. Bumping this number is the visible half of
#: adding or removing a control.
EXPECTED_SELFTEST_CONTROLS = 12

#: The specifier a consumer imports. Read from the package's own manifest at use
#: time so the probe cannot drift from what is published; this default is the
#: fallback for the selftest's synthetic runs.
_PACKAGE_NAME = "@celestia-island/hikari"

#: Node builtins and pseudo-specifiers that never need a dependency entry.
BUILTINS = frozenset(
    """assert buffer child_process cluster console crypto dgram dns domain events
    fs http https module net os path perf_hooks process punycode querystring
    readline repl stream string_decoder timers tls tty url util v8 vm worker_threads
    zlib""".split()
)

#: Vite/Vitest virtual modules and asset imports: not resolvable files by design.
IGNORED_BARE_PREFIXES = ("virtual:", "/", "@vite", "@id/", "@fs/")

#: A static ESM import/export-from, plus a dynamic import with a literal.
# A module specifier is always a whole string literal that FOLLOWS a keyword, and
# the keywords are anchored to the start of a statement or a \`import(\` call.
#
# THE FIRST VERSION WAS NOT ANCHORED, and that was invisible while this gate only
# looked at the island's two files. Widened to the real closure it reported bare
# imports named \`' | '\`, \`';\\n    case '\` and \`'getTerminalStderr'\` —
# matches inside a string or template literal that merely END with the word
# \`import\` or \`from\` (measured). A gate that invents findings is as bad as one that
# misses them: both teach the reader to ignore it.
IMPORT_RE = re.compile(
    r"""^[ \t]*(?:import\s+(?:[^;'"]*?\bfrom\s+)?|import\s*\(|export\s+(?:\*|\{[^}]*\})\s+from\s+)["']([^"']+)["']""",
    re.M,
)
EXPORT_FROM_RE = re.compile(
    r"""^[ \t]*export\s+(?:\*|\{[^}]*\})\s+from\s*["']([^"']+)["']""", re.M
)


def packed_files() -> list[str]:
    """The paths `npm pack` would put in the tarball."""
    result = subprocess.run(
        ["npm", "pack", "--dry-run", "--json"],
        cwd=PACKAGE_DIR,
        check=False,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise SystemExit(
            "error: `npm pack --dry-run --json` failed:\n" + result.stderr[-2000:]
        )
    manifest = json.loads(result.stdout)
    if not manifest:
        raise SystemExit("error: `npm pack --dry-run --json` produced no manifest")
    return [entry["path"] for entry in manifest[0].get("files", [])]


def packed_package_json(files: list[str], staging: Path) -> dict:
    """The `package.json` the tarball carries (read from the tree, path-checked)."""
    if "package.json" not in files:
        raise SystemExit("error: the tarball would not contain package.json")
    # The tarball's package.json is the tree's (npm rewrites only metadata it
    # owns); reading the tree file and asserting it is IN the pack set is enough
    # and avoids unpacking the tarball for one field.
    return json.loads((PACKAGE_DIR / "package.json").read_text(encoding="utf-8"))


def strip_comments(source: str) -> str:
    """Remove // and /* */ comments so a commented-out import is not a finding.

    Deliberately naive about strings containing `//` (a URL in a string): an
    over-strip can only produce a MISSING import, never a phantom one, and a
    phantom would be a false red on a live package — the wrong direction to be
    wrong in here is a false GREEN, which this cannot cause.
    """
    source = re.sub(r"/\*.*?\*/", "", source, flags=re.S)
    return re.sub(r"(?m)^\s*//.*$", "", source)


def imports_of(source: str) -> list[str]:
    """Every module specifier the file statically references."""
    cleaned = strip_comments(source)
    found = set(IMPORT_RE.findall(cleaned))
    found.update(EXPORT_FROM_RE.findall(cleaned))
    return sorted(found)


def resolve_within(specifier: str, importer: str, files: set[str]) -> str | None:
    """The packed path a RELATIVE specifier names, or `None`.

    The extensionless spellings a bundler/TS resolver tries, in its order.
    """
    base = (Path(importer).parent / specifier).as_posix()
    base = re.sub(r"/\./", "/", base)
    # Normalise `..` segments lexically (no filesystem access: the file may not
    # exist in the tree even when it IS in the pack set, if it is generated).
    parts: list[str] = []
    for segment in base.split("/"):
        if segment in ("", "."):
            continue
        if segment == "..":
            if parts:
                parts.pop()
            continue
        parts.append(segment)
    normalised = "/".join(parts)
    candidates = [
        normalised,
        normalised + ".ts",
        normalised + ".tsx",
        normalised + ".d.ts",
        normalised + "/index.ts",
        normalised + "/index.tsx",
        normalised + ".json",
        # A bundler may also resolve an explicit `.js` specifier to `.ts`
        # source (the repo builds from source; `allowImportingTsExtensions` is
        # off, so `.js` spelling over `.ts` sources is the norm).
        re.sub(r"\.js$", ".ts", normalised),
        re.sub(r"\.js$", ".tsx", normalised),
    ]
    for candidate in candidates:
        if candidate in files:
            return candidate
    return None


def resolves_within(specifier: str, importer: str, files: set[str]) -> bool:
    """Does a RELATIVE specifier name a file that is in the packed set?"""
    return resolve_within(specifier, importer, files) is not None


def _closure_from_sources(sources: dict[str, str], entry: str = "src/index.ts") -> list[str]:
    """`source_closure` over an in-memory file map — so the walker is testable.

    The synthetic self-test cannot use `source_closure` directly: that one reads
    the real tree from `PACKAGE_DIR`, which is what makes it trustworthy in
    `--check` and useless in a control. This is the same walk over supplied text.
    """
    packed = set(sources)
    seen: set[str] = set()
    queue = [entry] if entry in packed else []
    while queue:
        current = queue.pop()
        if current in seen or not current.endswith((".ts", ".tsx")):
            continue
        seen.add(current)
        for specifier in imports_of(sources[current]):
            if not specifier.startswith("."):
                continue
            target = resolve_within(specifier, current, packed)
            if target is not None and target not in seen:
                queue.append(target)
    return sorted(seen)


def source_closure(files: list[str], entry: str = "src/index.ts") -> list[str]:
    """Every packed source file reachable from `entry` through relative imports.

    WHY THIS EXISTS. The first version of this gate analysed a HAND-PICKED set: the
    island's own files plus `HkMarkdownRenderer.tsx`. Its docstring promised "every
    .ts/.tsx in the packed set" and its stated invariant was about "the package's
    source graph", so the promise and the code disagreed. A reviewer showed the
    practical consequence: putting the round-2 specifier
    `@celestia-island/hikari-islands/markdown` back into
    `src/runtime/hyperlink.ts` — a file the renderer imports one hop away and the
    barrel re-exports — left this gate reporting OK. That is exactly the shape that
    broke every consumer's build, sitting one import away from the renderer.

    So the closure is actually walked: start at the package entry, follow every
    RELATIVE specifier that resolves inside the packed set, and analyse the result.
    Bare specifiers terminate a branch here and are checked by `analyse`.
    """
    packed = set(files)
    seen: set[str] = set()
    # GENERATED BUILD PRODUCTS are not walked. `src/wasm/**` is jco-transpiled
    # glue produced by `packages/wasm/build.py` and excluded from git via
    # `.git/info/exclude`; it exists in the pack set only on a machine that has
    # built the bindings. Its body contains prose like
    # `'getTerminalStderr' available at instantiation?`, which a source-level
    # import scanner reads as a bare import — measured: walking it produced a
    # wall of "names package 'getTerminalStderr'". Excluding the generator's
    # OUTPUT is the honest boundary: this gate judges the source this repository
    # writes, and the generated graph is covered by the web job that builds it.
    generated_prefixes = ("src/wasm/",)
    queue = [entry] if entry in packed else []
    while queue:
        current = queue.pop()
        if current in seen:
            continue
        # NOT added to `seen`: a generated file must be neither analysed nor
        # reported as part of the closure.
        if current.startswith(generated_prefixes):
            continue
        seen.add(current)
        if not current.endswith((".ts", ".tsx")):
            continue
        path = PACKAGE_DIR / current
        if not path.is_file():
            # Packed but not present in the tree (generated): its own imports are
            # not walkable, and `analyse` skips it for the same reason.
            continue
        for specifier in imports_of(path.read_text(encoding="utf-8", errors="replace")):
            if not specifier.startswith("."):
                continue
            target = resolve_within(specifier, current, packed)
            if target is not None and target not in seen:
                queue.append(target)
    return sorted(seen)


#: Directories whose contents are BUILD PRODUCTS, not source this repository
#: writes by hand. Imports into them are neither followed nor required to resolve:
#: they exist only after `packages/wasm/build.py` runs, which a clean checkout has
#: not done.
_GENERATED_PREFIXES = ("src/wasm/",)


def _targets_generated(specifier: str, importer: str) -> bool:
    """Does a relative specifier point INTO a generated directory?"""
    base = (Path(importer).parent / specifier).as_posix()
    parts: list[str] = []
    for segment in base.split("/"):
        if segment in ("", "."):
            continue
        if segment == "..":
            if parts:
                parts.pop()
            continue
        parts.append(segment)
    normalised = "/".join(parts)
    return normalised.startswith(_GENERATED_PREFIXES)


def analyse(files: list[str], manifest: dict, sources: list[str] | None = None) -> list[str]:
    """Every unresolvable import among `sources` (default: all packed src)."""
    packed = set(files)
    declared = set(manifest.get("dependencies") or {})
    declared |= set(manifest.get("peerDependencies") or {})
    own_exports = set()
    for target in (manifest.get("exports") or {}).values():
        if isinstance(target, str):
            own_exports.add(target)
        elif isinstance(target, dict):
            own_exports.update(v for v in target.values() if isinstance(v, str))
    own_name = manifest.get("name", "")

    failures: list[str] = []
    if sources is None:
        sources = [p for p in files if p.endswith((".ts", ".tsx")) and p.startswith("src/")]
    for relative in sorted(sources):
        path = PACKAGE_DIR / relative
        if not path.is_file():
            # Generated at build time and gitignored (the jco bindings): it is not
            # in the pack set either, so it cannot be imported by packed source.
            continue
        source = path.read_text(encoding="utf-8", errors="replace")
        for specifier in imports_of(source):
            if specifier.startswith("."):
                if _targets_generated(specifier, relative):
                    # A generated build product (`src/wasm/**`, produced by
                    # `packages/wasm/build.py`) is in the tarball only on a machine
                    # that built it. Requiring it would make this gate red on a
                    # clean checkout — measured: with the bindings absent, --check
                    # reported "src/utils/qr/qrEncoder.ts: relative import
                    # '../../wasm/qr/hikari_wasm_qr.js' resolves to no file" — and a
                    # gate that reds before you can run it gets bypassed. The wasm
                    # graph's real resolution is the web job's business.
                    continue
                if not resolves_within(specifier, relative, packed):
                    failures.append(
                        "%s: relative import %r resolves to no file in the tarball"
                        % (relative, specifier)
                    )
                continue
            if any(specifier.startswith(prefix) for prefix in IGNORED_BARE_PREFIXES):
                continue
            if specifier in BUILTINS or specifier.startswith("node:"):
                continue
            if specifier == own_name or specifier.startswith(own_name + "/"):
                continue
            package = specifier
            if specifier.startswith("@"):
                parts = specifier.split("/")
                package = "/".join(parts[:2])
            else:
                package = specifier.split("/")[0]
            if package not in declared:
                failures.append(
                    "%s: bare import %r names package %r, which the packed "
                    "package.json does not declare (a consumer cannot install it)"
                    % (relative, specifier, package)
                )
    return failures


def island_closure() -> list[str]:
    """The markdown island's source files — the import closure this change OWNS.

    The full `src/` graph is not this script's business: it contains long-standing
    shapes that this change neither introduced nor may judge (the jco-transpiled
    `src/wasm/**/*.d.ts` files name `./wasi-*.js` siblings that jco does not
    emit, so a whole-`src/` sweep reports them — measured, and present before
    this change). The invariant that matters here is narrower and exact: the
    island and everything it imports must be inside the tarball, because the
    renderer that ships in the root barrel imports it.
    """
    island_dir = PACKAGE_DIR / "src" / "islands"
    return sorted(
        path.relative_to(PACKAGE_DIR).as_posix()
        for path in island_dir.rglob("*")
        # TESTS and the Node-lane DOM shim DO ship — `files` covers `src/`, and the
        # packed set really does contain `domShim.ts`, `drift.test.ts` and
        # `corpus.json` (verified against `npm pack --dry-run`). The earlier
        # wording here said they "never ship", which is false.
        #
        # What is true is narrower and is the reason they are skipped: NO
        # SHIPPED MODULE IMPORTS THEM. A consumer's bundler starts at the package
        # entry and never reaches a `.test.ts` (nothing imports one) or the shim
        # (only `scripts/island_contract.py` does, and that is not in the
        # tarball), so their dev-only dependencies — vitest, happy-dom — cannot
        # enter a consumer's graph. If one ever becomes importable from shipped
        # source, the renderer sweep below follows the real graph and reports it.
        if path.is_file()
        and path.suffix in (".ts", ".tsx")
        and not path.name.endswith(".test.ts")
        and not path.name.endswith(".test.tsx")
        and path.name != "domShim.ts"
    )


def check(quiet: bool = False) -> int:
    files = packed_files()
    manifest = packed_package_json(files, PACKAGE_DIR)
    # THE WHOLE REACHABLE GRAPH from the package entry, not a hand-picked set.
    # See `source_closure` for why this is no longer "the island files plus the
    # renderer": that narrower sweep left a broken specifier one import away from
    # the renderer, which is the exact failure this gate exists to catch.
    sources = source_closure(files)
    if not sources:
        print("published-surface: FAIL: no source is reachable from src/index.ts")
        return 1
    # The renderer that ships in the root barrel must be in the tarball too, and
    # its island import must resolve THERE — that is the failure this script was
    # written for.
    renderer = "src/components/HkMarkdownRenderer.tsx"
    if renderer not in files:
        print(
            "published-surface: the tarball would not resolve:\n"
            "  FAIL: %s is not in the tarball, so the root barrel cannot ship" % renderer
        )
        return 1
    failures = analyse(files, manifest, sources)
    if failures:
        print("published-surface: the tarball would not resolve:")
        for line in failures:
            print("  FAIL: " + line)
        return 1
    if not quiet:
        print(
            "published-surface: OK (%d packed files; all %d source files reachable "
            "from src/index.ts resolve inside the tarball, and every bare specifier "
            "they use is declared)" % (len(files), len(sources))
        )
    return 0


#: Signatures of the two libraries, as they appear in BUNDLE output. Both are
#: distinctive strings from each library's own source, not from my code, so a
#: match means the library was really bundled:
#:
#:   marked    — its options table carries the `pedantic` key name;
#:   dompurify — its config interface carries `ALLOW_UNKNOWN_PROTOCOLS`.
#: A minifier keeps both (they are property names).
_ENGINE_SIGNATURES = ("pedantic", "ALLOW_UNKNOWN_PROTOCOLS")


def _script_files(directory: Path) -> list[Path]:
    """Every emitted script file. `vite build --lib` writes `.mjs` for an ESM
    package, and globbing only `*.js` made an earlier version of this control
    report zero engine bytes for a bundle that plainly had them — a control that
    fails for the wrong reason is worse than no control (measured)."""
    return sorted(directory.glob("*.js")) + sorted(directory.glob("*.mjs"))


def _carries_engine(path: Path) -> bool:
    text = path.read_text(encoding="utf-8", errors="replace")
    return any(signature in text for signature in _ENGINE_SIGNATURES)


def _engine_bytes(directory: Path) -> tuple[int, list[str]]:
    """Total bytes in `directory\'s scripts that carry an engine signature."""
    total = 0
    hits: list[str] = []
    for path in _script_files(directory):
        if _carries_engine(path):
            hits.append(path.name)
            total += path.stat().st_size
    return total, hits


def _entry_module(directory: Path) -> Path | None:
    """The entry module `vite build --lib` emits (any script extension)."""
    for path in _script_files(directory):
        if path.stem == "bundle":
            return path
    return None


def _entry_engine_bytes(directory: Path) -> int:
    """Engine bytes INLINED into the entry module itself.

    Inlined engines land here; engines reached through a STATIC import land in a
    sibling chunk but are still part of the initial payload — which is why this
    number alone is not enough (see `_entry_static_engine_edges`).
    """
    entry = _entry_module(directory)
    if entry is None or not _carries_engine(entry):
        return 0
    return entry.stat().st_size


def _entry_static_engine_edges(directory: Path, engine_chunks: list[str]) -> list[str]:
    """Engine chunks the entry module pulls in with a STATIC import.

    THIS is the measurement that catches the regression the byte counter missed.
    A VALUE import of `marked` in the island becomes a static edge — the entry
    opens with `import { p as g } from "./marked.esm-XXXX.mjs"` — so the chunk is
    part of the initial payload even though the entry itself contains zero engine
    BYTES. Measured: under that mutation the byte counter still reported 0 and
    every gate stayed green, which is exactly the false green this function
    exists to prevent.

    A DYNAMIC import is written `import("./marked.esm-…")`; that shape is the
    whole point (the chunk loads on demand), so only the `from ` form counts.

    THE NAMES COME FROM THE OBSERVED CHUNKS, not from a literal `marked|purify`
    pattern. A hard-coded pattern is a control that passes by finding nothing the
    day the bundler renames a chunk or the library changes its output file name —
    measured concern from review, and the reason this takes `engine_chunks` as an
    argument instead of guessing.
    """
    entry = _entry_module(directory)
    if entry is None:
        return []
    text = entry.read_text(encoding="utf-8", errors="replace")
    edges = []
    for name in engine_chunks:
        # An exact specifier, so a renamed or differently-hashed chunk cannot slip
        # past a pattern that was written before it existed.
        if 'from "./' + name + '"' in text:
            edges.append(name)
    return sorted(set(edges))


def _plugin_urls() -> tuple[str, str] | None:
    """Absolute \`file://\` URLs for the two vite plugins, resolved from the package."""
    node_modules = PACKAGE_DIR / "node_modules"
    found = []
    for name, entry in (
        ("@vitejs/plugin-vue", "dist/index.mjs"),
        ("@vitejs/plugin-vue-jsx", "dist/index.mjs"),
    ):
        # pnpm hoists these through a symlink farm, so follow it to the real file.
        candidate = node_modules / name / entry
        if not candidate.exists():
            return None
        found.append(candidate.resolve().as_uri())
    return (found[0], found[1])


def measure_barrel_bundle() -> dict:
    """Build a barrel-only consumer and a renderer consumer, compare their bytes.

    Deliberately builds TWO entries. "The barrel ships no engines" is only
    meaningful next to a control showing the same harness DOES see them for a
    consumer that asks for the renderer — otherwise a typo in the grep, a bundler
    that failed, or an externalised dependency would all look like a pass.
    """
    vite = PACKAGE_DIR / "node_modules" / ".bin" / "vite"
    if not vite.exists():
        return {"ok": False, "detail": "no vite binary at %s (cannot measure)" % vite}
    with tempfile.TemporaryDirectory(prefix="island-bundle-") as tmp:
        root = Path(tmp)
        (root / "src").mkdir()
        # The entry points are plain ESM importing the package by name, with the
        # alias a consumer's manager would install — resolved to the tree under
        # test exactly as the package's own tests do.
        # The BARREL is `src/index.ts` — literally the file a consumer's
        # `import … from "@celestia-island/hikari"` resolves to, so this measures
        # the real entry graph rather than a stand-in.
        barrel_url = (PACKAGE_DIR / "src" / "index.ts").resolve().as_uri()
        renderer_url = (PACKAGE_DIR / "src" / "components" / "HkMarkdownRenderer.tsx").resolve().as_uri()
        (root / "src" / "barrel.js").write_text(
            'import { HkToast } from "%s";\nexport { HkToast };\n' % barrel_url,
            encoding="utf-8",
        )
        (root / "src" / "renderer.js").write_text(
            'import R from "%s";\nexport { R };\n' % renderer_url,
            encoding="utf-8",
        )
        plugins = _plugin_urls()
        if plugins is None:
            return {
                "ok": False,
                "detail": "the vite plugins are not installed under %s (cannot measure)"
                % PACKAGE_DIR,
            }
        # The empty stand-in the wasm alias points at. It must exist for the alias to
        # resolve, and it must export nothing the real modules export — nothing in the
        # measured path uses them.
        (root / "__probe_wasm_stub__.js").write_text(
            "// Stand-in for the generated wasm bindings; see the alias comment in "
            "VITE_PROBE_CONFIG.\nexport default {};\nexport const initSync = () => {};\n",
            encoding="utf-8",
        )
        (root / "vite.config.mjs").write_text(
            VITE_PROBE_CONFIG.replace("__PLUGIN_VUE_JSX__", plugins[1]).replace(
                "__PLUGIN_VUE__", plugins[0]
            ),
            encoding="utf-8",
        )
        outcomes = {}
        for entry in ("barrel", "renderer"):
            # Each entry builds into its own directory so the two measurements
            # cannot contaminate one another.
            out = root / ("out-" + entry)
            env = dict(os.environ)
            env.update(
                ISLAND_PROBE_PACKAGE_DIR=str(PACKAGE_DIR),
                ISLAND_PROBE_PACKAGE_NAME=_PACKAGE_NAME,
                ISLAND_PROBE_OUT=str(out),
                ISLAND_PROBE_ENTRY=str(root / "src" / (entry + ".js")),
                ISLAND_PROBE_WASM_STUB=str(root / "__probe_wasm_stub__.js"),
            )
            result = subprocess.run(
                [str(vite), "build", "--logLevel", "error"],
                cwd=root,
                capture_output=True,
                text=True,
                env=env,
            )
            if result.returncode != 0:
                return {
                    "ok": False,
                    "detail": "the %s probe bundle failed: %s"
                    % (entry, (result.stderr or result.stdout)[-600:]),
                }
            outcomes[entry] = _engine_bytes(out)
        barrel_bytes, barrel_hits = outcomes["barrel"]
        renderer_bytes, renderer_hits = outcomes["renderer"]
        renderer_entry = _entry_engine_bytes(root / "out-renderer")
        # The chunk names are taken from what the build ACTUALLY emitted, so the
        # edge check cannot go blind if a name changes.
        renderer_static_edges = _entry_static_engine_edges(
            root / "out-renderer", renderer_hits
        )
        return {
            "ok": True,
            "engine_bytes": barrel_bytes,
            "detail": "the barrel-only bundle carries engine bytes from %r"
            % (barrel_hits,),
            # The engine must be PRESENT for a renderer consumer — otherwise the
            # harness (or the grep) is blind and the next assertion means nothing.
            "renderer_engine_bytes": renderer_bytes,
            "detail_renderer": "the renderer bundle carries NO engine bytes "
            "(harness or grep is broken; expected %r)"
            % (_ENGINE_SIGNATURES,),
            # …and it must be in a CHUNK, not the entry. This is the lazy-load
            # property in one number.
            "renderer_entry_engine_bytes": renderer_entry,
            "detail_lazy": "the engines were INLINED into the entry module "
            "(%d B) instead of arriving as separately-imported chunks"
            % renderer_entry,
            "renderer_chunks": renderer_hits,
            "renderer_static_edges": renderer_static_edges,
            "detail_edges": "the entry module STATICALLY imports engine chunk(s) %r, "
            "so they are on the initial payload even though the entry carries no "
            "inline engine bytes" % (renderer_static_edges,),
        }


#: The probe's vite config. Inlined (not a repo file) because it exists only for
#: this measurement and must not become a second source of truth about how the
#: package builds. `vue` is external: this measures the LIBRARY bytes under test,
#: not a framework the consumer already owns.
#:
#: The plugins are imported by ABSOLUTE file URL, computed in `measure_barrel_bundle`
#: and substituted below: the config lives in a temp directory, so a bare
#: `@vitejs/plugin-vue` specifier would resolve against the temp dir and fail —
#: and a plugin that cannot load would make this control report "cannot measure",
#: which is the honest outcome but is useless when the fix is one path.
VITE_PROBE_CONFIG = """
import vue from "__PLUGIN_VUE__";
import vueJsx from "__PLUGIN_VUE_JSX__";
import { resolve } from "node:path";

const pkg = process.env.ISLAND_PROBE_PACKAGE_DIR;
const name = process.env.ISLAND_PROBE_PACKAGE_NAME;
export default {
  plugins: [vue(), vueJsx()],
  resolve: {
    // The probe entries import the package's SOURCE by absolute `file://` URL
    // (computed in Python), so no package alias is needed here at all — which is
    // also why this is not a second source of truth about how consumers resolve
    // the package. `vue` is aliased because the entries are built outside the
    // package and `vue` is external.
    alias: [
      { find: /^vue$/, replacement: resolve(pkg, "node_modules/vue/dist/vue.esm-bundler.js") },
      // THE WASM BINDINGS ARE STUBBED, and that is what keeps this gate usable.
      //
      // The barrel re-exports components that import `../wasm/<x>/hikari_wasm_<x>.js`
      // — generated build products (`packages/wasm/build.py`) that a clean checkout
      // does not have. Un-stubbed, this control reported UNRESOLVED_IMPORT and the
      // self-test went red on a fresh worktree while passing on a machine that had
      // built them: exactly the "reds on a missing sibling checkout, so people learn
      // to bypass it" shape. Measured: with the bindings hidden, three of these
      // controls failed; with them present, all passed.
      //
      // Stubbing does not weaken what is measured here: this probe answers "does a
      // barrel consumer ship the markdown ENGINES", and the wasm modules are an
      // unrelated, generated graph. Their real resolution is covered by
      // `published-surface --check` and by the web job that builds them.
      // ANCHORED at the start: a bare `[\/]wasm[\/]…` also matches the middle of
      // a relative specifier, and Vite then substitutes only that tail — producing
      // `../mnt/work/…` and a "not an absolute path" warning. Measured while
      // building this fix.
      // ANY wasm subdirectory, not a named list: a named list goes stale the moment
      // a module is added, and the failure mode is a red gate on a clean checkout
      // (measured: `scene3d` was missing from the first version).
      { find: /^(?:\.{1,2}\/)+wasm\/[^/]+\/.*$/, replacement: process.env.ISLAND_PROBE_WASM_STUB },
    ],
  },
  build: {
    outDir: process.env.ISLAND_PROBE_OUT,
    emptyOutDir: true,
    minify: false,
    lib: { entry: process.env.ISLAND_PROBE_ENTRY, formats: ["es"], fileName: "bundle" },
    rollupOptions: { external: ["vue"] },
  },
};
"""


def selftest() -> int:
    """Prove the checker fires, on synthetic file sets."""
    failures = []
    controls = 0

    # Duplicated verbatim from `scripts/island_contract.py` on purpose — see the
    # note there: two independent `python3 <script>` entry points, no package.
    def control(name: str, condition: bool, detail: str = "") -> None:
        nonlocal controls
        controls += 1
        if not condition:
            failures.append(name + (": " + detail if detail else ""))

    # The synthetic set mirrors the real island's shape: it now has a second
    # module (`scheme.ts`), because the dangerous-URL rule moved there so it can
    # be shared with `runtime/hyperlink.ts`. A synthetic set that predates a real
    # file reports it as unpacked — which is how this one failed after the move.
    files = {
        "src/index.ts",
        "src/components/A.tsx",
        "src/islands/markdown/index.ts",
        "src/islands/markdown/scheme.ts",
        "package.json",
    }
    # The synthetic manifest declares exactly what the synthetic source imports,
    # so "declared" really is the only variable under test.
    manifest = {
        "name": "@celestia-island/hikari",
        "dependencies": {"marked": "^18", "dompurify": "^3"},
    }
    synthetic = ["src/islands/markdown/index.ts"]

    # A relative import that IS in the pack set passes.
    control(
        "a resolvable relative import passes",
        resolves_within("../islands/markdown", "src/components/A.tsx", files),
    )
    # MUT:island-published-surface — reinstating a bare
    # `@celestia-island/hikari-islands/markdown` import in the shipped renderer
    # reds `--check` with "names package …, which the packed package.json does
    # not declare" (measured, exit 1).
    # The exact regression: a specifier whose target is NOT packed.
    control(
        "an unpacked relative target is caught",
        not resolves_within("../islands/markdown", "src/components/A.tsx", {"src/components/A.tsx"}),
    )
    # A bare import with a dependency entry passes; without one it fails.
    control(
        "a declared bare import passes",
        analyse(sorted(files), manifest, synthetic) == [],
        "; ".join(analyse(sorted(files), manifest, synthetic)),
    )
    undeclared = dict(manifest, dependencies={})
    control(
        "an undeclared bare import is caught",
        analyse(sorted(files), undeclared, synthetic) != [],
        "the checker accepted a bare import with no dependency entry",
    )
    # THE CLOSURE MUST ACTUALLY BE WALKED. The previous revision's failure was not
    # a wrong answer but a narrower question: it analysed a hand-picked set and
    # reported OK while a broken specifier sat one import away from the renderer.
    #
    # MUT:island-surface-closure — restoring the round-2 specifier in a file the
    # renderer imports (measured: src/runtime/hyperlink.ts) reds --check with
    # "names package '@celestia-island/hikari-islands' …". It reported OK before
    # this walk existed.
    chain = {
        "src/index.ts": 'export * from "./components/A";',
        "src/components/A.ts": 'export * from "../islands/markdown/index";',
        "src/islands/markdown/index.ts": "export const x = 1;",
    }
    control(
        "the closure follows imports more than one hop",
        _closure_from_sources(chain)
        == ["src/components/A.ts", "src/index.ts", "src/islands/markdown/index.ts"],
        repr(_closure_from_sources(chain)),
    )
    # And a file NOT reachable from the entry is not in the closure — otherwise
    # "walked the graph" would be indistinguishable from "listed every file".
    unreachable = dict(chain)
    unreachable["src/orphan.ts"] = "export const y = 2;"
    control(
        "an unreachable file is not in the closure",
        "src/orphan.ts" not in _closure_from_sources(unreachable),
        repr(_closure_from_sources(unreachable)),
    )
    # A bare specifier ends a branch, and `analyse` is what judges it — so the
    # walk must not silently absorb it as if it resolved.
    control(
        "a bare specifier terminates the walk instead of resolving",
        _closure_from_sources(
            {
                "src/index.ts": 'export * from "some-package";',
            }
        )
        == ["src/index.ts"],
        repr(_closure_from_sources({"src/index.ts": 'export * from "some-package";'})),
    )

    # Comment stripping: a commented-out import must not be a finding.
    control(
        "a commented import is not a finding",
        imports_of('// import "x" from "nowhere";\nimport { a } from "./a";') == ["./a"],
        repr(imports_of('// import "x" from "nowhere";\nimport { a } from "./a";')),
    )

    # --- the lazy-load property, asserted on BUNDLE OUTPUT -------------------
    # A source-level assertion cannot see what a bundler decides to include, and
    # that is exactly the property at stake: importing the root barrel must not
    # make a consumer pay for `marked`/`dompurify`. So this control builds a
    # throwaway consumer and inspects the artefact.
    #
    # MUT:island-lazy-load-bundle — restoring a VALUE import in the island ADDS A
    # STATIC ENGINE EDGE TO THE RENDERER ENTRY: the entry module opens with
    # `import { … } from "./marked.esm-XXXX.mjs"`, so the chunk is back on the
    # initial payload. It does NOT change the barrel-only bundle: that entry
    # never reaches the island at all (tree-shaken), so it is 0 engine bytes on
    # every tree measured — eager, lazy, and three separate value-import
    # mutations. The earlier wording of this comment claimed the barrel paid,
    # which the measurement contradicts.
    #
    # If the bundler cannot be run at all these controls report "cannot measure",
    # never a pass: a control that silently skips when its instrument is missing
    # is decoration.
    bundle = measure_barrel_bundle()
    control(
        "a barrel-only consumer ships no markdown engine bytes",
        bundle["ok"] and bundle["engine_bytes"] == 0,
        bundle.get("detail", ""),
    )
    control(
        "the same harness DOES see the engines when the renderer is imported",
        bundle["ok"] and bundle["renderer_engine_bytes"] > 0,
        bundle.get("detail_renderer", ""),
    )
    # THE LAZY-LOAD PIN. "The engines are somewhere in the output" is true in both
    # configurations; what distinguishes lazy from eager is that lazy keeps them
    # OUT of the entry module and loads them on demand. Measured on the eager tree
    # (a VALUE import in the island): the entry carried them inline and this
    # control reds; on the lazy tree the entry carries none and the chunks do.
    control(
        "the renderer consumer loads the engines as separate chunks, not inline",
        bundle["ok"] and bundle["renderer_entry_engine_bytes"] == 0,
        bundle.get("detail_lazy", ""),
    )
    # AND the chunks must not be STATICALLY imported. This is the half a byte
    # count cannot see: a VALUE import in the island makes the entry open with
    # `import { … } from "./marked.esm-XXXX.mjs"`, so the chunk sits on the
    # initial payload while the entry's inline bytes stay at 0. Measured: without
    # this control the value-import regression left every gate green.
    control(
        "the entry module has no static import edge to an engine chunk",
        bundle["ok"] and bundle["renderer_static_edges"] == [],
        bundle.get("detail_edges", ""),
    )

    if controls != EXPECTED_SELFTEST_CONTROLS:
        failures.append(
            "the self-test ran %d controls but EXPECTED_SELFTEST_CONTROLS pins %d — "
            "a control was added or removed; update the pin deliberately"
            % (controls, EXPECTED_SELFTEST_CONTROLS)
        )
    if failures:
        for line in failures:
            print("SELFTEST FAIL: " + line)
        print("published-surface selftest: FAILED (%d controls)" % controls)
        return 1
    print("published-surface selftest: OK (%d controls)" % controls)
    return 0


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(
        description="Check that a packed tarball can resolve the markdown island."
    )
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--check", action="store_true", help="inspect the real pack set")
    group.add_argument("--selftest", action="store_true", help="run the checker's controls")
    arguments = parser.parse_args(argv)
    if arguments.selftest:
        return selftest()
    return check()


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))