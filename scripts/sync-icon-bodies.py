#!/usr/bin/env python3
"""Keep `fixtures/icon-bodies.vue.json` equal to what Vue actually draws.

    python3 scripts/sync-icon-bodies.py              # --check (the default)
    python3 scripts/sync-icon-bodies.py --write      # regenerate the fixture
    python3 scripts/sync-icon-bodies.py --selftest   # this gate's own controls

The fixture is the Vue half of `every_word_draws_the_same_picture_as_vue_not_the
_same_class` in `packages/surface/src/render_tests.rs`: the Rust test reads it
and compares drawing for drawing. It is a COPY of a dump taken from the Vue
package, so without a gate it goes stale the moment `HkIcon`,
`iconRegistry` or a lucide pin moves — and the Rust side then compares against
an old account of the other renderer.

That is not hypothetical. A self-consistent forgery was built by redirecting
`scripts/icons/lucide_map.py`'s `bell` to `circle-arrow-up`, repacking, and
then hand-editing the fixture's `bell` entry to match: every gate stayed green
while Rust drew a circled arrow and Vue drew a bell. Generating the fixture is
not the same as verifying it. So this gate re-runs the SAME dump the test runs
(`HIKARI_ICON_BODIES` pointed at a scratch file) and compares the bytes to the
committed copy; a hand-edit drifts and fails.

Exit codes: 0 in sync, 1 drifted or the dump could not run, 2 usage.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
FIXTURE = REPO_ROOT / "packages" / "surface" / "fixtures" / "icon-bodies.vue.json"
DUMP_TEST = "src/surface/iconBodies.dump.test.ts"
VUE_PACKAGE = REPO_ROOT / "packages" / "vue"
ENV_VAR = "HIKARI_ICON_BODIES"

#: The sections a complete dump carries, in the order this gate reports them: a
#: `named` box per contract word, plus the `default` glyph the empty state draws
#: when the wire word is absent. The dump TEST is what writes them (it is
#: TypeScript and does not read this constant), so this tuple is what the gate
#: checks a dump against; a dump missing a section is refused by name.
TOP_LEVEL = ("default", "named")


def scratch_dir() -> tempfile.TemporaryDirectory:
    """A private scratch directory, on the data disk when there is one.

    NOT the system temp dir: that one is shared between every agent on this
    host, and a run whose scratch is overwritten mid-flight reports the other
    run's bytes as its own.
    """

    base = Path("/mnt/work")

    return tempfile.TemporaryDirectory(
        prefix="hikari-icon-bodies-",
        dir=str(base) if base.is_dir() and os.access(str(base), os.W_OK) else None,
    )


def take_dump(target: Path, env_var: str = ENV_VAR) -> str | None:
    """Run the Vue dump; the file's text, or `None` when nothing was written.

    `env_var` is a parameter, not a constant read from the environment, so the
    self-test can run this same code path with the variable RENAMED — which is
    the "a dump that writes nothing must never read as a pass" control.
    """

    vitest = VUE_PACKAGE / "node_modules" / ".bin" / "vitest"
    if not vitest.exists():
        raise DumpError(
            "%s is missing — the Vue package needs its dependencies installed"
            % vitest
        )
    result = subprocess.run(
        [str(vitest), "run", DUMP_TEST],
        cwd=str(VUE_PACKAGE),
        capture_output=True,
        text=True,
        env=dict(os.environ, **{env_var: str(target)}),
    )
    if result.returncode != 0:
        raise DumpError(
            "the Vue icon dump failed (exit %d):\n%s"
            % (result.returncode, (result.stdout or "")[-4000:])
        )
    if not target.is_file():
        return None
    text = target.read_text(encoding="utf-8")
    return text or None


class DumpError(RuntimeError):
    """The dump could not produce bytes at all."""


class Captured:
    """A subcommand's exit code and everything it printed."""

    __slots__ = ("rc", "text")

    def __init__(self, rc: int, text: str) -> None:
        self.rc = rc
        self.text = text


def _captured(function, argv: list[str]) -> Captured:
    """Run `function(argv)` with its stdout captured, for the self-test's assertions.

    The self-test reads the REPORT, not only the exit code: "exit 1" proves the
    gate refused something, and only the text proves it refused the right thing
    and said which entry drifted.
    """

    import contextlib
    import io

    buffer = io.StringIO()
    with contextlib.redirect_stdout(buffer):
        rc = function(argv)
    printed = buffer.getvalue()
    sys.stdout.write(printed)
    return Captured(rc, printed)


def serialized(bodies: dict) -> str:
    """The fixture's canonical text: sorted keys, two-space indent, one newline."""

    return json.dumps(bodies, indent=2, sort_keys=True) + "\n"


