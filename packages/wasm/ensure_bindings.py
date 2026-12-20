#!/usr/bin/env python3
"""Run a consumer of the generated wasm bindings, or refuse with the fix.

``packages/vue/src/wasm/{qr,mermaid,scene3d,highlight,formula}/`` is jco output: it is
gitignored and produced only by ``packages/wasm/build.py``. Everything in the
Vue layer that touches those components — the composables, their suites and
``vue-tsc`` — imports the bindings for real, so in a fresh clone the first
``pnpm test`` / ``pnpm lint`` fails with two shapes that name neither the cause
nor the fix:

* vitest dies with a *transform* error (``Failed to resolve import …``) even
  though the import is inside ``try`` / ``catch``, so a test that wisely guards
  the optional surface never gets to run;
* ``vue-tsc`` prints ``TS2307: Cannot find module`` plus a tail of ``TS7006``
  implicit-``any`` errors, which read like a type regression in shipped code.

This driver turns both into one line that says what to run. It is wired as the
``pretest`` / ``prebuild`` / ``prelint`` hook in ``packages/vue/package.json``,
so ``pnpm test`` in a fresh clone builds the bindings first (the workspace's
clone-and-one-command rebuild path) and only then runs the suite.

        python3 packages/wasm/ensure_bindings.py vitest run -- <args>
        python3 packages/wasm/ensure_bindings.py vue-tsc --noEmit

Direct commands, same effect:

        python3 packages/wasm/build.py            # every component
        python3 packages/wasm/build.py qr         # one component

Requires the Rust ``wasm32-wasip2`` target and ``jco`` on PATH.

**"Missing" is not the only failure.** Because the output is gitignored, a
checkout whose bindings were built from *older* sources looks identical to a
healthy one — and the suite then runs against stale behavior (ledger L14388:
a mermaid crate change left present-but-stale bindings that turned 27 tests
red before anyone suspected the bindings). So besides the entry module's
existence this driver compares ``build.py``'s stamp
(``inputs.sha256``, the digest of the sources the last build used — see
``source_digest``) against a fresh walk of the current sources, and rebuilds
a component when either the module is absent or the stamp is missing or
mismatched. Only the affected components are passed to ``build.py``.
"""
import pathlib
import shutil
import subprocess
import sys

import source_digest

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
BINDINGS = ROOT / "packages" / "vue" / "src" / "wasm"
COMPONENTS = ("qr", "mermaid", "scene3d", "highlight", "formula")
BUILD = HERE / "build.py"
STAMP = "inputs.sha256"


def missing() -> list[str]:
    """The components whose generated entry module is absent."""
    return [c for c in COMPONENTS if not (BINDINGS / c / f"hikari_wasm_{c}.js").is_file()]


def stamp_digest(comp: str) -> str | None:
    """The input digest the last build recorded, or ``None`` without a stamp.

    ``None`` is the "built by an older build.py, before stamps existed" shape:
    the bindings look fine but nothing vouches for them, so the caller must
    treat them as stale rather than healthy.
    """
    path = BINDINGS / comp / STAMP
    if not path.is_file():
        return None
    return path.read_text(encoding="utf-8").strip()


def stale() -> list[str]:
    """Components whose bindings exist but no longer match their sources.

    A component is stale when its stamp is absent or its recorded digest
    differs from ``source_digest``'s walk of the current sources. Components
    already in ``missing()`` are not re-reported here — their failure is
    existence, and one accurate word per failure mode beats a combined list.
    """
    absent = set(missing())
    return [
        c for c in COMPONENTS
        if c not in absent and stamp_digest(c) != source_digest.component_digest(c)
    ]


def explain(absent: list[str], outdated: list[str]) -> None:
    """The refusal: what is wrong per failure mode, and the one-line fix."""
    if absent:
        print(
            "error: the hikari wasm bindings are not built.\n"
            f"       missing: {BINDINGS}/{{{','.join(absent)}}}/\n"
            "       They are jco output and are not checked in — build them once:\n"
            "         python3 packages/wasm/build.py\n"
            "       (needs the Rust wasm32-wasip2 target and `jco` on PATH;\n"
            "        `pnpm test` / `pnpm lint` run this automatically via a pre* hook)",
            file=sys.stderr,
        )
    if outdated:
        print(
            "error: the hikari wasm bindings are stale.\n"
            f"       stale: {BINDINGS}/{{{','.join(outdated)}}}/{STAMP}\n"
            "       The sources changed after the last build, so these bindings\n"
            "       no longer match them — rebuild:\n"
            "         python3 packages/wasm/build.py",
            file=sys.stderr,
        )
    absent_tools = [name for name in ("cargo", "jco") if shutil.which(name) is None]
    if absent_tools:
        hint = {
            "cargo": "install Rust (rustup) and run `rustup target add wasm32-wasip2`",
            "jco": "run `npm install -g @bytecodealliance/jco`",
        }
        print(
            f"       note: {' and '.join(absent_tools)} "
            f"{'is' if len(absent_tools) == 1 else 'are'} not on PATH — "
            + "; ".join(hint[name] for name in absent_tools)
            + " before the build can run",
            file=sys.stderr,
        )


def needed() -> list[str]:
    """The components a rebuild must cover, in the fixed component order."""
    flagged = set(missing()) | set(stale())
    return [c for c in COMPONENTS if c in flagged]


def ensure_built() -> int:
    """Build the bindings if any component is missing or stale; ``0`` when current."""
    absent, outdated = missing(), stale()
    if not absent and not outdated:
        return 0
    reasons = []
    if absent:
        reasons.append(f"missing ({', '.join(absent)})")
    if outdated:
        reasons.append(
            f"stale ({', '.join(outdated)}) — sources changed since the last build"
        )
    print(f"── wasm bindings {' and '.join(reasons)} — rebuilding…", flush=True)
    try:
        result = subprocess.run([sys.executable, str(BUILD), *needed()], cwd=ROOT)
    except FileNotFoundError:
        # build.py itself shells out to cargo/jco; a missing one raises there.
        explain(absent, outdated)
        return 127
    if result.returncode != 0:
        # absent/outdated were taken before the build; a partial run moves
        # components between the two lists — a transpile that cleared its
        # bindings then failed is now missing, one rebuilt before the
        # failure is now fine — so explain the state the failed build left
        # behind. The FIX command still repairs every component either way.
        absent, outdated = missing(), stale()
        explain(absent, outdated)
        return result.returncode
    absent, outdated = missing(), stale()
    if absent or outdated:
        explain(absent, outdated)
        return 1
    return 0


def main(argv: list[str]) -> int:
    status = ensure_built()
    if status != 0:
        return status
    if not argv:
        return 0
    try:
        return subprocess.run(argv, cwd=ROOT).returncode
    except FileNotFoundError:
        print(f"error: {argv[0]!r} is not on PATH", file=sys.stderr)
        return 127


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
