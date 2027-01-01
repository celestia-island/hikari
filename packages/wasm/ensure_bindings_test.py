#!/usr/bin/env python3
"""Tests for the bindings staleness gate (``packages/wasm/ensure_bindings.py``).

Before this gate the driver asked only whether the jco output exists, so
bindings built from older sources looked exactly as healthy as fresh ones and
vitest / ``vue-tsc`` ran against stale behavior (ledger L14388: a mermaid
crate change turned 27 tests red on a fresh worktree while ``git status``
showed nothing — the output directory is gitignored). The gate now compares
``build.py``'s stamp (``inputs.sha256``, the digest ``source_digest`` computes
over a component's sources plus the build-lane scripts) against the current
sources.

Seven behaviours are pinned here, one mutation anchor each:

* ``MUT:deterministic`` — the digest walk sorts paths and feeds each path as a
  line before its bytes: identical trees hash equally whatever order the
  filesystem enumerates, and a file's name is part of the hash.
* ``MUT:descriptor-excluded`` — ``component.toml`` and ``target/`` are outside
  the digest, so a descriptor pin refresh alone cannot flip a component to
  stale.
* ``MUT:scripts-drop`` — the build-lane scripts (``build.py`` and the shared
  modules) feed the digest: with the SCRIPTS loop removed, editing a build
  script would no longer flip already-built components to stale.
* ``MUT:stale-detected`` — ``stale()`` compares the recorded stamp against a
  fresh walk of the sources (an absent stamp counts as stale); removing the
  comparison leaves only the existence check.
* ``MUT:stamp-compared`` — ``ensure_built`` acts on ``stale()`` and rebuilds
  exactly the flagged components; a stale stamp must not look healthy.
* ``MUT:stale-after-fail`` — a failed build's refusal describes the state
  the build left behind (the lists are recomputed after the failure): a
  component whose transpile cleared its bindings is reported missing, not
  stale, and a component rebuilt before the failure is not reported bad.
* ``MUT:pattern-line-dropped`` — the suite pins the checked-in
  ``.gitignore`` pattern line that keeps the generated bindings out of the
  tree; a degraded glob must fail this test, never slip into ``git status``.

Everything runs against a fake checkout (fixture ``lane``) with
``subprocess.run`` replaced: no cargo or jco is spawned, the cases are about
what the driver does with filesystem state and exit codes.
"""
import importlib.util
import sys
from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("hikari_ensure_bindings", HERE / "ensure_bindings.py")
ensure = importlib.util.module_from_spec(_spec)
assert _spec.loader is not None
sys.modules[_spec.name] = ensure
_spec.loader.exec_module(ensure)


def make_component(wasm_root: Path, comp: str) -> None:
    """A minimal component tree shaped like ``packages/wasm/<c>/``."""
    crate = wasm_root / comp
    (crate / "src").mkdir(parents=True, exist_ok=True)
    (crate / "wit").mkdir(parents=True, exist_ok=True)
    (crate / "Cargo.toml").write_bytes(b"[package]\n")
    (crate / "component.toml").write_bytes(b"schema = 1\nsha256 = 'pinned'\n")
    (crate / "src" / "lib.rs").write_bytes(b"pub fn run() {}\n")
    (crate / "wit" / "world.wit").write_bytes(b"package celestia:hikari;\n")


