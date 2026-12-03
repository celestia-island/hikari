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


def digest(component_dir: pathlib.Path, script_dir: pathlib.Path) -> str:
    """The sha256 of ``component_dir``'s sources plus the build-lane scripts.

    Both arguments are explicit (rather than defaulting to this module's
    ``HERE``) so a test can relocate the whole layout into a tmp dir without
    touching the real checkout; ``component_digest`` is the checkout-shaped
    wrapper.
    """
    h = hashlib.sha256()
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
