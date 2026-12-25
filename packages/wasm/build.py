#!/usr/bin/env python3
"""Build the hikari wasm components and generate their JS bindings.

For each component under ``packages/wasm/``:

1. ``cargo build --target wasm32-wasip2 --release --locked -p hikari-wasm-<c>``
2. ``jco transpile`` → JS + ``.d.ts`` bindings
3. replace ``packages/vue/src/wasm/<c>/`` with the result (the Vue layer
   imports those files directly)

The output directory is **gitignored and not checked in**: this script is the
only way it comes to exist, so a fresh clone must run it once before
``pnpm test`` / ``pnpm lint`` in ``packages/vue`` (the suite imports the
bindings for real; without them vitest and ``vue-tsc`` fail on a missing
module). ``packages/vue/package.json`` wires that into ``pretest`` /
``prebuild`` / ``prelint``.

After each component's transpile succeeds this script also writes an input
digest stamp — ``packages/vue/src/wasm/<c>/inputs.sha256``, from
``source_digest.component_digest`` — next to the bindings. It is what lets
``ensure_bindings`` tell "present" from "current": bindings built from older
sources used to look exactly as healthy as fresh ones (ledger L14388), and
now they are detected as stale and rebuilt. The bindings directory is
gitignored and shipped, so the stamp riding along in the shipped package is
harmless.

Usage: <python> packages/wasm/build.py [component ...]

Environment:

* ``CARGO_TARGET_DIR`` is honoured (the workspace convention for task-local
  target directories; the artifact is read back from it, so a task lane that
  builds elsewhere still works). ``ensure_artifact_fresh`` below removes the
  previous artifact first, so a stale one can never be mistaken for this
  build's output.
* ``CARGO_HOME`` / ``RUSTUP_HOME`` decide the two ``--remap-path-prefix`` flags
  ``component_reproducibility`` derives for **this script's own**
  ``cargo build``, so the artifact does not depend on what the caller's shell
  exported. **An unset home is fine**: cargo and rustup fall back to
  ``~/.cargo`` / ``~/.rustup``, and the derived flag names that fallback --
  which is exactly what a stock CI runner provides. What ``main`` refuses is an
  environment that cannot produce pinned bytes: a global ``RUSTFLAGS`` (cargo
  discards the per-target variable when it is set), or a home that cannot be a
  remap operand (a quote/space, ``/``, a relative path). Without the remap
  rustc bakes this machine's absolute paths into the artifact, the bytes stop
  matching the ``sha256`` this repository's descriptors pin, and akivili rejects
  the plugin at scan, feed and pack. *Why* the flag is derived from an
  environment variable rather than written into ``.cargo/config.toml`` is
  documented in that module.
* Windows hosts (2026-12-24): the remap canonicalizes the two home PREFIXES,
  but path SEPARATORS ride through — cargo hands the compiler backslash
  paths, so the artifact carries ``/cargo\\registry\\src\\...`` where the
  Linux release lane emits ``/cargo/registry/src/...``, and the crate's own
  workspace-relative sources as ``packages\\wasm\\<c>\\src\\lib.rs``.
  ``canonicalize_artifact_separators`` rewrites exactly those two byte
  families to the forward-slash form, in place, BEFORE the descriptor digest
  is computed — byte-verified. With the strings portable the digest still
  differs cross-host (code layout and small constants), so an enforced pin
  refuses such a build by design; the LOCAL driver (``ensure_bindings.py``)
  therefore stands the pin down loudly for its dev-only rebuilds while the
  release lane keeps it (2026-12-25).
"""
import json
import os
import re
import pathlib
import shutil
import subprocess
import sys

import component_reproducibility
import source_digest

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
VUE_DST = ROOT / "packages" / "vue" / "src" / "wasm"

#: Name of the per-component input-digest stamp this script writes into the
#: bindings directory after a successful transpile; ``ensure_bindings`` reads
#: it back to decide "current" vs "stale".
STAMP = "inputs.sha256"

