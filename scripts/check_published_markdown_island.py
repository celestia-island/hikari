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

Exit codes: 0 the published surface resolves, 1 it does not.

There is no separate "could not run" code: a missing toolchain is a FAILURE, not a
third state, because a gate that degrades to a weaker answer when its instrument is
absent is how this script twice reported OK while the tarball could not resolve an
import. The earlier docstring promised an exit 2 that no code path ever produced.
"""

from __future__ import annotations

import argparse
import contextlib
import io
import json
import os
import re
import shutil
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
EXPECTED_SELFTEST_CONTROLS = 36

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
#: Bare specifiers that name a VIRTUAL module rather than a package: they are
#: provided by the bundler at build time, so no consumer installs them.
#:
#: The earlier entries were package PREFIXES, and each exempted real packages:
#: '@vite' shadowed the published @vitejs/* scopes, and '@id/' / '@fs/'
#: shadowed the legitimate @id and @fs npm scopes. Measured: importing
#: @id/markdown-island, @fs/markdown-island or @vitejs/plugin-vue from a
#: reachable file all reported rc=0, while a consumer build fails on each of
#: them exactly as it does on the round-2 specifier.
#:
#: Vite's own constants are VALID_ID_PREFIX = /@id/ and FS_PREFIX = /@fs/,
#: WITH a leading slash, so the '/' entry already covers the virtual forms.
#: What remains here can never be a package name: a virtual-module prefix, a
#: NUL-prefixed id, and anything already slash-rooted.
IGNORED_BARE_PREFIXES = ("virtual:", "\0", "/")

#: A static ESM import/export-from, plus a dynamic import with a literal.
#: The Node helper that reads module specifiers with the TypeScript compiler.
#:
#: WHY AN AST AND NOT A REGEX. Two hand-written parsers lived here, and BOTH were
#: measured to produce FALSE GREENS:
#:
#:   * a line-anchored pattern missed \`defineAsyncComponent(() => import("./X"))\`,
#:     so files reachable only through a dynamic import were never walked — 675 of
#:     1231 packed TypeScript files. Measured: planting the round-2 specifier
#:     \`@celestia-island/hikari-islands/markdown\` in \`HkTimeZoneGlobe.tsx\` (a
#:     shipped component reachable ONLY that way) left this gate reporting OK.
#:   * a naive \`/* … */\` comment stripper ate real code: in
#:     \`src/mermaid/declare-caps.ts\` the \`//\` comment on line 8 contains
#:     \`preview2-shim/*\`, so stripping began mid-comment and ran to the JSDoc's
#:     closing \` */\` on line 21, deleting the REAL import on line 12. Measured:
#:     \`imports_of\` returned \`[]\` for three shipped files that each import
#:     \`@celestia-island/tairitsu-host-client\`.
#:
#: A regex cannot tell code from prose about code. The compiler can, and it is
#: already installed as a devDependency of the package under test.
#:
#: KNOWN BLIND SPOT: `import x = require("pkg")` (`ImportEqualsDeclaration`) and a
#: bare `require("pkg")` call are NOT collected — the visitor has no branch for
#: them. Both are TS/CommonJS spellings this package does not use, and the project
#: compiles with `module: ESNext`, which rejects `import =` as TS1202, so such a
#: file cannot build here. Recorded rather than silently assumed away: if the
#: package ever adopts a CommonJS-emitting target, this gate needs that branch.
TYPESCRIPT_SPECIFIER_SCRIPT = r"""
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(process.env.ISLAND_PKG_DIR + "/package.json");
const ts = require("typescript");

