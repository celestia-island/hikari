#!/usr/bin/env python3
"""Tests for the reproducibility contract (``component_reproducibility.py``).

The contract is one sentence -- *build the wasm components with both home
directories remapped* -- and the failure it prevents is silent in every lane
that is not the registry: ``cargo build`` succeeds, ``jco transpile`` succeeds,
the Vue suite passes, and the damage surfaces later as an akivili ``Rejected``
for a component whose source nobody touched. So each failure shape is pinned
here, including the two that are easy to miss:

* **half** the contract satisfied (one home remapped, the other still leaking) --
  the shape that survives review, because the artifact *does* change;
* a **global ``RUSTFLAGS``**, which makes cargo discard the per-target variable
  entirely, so a "correct-looking" variable is inert.

A home that is *unset* is NOT a failure: cargo and rustup fall back to
``~/.cargo`` / ``~/.rustup``, and that fallback is the path rustc would bake in.
Treating it as fatal broke a stock CI runner in review round 2 (see
``test_an_unset_home_resolves_to_the_toolchain_default``).

Mutation anchors (each id names the branch whose removal reddens the test named
beside it): MUT:no-global-rustflags-check (``test_a_global_rustflags_is_refused``)
MUT:no-default-home (``test_an_unset_home_resolves_to_the_toolchain_default``)
MUT:no-single-home-report (``test_half_the_contract_is_refused``)
MUT:no-hostile-home-guard (``test_a_root_home_is_refused`` / ``test_a_quote_in_a_home_is_refused``)
MUT:no-stale-export-report (``test_a_remap_for_another_home_is_reported``)
MUT:export-drift (``test_rustflags_is_the_value_the_export_line_prints``)
MUT:no-relaxed-mode (``test_homes_only_mode_ignores_the_callers_flags``)
"""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import pytest

#: This file lives in ``packages/wasm/``; two levels up is the checkout root.
REPO = Path(__file__).resolve().parents[2]

_spec = importlib.util.spec_from_file_location(
    "component_reproducibility",
    REPO / "packages" / "wasm" / "component_reproducibility.py",
)
repro = importlib.util.module_from_spec(_spec)
assert _spec.loader is not None
sys.modules[_spec.name] = repro
_spec.loader.exec_module(repro)

CARGO_HOME = "/mnt/work/home-one"
RUSTUP_HOME = "/home/user/.rustup"


def flags(*homes: tuple[str, str]) -> str:
    """A ``…_RUSTFLAGS`` value remapping exactly ``homes`` (name, path) pairs."""
    return " ".join(
        f"--remap-path-prefix={path}={repro._REMAP_TARGETS[name]}"
        for name, path in homes
    )


def clean_env() -> dict[str, str]:
    """The smallest environment that satisfies the contract."""
    return {
        "CARGO_HOME": CARGO_HOME,
        "RUSTUP_HOME": RUSTUP_HOME,
        repro.RUSTFLAGS_VAR: flags(
            ("CARGO_HOME", CARGO_HOME), ("RUSTUP_HOME", RUSTUP_HOME)
        ),
    }


# ── the known positive ───────────────────────────────────────────────────


def test_a_fully_remapped_environment_is_clean() -> None:
    assert repro.problems(clean_env()) == []


def test_the_export_line_satisfies_the_gate_it_prints_for() -> None:
    """The advice and the check must agree, or the message sends the reader in circles."""
    env = {"CARGO_HOME": CARGO_HOME, "RUSTUP_HOME": RUSTUP_HOME}
    line = repro.export_line(env)
    assert line.splitlines()[-1].startswith(f'export {repro.RUSTFLAGS_VAR}="'), line
    value = repro.rustflags(env)
    assert repro.problems({**env, repro.RUSTFLAGS_VAR: value}) == []