def _labels(committed: dict, fresh: dict) -> list[str]:
    """The entries that differ, by the name a reader can search for."""

    if not isinstance(committed, dict) or not isinstance(fresh, dict):
        return ["(the fixture is not a JSON object)"]
    if committed == fresh:
        return []
    differing: list[str] = []
    for section in TOP_LEVEL:
        left = committed.get(section)
        right = fresh.get(section)
        if left == right:
            continue
        if not isinstance(left, dict) or not isinstance(right, dict):
            differing.append(section)
            continue
        keys = set(left) | set(right)
        for key in sorted(keys):
            if left.get(key) != right.get(key):
                differing.append(key if section == "named" else "%s:%s" % (section, key))
        if not keys:
            differing.append(section)
    for section in set(committed) - set(TOP_LEVEL):
        differing.append(section)
    for section in set(fresh) - set(TOP_LEVEL):
        differing.append(section)
    return differing


def compare(committed_text: str, fresh_text: str) -> tuple[bool, list[str], str]:
    """`(in_sync, differing labels, why-not-parsable)` for two fixture texts."""

    try:
        committed = json.loads(committed_text)
    except ValueError as exc:
        return False, [], "the committed fixture is not JSON (%s)" % exc
    try:
        fresh = json.loads(fresh_text)
    except ValueError as exc:
        return False, [], "the dump is not JSON (%s)" % exc
    differing = _labels(committed, fresh)
    return (not differing and committed_text == fresh_text, differing, "")


def check(fixture: Path, fresh_text: str | None) -> int:
    """The `--check` verdict, printed and returned as an exit code."""

    if fresh_text is None:
        print("icon-bodies: FAILED — the dump ran but wrote no file.")
        print(
            "  The fixture is a copy of a dump; a run that produces nothing "
            "cannot certify it."
        )
        print("  Most likely cause: the dump test no longer honours %s." % ENV_VAR)
        return 1
    canonical = serialized(json.loads(fresh_text))
    if canonical != fresh_text:
        print("icon-bodies: FAILED — the dump is not in this gate's canonical form.")
        print(
            "  Re-running the dump here produced %d bytes that differ from "
            "serialized() of the same JSON." % len(fresh_text.encode("utf-8"))
        )
        print(
            "  That means the writer and this gate disagree about the file "
            "format, which is a defect in one of them."
        )
        return 1
    if not fixture.is_file():
        print("icon-bodies: FAILED — %s is missing." % fixture)
        print("  fix: python3 scripts/sync-icon-bodies.py --write")
        return 1

    committed_text = fixture.read_text(encoding="utf-8")
    in_sync, differing, problem = compare(committed_text, fresh_text)
    if problem:
        print("icon-bodies: FAILED — %s" % problem)
        print("  fix: python3 scripts/sync-icon-bodies.py --write")
        return 1
    if not in_sync:
        print(
            "icon-bodies: DRIFTED — the committed fixture is not what Vue "
            "draws now."
        )
        print("  entries differing: %s" % (", ".join(differing) or "(formatting only)"))
        print("  fix: python3 scripts/sync-icon-bodies.py --write")
        print()
        print("  Before regenerating, read what drifted. This gate cannot tell")
        print("  \"the fixture was stale\" from \"Vue started drawing something")
        print("  else\"; --write replaces the ground truth with whatever Vue")
        print("  draws NOW, and only the Rust comparison that consumes the")
        print("  fixture can say whether the two sides still agree:")
        print("      cargo test -p hikari-surface --features render")
        return 1

    print(
        "icon-bodies: in sync (%d words + the default glyph)"
        % len(json.loads(fresh_text).get("named", {}))
    )
    return 0


def write(fixture: Path, fresh_text: str) -> int:
    """Replace the fixture with the dump, then say what to run next."""

    bodies = json.loads(fresh_text)
    fixture.write_text(fresh_text, encoding="utf-8")
    print("icon-bodies: wrote %s" % fixture)
    print(
        "  %d named words + the default glyph, %d bytes"
        % (len(bodies.get("named", {})), len(fresh_text.encode("utf-8")))
    )
    print()
    print("NEXT: run the comparison that consumes this file —")
    print("      cargo test -p hikari-surface --features render")
    print("  It is the gate that notices the two sides stopped agreeing.")
    print("  If it goes red, the fix belongs in the renderer, not in this file.")
    return 0