const input = JSON.parse(readFileSync(0, "utf8"));
const out = {};
for (const item of input) {
  const kind = item.name.endsWith(".tsx") || item.name.endsWith(".jsx")
    ? ts.ScriptKind.TSX
    : item.name.endsWith(".mjs") || item.name.endsWith(".js")
      ? ts.ScriptKind.JS
      : ts.ScriptKind.TS;
  const file = ts.createSourceFile(item.name, item.text, ts.ScriptTarget.Latest, true, kind);
  const imports = [];
  // Specifiers that exist but cannot be read statically. Reported rather than
  // dropped: "the ONLY runtime mention is one dynamic import() inside preload()"
  // is a claim over ALL dynamic imports, so a computed one has to be visible.
  const computed = [];
  // A specifier whose bindings are ALL type-only is erased by the compiler: the
  // consumer's runtime never loads it, so it need not be a declared dependency.
  // \`import type { X } from "v" + "ite"\` and \`import { type X } from "vite"\` both qualify.
  const allBindingsTypeOnly = (clause) => {
    // NO CLAUSE MEANS A BARE SIDE-EFFECT IMPORT (\`import "x"`), which is the most
    // runtime import there is: it exists solely for its side effects. Returning
    // true here made \`analyse\` skip it, so an undeclared runtime package could be
    // imported by a shipped component and the gate stayed green — measured with
    // \`import "@celestia-island/hikari-islands/markdown"\` appended to two shipped
    // components: EXIT=0, while the same specifier in \`from\` or \`import()\` form
    // red. A live harmless instance was \`HkTerminal.tsx\`'s
    // \`import "@xterm/xterm/css/xterm.css"\`, read as type-only only because the
    // package happened to be declared.
    if (!clause) return false;
    if (clause.isTypeOnly) return true;
    // A DEFAULT BINDING is a runtime binding. \`import d, { type A } from "pkg"\`
    // was judged type-only because only \`namedBindings\` was inspected and
    // \`clause.name\` (the default import) never was — measured: that form came back
    // typeOnly=true, so the package was never required to be declared.
    if (clause.name !== undefined) return false;
    const bindings = clause.namedBindings;
    if (!bindings) return false;
    if (!bindings.elements || bindings.elements.length === 0) return false;
    return bindings.elements.every((element) => element.isTypeOnly);
  };
  const visit = (node) => {
    if (ts.isImportDeclaration(node)) {
      const target = node.moduleSpecifier;
      if (target && ts.isStringLiteral(target)) {
        imports.push({ spec: target.text, typeOnly: allBindingsTypeOnly(node.importClause) });
      }
    }
    if (ts.isExportDeclaration(node)) {
      const target = node.moduleSpecifier;
      if (target && ts.isStringLiteral(target)) {
        const named = node.exportClause && node.exportClause.elements;
        const typeOnly = node.isTypeOnly
          || (named && named.length > 0 && named.every((element) => element.isTypeOnly));
        imports.push({ spec: target.text, typeOnly: Boolean(typeOnly) });
      }
    }
    if (ts.isCallExpression(node)
        && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const argument = node.arguments[0];
      if (argument && ts.isStringLiteral(argument)) imports.push({ spec: argument.text, typeOnly: false });
      else computed.push("import() with a computed specifier at offset " + node.getStart(file));
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  const seenSpecs = new Map();
  for (const entry of imports) {
    const previous = seenSpecs.get(entry.spec);
    seenSpecs.set(entry.spec, { spec: entry.spec, typeOnly: (previous ? previous.typeOnly : true) && entry.typeOnly });
  }
  out[item.name] = { imports: [...seenSpecs.values()], computed };
}
process.stdout.write(JSON.stringify(out));
"""


def _node_binary() -> str | None:
    """The node executable (the package's own toolchain, not a global guess)."""
    return shutil.which("node")


def specifiers_of(sources: dict[str, str]) -> dict[str, dict] | None:
    """Module specifiers for each named source, read by the TypeScript compiler.

    Returns \`None\` when the toolchain is missing — the CALLER must treat that as
    "cannot measure" and never as a pass, because a gate that silently degrades to
    a weaker parser is how the two false greens above happened.
    """
    node = _node_binary()
    if node is None:
        return None
    payload = json.dumps([{"name": n, "text": t} for n, t in sources.items()])
    with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False, encoding="utf-8") as fh:
        fh.write(TYPESCRIPT_SPECIFIER_SCRIPT)
        script = fh.name
    try:
        env = dict(os.environ)
        env["ISLAND_PKG_DIR"] = str(PACKAGE_DIR)
        result = subprocess.run(
            [node, script], input=payload, capture_output=True, text=True, env=env
        )
        if result.returncode != 0:
            return None
        return json.loads(result.stdout)
    finally:
        os.unlink(script)


def imports_of(source: str) -> list[str]:
    """Every module specifier a source statically references, via the AST.

    Kept as a string-level helper for the self-test's synthetic sources.
    """
    parsed = specifiers_of({"synthetic.ts": source})
    if parsed is None:
        raise RuntimeError("the TypeScript toolchain is unavailable")
    return sorted({entry["spec"] for entry in parsed["synthetic.ts"]["imports"]})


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
        # .js/.mjs/.jsx are real published sources here: two doors point at
        # \`src/plugins/boot-*.js\`. Without these the seed resolved to nothing and
        # was dropped before the walk.
        normalised + ".js",
        normalised + ".mjs",
        normalised + ".jsx",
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


#: Directories whose contents are BUILD PRODUCTS, not source written by hand.
#: Imports into them are neither followed nor required to resolve: they exist only
#: after \`packages/wasm/build.py\` runs, which a clean checkout has not done.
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
    return "/".join(parts).startswith(_GENERATED_PREFIXES)


def _resolve_graph(
    parsed: dict, packed: set[str], entries: list[str]
) -> tuple[set[str], list[str]]:
    """Walk the module graph from \`entry\` over in-memory sources.

    Returns (reachable files, complaints). The walk follows EVERY specifier the
    compiler reports — static imports, \`export … from\`, and dynamic \`import()\`
    calls with a literal argument — so a component reached only through
    \`defineAsyncComponent(() => import("./X"))\` is walked like any other.

    A computed specifier cannot be resolved statically. It is REPORTED rather than
    skipped: the alternative is a graph that silently omits a whole subtree, which
    is exactly the false green this walk exists to prevent.
    """
    seen: set[str] = set()
    complaints: list[str] = []
    queue = [e for e in entries if e in packed]
    while queue:
        current = queue.pop()
        if current in seen:
            continue
        # A .js door is a published entry in this package
        # (`"./plugins/boot-chrome"` -> `src/plugins/boot-*.js`).
        if not _is_source(current):
            continue
        seen.add(current)
        info = parsed.get(current, {})
        for complaint in info.get("computed", []):
            complaints.append("%s: %s" % (current, complaint))
        for entry in info.get("imports", []):
            specifier = entry["spec"]
            if not specifier.startswith("."):
                continue
            target = resolve_within(specifier, current, packed)
            if target is not None and target not in seen:
                queue.append(target)
    return seen, complaints


def _closure_from_sources(sources: dict[str, str], entry: str = "src/index.ts") -> list[str]:
    """The reachable set for an in-memory file map (used by the self-test)."""
    parsed = specifiers_of(dict(sources))
    if parsed is None:
        raise RuntimeError("the TypeScript toolchain is unavailable")
    reached, problems = _resolve_graph(parsed, set(sources), [entry])
    if problems:
        raise RuntimeError("; ".join(problems))
    return sorted(reached)


def load_texts(files: list[str]) -> dict[str, str]:
    """Every readable packed source, keyed by packed path.

    Generated products and tests are excluded: see \`_GENERATED_PREFIXES\` and
    \`is_test_source\`. Separated from the walk so a control can supply SYNTHETIC
    text and drive the SAME production judgement.
    """
    texts: dict[str, str] = {}
    for relative in files:
        if relative.startswith(_GENERATED_PREFIXES):
            continue
        if not _is_source(relative) or is_test_source(relative):
            continue
        if not (PACKAGE_DIR / relative).is_file():
            continue
        texts[relative] = _read_packed_source(files, relative)
    return texts


def _read_packed_source(files: list[str], relative: str) -> str:
    return (PACKAGE_DIR / relative).read_text(encoding="utf-8", errors="replace")


#: Source extensions this gate walks. \`.js\`/\`.mjs\` are here because two
#: PUBLISHED DOORS point at them: \`"./plugins/boot-chrome"\` and
#: \`"./plugins/boot-recovery"\` resolve to \`src/plugins/boot-*.js\`. Walking only
#: \`.ts\`/\`.tsx\` dropped both seeds before the walk began — measured: appending
#: \`import "./definitely-missing.js";\` to \`boot-recovery.js\` left the gate at rc=0.
_SOURCE_SUFFIXES = (".ts", ".tsx", ".js", ".mjs", ".jsx")


def _is_source(relative: str) -> bool:
    return relative.endswith(_SOURCE_SUFFIXES)


def is_test_source(relative: str) -> bool:
    """A test file ships in the tarball but is not a surface a consumer uses.

    \`files\` covers src/ so \`.test.ts\` files ARE packed, and \`./components/*\`
    expands to them. They are excluded from the graph because nothing shipped
    imports one, and their dev-only imports (vitest, happy-dom) cannot enter a
    consumer's build — measured: including them made this gate report
    "bare import 'vitest' … does not declare" for every suite in the package.
    """
    name = relative.rsplit("/", 1)[-1]
    return ".test." in name or ".spec." in name


def entry_points(files: list[str], manifest: dict) -> list[str]:
    """Every packed source file a consumer can import DIRECTLY.

    \`\`\`json
    "exports": {
      ".":              { "import": "./src/index.ts" },      // one door
      "./components/*": { "default": "./src/components/*" }  // EVERY component
    }
    \`\`\`

    The wildcard doors are the reason this is a list and not a string. Ignoring
    them would be the round-2 mistake in a new costume: this package publishes
    \`./components/*\`, so \`HkTimeZoneGlobe.tsx\` is reachable by a consumer even
    though the barrel never imports it — and an earlier version of this gate
    walked only from \`src/index.ts\`, leaving 96 shipped files unwatched while
    reporting OK.
    """
    packed = set(files)
    seeds: list[str] = []

    def add_door(target: object) -> None:
        if not isinstance(target, str):
            return
        # Doors may be "./src/x.ts", "./src/components/*", or "./src/styles/*.scss".
        relative = target.lstrip("./")
        if "*" not in relative:
            if relative in packed:
                seeds.append(relative)
            return
        prefix, _, suffix = relative.partition("*")
        for candidate in packed:
            if candidate.startswith(prefix) and candidate.endswith(suffix):
                if _is_source(candidate) and not is_test_source(candidate):
                    seeds.append(candidate)

    exports = manifest.get("exports") or {}
    if isinstance(exports, dict):
        for target in exports.values():
            if isinstance(target, str):
                add_door(target)
            elif isinstance(target, dict):
                for nested in target.values():
                    add_door(nested)
    # The classic fields are doors too, and a package may carry either.
    for field_name in ("main", "module", "browser"):
        value = manifest.get(field_name)
        if isinstance(value, str):
            add_door(value)
    return sorted(set(seeds))


def _walk_with_complaints(
    files: list[str], manifest: dict, texts: dict[str, str]
) -> tuple[list[str], list[str]]:
    """Reachability from every published door, over SUPPLIED text.

    This is the production walk. \`source_closure\` is the disk-reading wrapper
    around it, so a control that supplies synthetic text exercises the same code.
    """
    seeds = entry_points(files, manifest)
    if not seeds:
        seeds = ["src/index.ts"] if "src/index.ts" in texts else []
    parsed = specifiers_of(texts)
    if parsed is None:
        raise SystemExit(
            "error: the TypeScript toolchain is unavailable, so the module graph "
            "cannot be walked; this gate does not pass on a degraded parser"
        )
    reached, problems = _resolve_graph(parsed, set(texts), seeds)
    return sorted(reached), problems


def source_closure(files: list[str], manifest: dict | None = None) -> tuple[list[str], list[str]]:
    """Every packed source file reachable from ANY door a consumer can use.

    WHY THE DOORS, NOT JUST THE BARREL. An earlier version walked from
    src/index.ts alone. Its docstring promised "every .ts/.tsx in the packed
    set", but this package also publishes ./components/* and friends, so a
    consumer can import a component the barrel never touches. Measured: with
    the barrel-only walk, planting the round-2 specifier in
    HkTimeZoneGlobe.tsx — a shipped component reached only through
    defineAsyncComponent(() => import("./HkTimeZoneGlobe")) — left this gate
    reporting OK, and 96 shipped files sat outside the walk.

    Returns (reachable files, complaints). The complaints are NOT dropped:
    the production judgement turns them into failures (see judge).
    """
    if manifest is None:
        manifest = packed_package_json(files, PACKAGE_DIR)
    return _walk_with_complaints(files, manifest, load_texts(files))


def analyse(
    files: list[str],
    manifest: dict,
    sources: list[str] | None = None,
    texts: dict[str, str] | None = None,
) -> list[str]:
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
    # ONE compiler invocation for every source under test. Parsing per file would
    # spawn a Node process per file, which made this gate take minutes on the real
    # closure (measured while building it).
    readable = {}
    for relative in sorted(sources):
        if texts is not None:
            # A control supplies the text: same judgement, synthetic input.
            if relative in texts:
                readable[relative] = texts[relative]
            continue
        path = PACKAGE_DIR / relative
        if not path.is_file():
            # Generated at build time and gitignored (the jco bindings): it is not
            # in the pack set either, so it cannot be imported by packed source.
            continue
        readable[relative] = path.read_text(encoding="utf-8", errors="replace")
    parsed = specifiers_of(readable)
    if parsed is None:
        return [
            "the TypeScript toolchain is unavailable, so imports cannot be read "
            "(this gate never passes on a degraded parser)"
        ]
    for relative in sorted(readable):
        for entry in parsed.get(relative, {}).get("imports", []):
            specifier = entry["spec"]
            type_only = bool(entry.get("typeOnly"))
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
            # A TYPE-ONLY import is erased before the consumer ever runs: it needs
            # no declared dependency. This is not a relaxation — it is the
            # distinction the AST now carries, and `src/plugins/*` is why it
            # matters: those modules take `vite` only through `import type`, so
            # `vite` belongs in devDependencies and a consumer needs no copy.
            # Measured: `import { defineConfig } from "vite"` (a VALUE import) still
            # reds; `import type { Plugin } from "vite"` passes.
            if type_only:
                continue
            if package not in declared:
                failures.append(
                    "%s: bare import %r names package %r, which the packed "
                    "package.json does not declare (a consumer cannot install it)"
                    % (relative, specifier, package)
                )
    return failures


def combine_failures(graph_problems: list[str], import_failures: list[str]) -> list[str]:
    """The failure list `check()` reports: graph holes first, then import failures.

    A separate function so the FORWARDING is testable. An earlier control asserted
    the shape of `check()`'s source text, and a reviewer defeated it by appending
    `graph_problems = []` after the unpack — the strings it looked for were still
    there. Driving this function is what actually pins the behaviour.
    """
    return ["the module graph is incomplete: " + problem for problem in graph_problems] + list(
        import_failures
    )


def assess(files: list[str], manifest: dict, texts: dict[str, str]) -> tuple[list[str], list[str]]:
    """THE assessment: walk the graph, unpack its complaints, analyse imports.

    Deliberately has no opinion about severity or filtering — it returns every
    failure it can find. Suppressing any of them is `check()`'s decision, and
    `check()` is what the controls drive (see `check`'s docstring for why that
    matters).
    """
    reached, graph_problems = _walk_with_complaints(files, manifest, texts)
    failures = combine_failures(graph_problems, analyse(files, manifest, sorted(reached), texts))
    return sorted(reached), failures


def check(
    files: list[str] | None = None,
    manifest: dict | None = None,
    texts: dict[str, str] | None = None,
    quiet: bool = False,
) -> int:
    """Read the pack set, assess it, print the verdict, return the exit code.

    THE INPUTS ARE INJECTABLE ON PURPOSE. This function is where a failure could
    be silently dropped — one line after `assess`, filtering the list by message
    would leave both gates green. Measured: exactly that filter, inserted here,
    made a planted computed import pass `--check` AND `--selftest` while `assess`
    and `combine_failures` were both correct.

    So the self-test drives THIS function with a synthetic pack set and asserts
    its verdict, which is the only placement that cannot be routed around: any
    filtering added between `assess` and the return changes what this function
    reports, and the control sees it. Two earlier attempts pinned the layer BELOW
    this one and were defeated by moving the filter up.
    """
    if files is None:
        files = packed_files()
    if manifest is None:
        manifest = packed_package_json(files, PACKAGE_DIR)
    if texts is None:
        texts = load_texts(files)
    sources, failures = assess(files, manifest, texts)
    if not sources:
        print("published-surface: FAIL: no source is reachable from the published entries")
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
    if failures:
        print("published-surface: the tarball would not resolve:")
        for line in failures:
            print("  FAIL: " + line)
        return 1
    if not quiet:
        print(
            "published-surface: OK (%d packed files; all %d shipped source files "
            "reachable from the package's published entries resolve inside the "
            "tarball, and every bare specifier they use is declared)" % (len(files), len(sources))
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

    THE ASSERTION IS RIGHT; IT IS JUST NOT THE ONE THAT FIRES HERE. Measured on
    this harness, a VALUE import in the island makes the bundler INLINE the
    engines into the entry (the entry grows to ~745 KB, almost all of it the
    renderer's own graph rather than the engine). The control that witnesses
    that regression is "the renderer consumer loads the engines as separate
    chunks, not inline"; this one passes in every variant, because
    \`renderer_static_edges\` stays \`[]\`.

    An earlier version of this docstring claimed the opposite — that a value
    import "becomes a static edge" and that without this control "every gate
    stayed green" — which the measurement contradicts. It is kept because it is
    the correct assertion for the property and would fire under a build that DOES
    emit a chunk edge; it is documented as unreachable on a single-entry
    \`vite build --lib\`, which inlines a module reached both statically and
    dynamically.

    A DYNAMIC import is written \`import("./marked.esm-…")\`; that shape is the
    whole point (the chunk loads on demand), so only the \`from \` form counts.

    THE NAMES COME FROM THE OBSERVED CHUNKS, not from a literal \`marked|purify\`
    pattern: a hard-coded pattern would pass hollowly the day a chunk is renamed.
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

    # THE WALKER, driven on the REAL packed set. `check()` reaches it through
    # `assess()` -> `_walk_with_complaints()`; `source_closure` is the thin
    # disk-reading wrapper this control calls, and it delegates to the same walk.
    #
    # The controls above previously drove only a duplicate helper, so replacing
    # `check()`'s walk with a hand-picked set left BOTH `--check` and this
    # self-test green (measured by a reviewer): the gate's real question was
    # never exercised by its own controls. These two assertions are about the
    # function `check()` actually calls.
    #
    # MUT:island-surface-closure-prod — swapping `source_closure` for a narrower
    # set reds the first of these.
    live_files = packed_files()
    live_manifest = packed_package_json(live_files, PACKAGE_DIR)
    live_closure, _live_problems = source_closure(live_files, live_manifest)
    control(
        "the production walk reaches far more than the island's own files",
        len(live_closure) > 100,
        "the walked closure is only %d files, which is a hand-picked set, not a graph"
        % len(live_closure),
    )
    # A FILE REACHED ONLY THROUGH import(). The earlier version of this control
    # asserted `HkTimeZoneGlobe.tsx` was in the closure and claimed that proved
    # dynamic-import collection — but that file is a SEED (it matches the
    # `./components/*` wildcard door), so it is in the closure whether or not any
    # dynamic edge is followed. Measured: deleting the AST's dynamic-import branch
    # left this control green.
    #
    # The property is asserted on a SYNTHETIC graph whose only edge into the target
    # is `import()`, so nothing else can account for it being reached.
    #
    # MUT:island-dynamic-import-edge — removing the `ImportKeyword` branch from the
    # extractor drops the target and reds this control.
    dynamic_only = _closure_from_sources(
        {
            "src/index.ts": 'export const x = 1;' + chr(10)
            + 'void import("./lazy");' + chr(10),
            "src/lazy.ts": "export const lazy = 1;" + chr(10),
        },
        "src/index.ts",
    )
    control(
        "the walk follows a dynamic import() edge",
        "src/lazy.ts" in dynamic_only,
        "a file whose only edge is import() was not reached: %r" % (dynamic_only,),
    )
    # A WILDCARD DOOR must be a seed, not just the barrel. Asserting only
    # `src/index.ts` was satisfied by the barrel alone, so disabling the
    # `./components/*` / `./styles/*` expansion left this control green while
    # `--check` silently lost files reachable only through those doors.
    #
    # MUT:island-wildcard-doors — skipping the `"*"` branch of `add_door` reds
    # this control. `theme-boot.js` is reachable ONLY through a wildcard door
    # (`./styles/*`), so it cannot come in via the barrel.
    live_seeds = set(entry_points(live_files, live_manifest))
    control(
        "the barrel is a seed",
        "src/index.ts" in live_seeds,
        repr(sorted(live_seeds)[:5]),
    )
    control(
        "a NARROW subpath door contributes its own seed",
        "src/plugins/boot-chrome.js" in live_seeds,
        "`./plugins/boot-chrome` maps to src/plugins/boot-chrome.js and nothing "
        "else reaches it; missing it means non-wildcard doors are being skipped. "
        "seeds=%r" % (sorted(live_seeds)[:8],),
    )
    control(
        "a wildcard door contributes seeds the barrel cannot reach",
        "src/styles/theme-boot.js" in live_seeds,
        "styles/theme-boot.js is reachable only through ./styles/*; missing it "
        "means the wildcard expansion is disabled. seeds=%r" % (sorted(live_seeds)[:8],),
    )

    # A BARE SIDE-EFFECT IMPORT IS RUNTIME. It has no importClause at all, and an
    # earlier classifier read "no clause" as "no runtime bindings" — returning
    # type-only for the most runtime import form there is. Measured: an undeclared
    # package imported as \`import "pkg"\` passed while \`from\` and \`import()\`
    # forms red.
    #
    # MUT:island-bare-side-effect-import — returning true for a missing clause reds
    # this control, and lets an undeclared runtime package into a shipped bundle.
    side_effect = specifiers_of(
        {
            "side.ts": 'import "some-package";\n',
            "named.ts": 'import { a } from "some-package";\n',
            "default.ts": 'import d, { type A } from "some-package";\n',
            "type.ts": 'import type { a } from "some-package";\n',
            "typeDefault.ts": 'import type D from "some-package";\n',
        }
    )
    control(
        "a bare side-effect import is runtime, not type-only",
        side_effect is not None
        and side_effect["side.ts"]["imports"][0]["typeOnly"] is False,
        repr(side_effect and side_effect["side.ts"]),
    )
    # A DEFAULT BINDING is runtime too, even beside type-only named bindings.
    # `import d, { type A } from "pkg"` was judged erased because only
    # `namedBindings` was inspected and `clause.name` never was.
    #
    # MUT:island-default-binding — dropping the `clause.name` test makes a
    # default import of an undeclared package pass.
    control(
        "a default binding makes the import runtime",
        side_effect is not None
        and side_effect["default.ts"]["imports"][0]["typeOnly"] is False
        and side_effect["named.ts"]["imports"][0]["typeOnly"] is False,
        repr(side_effect and side_effect["default.ts"]),
    )
    control(
        "a fully type-only import stays erased, including import type D",
        side_effect is not None
        and side_effect["type.ts"]["imports"][0]["typeOnly"] is True
        and side_effect["typeDefault.ts"]["imports"][0]["typeOnly"] is True,
        repr(side_effect and side_effect["typeDefault.ts"]),
    )
    # NPM SCOPES MUST NOT BE MISTAKEN FOR VITE'S VIRTUAL PREFIXES. Vite's own
    # constants are `/@id/` and `/@fs/` (leading slash); `@id` and `@fs` are
    # legitimate npm scopes, and listing them without the slash exempted real
    # packages — measured: `import "@id/markdown-island"` and
    # `import "@fs/markdown-island"` both reported rc=0 while a consumer build
    # fails on them exactly as on the round-2 specifier.
    #
    # MUT:island-scope-vs-virtual — putting `@id/` or `@fs/` back in the tuple
    # reds this control and re-opens that hole.
    control(
        "npm scopes are not exempted as virtual-module prefixes",
        not any("@id/markdown-island".startswith(prefix) for prefix in IGNORED_BARE_PREFIXES)
        and not any("@fs/markdown-island".startswith(prefix) for prefix in IGNORED_BARE_PREFIXES),
        "an ignored prefix shadows the npm scopes @id/@fs: " + repr(IGNORED_BARE_PREFIXES),
    )
    control(
        "Vite's real virtual prefixes are still exempt through the slash entry",
        any("/@id/x".startswith(prefix) for prefix in IGNORED_BARE_PREFIXES),
        repr(IGNORED_BARE_PREFIXES),
    )

    # A REAL PACKAGE NAME must not be exempted by a virtual-module prefix.
    # Measured: \`"@vite"\` in the ignore tuple exempted the published \`@vitejs/*\`
    # packages, so a devDependency-only package could be imported by shipped code.
    #
    # MUT:island-ignored-prefix — re-adding a package prefix (\`"@vite"\`) to
    # IGNORED_BARE_PREFIXES makes a reachable \`@vitejs/plugin-vue\` import pass.
    control(
        "no ignored prefix exempts a real package name",
        not any("@vitejs/plugin-vue".startswith(prefix) for prefix in IGNORED_BARE_PREFIXES),
        "an ignored prefix shadows the published package @vitejs/plugin-vue: "
        + repr(IGNORED_BARE_PREFIXES),
    )
    # COMPUTED import() MUST SURFACE. A graph with an unreadable edge is incomplete,
    # and silently treating it as complete is the round-7 failure shape.
    #
    # MUT:island-computed-import-dropped — discarding the returned complaints makes
    # this control pass and lets a whole subtree escape the walk.
    computed_sources = {
        "src/index.ts": 'const p = "./zzz"; void import(p);\n',
    }
    _computed_reached, computed_problems = _resolve_graph(
        specifiers_of(computed_sources) or {}, set(computed_sources), ["src/index.ts"]
    )
    control(
        "a computed import() is reported rather than silently skipped",
        len(computed_problems) == 1 and "computed" in computed_problems[0],
        repr(computed_problems),
    )
    # AND THE PRODUCTION CALLER must pass them on. The control above proves the
    # WALKER detects a computed import; it does not prove `check()` fails on it —
    # measured: switching the caller back to `graph_problems = []` left this
    # self-test green while a planted computed import still passed `--check`.
    #
    # The real graph has no computed specifiers today, so an end-to-end assertion
    # cannot distinguish a caller that forwards from one that drops. This is a
    # SOURCE-SHAPE assertion for that reason, and it is the seam itself that is
    # being pinned: the caller must unpack the second element and put it in the
    # failure list.
    #
    # MUT:island-computed-import-dropped-caller — replacing the unpack with
    # `sources, _ = source_closure(...)`, or dropping `graph_problems` from
    # `failures`, reds this control.
    # THIS CONTROL DRIVES `check()` ITSELF, and that placement is the whole point.
    # Two earlier versions pinned a layer BELOW it and were both defeated by moving
    # the suppression one level up:
    #
    #   * asserting the SHAPE of check()'s source text — defeated by appending
    #     `graph_problems = []` after the unpack;
    #   * calling `combine_failures` with a literal — defeated the same way, since
    #     `check()` never routed through it.
    #
    # Then `judge()` (now `assess()`) was pinned, and a filter inserted in
    # `check()` ONE LINE AFTER IT still made a planted computed import pass both
    # gates. So the control now calls `check()` with an injected synthetic pack set
    # and asserts its printed verdict AND its exit code. There is no layer left
    # between this call and the decision.
    #
    # MUT:island-computed-import-dropped-caller — dropping the complaints inside
    # `assess()` reds this control; so does ANY filter added in `check()` between
    # `assess()` and the return (measured with
    # `failures = [f for f in failures if "module graph is incomplete" not in f]`).
    # The renderer is a required file in check()'s own gate, so the probe carries
    # one: without it the run stops on "the renderer is not in the tarball" and
    # never reaches the graph assertion this control is about.
    probe_manifest = {"name": "@celestia-island/hikari", "exports": {".": "./src/index.ts"}}

    def probe(entry_body: str) -> tuple[int, str]:
        """Run the REAL `check()` over a synthetic pack set carrying one defect."""
        files = [
            "src/index.ts",
            "src/entry.ts",
            "src/components/HkMarkdownRenderer.tsx",
        ]
        texts = {
            "src/index.ts": 'export * from "./entry";' + chr(10),
            "src/entry.ts": entry_body + chr(10),
            "src/components/HkMarkdownRenderer.tsx": "export const Renderer = 1;" + chr(10),
        }
        with contextlib.redirect_stdout(io.StringIO()) as out:
            code = check(files=files, manifest=probe_manifest, texts=texts)
        return code, out.getvalue()

    # ALL THREE FAILURE CLASSES, not just the graph one. An earlier control drove
    # only "module graph is incomplete", so a filter that dropped IMPORT failures
    # after `assess()` left every control green while `--check` printed OK for a
    # shipped component importing an undeclared package — the round-2 failure.
    #
    # MUT:island-filter-graph / -bare / -relative — a filter dropping any ONE of
    # these three classes reds the matching control.
    graph_code, graph_out = probe('const p = "./nowhere"; void import(p);')
    control(
        "check() fails on a module-graph hole, with the reason",
        graph_code != 0 and "module graph is incomplete" in graph_out,
        "exit=%r output=%r" % (graph_code, graph_out[:200]),
    )

    # THE TWO GUARDS OUTSIDE assess(). Both were load-bearing and neither was
    # witnessed: `if False:` on either left all 31 controls green, and `if False:`
    # on both produced "OK (2 packed files; all 0 shipped source files …)" exit 0.
    #
    # MUT:island-empty-source-guard / MUT:island-missing-renderer-guard — turning
    # either into `if False:` reds its control.
    # No door resolves: the manifest advertises `./src/index.ts`, but neither the
    # pack set nor the supplied text contains it, so nothing is reachable. The
    # renderer IS present, so this isolates the `not sources` branch rather than
    # tripping the next guard.
    with contextlib.redirect_stdout(io.StringIO()) as empty_out:
        empty_code = check(
            files=["src/unrelated.ts", "src/components/HkMarkdownRenderer.tsx"],
            manifest=probe_manifest,
            texts={
                "src/unrelated.ts": "export const x = 1;" + chr(10),
                "src/components/HkMarkdownRenderer.tsx": "export const R = 1;" + chr(10),
            },
        )
    control(
        "a pack set where nothing is reachable is a failure, not an empty OK",
        empty_code == 1 and "no source is reachable" in empty_out.getvalue(),
        "exit=%r output=%r" % (empty_code, empty_out.getvalue()[:160]),
    )

    # The renderer must be IN the tarball. Without the guard, a pack set that
    # simply omits it prints OK for zero shipped sources.
    with contextlib.redirect_stdout(io.StringIO()) as no_renderer_out:
        no_renderer_code = check(
            files=["src/index.ts", "src/entry.ts"],
            manifest=probe_manifest,
            texts={
                "src/index.ts": "export const x = 1;" + chr(10),
                "src/entry.ts": "export const y = 1;" + chr(10),
            },
        )
    control(
        "a tarball without the renderer is a failure, not an empty OK",
        no_renderer_code == 1
        and "cannot ship" in no_renderer_out.getvalue(),
        "exit=%r output=%r"
        % (no_renderer_code, no_renderer_out.getvalue()[:160]),
    )

    bare_code, bare_out = probe('import "totally-undeclared-pkg";')
    control(
        "check() fails on an undeclared BARE import, with the reason",
        bare_code != 0 and "bare import" in bare_out,
        "exit=%r output=%r" % (bare_code, bare_out[:200]),
    )

    relative_code, relative_out = probe('import "./definitely-missing-module.js";')
    control(
        "check() fails on an unresolvable RELATIVE import, with the reason",
        relative_code != 0 and "relative import" in relative_out,
        "exit=%r output=%r" % (relative_code, relative_out[:200]),
    )

    # THE TWO PRODUCTION BRANCHES, both of which had no control.
    #
    # The injected call above pins the DECISION. It does not touch the path
    # `just ci` actually runs — `check()` with no arguments, which resolves the
    # real pack set — nor the degraded-toolchain branch. Measured by a reviewer:
    # `if files is None: return 0` left the self-test at 26 OK and the real
    # `--check` at rc=0 with NO output at all, and wrapping `assess` in
    # `except SystemExit: return 0` did the same while the docstring promised the
    # gate "never passes on a degraded parser".
    #
    # MUT:island-default-path — returning early when `files` is None reds this.
    # MUT:island-degraded-toolchain — swallowing SystemExit around `assess` reds
    # the next one.
    with contextlib.redirect_stdout(io.StringIO()) as live_out:
        live_code = check()
    live_text = live_out.getvalue()
    control(
        "the gate's OWN invocation (no injected inputs) resolves the real pack set",
        live_code == 0
        and "published-surface: OK (" in live_text
        and "packed files" in live_text
        and "shipped source files" in live_text,
        "exit=%r output=%r" % (live_code, live_text[:200]),
    )

    # The degraded-toolchain branch: with no node, the walk cannot run, and the
    # gate must FAIL rather than silently degrade. Stubbed, then restored.
    saved_node_binary = globals()["_node_binary"]
    try:
        globals()["_node_binary"] = lambda: None
        degraded_message = ""
        degraded_failed = False
        try:
            # The same synthetic pack set the class probes use, so the only
            # difference under test is the missing toolchain.
            with contextlib.redirect_stdout(io.StringIO()):
                code, _ = probe('const p = "./nowhere"; void import(p);')
            degraded_failed = code != 0
            degraded_message = "returned %r" % (code,)
        except SystemExit as exit_error:
            degraded_failed = True
            degraded_message = str(exit_error)
    finally:
        globals()["_node_binary"] = saved_node_binary
    control(
        "a missing TypeScript toolchain is a FAILURE, not a silent pass",
        degraded_failed and "degraded parser" in degraded_message,
        repr(degraded_message[:200]),
    )
    # .js DOORS ARE WALKED. Two published doors point at \`src/plugins/boot-*.js\`;
    # walking only .ts/.tsx dropped both seeds before the walk began.
    #
    # MUT:island-js-doors — narrowing the walked extensions to .ts/.tsx makes a
    # missing import inside a published .js door invisible.
    control(
        "a published .js door is walked like any other source",
        _is_source("src/plugins/boot-recovery.js")
        and _closure_from_sources(
            {
                "src/plugins/boot-recovery.js": 'import "./definitely-missing.js";\n',
                "src/index.ts": 'export * from "./plugins/boot-recovery";\n',
            },
            "src/index.ts",
        )
        == ["src/index.ts", "src/plugins/boot-recovery.js"],
        repr(_closure_from_sources({
            "src/plugins/boot-recovery.js": 'import "./definitely-missing.js";\n',
            "src/index.ts": 'export * from "./plugins/boot-recovery";\n',
        }, "src/index.ts")),
    )

    # TYPE-ONLY IMPORTS ARE ERASED, so they need no declared dependency.
    #
    # This is the distinction the AST carries and a regex could not: `src/plugins/*`
    # takes `vite` only through `import type`, so `vite` correctly stays in
    # devDependencies. Measured end to end: changing that line to
    # `import { defineConfig } from "vite"` reds --check, and `import { type Plugin }`
    # or `export type { Plugin }` pass.
    #
    # MUT:island-type-only-import — treating a type-only specifier as a runtime one
    # reports `vite` as undeclared and reds the real pack set.
    classified = specifiers_of(
        {
            "a.ts": 'import type { Plugin } from "vite";\n',
            "b.ts": 'import { type Plugin } from "vite";\n',
            "c.ts": 'export type { Plugin } from "vite";\n',
            "d.ts": 'import { defineConfig } from "vite";\n',
        }
    )
    control(
        "type-only specifiers are classified as erased, value specifiers as runtime",
        classified is not None
        and classified["a.ts"]["imports"][0]["typeOnly"] is True
        and classified["b.ts"]["imports"][0]["typeOnly"] is True
        and classified["c.ts"]["imports"][0]["typeOnly"] is True
        and classified["d.ts"]["imports"][0]["typeOnly"] is False,
        repr(classified),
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
    # MUT:island-lazy-load-bundle — WHAT ACTUALLY HAPPENS on this harness: restoring
    # a VALUE import in the island makes the bundler INLINE the engines into the
    # entry module (entry grows to ~745 KB / ~767 KB; almost all of that is the
    # renderer's own graph, not the engine). The "separate chunks"
    # ("loaded as separate chunks, not inline") is therefore the WITNESS and it
    # fires; the "no static import edge" control never fires here, because
    # `renderer_static_edges` stays `[]` in every variant — a single-entry
    # `vite build --lib` that reaches a module both statically and dynamically
    # inlines it rather than emitting a chunk edge.
    #
    # An earlier version of this comment claimed the opposite on both counts: that
    # the "no static import edge" control caught it, and that removing that control
    # left every gate green. Both were wrong. The control stays because it is the
    # right assertion for the property and would fire under a build that DOES emit
    # such an edge; it is documented as unreachable on THIS harness rather than
    # sold as the thing that catches value imports.
    #
    # Neither control changes the barrel-only bundle: that entry never reaches the
    # island at all (tree-shaken), so it is 0 engine bytes on every tree measured.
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
    # AND the chunks must not be STATICALLY imported — the right assertion for the
    # property, though NOT the one that fires on this harness. Measured: a VALUE
    # import in the island is INLINED into the entry (the "separate chunks"
    # control fires), and
    # `renderer_static_edges` remains `[]` in every variant, so this control is
    # unreachable here and its own MUT note says so. It is kept because the
    # assertion is correct and would fire under a build that DOES emit an edge.
    control(
        "the entry module has no static import edge to an engine chunk",
        bundle["ok"] and bundle["renderer_static_edges"] == [],
        bundle.get("detail_edges", ""),
    )

    # main() HAD NO CONTROL AT ALL. Two one-token changes survived:
    # \`return check()\` -> \`return 0\` (a planted undeclared import printed FAIL
    # and exited 0) and \`return selftest()\` -> \`return 0\` (zero output, exit 0).
    #
    # MUT:island-main-dispatch — `return check()` -> `return 0` reds the first.
    #
    # The SECOND is IN-SCRIPT UNOBSERVABLE and this note says so rather than
    # implying otherwise: with `return selftest()` -> `return 0` this self-test
    # never runs, so nothing here can report it. The justfile recipe's
    # success-line AND exit-status assertion is the load-bearing witness for
    # that one, not a redundancy.
    saved_check = globals()["check"]
    saved_selftest = globals()["selftest"]
    try:
        globals()["check"] = lambda *disabled_args, **disabled_kwargs: 1
        with contextlib.redirect_stdout(io.StringIO()):
            dispatched_check = main(["--check"])
        globals()["check"] = saved_check
        globals()["selftest"] = lambda: 1
        with contextlib.redirect_stdout(io.StringIO()):
            dispatched_selftest = main(["--selftest"])
    finally:
        globals()["check"] = saved_check
        globals()["selftest"] = saved_selftest
    control(
        "main() returns check()'s exit code",
        dispatched_check == 1,
        "main([--check]) returned %r while check() returned 1" % (dispatched_check,),
    )
    control(
        "main() dispatches --selftest and returns its code",
        dispatched_selftest == 1,
        "main([--selftest]) returned %r while selftest() returned 1"
        % (dispatched_selftest,),
    )

    # THE PROCESS BOUNDARY. \`sys.exit(main(...))\` is invisible from inside the
    # module, so this control runs the script as a CHILD PROCESS against a
    # throwaway package tree whose only source imports an undeclared package.
    # The gate must exit non-zero; with \`sys.exit\` removed it exits 0.
    #
    # MUT:island-process-exit — deleting \`sys.exit\` reds this control.
    with tempfile.TemporaryDirectory(prefix="island-proc-") as proc_tmp:
        proc_root = Path(proc_tmp)
        (proc_root / "scripts").mkdir()
        (proc_root / "packages" / "vue" / "src" / "components").mkdir(parents=True)
        package_dir = proc_root / "packages" / "vue"
        package_dir.joinpath("package.json").write_text(
            json.dumps({
                "name": "@celestia-island/hikari",
                # npm pack refuses a manifest without these two.
                "version": "0.0.0",
                "files": ["src/"],
                "exports": {".": "./src/index.ts"},
            }),
            encoding="utf-8",
        )
        package_dir.joinpath("src", "index.ts").write_text(
            'import "totally-undeclared-pkg";' + chr(10), encoding="utf-8"
        )
        package_dir.joinpath("src", "components", "HkMarkdownRenderer.tsx").write_text(
            "export const Renderer = 1;" + chr(10), encoding="utf-8"
        )
        # The child needs the COMPILER, not the package's deps: link the real
        # node_modules so the run reaches the resolution failure under test rather
        # than "the TypeScript toolchain is unavailable". `files` excludes it from
        # the fake tarball.
        os.symlink(PACKAGE_DIR / "node_modules", package_dir / "node_modules")
        child_script = proc_root / "scripts" / "gate.py"
        child_script.write_text(Path(__file__).read_text(encoding="utf-8"), encoding="utf-8")
        child = subprocess.run(
            [sys.executable, str(child_script), "--check"],
            capture_output=True,
            text=True,
            cwd=str(proc_root),
        )
        child_text = child.stdout + child.stderr
    control(
        "the PROCESS exits non-zero when the packed surface does not resolve",
        child.returncode != 0 and "totally-undeclared-pkg" in child_text,
        "process returncode=%r output=%r"
        % (child.returncode, child_text[-200:]),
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