def test_rustflags_is_the_value_the_export_line_prints() -> None:
    """`build.py` injects `rustflags()`; the advice prints `export_line()`.

    One derivation, two spellings: if they ever drift, a developer follows advice
    that does not satisfy the gate and the loop never converges.
    """
    # MUT:export-drift -- appending a space to `rustflags()`'s return makes the
    # two spellings disagree, and this comparison is what notices.
    env = {"CARGO_HOME": CARGO_HOME, "RUSTUP_HOME": RUSTUP_HOME}
    value = repro.rustflags(env)
    assert (
        repro.export_line(env).splitlines()[-1]
        == f'export {repro.RUSTFLAGS_VAR}="{value}"'
    )
    assert repro.problems({**env, repro.RUSTFLAGS_VAR: value}) == []


# ── unset homes resolve to the toolchain defaults (NOT an error) ──────────


@pytest.mark.parametrize("home", repro.REMAPPED_HOMES)
def test_an_unset_home_resolves_to_the_toolchain_default(home: str) -> None:
    """``~/.cargo`` / ``~/.rustup`` are what a bare rustup install uses.

    Refusing an unset home made every stock CI runner fail a build that had
    worked before, and it inverted the check: the *default* environment (the
    common, correct one) was rejected while an explicit one passed.
    """
    # MUT:no-default-home -- `return env.get(home_var) or ""` makes the flag
    # operand empty and every assertion below fails.
    env = {"CARGO_HOME": CARGO_HOME, "RUSTUP_HOME": RUSTUP_HOME}
    del env[home]
    resolved = repro.resolve_home(home, env)
    assert resolved == str(
        Path.home() / (".cargo" if home == "CARGO_HOME" else ".rustup")
    )
    # And the derived value satisfies the gate, so an unset home is buildable.
    assert repro.problems({**env, repro.RUSTFLAGS_VAR: repro.rustflags(env)}) == []


def test_an_empty_home_counts_as_unset() -> None:
    """rustup treats ``RUSTUP_HOME=""`` as unset; so must the derived operand."""
    env = {"CARGO_HOME": "", "RUSTUP_HOME": ""}
    assert repro.resolve_home("CARGO_HOME", env) == str(Path.home() / ".cargo")


def test_no_homes_and_no_flags_is_the_stock_runner_shape() -> None:
    """What GitHub-hosted ``dtolnay/rust-toolchain`` actually provides.

    It must be *satisfiable* (one export, derived from defaults) and not a
    refusal -- that is the S1 the round-2 review caught.
    """
    env: dict[str, str] = {}
    found = repro.problems(env)
    assert found, "the gate must still ask for the export"
    # The printed line, applied, is enough to build.
    value = repro.rustflags(env)
    assert repro.problems({repro.RUSTFLAGS_VAR: value}) == []


# ── the global RUSTFLAGS override ────────────────────────────────────────


def test_a_global_rustflags_is_refused() -> None:
    """Cargo discards every per-target rustflags variable when this is set.

    Measured: with both exported, `cargo build -v` shows the global value three
    times and the per-target remap zero times. A green gate over that would be
    the worst outcome -- an artifact nobody pinned, blessed as normalized.
    """
    # MUT:no-global-rustflags-check -- dropping the branch makes this env clean
    # even though cargo will ignore the per-target remap entirely.
    env = {**clean_env(), "RUSTFLAGS": "--cfg releasing"}
    found = repro.problems(env)
    assert [p.variable for p in found] == [repro.GLOBAL_RUSTFLAGS_VAR], found
    assert "discards" in found[0].detail


def test_a_global_rustflags_is_refused_in_homes_only_mode_too() -> None:
    """Homes-only mode still refuses a global ``RUSTFLAGS``.

    ``build.py`` rewrites its own ``CARGO_TARGET_WASM32_WASIP2_RUSTFLAGS`` before
    spawning cargo (``test_build_forces_the_remap_over_a_stale_shell_value``), and
    ``require_flags=False`` is the mode that lets it ignore a caller's stale
    value. Rewriting the per-target variable cannot defeat a global
    ``RUSTFLAGS`` though -- cargo discards it -- so the global check has to stay
    on even in this relaxed mode.
    """
    env = {
        "CARGO_HOME": CARGO_HOME,
        "RUSTUP_HOME": RUSTUP_HOME,
        "RUSTFLAGS": "-C opt-level=3",
    }
    assert [p.variable for p in repro.problems(env, require_flags=False)] == [
        repro.GLOBAL_RUSTFLAGS_VAR
    ]