#: ``--base64-cutoff``: inline the core wasm into the JS instead of emitting a
#: sibling ``.core.wasm``. The Vue package ships these files verbatim and its
#: test environments resolve them as modules, not as fetchable assets —
#: without inlining, every consumer would need a ``.core.wasm`` fetch that
#: vitest/jsdom cannot satisfy (measured: the whole component suite failed with
#: ``The URL must be of scheme file``). 1 GiB inlines every core module this
#: suite emits (the largest is well under 10 MB). Do NOT "simplify" this to
#: ``1 << 40``: jco accepts the value and silently falls back to external
#: ``.core.wasm`` fetches for it. The boundary is unsigned 2^32 — measured:
#: 4294967295 inlines, 4294967296 emits three core files, both with rc=0 and no
#: warning. That silent fallback is exactly how the first regeneration broke
#: every component test.
BASE64_CUTOFF = "1073741824"

#: Components whose pinned digest is KNOWN CURRENT on this toolchain, so
#: `build.py` REFUSES a build whose artifact does not match. Every other
#: component only WARNS: its descriptor was pinned on an older toolchain
#: (before Cargo.lock was tracked) and its bytes have legitimately moved,
#: which is a re-pin for its own change, not a reason to break `build.py`.
#: Add a component here once its `sha256` has been re-stamped from a
#: `build.py` artifact on the pinned toolchain.
DIGEST_ENFORCED = frozenset({"formula"})


def crate_package(comp: str) -> str:
    return f"hikari-wasm-{comp}"


def target_dir() -> pathlib.Path:
    """A best-effort guess at the cargo target directory, for callers that have no cargo.

    **``build`` does not use this** — it asks ``cargo_target_dir()``, because a
    guess and cargo's answer can disagree (a ``config.toml`` ``target-dir``, a
    relative value resolved against a different directory) and every such
    disagreement aims the build's own staleness guard at a file cargo never
    wrote. This exists as ``artifact_path``'s default so the path rule is
    stated in one place for tests and readers.

    ``CARGO_TARGET_DIR`` is part of the workspace's normal workflow (a task
    picks ``/mnt/work/target-<task>`` so the shared checkout stays clean).
    cargo is spawned with ``cwd=ROOT`` here, so a relative value is joined to
    ROOT rather than to whatever directory this script was invoked from.
    """
    configured = os.environ.get("CARGO_TARGET_DIR")
    return (ROOT / configured) if configured else ROOT / "target"


def ensure_artifact_fresh(wasm: pathlib.Path) -> None:
    """A stale artifact must be impossible, not merely unlikely.

    cargo is incremental: a *previous* build of the same crate in this target
    directory leaves ``hikari_wasm_<c>.wasm`` on disk before this run starts,
    so "the file exists" proves nothing about the sources we are compiling.
    Measured: a target directory whose rlibs carried older sources finished
    ``cargo build`` in 0.14 s and the timestamp on the artifact stayed 22
    minutes behind the run — a regeneration that "succeeded" without
    rebuilding. Deleting the artifact immediately before the build makes the
    build the only thing that can produce it.
    """
    wasm.unlink(missing_ok=True)


def artifact_path(comp: str, target: pathlib.Path | None = None) -> pathlib.Path:
    """Where cargo leaves this component's ``.wasm`` under ``target``.

    ``target`` defaults to ``target_dir()``. ``build`` asks cargo where it is
    actually writing (``cargo metadata``) instead of trusting the prediction —
    a guess that disagrees with cargo is exactly how a stale artifact gets
    read: the defence would unlink and check the wrong file (review round 4).
    """
    return (target or target_dir()) / "wasm32-wasip2" / "release" / f"hikari_wasm_{comp.replace('-', '_')}.wasm"


