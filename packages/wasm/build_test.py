#!/usr/bin/env python3
"""Tests for the build lane's stale-artifact defence (``packages/wasm/build.py``).

The bindings this script writes are shipped, and the ``.wasm`` they are
transpiled from is a cargo artifact — which cargo leaves behind between runs,
so its mere existence after a successful build says nothing about which
sources produced it.

Provenance (not an assertion here): review round 3 planted a *different but
valid* ``.wasm`` under the expected name and the build transpiled it verbatim
into ``packages/vue/src/wasm/qr/`` while reporting success. The anchors below
are what keeps that from coming back.
comment-gate-ok: provenance note about a review finding; the enforceable claims are the anchors on the tests themselves

Mutation anchors for the claims above (each id names the behaviour whose removal
the listed test covers): MUT:defence-follows-cargo MUT:artifact-present
MUT:no-inject-remap MUT:no-global-rustflags-check MUT:stamp-before-build MUT:lock-locked MUT:lock-hint MUT:lock-hint-conditional MUT:lock-in-digest MUT:root-not-walked MUT:stderr-echoed MUT:success-warnings

The stamp's write timing is pinned too: MUT:stamp-before-build -- the stamp
(``inputs.sha256``) records the digest of the sources a build used, so ``main``
may write it only AFTER that component's transpile succeeded; a stamp next to
an empty output directory must be impossible.

Two independent defences are pinned here:

* ``artifact_path`` — the name the crate's artifact takes. A rename here would
  make every build read ``None`` and fail; a rename in cargo's output would do
  the same, which is why the path is built in one place.
* ``build`` — the guard that the path it clears and checks is the one cargo
  reported (``MUT:defence-follows-cargo``), and that an artifact is there
  afterwards (``MUT:artifact-present``).

``build()`` is driven with ``subprocess.run`` and ``ensure_artifact_fresh``
replaced, so no compiler is needed: the cases are about what the script does
with the filesystem state, not about cargo.
"""
import json
import importlib.util
import sys
import types
from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("hikari_build", HERE / "build.py")
build_lane = importlib.util.module_from_spec(_spec)
assert _spec.loader is not None
sys.modules[_spec.name] = build_lane
_spec.loader.exec_module(build_lane)


@pytest.fixture()
def lane(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """A fake target directory, reported the way cargo reports it.

    ``build`` asks ``cargo metadata`` where it is writing instead of deriving
    the path itself (review round 4: a second implementation of that rule is a
    defence aimed at a directory cargo might not be using). The fixture stubs
    the answer, so the cases are about what the script does with the file, not
    about the environment variable.
    """
    monkeypatch.setattr(build_lane, "cargo_target_dir", lambda: tmp_path)
    # ``build`` derives the two ``--remap-path-prefix`` flags from these homes
    # and injects them into its own `cargo build`, so a case must state them
    # instead of inheriting whatever the shell exported -- otherwise every case
    # that drives ``build`` would pass or fail on the runner's environment
    # rather than on the lane's logic. An unset home is legitimate (cargo and
    # rustup fall back to ~/.cargo and ~/.rustup), but a case that asserts on
    # the injected value needs a known one.
    monkeypatch.setenv("CARGO_HOME", "/home/ci/.cargo")
    monkeypatch.setenv("RUSTUP_HOME", "/home/ci/.rustup")
    # A global RUSTFLAGS is refused outright (cargo discards the per-target
    # variable when it is set), so it must not leak in from the runner either.
    monkeypatch.delenv("RUSTFLAGS", raising=False)
    return tmp_path


def test_build_injects_the_remapped_rustflags(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The artifact bytes depend on these exact flags being in cargo's env."""
    # MUT:no-inject-remap -- `cargo build` without them writes bytes that carry
    # the runner's paths, which no descriptor pins.
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)
    seen: dict[str, str] = {}

    def fake_run(cmd, **kwargs):
        seen.update(kwargs.get("env") or {})

        class Done:
            returncode = 0

        artifact(lane, "qr").write_bytes(b"\0asm")
        return Done()

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)
    build_lane.build("qr")
    flags = seen.get("CARGO_TARGET_WASM32_WASIP2_RUSTFLAGS", "")
    assert "--remap-path-prefix=/home/ci/.cargo=/cargo" in flags, flags
    assert "--remap-path-prefix=/home/ci/.rustup=/rustup" in flags, flags