# ── homes that cannot be remap operands ──────────────────────────────────


def test_a_root_home_is_refused() -> None:
    """Remapping ``/`` would rewrite EVERY absolute path, not just the toolchain's."""
    # MUT:no-hostile-home-guard -- the root refusal's real guardian. Measured:
    # deleting ONLY the `filesystem root` assertion below leaves the suite green
    # (the guard still reports `CARGO_HOME`, so the list assertion holds); the
    # guard and that assertion have to go together for this case to redden. The
    # assertion is here to pin the *message*, not to be the sole guard.
    env = {"CARGO_HOME": "/", "RUSTUP_HOME": RUSTUP_HOME}
    found = repro.problems({**env, repro.RUSTFLAGS_VAR: repro.rustflags(env)})
    assert [p.variable for p in found] == ["CARGO_HOME"], found
    assert "filesystem root" in found[0].detail


@pytest.mark.parametrize(
    "value", ['/mnt/work/we"ird', "/mnt/work/with space", "/mnt/work/a'b"]
)
def test_a_quote_in_a_home_is_refused(value: str) -> None:
    """A ``"`` truncated the injected value; a space split the argv entry.

    Neither occurs on a real toolchain install, and both are refused instead of
    silently producing a flag whose operand is a prefix of the real home.
    """
    env = {"CARGO_HOME": value, "RUSTUP_HOME": RUSTUP_HOME}
    found = repro.problems(env, require_flags=False)
    assert [p.variable for p in found] == ["CARGO_HOME"], found


def test_a_relative_home_is_refused() -> None:
    """A relative value is not the string rustc would bake in.

    The homes-only view is the one that must catch it alone: with the strict
    view, "no remap for CARGO_HOME" is reported as well (true, but not the
    actionable half), alongside the stale-export report when a flag names some
    *other* directory for the same home.
    """
    # MUT:no-hostile-home-guard -- with the operand check gone this home is
    # accepted and the list assertion below has nothing to match.
    env = {"CARGO_HOME": "rel/cargo", "RUSTUP_HOME": RUSTUP_HOME}
    found = repro.problems(env, require_flags=False)
    assert [p.variable for p in found] == ["CARGO_HOME"], found
    assert "not an absolute path" in found[0].detail


def test_an_unusable_home_suppresses_the_export_line(capsys) -> None:
    """Printing an export derived from an unusable path would re-emit the bug."""
    import os

    saved = {k: os.environ.get(k) for k in ("CARGO_HOME", "RUSTUP_HOME", "RUSTFLAGS")}
    try:
        os.environ["CARGO_HOME"] = '/mnt/work/we"ird'
        os.environ.pop("RUSTUP_HOME", None)
        os.environ.pop("RUSTFLAGS", None)
        assert repro.main() == 1
    finally:
        for key, value in saved.items():
            if value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = value
    err = capsys.readouterr().err
    assert "no export line can be complete" in err, err
    assert 'we"ird' not in err.split("no export line")[0].splitlines()[-1]


# ── the missing / stale remap shapes ────────────────────────────────────


def test_an_empty_rustflags_value_reports_both_homes() -> None:
    env = {"CARGO_HOME": CARGO_HOME, "RUSTUP_HOME": RUSTUP_HOME}
    found = repro.problems(env)
    assert [p.variable for p in found] == [repro.RUSTFLAGS_VAR] * 2
    assert CARGO_HOME in found[0].detail
    assert RUSTUP_HOME in found[1].detail


@pytest.mark.parametrize("remapped", repro.REMAPPED_HOMES)
def test_half_the_contract_is_refused(remapped: str) -> None:
    """The shape that survives review: the artifact DOES change, so it looks done.

    Whichever home is left out still leaks verbatim into the .wasm, so the
    digest is still machine-dependent -- one working remap is not progress, it
    is a different bug.
    """
    # MUT:no-single-home-report -- a check that only asks "is ANY remap present"
    # passes this fixture; it must fail it, naming the missing home.
    env = clean_env()
    path = env[remapped]
    env[repro.RUSTFLAGS_VAR] = flags((remapped, path))
    found = repro.problems(env)
    missing = next(n for n in repro.REMAPPED_HOMES if n != remapped)
    assert [p.variable for p in found] == [repro.RUSTFLAGS_VAR]
    # The report must name the home it is about: `_REMAP_TARGETS` maps to
    # `/cargo` and `/rustup`, one of which is a SUBSTRING of the other, so a
    # bare substring assert would pass whichever home were missing.
    assert f"{missing}=" in found[0].detail, found[0].detail