def cargo_target_dir() -> pathlib.Path:
    """The target directory **cargo** uses for this workspace, asked of cargo.

    ``cargo metadata`` reports ``target_directory`` after applying
    ``CARGO_TARGET_DIR`` (relative values against the process cwd), any
    ``config.toml`` override, and the workspace default. Deriving it here in
    Python instead would be a second implementation of that rule — and every
    divergence between the two is a build that transpiles bytes from somewhere
    other than the compilation it just ran.
    """
    try:
        completed = subprocess.run(
            ["cargo", "metadata", "--no-deps", "--format-version", "1", "--manifest-path", str(ROOT / "Cargo.toml")],
            cwd=ROOT, check=True, capture_output=True, text=True,
            # Cargo emits UTF-8 JSON; the default pipe codec on Windows is
            # the ANSI code page, and a checkout under a non-ASCII path (this
            # repo ships one) decodes the escaped separators into invalid
            # JSON escapes -- "Invalid \escape" straight out of json.loads
            # (2026-12-24). MUT:utf8-metadata -- dropping "encoding" reds its
            # test.
            encoding="utf-8",
        )
    except FileNotFoundError:
        raise SystemExit(
            "error: cargo is not on PATH — install Rust (rustup), then run "
            "`rustup target add wasm32-wasip2`"
        ) from None
    except subprocess.CalledProcessError as failure:
        sys.stderr.write(failure.stderr or "")
        raise SystemExit(
            f"error: `cargo metadata` failed (exit {failure.returncode}) — "
            f"see the output above"
        ) from None
    return pathlib.Path(json.loads(completed.stdout)["target_directory"])




#: One SEGMENT of a leaked path, as a bytes regex body: the letters, digits,
#: dots, dashes and underscores a crate/registry path is built from. The
#: artifact's path strings sit ADJACENT to each other in the data section
#: (no separator between two strings), so a rewrite cannot consume "until
#: whitespace" — it consumes runs of exactly these characters and stops at
#: anything else (the "/" that starts the next string, a NUL, a non-ASCII
#: byte). A crate path outside this class (a non-ASCII crate name) is left
#: un-normalized and fails the descriptor digest — fail-closed, the right
#: direction. The backslash below is chr(92), spelled so this lane's source
#: carries no escape sequence to mis-count: the whole point of the gate
#: behind it is that backslashes in build bytes are machine-shaped, and a
#: literal one here is exactly the kind of character that edits miss.
#: A path segment of the bytes a Rust release build emits: letters, digits,
#: underscores, dots, and the characters registry paths really carry. ASCII
#: ONLY, and that is the point: the match is the gate. Anything outside the
#: class (a non-ASCII crate name, a '+build' metadata suffix) stops the run
#: short, the leftover backslash is still a `/cargo`/`/rustup`/`packages`
#: prefix followed by one, and the convergence check below REFUSES the
#: artifact instead of shipping half-normalized bytes — fail-closed.
#:
#: The prefix set is the three spellings the release bytes are built from:
#: the two remap targets (`component_reproducibility`'s constants) and the
#: workspace-relative `packages`, because cargo hands rustc workspace members
#: relative to the workspace root and the Linux lane emits `packages/...`.
_SEGMENT = rb"[A-Za-z0-9_.\-]+"
_WINDOWS_PATH = re.compile(
    rb"(/cargo|/rustup|packages)((?:" + b"\\\\" + _SEGMENT + rb")+)"
)