def test_build_passes_locked_so_the_tracked_lock_is_the_baseline(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """`cargo build` gets `--locked`, so it resolves from the tracked Cargo.lock.

    Without it cargo rewrites a stale lock and still succeeds, which is the
    per-machine resolution the descriptor pins were never verified against.
    """
    # MUT:lock-locked -- drop `--locked` from the argv and this goes red.
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)
    seen: list[str] = []

    def fake_run(cmd, **kwargs):
        seen.extend(cmd)

        class Done:
            returncode = 0

        artifact(lane, "qr").write_bytes(b"\0asm")
        return Done()

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)
    build_lane.build("qr")
    assert "--locked" in seen, seen
    assert seen[:2] == ["cargo", "build"] and "--target" in seen, seen


def test_build_refuses_a_global_rustflags(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A global RUSTFLAGS makes cargo DISCARD the injected per-target value.

    Measured: with both exported, `cargo build -v` shows the global value three
    times and the per-target remap zero times. Injecting the remap anyway would
    be the worst shape -- the script reports success while the bytes carry host
    paths nobody pinned.
    """
    # MUT:no-global-rustflags-check -- without this refusal `build` succeeds and
    # the caller gets an artifact whose digest matches no descriptor.
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)
    monkeypatch.setenv("RUSTFLAGS", "--cfg releasing")

    def fake_run(cmd, **kwargs):
        raise AssertionError("cargo must not be spawned with a global RUSTFLAGS set")

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)
    with pytest.raises(SystemExit) as failure:
        build_lane.build("qr")
    assert "RUSTFLAGS" in str(failure.value.code), failure.value.code


def test_build_forces_the_remap_over_a_stale_shell_value(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A leftover export from an older CARGO_HOME must not decide the bytes."""
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)
    monkeypatch.setenv(
        "CARGO_TARGET_WASM32_WASIP2_RUSTFLAGS", "--remap-path-prefix=/old=/cargo"
    )
    seen: dict[str, str] = {}

    def fake_run(cmd, **kwargs):
        seen.update(kwargs.get("env") or {})

        class Done:
            returncode = 0

        artifact(lane, "qr").write_bytes(b"\0asm")
        return Done()

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)
    build_lane.build("qr")
    flags = seen["CARGO_TARGET_WASM32_WASIP2_RUSTFLAGS"]
    assert "/old" not in flags, flags
    assert "--remap-path-prefix=/home/ci/.cargo=/cargo" in flags, flags


def artifact(lane: Path, comp: str = "qr") -> Path:
    path = build_lane.artifact_path(comp, lane)
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def test_the_artifact_path_is_the_crate_name(lane: Path) -> None:
    # ``cargo build -p hikari-wasm-scene3d`` writes ``hikari_wasm_scene3d.wasm``.
    # Getting this wrong turns every build into "no wasm", so it is pinned.
    assert build_lane.artifact_path("scene3d", lane) == (
        lane / "wasm32-wasip2" / "release" / "hikari_wasm_scene3d.wasm"
    )


def test_the_defence_follows_cargo_not_the_environment(
    lane: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # MUT:defence-follows-cargo -- if ``build`` derived the path from
    # CARGO_TARGET_DIR instead of asking cargo, the unlink and the presence
    # check would both aim at ``elsewhere`` while cargo wrote under ``lane``,
    # and a planted file under ``elsewhere`` would be transpiled as this
    # build's output (round-4 reproduction: scene3d's bytes shipped as qr's
    # bindings, build rc=0).
    elsewhere = tmp_path / "elsewhere"
    (elsewhere / "wasm32-wasip2" / "release").mkdir(parents=True)
    planted = elsewhere / "wasm32-wasip2" / "release" / "hikari_wasm_qr.wasm"
    planted.write_bytes(b"foreign")
    monkeypatch.setenv("CARGO_TARGET_DIR", str(elsewhere))

    def fake_run(*args, **kwargs):
        # cargo only writes under the directory it reported.
        artifact(lane, "qr").write_bytes(b"this build")
        return None

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)
    assert build_lane.build("qr") == build_lane.artifact_path("qr", lane)
    assert planted.read_bytes() == b"foreign", "the foreign file must not be the one read back"