def test_a_remap_for_another_home_is_reported() -> None:
    """A stale export from a previous CARGO_HOME looks satisfied but is not.

    Presence alone cannot see this: the flag IS there and IS well-formed, it
    just names a directory this process does not use -- so the artifact carries
    the path in use while the gate's operand says "normalized".
    """
    # MUT:no-stale-export-report -- dropping the pointer comparison leaves only
    # the presence check, which a stale export passes.
    env = {
        "CARGO_HOME": CARGO_HOME,
        "RUSTUP_HOME": RUSTUP_HOME,
        repro.RUSTFLAGS_VAR: flags(
            ("CARGO_HOME", "/mnt/work/home-old"), ("RUSTUP_HOME", RUSTUP_HOME)
        ),
    }
    found = repro.problems(env)
    stale = [p for p in found if "leftover export" in p.detail]
    assert len(stale) == 1, found
    assert "/mnt/work/home-old" in stale[0].detail


# ── the homes-only mode `build.py` uses ─────────────────────────────────


def test_homes_only_mode_ignores_the_callers_flags() -> None:
    """`build.py` injects the value, so a stale export must neither help nor block.

    Refusing here would print advice the caller cannot act on -- the very next
    line of `build.py` overwrites the variable.
    """
    env = {"CARGO_HOME": CARGO_HOME, "RUSTUP_HOME": RUSTUP_HOME}
    assert repro.problems(env, require_flags=False) == []
    # An empty value is UNSET, which resolves to the toolchain default -- so it
    # is clean here too, exactly as it is in the strict view.
    assert repro.problems({**env, "CARGO_HOME": ""}, require_flags=False) == []
    # A home that cannot be a remap operand IS still refused in this mode: it
    # decides the operand, which is the half `build` injects.
    assert [p.variable for p in repro.problems({**env, "CARGO_HOME": "/"}, require_flags=False)] == [
        "CARGO_HOME"
    ]


# ── the remap target constants are part of the contract ──────────────────


def test_the_remap_targets_are_short_absolute_paths() -> None:
    """These strings end up inside every artifact: changing one re-pins four digests."""
    for name, target in repro._REMAP_TARGETS.items():
        assert target.startswith("/"), (name, target)
        assert not target.endswith("/"), (name, target)
        assert " " not in target and "=" not in target, (name, target)


def test_a_trailing_separator_does_not_hide_the_remap() -> None:
    """``CARGO_HOME=/x/`` and a flag for ``/x`` describe the same directory."""
    env = clean_env()
    env["CARGO_HOME"] = CARGO_HOME + "/"
    assert repro.problems(env) == []


# ── end to end: the artifact bytes the contract exists to protect ────────


def test_the_contract_protects_the_descriptor_digest() -> None:
    """Two 'builds' from different homes produce one digest when the flags match.

    The artifacts here are synthetic; what is pinned is the part this repository
    controls -- a digest computed over remapped bytes is the same digest from
    two different homes, and the un-remapped spelling is exactly the one that is
    not.
    """
    import hashlib

    def artifact(home: str) -> bytes:
        return b"\0asmstub" + home.encode() + b"/registry/src/qrcode/src/bits.rs"

    def remapped(home: str) -> bytes:
        return artifact(home).replace(home.encode(), repro.CARGO_HOME_REMAP.encode())

    one, two = "/mnt/work/home-one", "/mnt/work/home-two"
    assert remapped(one) == remapped(two)
    assert (
        hashlib.sha256(remapped(one)).hexdigest()
        == hashlib.sha256(remapped(two)).hexdigest()
    )
    assert (
        hashlib.sha256(artifact(one)).hexdigest()
        != hashlib.sha256(artifact(two)).hexdigest()
    )