def canonicalize_artifact_separators(wasm: pathlib.Path) -> int:
    r"""Rewrite the Windows separators the remap cannot reach, in place.

    ``--remap-path-prefix`` substitutes the PREFIX it is given; the rest of
    the path keeps the separators cargo handed the compiler. Byte-verified on
    a Windows build (2026-12-24): pest's panic locations were
    ``/cargo\registry\src\index.crates.io-…\pest-2.9.7\src\pairs.rs`` and
    the crate's own location was
    ``packages\wasm\formula\src\lib.rs`` — where the Linux release
    lane emits those same two strings with forward slashes — so the
    artifact's sha256 differed from the descriptor's pin although every
    remap flag was right. (The prebuilt ``std`` paths —
    ``/rustc/<commit>/…`` and ``/cargo/registry/25cdd57fae9f0462/…`` — come
    from rust-lang's release builders inside the toolchain and are already
    host-independent; nothing here touches them.)

    The rewrite matches a whole leaked path — canonical prefix plus its
    backslash segment run — and turns every backslash inside it into a
    slash (1:1 per byte, so the wasm structure is untouched). The segment
    class is deliberately strict; a run that stops at a character outside it
    leaves a prefix followed by a backslash in the bytes, which the
    convergence check catches and refuses — the documentation's
    'fail-closed' is enforced, not hoped for. A component's own constants
    (a grammar, a regex) carry no canonical prefix and are never touched.
    Linux builds are a no-op: their bytes already carry forward slashes.
    Returns the number of paths rewritten; the build log prints it."""
    data = wasm.read_bytes()
    total = 0
    for _ in range(8):  # one pass converges; the bound is paranoia
        data, count = _WINDOWS_PATH.subn(
            lambda m: m.group(1) + m.group(2).replace(b"\\", b"/"),
            data,
        )
        if not count:
            break
        total += count
    # Fail-closed: after the passes, no backslash may survive INSIDE a path
    # that already carries a canonical prefix — not only right after it. A
    # segment whose character is outside _SEGMENT stops the rewrite midway
    # (leaving e.g. `packages/wasm/café\\src\\lib.rs`: prefix rewritten, tail
    # not; or `packages/wasm/foo-1.0.0+build\\src`). Each canonical-prefixed
    # byte run ends at a NUL (the data section's string terminator); a
    # leftover backslash anywhere before that terminator is refused.
    for m in re.finditer(rb"/cargo|/rustup|packages", data):
        start = m.start()
        end = data.find(b"\x00", start)
        if end < 0:
            end = len(data)
        run = data[start:end]
        if b"\\" in run:
            raise SystemExit(
                f"error: separator normalization on {wasm} left a backslash "
                f"inside a canonical-prefixed path at byte {start} ("
                f"{run[:80]!r}) — a segment carries a character the rewrite "
                "grammar does not cover; the artifact would be half-"
                "normalized, so it is refused"
            )
    if total:
        wasm.write_bytes(data)
    return total

def _jco_command() -> list[str]:
    """Resolve `jco` into an argv the platform can actually execute.

    On POSIX `jco` is a shebang script and runs directly. On Windows npm
    installs a batch shim (`jco.CMD`), and CreateProcess cannot exec a
    batch file — subprocess raised FileNotFoundError even though
    `shutil.which("jco")` resolved it, so the build reported "jco is not
    on PATH" while jco was installed (2026-12-24, a Windows box). Route
    the batch shim through `cmd /c`; a space in the shim's path would
    break cmd's own argv split, and that refusal keeps the shape honest
    (the same refusal the remap homes make). Any other resolution (a
    shebang script, a real .exe) runs directly.
    """
    resolved = shutil.which("jco")
    if resolved is None:
        raise SystemExit(
            "error: jco is not on PATH, so the component could not be "
            "transpiled. Install it: npm install -g @bytecodealliance/jco"
        )
    if pathlib.Path(resolved).suffix.lower() in (".cmd", ".bat"):
        if " " in resolved:
            raise SystemExit(
                "error: the jco shim at " + str(resolved) + " contains a space, "
                "which cmd's argv split cannot carry — install jco under a "
                "space-free npm prefix"
            )
        return ["cmd", "/c", resolved]
    return [resolved]

def signature(path: pathlib.Path) -> tuple[int, int] | None:
    """``(st_mtime_ns, st_size)`` of an artifact, or ``None`` when it is absent.

    ``build`` uses it for presence only; the tuple keeps a change observable to
    a caller that has the previous value. A function rather than an inline stat
    so the lane can be driven in a test without a compiler; see
    ``packages/wasm/build_test.py``.
    """
    if not path.is_file():
        return None
    stat = path.stat()
    return (stat.st_mtime_ns, stat.st_size)