def test_a_rebuilt_artifact_is_accepted(lane: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    path = artifact(lane)
    path.write_bytes(b"old")
    stale = build_lane.signature(path)

    def fake_run(*args, **kwargs):
        path.write_bytes(b"fresh")
        # Same size, different mtime: the comparison must not depend on size alone.
        assert build_lane.signature(path) != stale
        return None

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)
    assert build_lane.build("qr") == path


def test_the_artifact_must_be_present_after_the_build(lane: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # A build that claims success and leaves nothing behind is an error, not an
    # empty output directory for jco to fail on later (# MUT:artifact-present).
    path = artifact(lane)
    path.write_bytes(b"previous build")

    def run_then_delete(*args, **kwargs):
        assert not path.exists(), "the unlink must have run first"
        return None

    monkeypatch.setattr(build_lane.subprocess, "run", run_then_delete)
    with pytest.raises(SystemExit) as failure:
        build_lane.build("qr")
    assert "does not exist" in str(failure.value.code), failure.value.code


def test_the_signature_reports_absence_as_none(lane: Path) -> None:
    path = artifact(lane, "scene3d")
    assert build_lane.signature(path) is None
    path.write_bytes(b"x")
    assert build_lane.signature(path) == (path.stat().st_mtime_ns, 1)


def test_the_unlink_runs_before_the_build(lane: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # The first defence: whatever was there cannot be read back, because the
    # build is the only thing that can produce the file again.
    path = artifact(lane)
    path.write_bytes(b"previous build")
    seen: list[str] = []

    def fake_run(*args, **kwargs):
        seen.append("gone" if not path.exists() else "present")
        path.write_bytes(b"this build")
        return None

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)
    assert build_lane.build("qr") == path
    assert seen == ["gone"], seen


def test_a_missing_cargo_in_the_metadata_probe_names_the_install(
    monkeypatch: pytest.MonkeyPatch
) -> None:
    # ``cargo_target_dir`` runs the real ``cargo metadata``; only the spawn is
    # stubbed. (The ``lane`` fixture stubs ``cargo_target_dir`` itself, so the
    # probe has to be exercised without it.)
    def no_cargo(*args, **kwargs):
        raise FileNotFoundError(2, "No such file or directory", "cargo")

    monkeypatch.setattr(build_lane.subprocess, "run", no_cargo)
    with pytest.raises(SystemExit) as failure:
        build_lane.cargo_target_dir()
    assert "cargo is not on PATH" in str(failure.value.code), failure.value.code


def test_a_missing_cargo_names_the_install(lane: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # A traceback is not an error message: the first line a developer sees must
    # say what is wrong and what to do about it.
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)

    def no_cargo(*args, **kwargs):
        raise FileNotFoundError(2, "No such file or directory", "cargo")

    monkeypatch.setattr(build_lane.subprocess, "run", no_cargo)
    with pytest.raises(SystemExit) as failure:
        build_lane.build("qr")
    message = str(failure.value.code)
    assert "cargo is not on PATH" in message and "rustup" in message, message


def test_a_failing_cargo_says_so_without_a_traceback(
    lane: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    import subprocess

    def failing(*args, **kwargs):
        raise subprocess.CalledProcessError(101, ["cargo", "build"], stderr="error[E0308]: mismatched types")

    monkeypatch.setattr(build_lane.subprocess, "run", failing)
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)
    with pytest.raises(SystemExit) as failure:
        build_lane.build("qr")
    message = str(failure.value.code)
    assert "exit 101" in message, message
    # MUT:lock-hint-conditional -- the lock hint is appended only to the lock
    # refusal; a type error must keep reading as a build failure, or the hint
    # invites a `cargo update` into an unrelated change.
    assert "Cargo.lock" not in message and "--locked" not in message, message
    # MUT:stderr-echoed -- the stream is captured (PIPE), so the wrapper must
    # print it for every failure; otherwise the fallback points at "the compiler
    # output above" with nothing above.
    assert "mismatched types" in capsys.readouterr().err


def test_a_successful_build_still_shows_its_warnings(
    lane: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    """A green build's captured warnings are printed, not swallowed."""
    # MUT:success-warnings -- the base inherited stderr and showed them.
    import subprocess

    def ok(cmd, **kwargs):
        class Done:
            returncode = 0
            stderr = "warning: unused variable `x`"

        artifact(lane, "qr").write_bytes(b"\0asm")
        return Done()

    monkeypatch.setattr(build_lane.subprocess, "run", ok)
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)
    build_lane.build("qr")
    assert "unused variable" in capsys.readouterr().err


def test_a_lock_refusal_names_the_lock_and_the_two_causes(
    lane: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    """A `--locked` refusal names the lock, and what to do in both cases that produce it.

    Measured in the sandbox lane: with `--locked` cargo itself names the lock on
    stderr; the wrapper passes that text through and adds the two causes the
    contributor cannot see in cargo output (a new dependency, a local
    `[patch.crates-io]`), plus the one command that is always safe.
    """
    # MUT:lock-hint -- drop the lock branch and this goes red.
    import subprocess

    def refusing(*args, **kwargs):
        raise subprocess.CalledProcessError(
            101, ["cargo", "build"],
            stderr="error: cannot update the lock file /sandbox/src/Cargo.lock because --locked was passed to prevent this",
        )

    monkeypatch.setattr(build_lane.subprocess, "run", refusing)
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)
    with pytest.raises(SystemExit) as failure:
        build_lane.build("qr")
    message = str(failure.value.code)
    assert "Cargo.lock" in message and "--locked" in message, message
    assert "[patch.crates-io]" in message and "added a dependency" in message, message
    assert "git checkout -- Cargo.lock" in message, message
    assert "cannot update the lock file" in capsys.readouterr().err


def test_a_built_component_gets_an_inputs_stamp(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """``write_stamp`` pairs the bindings with the sources that produced them.

    The stamp's content is the digest of the CURRENT sources at write time, so
    any later source change invalidates it and ``ensure_bindings`` rebuilds
    (comment-gate-ok: the invalidation *decision* is enforced by
    MUT:stamp-compared / MUT:stale-detected in ensure_bindings_test.py; this
    test pins only that build.py records the current digest).
    """
    fake_wasm = tmp_path / "packages" / "wasm"
    (fake_wasm / "qr" / "src").mkdir(parents=True)
    (fake_wasm / "qr" / "src" / "lib.rs").write_bytes(b"pub fn encode() {}")
    for name in build_lane.source_digest.SCRIPTS:
        (fake_wasm / name).write_bytes(b"# build-lane script: " + name.encode())
    vue = tmp_path / "packages" / "vue" / "src" / "wasm"
    monkeypatch.setattr(build_lane, "VUE_DST", vue)
    monkeypatch.setattr(build_lane.source_digest, "HERE", fake_wasm)

    build_lane.write_stamp("qr")

    stamp = vue / "qr" / build_lane.STAMP
    assert stamp.is_file()
    current = build_lane.source_digest.component_digest("qr")
    assert stamp.read_text(encoding="utf-8").strip() == current
    # A source change after the build must not still match the recorded stamp.
    (fake_wasm / "qr" / "src" / "lib.rs").write_bytes(b"pub fn encode(v2: u32) {}")
    assert build_lane.source_digest.component_digest("qr") != current


def test_a_lock_only_change_moves_the_stamp_digest(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The tracked `Cargo.lock` and the root manifest feed the stamp digest.

    `build.py` builds `--locked`, so a lock-only change moves the component bytes
    while every file under `packages/wasm/<c>/` stays identical; if the stamp did
    not see the lock, `ensure_bindings` would keep reporting "current" (L14388).
    """
    # MUT:lock-in-digest -- remove `_feed_workspace` and this goes red.
    fake_wasm = tmp_path / "packages" / "wasm"
    (fake_wasm / "qr" / "src").mkdir(parents=True)
    (fake_wasm / "qr" / "src" / "lib.rs").write_bytes(b"pub fn encode() {}")
    # Production-shaped: every real component dir holds its own Cargo.toml, so a
    # root discovered by walking up from the component dir would stop here and
    # never reach the lock (review round 10). MUT:root-not-walked
    (fake_wasm / "qr" / "Cargo.toml").write_bytes(b"[package]\nname = \"hikari-wasm-qr\"\n")
    for name in build_lane.source_digest.SCRIPTS:
        (fake_wasm / name).write_bytes(b"# build-lane script: " + name.encode())
    (tmp_path / "Cargo.toml").write_bytes(b"[workspace]\n")
    (tmp_path / "Cargo.lock").write_bytes(b"# lock v1\n")
    monkeypatch.setattr(build_lane.source_digest, "HERE", fake_wasm)
    before = build_lane.source_digest.component_digest("qr")
    (tmp_path / "Cargo.lock").write_bytes(b"# lock v2\n")
    assert build_lane.source_digest.component_digest("qr") != before
    # Without a lock (a checkout of a pre-lock commit) the digest still exists
    # and differs from either locked state.
    (tmp_path / "Cargo.lock").unlink()
    unlocked = build_lane.source_digest.component_digest("qr")
    assert unlocked != before
    # The root manifest is an input on its own.
    (tmp_path / "Cargo.lock").write_bytes(b"# lock v2\n")
    locked = build_lane.source_digest.component_digest("qr")
    (tmp_path / "Cargo.toml").write_bytes(b"[workspace]\nmembers = []\n")
    assert build_lane.source_digest.component_digest("qr") != locked


def _main_env(lane: Path, monkeypatch: pytest.MonkeyPatch, comp: str = "qr") -> Path:
    """Point ``build.main()`` at a fake checkout: sources, vue output, argv.

    ``main`` reads ``sys.argv`` (it has no parameters), so the argv patch is
    what selects the single component; the cargo target dir stays the ``lane``
    fixture's. The real ``write_stamp``/digest code runs, relocated.
    """
    fake_wasm = lane / "wasm-src"
    (fake_wasm / comp / "src").mkdir(parents=True)
    (fake_wasm / comp / "src" / "lib.rs").write_bytes(b"pub fn run() {}\n")
    for name in build_lane.source_digest.SCRIPTS:
        (fake_wasm / name).write_bytes(b"# build-lane script: " + name.encode())
    monkeypatch.setattr(build_lane, "VUE_DST", lane / "vue-out")
    monkeypatch.setattr(build_lane.source_digest, "HERE", fake_wasm)
    monkeypatch.setattr(sys, "argv", ["build.py", comp])
    # The fake toolchain below emits bytes no descriptor can pin.
    # MUT:digest-guard-skip — with this set the guard only WARNS; the
    # refusal path is pinned by the real-artifact check below (removing the
    # skip reddens that one, never this fixture).
    monkeypatch.setenv("HIKARI_SKIP_DIGEST_CHECK", "1")
    return (lane / "vue-out" / comp / build_lane.STAMP)


def _fake_toolchain(
    lane: Path, monkeypatch: pytest.MonkeyPatch, comp: str, transpile_ok: bool
) -> None:
    """Answer cargo's spawn with an artifact and jco's per ``transpile_ok``."""
    import subprocess

    def fake_run(cmd, **kwargs):
        # The jco argv is platform-shaped: `_jco_command()` resolves npm's
        # batch shim on Windows (["cmd", "/c", <shim>]) and the shebang
        # script elsewhere (["jco", ...]). Recognize the transpile intent
        # either way; the spawn itself stays a fake.
        jco_invoked = cmd[0] == "jco" or (cmd[:2] == ["cmd", "/c"] and len(cmd) > 2)
        if jco_invoked:
            if not transpile_ok:
                raise subprocess.CalledProcessError(1, cmd)
            out = build_lane.VUE_DST / comp
            out.mkdir(parents=True, exist_ok=True)
            (out / f"hikari_wasm_{comp}.js").write_bytes(b"// jco output")
            return None
        artifact(lane, comp).write_bytes(b"\0asm")
        return None

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)


def test_a_failed_transpile_writes_no_stamp(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # MUT:stamp-before-build -- main writes the stamp only AFTER the transpile
    # succeeded. Reordering write_stamp ahead of the jco call leaves a stamp
    # describing bindings that do not exist, and this is the red assertion
    # that catches it: a failed transpile must not leave an inputs stamp.
    stamp = _main_env(lane, monkeypatch)
    _fake_toolchain(lane, monkeypatch, "qr", transpile_ok=False)
    with pytest.raises(SystemExit) as failure:
        build_lane.main()
    assert "jco transpile failed" in str(failure.value.code), failure.value.code
    assert not stamp.exists(), "a failed transpile must not leave an inputs stamp"


def test_a_successful_main_run_stamps_the_built_component(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # The happy path of the same contract: after main() completes, the stamp
    # exists and records the digest of the sources main() just built.
    stamp = _main_env(lane, monkeypatch)
    _fake_toolchain(lane, monkeypatch, "qr", transpile_ok=True)
    assert build_lane.main() == 0
    assert stamp.is_file()
    assert stamp.read_text(encoding="utf-8").strip() == (
        build_lane.source_digest.component_digest("qr")
    )


# ---------------------------------------------------------------------
# The digest-mismatch message: which cause it names
# ---------------------------------------------------------------------
#
# The message is the PR's entire user-visible deliverable, so it is pinned
# in both directions (MUT:toolchain-cause -- the mismatch branch;
# MUT:digest-only-cause -- the sha256 filter; MUT:digest-any-quantifier --
# any-vs-all on mixed findings): a digest finding on a mismatched toolchain
# names the toolchain and forbids re-stamping, while a non-digest finding
# keeps re-stamp advice and a matching toolchain never blames rustc.

class _verdict:
    """Stand-in for component_descriptor's verdict; findings are strings."""

    def __init__(self, findings):
        self.findings = list(findings)

def _digest_message(tmp_path, monkeypatch, findings, mismatch):
    """Run the message branch alone: cargo, jco and the writes are stubbed."""
    world = types.SimpleNamespace(component = "formula")
    gate = types.SimpleNamespace(
        discover = lambda root: [world],
        check_component = lambda root, world, artifacts: _verdict(findings),
        _sha256 = lambda path: 'deadbeef',
    )
    monkeypatch.setitem(sys.modules, 'component_descriptor', gate)
    monkeypatch.setattr(build_lane.component_reproducibility, 'toolchain_mismatch', mismatch)
    # Hermetic: these cases are about the message, not about the ambient
    # environment. Without this the reproducibility precheck in main() refuses
    # on a host with a global RUSTFLAGS set (adv round 2).
    monkeypatch.setattr(build_lane.component_reproducibility, 'main', lambda require_flags = True: 0)
    monkeypatch.setattr(build_lane, 'ROOT', tmp_path)
    monkeypatch.setenv('HIKARI_SKIP_DIGEST_CHECK', '')
    monkeypatch.setattr(build_lane, 'write_stamp', lambda comp: None)
    monkeypatch.setattr(build_lane.subprocess, 'run', lambda *a, **k: None)
    monkeypatch.setattr(sys, 'argv', ['build.py', 'formula'])

    wasm = artifact(lane = tmp_path, comp = 'formula')
    wasm.parent.mkdir(parents = True, exist_ok = True)
    wasm.write_bytes(b'asm')
    monkeypatch.setattr(build_lane, 'build', lambda comp: wasm)

    with pytest.raises(SystemExit) as failure:
        build_lane.main()

    return str(failure.value.code)

def test_a_digest_finding_on_a_mismatched_toolchain_names_the_toolchain(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # MUT:toolchain-cause -- dropping the mismatch branch makes this message
    # fall back to re-stamp advice, which is exactly the harm.
    message = _digest_message(
        tmp_path,
        monkeypatch,
        ['formula: sha256 mismatch for x: declared a, actual b'],
        lambda root: ('1.100.1', '1.100.0'),
    )
    assert 'was built with rustc 1.100.0' in message
    assert 'do NOT re-stamp' in message

def test_a_non_digest_finding_never_blames_the_toolchain(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # MUT:digest-only-cause -- without the digest filter a version mismatch
    # is reported as a rustc problem, the wrong-cause mistake this branch
    # exists to remove (adv round 1).
    message = _digest_message(
        tmp_path,
        monkeypatch,
        ['formula: version 9.9.9 does not match the WIT package version'],
        lambda root: ('1.100.1', '1.100.0'),
    )
    assert 'fix the finding above' in message
    assert 'rustc' not in message


def test_a_malformed_declared_digest_never_blames_the_toolchain(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # MUT:digest-mismatch-wording -- the finding is about the DECLARED value
    # ('sha256 ... is not a 64-character lowercase hex digest'), not about a
    # mismatch between the artifact and the pin, so the toolchain filter must
    # match the mismatch wording rather than the bare word sha256 (mut round
    # 3, mutation h).
    message = _digest_message(
        tmp_path,
        monkeypatch,
        ['formula: resources[0].payload.File.sha256 12 is not a 64-character lowercase hex digest'],
        lambda root: ('1.100.1', '1.100.0'),
    )
    assert 'fix the finding above' in message
    assert 'rustc' not in message

def test_a_digest_finding_on_a_matching_toolchain_keeps_re_stamp_advice(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Assert the message SHAPE, not a substring the toolchain message also
    # contains: 're-stamp the sha256' appears inside 'do NOT re-stamp the
    # sha256', so only the discriminator below makes this test bite (mut
    # round 2).
    message = _digest_message(
        tmp_path,
        monkeypatch,
        ['formula: sha256 mismatch for x: declared a, actual b'],
        lambda root: None,
    )
    assert 'does not match the artifact just built' in message
    assert 'do NOT re-stamp' not in message
    assert 'rustc' not in message


def test_mixed_findings_still_name_the_toolchain(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # MUT:digest-any-quantifier -- with `all` instead of `any` a digest
    # finding accompanied by a version finding would silently fall back to
    # re-stamp advice, the wrong-cause harm this branch removes (mut round
    # 2, M11).
    message = _digest_message(
        tmp_path,
        monkeypatch,
        [
            'formula: sha256 mismatch for x: declared a, actual b',
            'formula: version 9.9.9 does not match the WIT package version',
        ],
        lambda root: ('1.100.1', '1.100.0'),
    )
    assert 'was built with rustc 1.100.0' in message
    assert 'do NOT re-stamp' in message

# ── Windows separator canonicalization (2026-12-24) ─────────────────────
#
# The remap rewrites the home PREFIX; the separators cargo handed the
# compiler ride through, and so do the separators of the crate's own
# workspace-relative source paths. Byte-verified on a Windows artifact:
# pest's panic locations were ``/cargo\registry\src\...`` and the crate's
# own location ``packages\wasm\formula\src\lib.rs`` where the Linux release
# lane emits forward slashes — a digest mismatch with every remap flag
# right.


def test_build_canonicalizes_the_windows_separator_families(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # MUT:separator-canonicalized -- dropping the canonicalize call from
    # `build` leaves the native separators in the artifact and reds this
    # test (and every Windows build, at the descriptor gate).
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)
    crate_file = (build_lane.HERE / "qr" / "src" / "lib.rs").relative_to(build_lane.ROOT)
    crate_backslashed = str(crate_file).encode()
    crate_forward = crate_file.as_posix().encode()
    backslashed = (
        b"\0asm"
        b"/cargo\\registry\\src\\index.crates.io-1949cf8c6b5b557f\\pest-2.9.7\\src\\pairs.rs"
        b"/rustup\\toolchains\\stub\\lib\\lib.rs"
        + crate_backslashed
        # A NUL, as between adjacent strings in a real data section: the
        # segment run below must stop at the string's real end, not bleed
        # into what follows.
        + b"\x00"
        # A component string constant that legitimately contains backslashes:
        # never an enumerated source path, so it rides through untouched.
        + b"\\frac{x}{y}"
        # The forward-slash spellings are already canonical: untouched.
        + b"/cargo/registry/src/index.crates.io-1949cf8c6b5b557f/pest-2.9.7/src/pairs.rs"
    )

    def fake_run(cmd, **kwargs):
        class Done:
            returncode = 0

        artifact(lane, "qr").write_bytes(backslashed)
        return Done()

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)
    out = build_lane.build("qr")
    data = out.read_bytes()
    assert (
        b"/cargo/registry/src/index.crates.io-1949cf8c6b5b557f/pest-2.9.7/src/pairs.rs"
        in data
    )
    assert b"/rustup/toolchains/stub/lib/lib.rs" in data
    assert crate_forward in data, data
    # The rewrite is 1:1, so the artifact's length is untouched.
    assert len(data) == len(backslashed)
    # A constant's backslashes are not a path family: untouched.
    assert b"\\frac{x}{y}" in data
    # And nothing of the two families survived.
    assert b"/cargo\\" not in data
    assert b"/rustup\\" not in data
    assert b"packages\\wasm" not in data


def test_build_leaves_an_already_canonical_artifact_untouched(
    lane: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Linux-shaped bytes are a no-op: the file is not rewritten at all."""
    monkeypatch.setattr(build_lane, "ensure_artifact_fresh", lambda _p: None)
    canonical = (
        b"\0asm"
        b"/cargo/registry/src/index.crates.io-1949cf8c6b5b557f/pest-2.9.7/src/pairs.rs"
    )

    def fake_run(cmd, **kwargs):
        class Done:
            returncode = 0

        artifact(lane, "qr").write_bytes(canonical)
        return Done()

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)
    out = build_lane.build("qr")
    assert out.read_bytes() == canonical


def test_cargo_metadata_is_decoded_as_utf8(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """`cargo metadata`'s JSON must decode as UTF-8, not the ANSI code page.

    A Windows pipe defaults to the local code page; a checkout under a
    non-ASCII path (this repo ships one) decodes the escaped separators into
    invalid JSON escapes — "Invalid \\escape" straight out of json.loads,
    the exact failure that broke local builds (2026-12-24).
    MUT:utf8-metadata -- dropping `encoding` reds this test.
    """
    seen: dict[str, object] = {}

    def fake_run(cmd, **kwargs):
        seen.update(kwargs)

        class Done:
            returncode = 0
            stdout = '{"target_directory": ' + json.dumps(str(tmp_path)) + "}"
            stderr = ""

        return Done()

    monkeypatch.setattr(build_lane.subprocess, "run", fake_run)
    assert build_lane.cargo_target_dir() == tmp_path
    assert seen.get("encoding") == "utf-8", seen


def test_stdio_is_reconfigured_to_utf8(monkeypatch: pytest.MonkeyPatch) -> None:
    """Both streams get the UTF-8 reconfigure with a lossy fallback.

    MUT:stdio-utf8 -- dropping the call (or the errors fallback) reds this.
    """
    calls: dict[str, object] = {}

    class FakeStream:
        def reconfigure(self, **kwargs):
            calls.update(kwargs)

    monkeypatch.setattr(build_lane.sys, "stdout", FakeStream())
    monkeypatch.setattr(build_lane.sys, "stderr", FakeStream())
    build_lane._force_utf8_stdio()
    assert calls == {"encoding": "utf-8", "errors": "replace"}


def test_canonicalize_refuses_a_mid_path_unicode_segment() -> None:
    """Fail-closed (verification, 2026-12-25): a segment with a non-ASCII
    character stops the rewrite mid-path; the leftover backslash must make the
    call REFUSE rather than write half-normalized bytes."""
    import tempfile

    f = Path(tempfile.mkdtemp()) / "u.wasm"
    f.write_bytes(b"\0asm" + "packages\\wasm\\caf\u00e9\\src\\lib.rs".encode() + b"\0")
    with pytest.raises(SystemExit) as failure:
        build_lane.canonicalize_artifact_separators(f)
    assert "half-normalized" in str(failure.value.code), failure.value.code


def test_canonicalize_refuses_a_plus_build_segment() -> None:
    """'+' in a cargo metadata suffix is outside the segment grammar too."""
    import tempfile

    f = Path(tempfile.mkdtemp()) / "b.wasm"
    f.write_bytes(b"\0asm" + "packages\\wasm\\foo-1.0.0+build\\src\\lib.rs".encode() + b"\0")
    with pytest.raises(SystemExit) as failure:
        build_lane.canonicalize_artifact_separators(f)
    assert "refused" in str(failure.value.code), failure.value.code