@pytest.fixture()
def lane(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """A fake checkout: ``packages/wasm`` sources and the bindings output.

    The real ``source_digest`` runs, just relocated: ``HERE`` points at the
    fake ``packages/wasm`` and the build-lane scripts it hashes exist there,
    so digest values come from the same walk the driver uses in production.
    """
    wasm_root = tmp_path / "packages" / "wasm"
    wasm_root.mkdir(parents=True)
    for name in ensure.source_digest.SCRIPTS:
        (wasm_root / name).write_bytes(b"# build-lane script: " + name.encode())
    for comp in ensure.COMPONENTS:
        make_component(wasm_root, comp)
    monkeypatch.setattr(ensure.source_digest, "HERE", wasm_root)
    monkeypatch.setattr(ensure, "BINDINGS", tmp_path / "packages" / "vue" / "src" / "wasm")
    return tmp_path


def wasm(lane: Path) -> Path:
    return lane / "packages" / "wasm"


def bindings(lane: Path) -> Path:
    return ensure.BINDINGS


def fake_build(comps: list[str]) -> None:
    """Write what a real ``build.py`` run would leave behind for ``comps``."""
    for comp in comps:
        out = ensure.BINDINGS / comp
        out.mkdir(parents=True, exist_ok=True)
        (out / f"hikari_wasm_{comp.replace(chr(45), chr(95))}.js").write_bytes(b"// jco output")
        (out / ensure.STAMP).write_text(
            ensure.source_digest.component_digest(comp) + "\n", encoding="utf-8"
        )


def build_all(lane: Path) -> None:
    fake_build(list(ensure.COMPONENTS))


# ── source_digest: determinism and exclusions ────────────────────────────────


def test_identical_trees_hash_equal_regardless_of_enumeration(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # MUT:deterministic -- the walk must sort: with ``sorted()`` removed the
    # digest follows ``rglob``'s enumeration order, so the same tree hashed
    # under two different enumeration orders produces two different digests
    # and the stamp gate would flap for no reason. The patch makes the
    # enumeration order deliberately inconsistent between the two calls, so
    # this does not depend on the filesystem's real ordering at all.
    real_rglob = Path.rglob

    def order_swapped(target: Path, pattern: str) -> list[Path]:
        return sorted(real_rglob(target, pattern), reverse=True)

    first = ensure.source_digest.digest(wasm(lane) / "qr", wasm(lane))
    monkeypatch.setattr(Path, "rglob", order_swapped)
    second = ensure.source_digest.digest(wasm(lane) / "qr", wasm(lane))
    assert first == second


def test_a_file_name_is_part_of_the_hash(lane: Path) -> None:
    # MUT:deterministic -- the path line before each file's bytes is what
    # keeps two different trees from colliding: with the line dropped, the
    # same bytes under different names hash identically and a source rename
    # would silently keep yesterday's stamp "valid".
    a = lane / "tree-a"
    b = lane / "tree-b"
    (a / "src").mkdir(parents=True)
    (b / "src").mkdir(parents=True)
    (a / "src" / "lib.rs").write_bytes(b"same bytes")
    (b / "src" / "renamed.rs").write_bytes(b"same bytes")
    assert ensure.source_digest.digest(a, wasm(lane)) != ensure.source_digest.digest(
        b, wasm(lane)
    )


def test_a_content_change_changes_the_digest(lane: Path) -> None:
    # comment-gate-ok: control case proving the walk sees real file content;
    # the four mutations each target a different behaviour (their anchors live
    # on the specific tests below).
    crate = wasm(lane) / "qr"
    before = ensure.source_digest.digest(crate, wasm(lane))
    (crate / "src" / "lib.rs").write_bytes(b"pub fn run(new_shape: u32) {}\n")
    assert ensure.source_digest.digest(crate, wasm(lane)) != before


def test_a_build_script_change_changes_the_digest(lane: Path) -> None:
    # MUT:scripts-drop -- the SCRIPTS loop feeds build.py and the shared
    # build-lane modules into the digest. With the loop removed the digest
    # covers component sources only, this goes red, and editing a build
    # script would no longer flip already-built components to stale —
    # exactly the hole the loop exists to close.
    script = wasm(lane) / "build.py"
    before = ensure.source_digest.digest(wasm(lane) / "qr", wasm(lane))
    script.write_bytes(b"# build.py with a changed transpile step\n")
    changed = ensure.source_digest.digest(wasm(lane) / "qr", wasm(lane))
    assert changed != before, "mutating a build-lane script must change the digest"
    script.write_bytes(b"# build-lane script: build.py")  # the fixture's bytes
    assert ensure.source_digest.digest(wasm(lane) / "qr", wasm(lane)) == before, (
        "restoring the script must restore the digest"
    )


def test_the_descriptor_and_target_are_excluded(lane: Path) -> None:
    # MUT:descriptor-excluded -- component.toml pins the OUTPUT digest; if it
    # feeds the input digest, refreshing the pin (the #1696 shape) flips every
    # component to stale and forces a pointless rebuild of the very bytes the
    # pin describes. target/ is cargo's output side and must not count either.
    crate = wasm(lane) / "qr"
    before = ensure.source_digest.digest(crate, wasm(lane))
    (crate / "component.toml").write_bytes(b"schema = 1\nsha256 = 'refreshed'\n")
    artifact = crate / "target" / "wasm32-wasip2" / "release"
    artifact.mkdir(parents=True)
    (artifact / "hikari_wasm_qr.wasm").write_bytes(b"\0asm")
    assert ensure.source_digest.digest(crate, wasm(lane)) == before


# ── missing / stale detection ────────────────────────────────────────────────


def test_a_hyphenated_component_resolves_its_real_entry_module(lane: Path) -> None:
    # W388 regression pin: mirror-fold is the first lane member whose
    # component id carries a hyphen. The entry module on disk is named
    # after the CRATE (hikari_wasm_mirror_fold.js) while the component id
    # keeps the hyphen - a missing() that built the name straight from
    # the component id reported the freshly built component missing
    # forever.
    build_all(lane)
    out = ensure.BINDINGS
    assert ensure.missing() == [], "the hyphenated component is found via its crate name"
    assert not (out / "mirror-fold" / "hikari_wasm_mirror-fold.js").exists(), (
        "no file is ever written with the hyphenated crate spelling"
    )

def test_missing_returns_components_without_their_entry_module(lane: Path) -> None:
    # comment-gate-ok: the pre-existing existence check, unchanged by this
    # change; pinned so the staleness work cannot weaken it.
    assert ensure.missing() == list(ensure.COMPONENTS)
    build_all(lane)
    assert ensure.missing() == []


def test_stale_lists_the_component_without_rebuilding(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # MUT:stale-detected -- the detection itself: with the stamp comparison
    # removed, stale() degrades to [] and this goes red. Detection must not
    # spawn anything; rebuilding is ensure_built's job.
    build_all(lane)

    def no_spawn(*args, **kwargs):
        raise AssertionError("detection must not run the build")

    monkeypatch.setattr(ensure.subprocess, "run", no_spawn)
    (wasm(lane) / "mermaid" / "src" / "lib.rs").write_bytes(b"changed after #1616\n")
    assert ensure.missing() == []
    assert ensure.stale() == ["mermaid"]


def test_an_absent_stamp_is_stale(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # MUT:stale-detected -- bindings from a pre-stamp build.py carry no
    # inputs.sha256; absence must count as stale, not healthy, or every
    # checkout built before this gate looks current forever.

    def no_spawn(*args, **kwargs):
        raise AssertionError("detection must not run the build")

    monkeypatch.setattr(ensure.subprocess, "run", no_spawn)
    for comp in ensure.COMPONENTS:
        out = bindings(lane) / comp
        out.mkdir(parents=True)
        (out / f"hikari_wasm_{comp.replace(chr(45), chr(95))}.js").write_bytes(b"// jco output")
    assert ensure.stale() == list(ensure.COMPONENTS)


# ── the rebuild trigger ──────────────────────────────────────────────────────


def test_current_bindings_need_no_build(lane: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # comment-gate-ok: the no-op path. A gate that rebuilt on every invocation
    # would be a cargo build per test run; this pins that stamps silence it.
    build_all(lane)

    def no_spawn(*args, **kwargs):
        raise AssertionError("current bindings must not trigger a build")

    monkeypatch.setattr(ensure.subprocess, "run", no_spawn)
    assert ensure.ensure_built() == 0


def test_a_fresh_checkout_rebuilds_every_component(
    lane: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    # comment-gate-ok: the pre-existing rebuild-on-missing path, unchanged by
    # this change; pinned because the stale branch now shares it.
    seen: list[list[str]] = []

    def fake_run(cmd, **kwargs):
        seen.append(cmd[2:])
        fake_build(cmd[2:])
        return type("Done", (), {"returncode": 0})()

    monkeypatch.setattr(ensure.subprocess, "run", fake_run)
    assert ensure.ensure_built() == 0
    assert seen == [list(ensure.COMPONENTS)]
    assert "missing" in capsys.readouterr().out


def test_a_stale_stamp_triggers_a_rebuild_of_only_that_component(
    lane: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    # MUT:stamp-compared -- ensure_built must act on stale(): with the stale
    # branch removed the trigger is existence-only, this goes red, and the
    # L14388 shape (present-but-stale bindings running the whole suite) is
    # back. Only the flagged component is passed to build.py.
    build_all(lane)
    (wasm(lane) / "mermaid" / "src" / "lib.rs").write_bytes(b"changed after #1616\n")
    seen: list[list[str]] = []

    def fake_run(cmd, **kwargs):
        seen.append(cmd[2:])
        fake_build(cmd[2:])
        return type("Done", (), {"returncode": 0})()

    monkeypatch.setattr(ensure.subprocess, "run", fake_run)
    assert ensure.ensure_built() == 0
    assert seen == [["mermaid"]], seen
    out = capsys.readouterr().out
    assert "stale (mermaid)" in out and "sources changed" in out


# ── refusal wording ──────────────────────────────────────────────────────────


def test_a_failed_rebuild_refuses_with_the_stale_wording(
    lane: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    # comment-gate-ok: message accuracy for the stale refusal — the trigger it
    # reports is MUT:stamp-compared; here only the words and exit code are
    # pinned, so a stale-only failure never claims the bindings are "missing".
    build_all(lane)
    (wasm(lane) / "qr" / "src" / "lib.rs").write_bytes(b"changed\n")

    def failing_run(cmd, **kwargs):
        return type("Done", (), {"returncode": 3})()

    monkeypatch.setattr(ensure.subprocess, "run", failing_run)
    assert ensure.ensure_built() == 3
    err = capsys.readouterr().err
    assert "bindings are stale" in err, err
    assert ensure.STAMP in err, err
    # The rebuild hint names THIS interpreter (on Windows `python3` is the
    # Store stub, not an interpreter — 2026-12-24): MUT:fix-line-interpreter.
    assert f"{sys.executable} packages/wasm/build.py" in err, err
    assert "are not built" not in err, err


def test_the_refusal_names_missing_and_stale_separately(
    lane: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    # comment-gate-ok: message accuracy for a mixed failure; both failure
    # modes must appear with their own word, not one blended list.
    build_all(lane)
    (bindings(lane) / "qr" / "hikari_wasm_qr.js").unlink()  # qr: entry gone
    (wasm(lane) / "mermaid" / "src" / "lib.rs").write_bytes(b"changed\n")  # stale

    def failing_run(cmd, **kwargs):
        return type("Done", (), {"returncode": 1})()

    monkeypatch.setattr(ensure.subprocess, "run", failing_run)
    assert ensure.ensure_built() == 1
    err = capsys.readouterr().err
    assert "missing: " in err and "qr" in err, err
    assert "stale: " in err and "mermaid" in err, err


def test_a_failed_build_explains_the_state_it_left_behind(
    lane: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    # MUT:stale-after-fail -- after a failed rebuild the refusal must
    # describe what is missing/stale NOW, never the entry snapshot: qr's
    # rebuild lands in full, then mermaid's transpile clears mermaid's
    # bindings and dies, so mermaid is now missing — the pre-build lists
    # would keep calling it stale and would keep reporting qr as bad
    # although qr's fresh bindings and stamp are already in place.
    build_all(lane)
    (wasm(lane) / "qr" / "src" / "lib.rs").write_bytes(b"changed\n")
    (wasm(lane) / "mermaid" / "src" / "lib.rs").write_bytes(b"changed\n")

    def lands_qr_then_fails(cmd, **kwargs):
        fake_build(["qr"])  # qr's transpile completes ...
        for leftover in (bindings(lane) / "mermaid").iterdir():
            leftover.unlink()  # ... then mermaid's clears its output and fails
        return type("Done", (), {"returncode": 1})()

    monkeypatch.setattr(ensure.subprocess, "run", lands_qr_then_fails)
    assert ensure.ensure_built() == 1
    err = capsys.readouterr().err
    assert "missing: " in err and "mermaid" in err, err
    assert "stale: " not in err, err
    assert "qr" not in err, err


def test_the_gitignore_still_carries_the_bindings_pattern() -> None:
    # MUT:pattern-line-dropped -- .gitignore must keep the exact pattern
    # line `packages/vue/src/wasm/*/`: it is what refuses to track the ~74
    # files of generated jco output. If the glob degrades (e.g. the trailing
    # `*/` is dropped), every binding lands untracked in `git status` and
    # the not-checked-in contract silently dies — so this pins the real
    # repo file, not a copy, and the assertion must fail the moment the
    # checked-in line changes.
    pattern = "packages/vue/src/wasm/*/"
    root = HERE.parent.parent
    lines = (root / ".gitignore").read_text(encoding="utf-8").splitlines()
    assert pattern in lines, f".gitignore must keep the exact line {pattern!r}"


# ── the local rebuild stands the digest gate down, loudly ────────────────


def test_the_local_rebuild_skips_the_digest_gate(
    lane: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    """`ensure_built` runs `build.py` with the digest gate stood down.

    Local bindings are dev-only (the release lane invokes `build.py`
    directly and keeps enforcing the pin), and the same (compiler, target,
    sources) can produce different wasm bytes on a different host — so the
    enforced pin would refuse every honest local build on such a host.
    MUT:skip-digest-local -- dropping the env (or the warning) reds this.
    """
    seen: dict[str, object] = {}

    def fake_run(cmd, **kwargs):
        seen["cmd"] = cmd
        seen["env"] = kwargs.get("env")
        fake_build(cmd[2:])  # the rebuild lands, as the real one would
        return type("Done", (), {"returncode": 0})()

    monkeypatch.setattr(ensure.subprocess, "run", fake_run)
    (wasm(lane) / "qr" / "src" / "lib.rs").write_bytes(b"changed\n")  # stale
    assert ensure.ensure_built() == 0
    assert seen["env"] is not None and seen["env"].get("HIKARI_SKIP_DIGEST_CHECK") == "1"
    err = capsys.readouterr().err
    assert "SKIPPED for local rebuilds" in err, err