# ---------------------------------------------------------------------------
# Toolchain identity
# ---------------------------------------------------------------------------
#
# The remap rewrites <RUSTUP_HOME> but the <toolchain-name> segment rides
# through into every artifact's data section, so a build on a different
# channel produces different bytes with every flag correct. build.py used to
# answer that with "re-stamp the sha256", which would enshrine a digest the
# release lane cannot reproduce.
def _pin_root(tmp_path, body):
    (tmp_path / "rust-toolchain.toml").write_text(body, encoding = "utf-8")
    return tmp_path

def test_a_pinned_channel_is_read(tmp_path):
    # MUT:no-pin-read -- returning None here makes the mismatch invisible.
    root = _pin_root(tmp_path, '[toolchain]\nchannel = "1.100.1"\ntargets = ["wasm32-wasip2"]\n')
    assert repro.pinned_channel(root) == "1.100.1"

def test_a_tree_without_a_pin_declares_nothing(tmp_path):
    assert repro.pinned_channel(tmp_path) is None

def test_a_pin_file_without_a_channel_declares_nothing(tmp_path):
    root = _pin_root(tmp_path, '[toolchain]\ntargets = ["wasm32-wasip2"]\n')
    assert repro.pinned_channel(root) is None

def test_a_mismatch_names_both_sides(tmp_path, monkeypatch):
    # MUT:no-mismatch-report -- dropping the comparison hides the cause.
    root = _pin_root(tmp_path, '[toolchain]\nchannel = "9.9.9"\n')
    monkeypatch.setattr(repro, "actual_channel", lambda root = None, environ = None: "1.100.0")
    assert repro.toolchain_mismatch(root) == ("9.9.9", "1.100.0")

def test_a_match_is_not_a_mismatch(tmp_path, monkeypatch):
    root = _pin_root(tmp_path, '[toolchain]\nchannel = "1.100.1"\n')
    monkeypatch.setattr(repro, "actual_channel", lambda root = None, environ = None: "1.100.1")
    assert repro.toolchain_mismatch(root) is None

def test_an_unknown_rustc_is_never_a_mismatch(tmp_path, monkeypatch):
    # A question that could not be asked must not be answered with a cause:
    # the caller keeps its own message instead.
    root = _pin_root(tmp_path, '[toolchain]\nchannel = "1.100.1"\n')
    monkeypatch.setattr(repro, "actual_channel", lambda root = None, environ = None: None)
    assert repro.toolchain_mismatch(root) is None

def test_the_release_line_is_parsed_from_rustc_verbose(monkeypatch):
    # rustc -vV is the only probe that works without rustup: a checkout
    # built from a plain toolchain still bakes its directory in.
    class _probe:
        returncode = 0
        stdout = "rustc 1.100.0 (0ef1bc386 2026-08-21)\nbinary: rustc\nrelease: 1.100.0\n"

    monkeypatch.setattr(repro.subprocess, "run", lambda *a, **k: _probe())
    assert repro.actual_channel() == "1.100.0"

def test_a_failing_rustc_is_unknown(monkeypatch):
    # The stdout carries a release line on purpose: without it the
    # regex would return None anyway and the returncode guard would
    # be unfalsifiable (mut round 1, M7a).
    class _probe:
        returncode = 1
        stdout = "release: 1.100.0"

    monkeypatch.setattr(repro.subprocess, "run", lambda *a, **k: _probe())
    assert repro.actual_channel() is None

def test_a_missing_rustc_is_unknown(monkeypatch):
    def _boom(*args, **kwargs):
        raise OSError("no rustc here")

    monkeypatch.setattr(repro.subprocess, "run", _boom)
    assert repro.actual_channel() is None

def test_a_pin_that_cannot_be_read_is_never_a_mismatch(tmp_path, monkeypatch):
    # The None guard on the PIN side, not just on the rustc side: with it
    # gone the tuple would be (None, "1.100.0") and the message would claim
    # "this tree pins None" (mut round 1, M7b).
    monkeypatch.setattr(repro, "actual_channel", lambda root = None, environ = None: "1.100.0")
    assert repro.toolchain_mismatch(tmp_path) is None