def build(comp: str) -> pathlib.Path:
    """Compile one component and return its ``.wasm``.

    The returned file is the one cargo wrote **during this call**, and there
    are exactly two reasons that is true:

    * the location is ``cargo_target_dir()``'s answer, not a prediction — a
      guess that disagrees with cargo makes the guard below aim at a file
      cargo never wrote (review round 4);
    * ``ensure_artifact_fresh`` deletes the previous file first, so its
      reappearance can only come from this build, and the presence check after
      the spawn rejects a run that left nothing behind.

    What this does **not** have is a byte or mtime comparison against the
    earlier build: cargo may finish without rewriting an artifact (a build
    script re-run is not something this script can observe), so such a check
    would both miss that case and reject legitimate rebuilds. The unlink is the
    defence; ``build_test.py`` pins it.

    Without all of that, "the file exists after a successful build" is true of
    any stale artifact left in the target directory — measured in review round
    3: a foreign but valid ``.wasm`` planted under the expected name was
    transpiled verbatim into the shipped bindings while the build reported
    success.
    """
    crate_dir = HERE / comp
    if not (crate_dir / "Cargo.toml").exists():
        raise SystemExit(f"error: no Cargo.toml for component {comp!r} at {crate_dir}")
    wasm = artifact_path(comp, cargo_target_dir())
    ensure_artifact_fresh(wasm)
    print(f"── building {comp}...", flush=True)
    # A global RUSTFLAGS makes cargo DISCARD the per-target variable, so the
    # injected value below would be inert and the artifact would carry host
    # paths while this script reported success. Checked here (not only in
    # `main`) because `build` is called directly by tests and by any future
    # caller -- and it is a check about the subprocess env, which is what
    # `build` builds.
    blocking = [
        problem
        for problem in component_reproducibility.problems(require_flags=False)
        if problem.variable == component_reproducibility.GLOBAL_RUSTFLAGS_VAR
    ]
    if blocking:
        raise SystemExit(f"error: {blocking[0].detail}")
    environment = {
        **os.environ,
        component_reproducibility.RUSTFLAGS_VAR: component_reproducibility.rustflags(),
    }
    try:
        completed = subprocess.run(
            ["cargo", "build", "--target", "wasm32-wasip2", "--release", "--locked",
             "-p", crate_package(comp)],
            cwd=ROOT, check=True, env=environment,
            stderr=subprocess.PIPE, text=True,
            # rustc diagnostics are UTF-8 (and quote non-ASCII paths); the
            # ANSI code page default would mojibake or raise mid-build.
            encoding="utf-8", errors="replace",
        )
    except FileNotFoundError:
        raise SystemExit(
            "error: cargo is not on PATH — install Rust (rustup), then run "
            "`rustup target add wasm32-wasip2`"
        ) from None
    except subprocess.CalledProcessError as failure:
        # Only the lock refusal gets the lock hint. Measured in the sandbox
        # lane: with --locked cargo itself names the lock and the fix on stderr;
        # every other failure (a type error, a missing target) must keep
        # reading as what it is, or the hint invites a `cargo update` into an
        # unrelated change. MUT:lock-hint-conditional
        # The captured stream is echoed for EVERY failure first (with PIPE set,
        # nothing else prints it; review round 10 measured a type error leaving
        # the fallback pointing at "the compiler output above" with nothing
        # above). Only the extra sentences are conditional. MUT:stderr-echoed
        stderr = failure.stderr or ""
        sys.stderr.write(stderr)
        if "Cargo.lock" in stderr and "--locked" in stderr:
            raise SystemExit(
                f"error: cargo build refused to change the tracked Cargo.lock for {comp}. "
                f"This build passes `--locked`: the lock is the baseline the component "
                f"digests are computed against. First check ~/.cargo/config.toml: if it "
                f"carries a `[patch.crates-io]` redirect for local tairitsu work, drop it "
                f"for this build and `git checkout -- Cargo.lock` -- a lock regenerated "
                f"under a patch records the patched path source for everyone. Otherwise, if "
                f"you added a dependency, regenerate the lock and commit it with the change."
            ) from None
        raise SystemExit(
            f"error: cargo build failed for {comp} (exit {failure.returncode}) — "
            f"see the compiler output above"
        ) from None
    # A successful build's warnings were captured too; print them or they are
    # lost (the base inherited stderr and showed them). MUT:stderr-echoed
    warnings = getattr(completed, "stderr", None)
    if warnings:
        sys.stderr.write(warnings)
    if signature(wasm) is None:
        raise SystemExit(
            f"error: cargo reported success but {wasm} does not exist — "
            f"`cargo metadata` reports target_directory "
            f"{wasm.parent.parent.parent}; check the workspace config"
        )
    # The remap canonicalizes the home prefixes; the SEPARATORS cargo handed
    # the compiler ride through (backslashes on Windows, slashes on Linux) —
    # normalize them before the descriptor digest is computed, or a Windows
    # build can never reproduce the pinned sha256 (2026-12-24).
    # MUT:separator-canonicalized -- dropping this call leaves the native
    # separators in the bytes and reds the separator test (and every Windows
    # build, at the descriptor gate).
    normalized = canonicalize_artifact_separators(wasm)
    if normalized:
        print(
            f"── normalized {normalized} windows path(s) in {comp}.wasm "
            f"(separators the remap cannot reach)",
            flush=True,
        )
    return wasm