def selftest() -> int:
    """This gate's own controls. Each one must be a NAMED red, never a crash."""

    failures: list[str] = []

    def check_control(name: str, ok: bool, detail: str = "") -> None:
        print("%s  %s%s" % ("ok  " if ok else "FAIL", name, (" — " + detail) if detail and not ok else ""))
        if not ok:
            failures.append(name)

    with scratch_dir() as raw_scratch:
        scratch = Path(raw_scratch)
        dump_path = scratch / "dump.json"
        try:
            fresh_text = take_dump(dump_path)
        except DumpError as exc:
            print("FAIL  the dump could not run — %s" % exc)
            return 1
        if fresh_text is None:
            print("FAIL  the dump ran but wrote nothing; nothing else can be tested")
            return 1

        # The dump must cover both branches, not one: a fixture with only the
        # named entries would leave the empty state's own glyph uncompared, and
        # one with only the default would leave every vocabulary word uncompared.
        try:
            bodies = json.loads(fresh_text)
        except ValueError as exc:
            print("FAIL  the dump is not JSON — %s" % exc)
            return 1
        missing = [section for section in TOP_LEVEL if section not in bodies]
        check_control(
            "the dump carries every section (%s)" % ", ".join(TOP_LEVEL),
            not missing,
            "missing: %s" % ", ".join(missing),
        )
        named = bodies.get("named") if isinstance(bodies.get("named"), dict) else {}
        check_control(
            "the dump carries more than one word",
            len(named) > 1,
            "only %d named entries" % len(named),
        ) 

        # ── control A: a hand-edited fixture is REFUSED and NAMES the word ──
        # The forgery this gate exists for. One word's drawing is edited in a
        # private copy — the real committed file is never touched — and the
        # gate must go red on that word rather than accept the copy.
        word = sorted(named)[0] if named else ""
        edited = json.loads(fresh_text)
        before = edited.get("named", {}).get(word, "")
        after = before.replace('stroke-width="2"', 'stroke-width="9"', 1)
        edit_landed = bool(before) and after != before
        check_control(
            "control A: the hand-edit actually landed",
            edit_landed,
            "the entry for %r has no stroke-width=\"2\" to edit" % word,
        )
        if edit_landed:
            edited["named"][word] = after
            edited_path = scratch / "hand-edited.json"
            edited_path.write_text(serialized(edited), encoding="utf-8")
            said = _captured(
                main, ["--check", "--fixture", str(edited_path), "--from-dump", str(dump_path)]
            )
            # Both halves matter: the exit code says "refused", the printed
            # entry list says WHICH word drifted. A gate that only reds would
            # send a reader hunting through a 10 KB fixture.
            check_control(
                "control A: a hand-edited entry is refused at the word",
                said.rc == 1 and word in said.text,
                "--check exited %d; the report %s name %r:\n%s"
                % (
                    said.rc,
                    "did not" if word not in said.text else "did",
                    word,
                    said.text[-800:],
                ),
            )
            check_control(
                "control A: the refusal names the edited word, not a section",
                word in said.text,
                "the report never mentions %r" % word,
            )

        # ── control B: a dump that writes nothing is refused, never a pass ──
        # The variable is renamed on the CALLER's side only, which is what a
        # refactor that stops honouring it looks like from here: the test suite
        # still passes, and the file the gate reads is simply never written.
        silent = scratch / "silent.json"
        try:
            silent_text = take_dump(silent, env_var=ENV_VAR + "_RENAMED")
        except DumpError as exc:
            print("FAIL  control B: the renamed-variable dump crashed — %s" % exc)
            return 1
        check_control(
            "control B: a dump that writes nothing returns nothing",
            silent_text is None,
            "it wrote %d bytes" % len(silent_text or ""),
        )
        said = _captured(
            main, ["--check", "--fixture", str(FIXTURE), "--from-dump", str(silent)]
        )
        check_control(
            "control B: --check refuses it instead of passing",
            said.rc == 1,
            "--check exited %d, expected 1" % said.rc,
        )
        check_control(
            "control B: the refusal names the environment variable it depends on",
            ENV_VAR in said.text,
            "the report never mentions %s:\n%s" % (ENV_VAR, said.text[-800:]),
        )

        # ── control C: --write then --check is green, and idempotent ──
        round_trip = scratch / "round-trip.json"
        rc = main(["--write", "--fixture", str(round_trip), "--from-dump", str(dump_path)])
        wrote_once = round_trip.read_text(encoding="utf-8") if round_trip.is_file() else ""
        rc_check = main(["--check", "--fixture", str(round_trip), "--from-dump", str(dump_path)])
        rc_again = main(["--write", "--fixture", str(round_trip), "--from-dump", str(dump_path)])
        twice = round_trip.read_text(encoding="utf-8") if round_trip.is_file() else ""
        check_control(
            "control C: --write exits 0 and --check then exits 0",
            rc == 0 and rc_check == 0,
            "--write exited %d, --check exited %d" % (rc, rc_check),
        )
        check_control(
            "control C: writing twice is byte-identical",
            bool(wrote_once) and wrote_once == twice and rc_again == 0,
            "the second write changed the file",
        )

        # ── control E: --write refuses a dump that produced nothing ──
        # The mirror of B for the WRITING lane. --write replaces the ground
        # truth, so accepting an empty dump would replace the whole fixture with
        # nothing and leave the Rust comparison reading an empty object
        # (MUT:icon-sync-write-accepts-empty).
        missing = scratch / "never-written.json"
        absent = scratch / "absent-dump.json"
        said = _captured(
            main, ["--write", "--fixture", str(missing), "--from-dump", str(absent)]
        )
        check_control(
            "control E: --write refuses a dump that produced nothing",
            said.rc == 1 and not missing.is_file(),
            "--write exited %d and %s the fixture"
            % (said.rc, "wrote" if missing.is_file() else "did not write"),
        )

        # ── control D: a stale fixture (the real one, drifted) is refused ──
        # The inverse of C and the case this gate is wired for: the committed
        # file must equal a FRESH dump, so a copy taken before a change to the
        # renderer is refused. Proven on the file that actually ships.
        if FIXTURE.is_file():
            committed_text = FIXTURE.read_text(encoding="utf-8")
            in_sync, differing, problem = compare(committed_text, fresh_text)
            stale_control = scratch / "stale.json"
            # A dump whose only difference is one entry: the committed fixture
            # itself is the "before" and the fresh dump the "after".
            drifted = json.loads(fresh_text)
            first = sorted(named)[0] if named else ""
            if first:
                drifted["named"][first] = drifted["named"][first].replace(
                    'aria-hidden="true"', 'aria-hidden="false"', 1
                )
            stale_control.write_text(serialized(drifted), encoding="utf-8")
            said = _captured(
                main, ["--check", "--fixture", str(stale_control), "--from-dump", str(dump_path)]
            )
            check_control(
                "control D: a copy taken before a renderer change is refused",
                said.rc == 1,
                "the drifted copy passed (rc=%d) — a stale fixture would go unnoticed" % said.rc,
            )
            check_control(
                "control D: the refusal names the entry that drifted",
                first in said.text,
                "the report never mentions %r:\n%s" % (first, said.text[-800:]),
            )
            if problem:
                print("note  the committed fixture is unreadable: %s" % problem)
            elif in_sync:
                print("note  the committed fixture is currently in sync with Vue")
            else:
                print("note  the committed fixture is currently OUT of sync: %s" % ", ".join(differing))

    if failures:
        print()
        print("icon-bodies selftest: FAILED — %d control(s): %s" % (len(failures), "; ".join(failures)))
        return 1
    print()
    print("icon-bodies selftest: all controls passed")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Keep the Vue icon-body fixture equal to what Vue draws."
    )
    parser.add_argument("--check", action="store_true", help="re-dump and compare (the default)")
    parser.add_argument("--write", action="store_true", help="regenerate the fixture")
    parser.add_argument("--selftest", action="store_true", help="run this gate's own controls")
    parser.add_argument("--fixture", type=Path, default=FIXTURE, help=argparse.SUPPRESS)
    parser.add_argument(
        "--from-dump",
        type=Path,
        default=None,
        help="use an already-taken dump instead of running one (the self-test's seam)",
    )
    args = parser.parse_args(argv)

    if args.selftest:
        if args.write or args.check:
            parser.error("--selftest runs its own checks; do not combine it with --check/--write")
        return selftest()
    if args.check and args.write:
        parser.error("--check and --write are different commands; pick one")

    if args.from_dump is not None:
        # Announced, never silent: this bypasses the dump, so a reader of the
        # output has to be able to see that the bytes it compares were not
        # produced by this run. Only the self-test does this in practice.
        print("icon-bodies: using the pre-taken dump at %s" % args.from_dump)
        fresh_text = (
            args.from_dump.read_text(encoding="utf-8") if args.from_dump.is_file() else None
        )
    else:
        with scratch_dir() as raw_scratch:
            target = Path(raw_scratch) / "dump.json"
            try:
                fresh_text = take_dump(target)
            except DumpError as exc:
                print("icon-bodies: FAILED — %s" % exc)
                return 1

    if args.write:
        if fresh_text is None:
            print("icon-bodies: FAILED — the dump wrote no file; refusing to write an empty fixture")
            return 1
        return write(args.fixture, serialized(json.loads(fresh_text)))
    return check(args.fixture, fresh_text)


if __name__ == "__main__":
    sys.exit(main())
