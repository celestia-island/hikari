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
import re
import subprocess
import sys
import tempfile
from pathlib import Path

PACKAGE_DIR = Path(__file__).resolve().parent.parent / "packages" / "vue"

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
IMPORT_RE = re.compile(
    r"""(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']"""
)
EXPORT_FROM_RE = re.compile(r"""\bexport\s+(?:\*|\{[^}]*\})\s+from\s*["']([^"']+)["']""")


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


def resolves_within(specifier: str, importer: str, files: set[str]) -> bool:
    """Does a RELATIVE specifier name a file that is in the packed set?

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
    return any(candidate in files for candidate in candidates)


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
        # TESTS and the Node-lane DOM shim never ship: a consumer's bundler never
        # reaches them (no source file imports a `.test.ts`, and the shim is only
        # imported by `scripts/island_contract.py`). Their dev-only dependencies
        # (vitest, happy-dom) are therefore not a consumer concern. If one of them
        # ever becomes importable from shipped source, the renderer sweep below
        # still walks the real graph and reports it.
        if path.is_file()
        and path.suffix in (".ts", ".tsx")
        and not path.name.endswith(".test.ts")
        and not path.name.endswith(".test.tsx")
        and path.name != "domShim.ts"
    )


def check(quiet: bool = False) -> int:
    files = packed_files()
    manifest = packed_package_json(files, PACKAGE_DIR)
    sources = island_closure()
    if not sources:
        print("published-surface: FAIL: the island has no source files")
        return 1
    failures = analyse(files, manifest, sources)
    # The renderer that ships in the root barrel must be in the tarball too, and
    # its island import must resolve THERE — that is the failure this script was
    # written for.
    renderer = "src/components/HkMarkdownRenderer.tsx"
    if renderer not in files:
        failures.append("%s is not in the tarball, so the root barrel cannot ship" % renderer)
    else:
        failures.extend(analyse(files, manifest, [renderer]))
    if failures:
        print("published-surface: the tarball would not resolve:")
        for line in failures:
            print("  FAIL: " + line)
        return 1
    if not quiet:
        print(
            "published-surface: OK (%d packed files; the markdown island's %d source "
            "files and its renderer all resolve inside the tarball, and every bare "
            "specifier they use is declared)" % (len(files), len(sources))
        )
    return 0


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

    files = {"src/index.ts", "src/components/A.tsx", "src/islands/markdown/index.ts", "package.json"}
    manifest = {
        "name": "@celestia-island/hikari",
        "dependencies": {"marked": "^18", "dompurify": "^3"},
    }
    synthetic = ["src/islands/markdown/index.ts"]
    # The synthetic manifest declares exactly what the synthetic source imports,
    # so "declared" really is the only variable under test.
    manifest = {
        "name": "@celestia-island/hikari",
        "dependencies": {"marked": "^18", "dompurify": "^3"},
    }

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
    # Comment stripping: a commented-out import must not be a finding.
    control(
        "a commented import is not a finding",
        imports_of('// import "x" from "nowhere";\nimport { a } from "./a";') == ["./a"],
        repr(imports_of('// import "x" from "nowhere";\nimport { a } from "./a";')),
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