def write_stamp(comp: str) -> None:
    """Record the input digest next to the bindings just written for ``comp``.

    Called only after the transpile succeeded, so a stamp can never describe
    bindings that are not there. It pairs the digest of the sources THIS build
    used with the bytes they produced — that pairing is the whole contract
    ``ensure_bindings`` checks against when it decides current vs stale.
    """
    (VUE_DST / comp).mkdir(parents=True, exist_ok=True)
    (VUE_DST / comp / STAMP).write_text(
        source_digest.component_digest(comp) + "\n", encoding="utf-8"
    )


def _force_utf8_stdio() -> None:
    """Decode/encode stdio as UTF-8 whatever the active code page is.

    A Windows checkout can sit under a non-ASCII path (this repo itself
    does) and a piped stdout defaults to the ANSI code page: printing such a
    path mojibakes it at best and raises UnicodeEncodeError at worst, and
    every message here prints paths. A real Windows console already decodes
    as UTF-8 and is untouched; pipes get UTF-8 with a lossy fallback.
    Kept in sync with ensure_bindings.py, which spawns this script instead
    of importing it.
    """
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError, OSError):
            pass


def main() -> int:
    # MUT:stdio-utf8 -- without this, a Windows pipe run under a non-ASCII
    # checkout path mojibakes (or crashes on) every message that prints one.
    _force_utf8_stdio()
    comps = sys.argv[1:] or [d.name for d in HERE.iterdir() if (d / "Cargo.toml").exists()]
    # Refuse before compiling anything: an unnormalized environment does not
    # fail this script (cargo succeeds, jco succeeds, the Vue tests pass) -- it
    # fails LATER, as a registry rejection of a digest nobody thinks they
    # changed. Checking here is the only point where the fix is still one line.
    # Homes only -- `build` rewrites the flags from them below, so judging the
    # caller's `CARGO_TARGET_WASM32_WASIP2_RUSTFLAGS` here would refuse a shell
    # whose stale value this script cannot be harmed by, and would demand an
    # export that the very next line overrides.
    if component_reproducibility.main(require_flags=False) != 0:
        return 1
    # FROM THIS POINT THE ARTIFACT BYTES ARE PINNED *TO THESE TWO DIRECTORIES*.
    # Not to the caller's shell -- `build` rewrites the variable from the homes
    # above -- so a stale export left in a shell from an older CARGO_HOME cannot
    # silently produce bytes nobody's descriptor pins. The scope is deliberate:
    # the rest of reproducibility (same toolchain, same profile) is cargo's
    # usual guarantee and is NOT checked here -- see `component_reproducibility`'s
    # "what it does NOT claim". The one input this lane holds fixed is the lock:
    # `Cargo.lock` is tracked, and `build` passes `--locked` so a stale lock is
    # refused instead of rewritten.
    for comp in sorted(comps):
        wasm = build(comp)
        # The artifact just built is the one the descriptor must pin, and
        # this is the only point where a stale `sha256` is a one-line fix:
        # checked BEFORE any binding is written, so a refused build leaves
        # no half-finished `inputs.sha256` behind that `ensure_bindings`
        # would later read as current.
        #
        # Only the components whose digests are KNOWN to be current refuse
        # the build. The four older descriptors were pinned on a floating
        # `stable` toolchain before Cargo.lock was tracked; their bytes have
        # since moved, and re-pinning them is its own change. They WARN, so
        # the drift is visible without breaking `build.py` for everyone.
        if os.environ.get("HIKARI_SKIP_DIGEST_CHECK"):
            # An explicit, loud waiver (the build_test fixtures set it: their
            # fake toolchain emits bytes no descriptor could pin). Never
            # silent -- a skipped check that nobody sees is the shape this
            # guard exists to remove.
            print(f"WARNING: digest check SKIPPED for {comp} (HIKARI_SKIP_DIGEST_CHECK)", flush=True)
        else:
            import component_descriptor as gate

            for world in gate.discover(ROOT):
                if world.component != comp:
                    continue
                verdict = gate.check_component(ROOT, world, wasm.parent)
                if verdict.findings:
                    # A digest mismatch has two causes that need OPPOSITE
                    # fixes, and the wrong advice silently destroys the pin.
                    # A different compiler release emits different bytes — its
                    # code generation differs, and it ships its own prebuilt
                    # std whose internal path strings differ — so building on
                    # a channel other than the pinned one cannot match while
                    # every flag is right — "re-stamp the sha256" would then
                    # enshrine a digest the release lane can never reproduce.
                    # Name the toolchain first when it is the cause.
                    # Only a DIGEST finding can have the toolchain as its
                    # cause: check_component also reports version, requires-
                    # contract, capability and resource findings, and blaming
                    # rustc for those would repeat the wrong-cause mistake
                    # this branch exists to remove.
                    # Match the MISMATCH wording, not the word "sha256": a
                    # descriptor whose declared digest is not hex reports
                    # "sha256 ... is not a 64-character lowercase hex digest"
                    # and that finding has nothing to do with the toolchain.
                    digest_finding = any(
                        "sha256 mismatch" in finding for finding in verdict.findings
                    )
                    mismatch = (
                        component_reproducibility.toolchain_mismatch(ROOT)
                        if digest_finding
                        else None
                    )

                    if mismatch is not None:
                        pinned, actual = mismatch
                        message = (
                            f"{comp} was built with rustc {actual}, but this tree pins "
                            f"{pinned} ({component_reproducibility.PIN_FILE}); a different "
                            f"compiler release emits different bytes, so the digest "
                            f"cannot match. Install the pin and rebuild — do NOT re-stamp "
                            f"the sha256 from this artifact (digest "
                            f"{gate._sha256(wasm)}). The descriptor currently pins "
                            f"{verdict.findings}."
                        )
                    else:
                        message = (
                            f"{comp}'s component.toml does not match the artifact just built: "
                            f"{verdict.findings} — fix the finding above and rebuild "
                            f"(the built artifact's digest is {gate._sha256(wasm)}); re-stamp "
                            f"only when the finding is a digest mismatch"
                        )
                    if comp in DIGEST_ENFORCED:
                        raise SystemExit(f"error: {message}")
                    print(f"WARNING: {message}", flush=True)
        out = VUE_DST / comp
        if out.exists():
            shutil.rmtree(out)
        out.mkdir(parents=True)
        try:
            subprocess.run(
                [*_jco_command(), "transpile", str(wasm), "-o", str(out),
                 "--base64-cutoff", BASE64_CUTOFF],
                check=True,
            )
        except FileNotFoundError:
            raise SystemExit(
                f"error: jco disappeared from PATH while building {comp}. "
                f"Install it: npm install -g @bytecodealliance/jco"
            ) from None
        except subprocess.CalledProcessError as failure:
            # The output directory was emptied before the run, so a failure
            # here (bad WIT, jco crash, disk full) leaves nothing usable behind.
            # Say that instead of dying with a traceback: "the tree looks built
            # but the component is gone" is the shape that wastes an afternoon,
            # and the message has to name the command that redoes it.
            raise SystemExit(
                f"error: jco transpile failed for {comp} (exit {failure.returncode}).\n"
                f"       {out} was cleared for the regeneration and holds no bindings now;\n"
                f"       fix the cause, then re-run: {sys.executable} packages/wasm/build.py {comp}"
            ) from None
        size = sum(f.stat().st_size for f in out.rglob("*") if f.is_file())
        write_stamp(comp)
        print(f"── {comp} → {out} ({size // 1024}KB)", flush=True)
    print("done")
    return 0


if __name__ == "__main__":
    sys.exit(main())
