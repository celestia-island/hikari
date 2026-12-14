#!/usr/bin/env python3
"""A content digest of everything that decides a component's bindings bytes.

``ensure_bindings`` used to ask only whether the jco output EXISTS: a fresh
clone (no bindings) was caught, but a checkout whose bindings were built from
*yesterday's* sources was waved through — and vitest / ``vue-tsc`` then ran
against stale behavior for hours before anyone connected the reds to the
bindings (ledger L14388: a stale mermaid binding turned 27 tests red on a
fresh worktree while ``git status`` showed nothing wrong, because the output
directory is gitignored). The fix is a stamp: ``build.py`` records this digest
next to the bindings it just wrote
(``packages/vue/src/wasm/<c>/inputs.sha256``) and ``ensure_bindings`` rebuilds
when the recorded digest no longer matches the current sources.

What is hashed, and the two deliberate exclusions:

* everything under ``packages/wasm/<c>/`` except ``target/`` (cargo's output
  directory — hashing it would make the digest depend on the very artifact the
  build is about to replace) and the component's ``component.toml`` (the
  descriptor pins the OUTPUT digest; feeding it into the input digest would
  make every pin refresh force a pointless rebuild of the bytes the pin
  describes);
* plus the build lane's own scripts. ``SCRIPTS`` is a fixed defensive list
  hashed wholesale: a change to any of the four forces a rebuild even if
  that script does not currently feed the bytes. Today ``build.py`` imports
  ``component_reproducibility`` and ``source_digest``; the other two,
  ``component_descriptor`` and ``inline_wasm``, have no importer in the
  current build lane and are included defensively, so a future import still
  cannot build from stale bytes.
* plus the workspace-level resolution inputs: the root ``Cargo.toml`` and the
  tracked ``Cargo.lock``. The lock decides which ``qrcode``/``pest``/
  ``wit-bindgen`` the component is built against, and ``build.py`` passes
  ``--locked`` against it, so a lock-only change moves the bytes while
  every file under ``packages/wasm/<c>/`` stays identical -- without these
  two in the digest the stamp would keep reporting "current" (MUT:lock-in-
  digest). The root is the lane's grandparent, not a walk: every component
  directory holds its own ``Cargo.toml``, so a nearest-ancestor search would
  stop there and never see the lock (MUT:root-not-walked). ``Cargo.lock`` is
  hashed only when it exists, so a checkout of a pre-lock commit still hashes;
  when the grandparent holds no root manifest at all (a relocated test tree),
  neither workspace input is hashed.

The walk is deterministic by construction: relative POSIX paths in sorted
order, each fed as a line before its file's bytes, so the same tree hashes to
the same string on any machine regardless of filesystem enumeration order. A
file's NAME is part of the hash — moving content between files changes the
digest even though the concatenated byte stream would be identical.
"""
from __future__ import annotations

import hashlib
import pathlib

HERE = pathlib.Path(__file__).resolve().parent

#: A fixed defensive list, hashed wholesale: a change to ANY of these
#: scripts forces a rebuild even if that script does not currently feed the
#: bytes. Listed by name rather than discovered from an import graph so the
#: set is stable and readable. Today the build lane import-feeds only
#: ``build.py``, ``component_reproducibility`` and ``source_digest``;
#: ``component_descriptor`` and ``inline_wasm`` have no importer in the
#: current build lane and are kept defensively, so re-enabling either
#: cannot build from stale bytes. A new build-lane module has to be added
#: here to take effect.
SCRIPTS = (
    "build.py",
    "component_descriptor.py",
    "component_reproducibility.py",
    "inline_wasm.py",
)

#: Directories that are never hashed: cargo writes artifacts here while the
#: build runs, so their content is an effect of a build, not an input to it.
EXCLUDED_DIRS = frozenset({"target"})
#: Files that are never hashed: the descriptor pins the output digest and must
#: not feed the input digest (see the module docstring).
EXCLUDED_FILES = frozenset({"component.toml"})
#: Workspace-level resolution inputs, hashed before the component walk (see the
#: module docstring). The lock is optional: it is tracked now, but a checkout
#: of an older commit has none and must still produce a digest.
WORKSPACE_MANIFEST = "Cargo.toml"
WORKSPACE_LOCK = "Cargo.lock"



def _workspace_root(script_dir: pathlib.Path) -> pathlib.Path | None:
    """The workspace root above ``script_dir`` -- two levels up, never by walking.

    ``script_dir`` is ``packages/wasm`` in the real checkout (and the relocated
    ``fake_wasm`` in tests), so the root is its grandparent. It must NOT be
    found by walking up from a component directory: every ``packages/wasm/<c>``
    holds its own ``Cargo.toml``, and a nearest-ancestor search stops there and
    never reaches the root (review round 10 measured exactly that). A relocated
    tree whose grandparent has no root manifest hashes without the workspace
    inputs, exactly as before they were inputs.
    """
    root = script_dir.parent.parent
    return root if (root / WORKSPACE_MANIFEST).is_file() else None


def _feed_workspace(h, script_dir: pathlib.Path) -> None:
    """Hash the root manifest, and the lock when the checkout has one."""
    root = _workspace_root(script_dir)
    if root is None:
        return
    for name in (WORKSPACE_MANIFEST, WORKSPACE_LOCK):
        path = root / name
        if name == WORKSPACE_LOCK and not path.is_file():
            return
        h.update(name.encode("utf-8"))
        h.update(b"\n")
        h.update(path.read_bytes())


def digest(component_dir: pathlib.Path, script_dir: pathlib.Path) -> str:
    """The sha256 of ``component_dir``'s sources plus the build-lane scripts.

    Both arguments are explicit (rather than defaulting to this module's
    ``HERE``) so a test can relocate the whole layout into a tmp dir without
    touching the real checkout; ``component_digest`` is the checkout-shaped
    wrapper. The workspace root is ``script_dir``'s grandparent, so a relocated
    layout without a root manifest there hashes as before.
    """
    h = hashlib.sha256()
    _feed_workspace(h, script_dir)
    for path in sorted(component_dir.rglob("*")):
        if not path.is_file():
            continue
        rel = path.relative_to(component_dir)
        if EXCLUDED_DIRS.intersection(rel.parts):
            continue
        if rel.as_posix() in EXCLUDED_FILES:
            continue
        h.update(rel.as_posix().encode("utf-8"))
        h.update(b"\n")
        h.update(path.read_bytes())
    for name in sorted(SCRIPTS):
        h.update(name.encode("utf-8"))
        h.update(b"\n")
        h.update((script_dir / name).read_bytes())
    return h.hexdigest()


def component_digest(comp: str) -> str:
    """``digest`` for one component at this checkout's real locations."""
    return digest(HERE / comp, HERE)