def test_a_single_quoted_channel_is_read(tmp_path):
    # A TOML parser, not a regex: a single-quoted value is valid TOML and
    # must not silently disable the whole comparison (adv round 1).
    content = "[toolchain]" + chr(10) + "channel = " + chr(39) + "1.100.1" + chr(39) + chr(10)
    assert repro.pinned_channel(_pin_root(tmp_path, content)) == "1.100.1"

def test_a_channel_in_a_multiline_string_does_not_win(tmp_path):
    # MUT:tomllib-not-regex -- the decoy comes FIRST on purpose: a regex read
    # the first channel-shaped line anywhere in the file, so only this
    # ordering makes the test able to fail (mut round 2, M10).
    content = chr(10).join([
        "[toolchain]",
        "notes = " + chr(34)*3,
        "channel = " + chr(34) + "9.9.9" + chr(34),
        chr(34)*3,
        "channel = " + chr(34) + "1.100.1" + chr(34),
        "",
    ])
    assert repro.pinned_channel(_pin_root(tmp_path, content)) == "1.100.1"


def test_an_invalid_utf8_pin_is_never_a_mismatch(tmp_path, monkeypatch):
    # MUT:utf8-guard -- undecodable bytes raise UnicodeDecodeError (a
    # ValueError); the answer must be the same as for a missing file, not a
    # traceback out of the build (mut round 2, M12).
    (tmp_path / "rust-toolchain.toml").write_bytes(b"\xff\xfe[toolchain]")
    monkeypatch.setattr(repro, "actual_channel", lambda root = None, environ = None: "1.100.0")
    assert repro.pinned_channel(tmp_path) is None
    assert repro.toolchain_mismatch(tmp_path) is None

def test_an_alias_pin_is_not_comparable(tmp_path, monkeypatch):
    # MUT:alias-not-comparable -- rustc -vV prints a release number, never a channel name, so an alias
    # pin can only be answered "not comparable". Reporting a mismatch here
    # would tell every correct build on the pinned channel to distrust
    # itself (adv round 1 / seam F1).
    root = _pin_root(tmp_path, "[toolchain]" + chr(10) + "channel = " + chr(34) + "stable" + chr(34) + chr(10))
    monkeypatch.setattr(repro, "actual_channel", lambda root = None, environ = None: "1.100.0")
    assert repro.toolchain_mismatch(root) is None

def test_the_probe_runs_in_the_checkout_root(tmp_path, monkeypatch):
    # MUT:cwd-root -- on a rustup host the shim resolves rust-toolchain.toml
    # from the caller's directory; the real cargo build runs with cwd=<root>, so the
    # probe must too or it can name the default toolchain (seam F2).
    seen = {}

    class _probe:
        returncode = 0
        stdout = "release: 1.100.0"

    def _run(command, **kwargs):
        seen.update(kwargs)
        return _probe()

    monkeypatch.setattr(repro.subprocess, "run", _run)
    repro.actual_channel(tmp_path)
    assert seen.get("cwd") == str(tmp_path)


def test_a_dated_alias_pin_is_not_comparable_either(tmp_path, monkeypatch):
    # MUT:dated-alias -- a dated nightly contains digits, so an isdigit-style
    # guard lets it through and reports a false mismatch; only a bare version is
    # comparable (seam D1).
    root = _pin_root(tmp_path, "[toolchain]" + chr(10) + "channel = " + chr(34) + "nightly-2026-01-01" + chr(34) + chr(10))
    monkeypatch.setattr(repro, "actual_channel", lambda root = None, environ = None: "1.100.0")
    assert repro.toolchain_mismatch(root) is None


def test_a_channel_naming_a_target_triple_is_not_comparable(tmp_path, monkeypatch):
    root = _pin_root(tmp_path, "[toolchain]" + chr(10) + "channel = " + chr(34) + "1.100.1-x86_64-unknown-linux-gnu" + chr(34) + chr(10))
    monkeypatch.setattr(repro, "actual_channel", lambda root = None, environ = None: "1.100.1")
    assert repro.toolchain_mismatch(root) is None
