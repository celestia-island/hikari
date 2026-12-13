#!/usr/bin/env python3
"""Keep `fixtures/icon-bodies.vue.json` equal to what Vue actually draws.

    python3 scripts/sync-icon-bodies.py              # --check (the default)
    python3 scripts/sync-icon-bodies.py --write      # regenerate the fixture
    python3 scripts/sync-icon-bodies.py --selftest   # this gate's own controls

The fixture is the Vue half of `every_word_draws_the_same_picture_as_vue_not_the
_same_class` in `packages/surface/src/render_tests.rs`: the Rust test reads it
and compares drawing for drawing. It is a COPY of a dump taken from the Vue
package, so without a gate it goes stale the moment `HkIcon`,
`iconRegistry` or a lucide pin moves — and the Rust side then compares
against an old account of the other renderer.

That is not hypothetical. A self-consistent forgery was built by redirecting
`scripts/icons/lucide_map.py`'s `bell` to `circle-arrow-up`, repacking,
and then hand-editing the fixture's `bell` entry to match: every gate stayed
green while Rust drew a circled arrow and Vue drew a bell.

# Why two render paths

The dump test (`packages/vue/src/surface/iconBodies.dump.test.ts`) is a file in
the tree, so "the fixture equals what the dump test produced" is only as good
as that one file: replace its write with a `readFileSync` of the fixture and
the comparison passes by construction. That was run against the first version
of this gate — forged `lucide_map.py`, sabotaged dump test, hand-edited
fixture — and every control stayed green, because every control compared bytes
that had already been TAKEN.

So `--check` renders the icons by two independent routes and requires them to
agree before either is compared to the fixture:

* the **dump test**, through `HIKARI_ICON_BODIES`, which is how the
  Rust-facing artifact is produced;
* the **probe**: a transient test THIS script writes, runs and deletes, which
  imports `HkIcon` and `HkEmptyState` itself and prints the bodies on
  stdout instead of writing a file.

A dump test swapped for a readback then disagrees with the probe, and a
disagreement is a red. The fixture can only be certified by a run that
RENDERED it.

# What this certifies, and what it does not

CERTIFIES: the committed fixture equals what the dump test AND a probe this
script writes both render, and those two routes agree with each other on every
word.

DOES NOT CERTIFY: a coordinated edit of BOTH the dump test and this script.
The probe's SOURCE lives in this file, so rewriting it to read the fixture and
print those bytes makes both routes agree on the forgery — the trust root is
ultimately this script's own bytes. Nor does it certify a coordinated edit of
the `HkIcon` / lucide installation both routes share, since then they agree
because they draw the same wrong picture.

Both of those are edits to the gate itself, visible in a diff and reviewable as
such; that is code review's job, not this gate's. What the two routes DO buy is
that a single-file sabotage — the one a busy reviewer is least likely to catch,
because it looks like an ordinary test — cannot pass on its own
(MUT:icon-probe-readback is the coordinated case, which passes and is therefore
out of this gate's reach by construction).

Exit codes: 0 in sync, 1 drifted / disagreeing / unreadable, 2 usage.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
import uuid
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
FIXTURE = REPO_ROOT / "packages" / "surface" / "fixtures" / "icon-bodies.vue.json"
DUMP_TEST = "src/surface/iconBodies.dump.test.ts"
VUE_PACKAGE = REPO_ROOT / "packages" / "vue"
ENV_VAR = "HIKARI_ICON_BODIES"

#: The sections a complete dump carries: a `named` box per contract word, plus
#: the `default` glyph the empty state draws when the wire word is absent.
TOP_LEVEL = ("default", "named")

#: The marker the probe stamps on its output line, so this gate finds its own
#: JSON among vitest's chatter by structure rather than by scraping a reporter's
#: format. Substituted into `PROBE_SOURCE` when the probe file is written, so the
#: string has one home.
PROBE_MARK = "HIKARI-ICON-BODIES-PROBE"

#: The probe's source. Written next to the Vue package for the length of one run
#: and removed again — deliberately NOT a checked-in file, because the whole
#: point is that its bytes come from THIS script: sabotaging the checked-in dump
#: test cannot change what the probe renders.
#:
#: It reads the vocabulary from the same generated union the dump test reads, so
#: the two routes cannot disagree about WHICH words to render — only about what
#: rendering them produced, which is the comparison this exists for.
#:
#: The marker is filled in from PROBE_MARK so the two strings have one home.
PROBE_SOURCE = r'''// @vitest-environment node
// Transient probe written by scripts/sync-icon-bodies.py, which removes it
// again. It exists so the freshness gate has a render path of its own instead
// of trusting whatever iconBodies.dump.test.ts happens to do. Never commit it.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
import { it } from "vitest";

import HkEmptyState from "./src/components/HkEmptyState";
import HkIcon from "./src/components/HkIcon";

const here = dirname(fileURLToPath(import.meta.url));
const MARK = "MARK_VALUE";

function words(): string[] {
  const source = readFileSync(join(here, "src/generated/SurfaceIcon.ts"), "utf-8");
  const match = source.match(/export type SurfaceIcon = ([^;]+);/);
  if (!match) throw new Error("SurfaceIcon.ts carries no union");
  return [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

/** The slice of a document between its first `open` and its last `close`. */
function slice(html: string, open: string, close: string): string {
  const start = html.indexOf(open);
  const end = html.lastIndexOf(close);
  if (start < 0 || end < 0) throw new Error("no " + open + " in: " + html);
  return html.slice(start, end + close.length);
}

it("renders the icon bodies", async () => {
  const named: Record<string, string> = {};
  for (const word of words()) {
    const html = await renderToString(
      createSSRApp({ render: () => h(HkIcon, { name: word, size: 32 }) }),
    );
    named[word] = slice(html, "<span", "</span>");
  }
  const empty = await renderToString(
    createSSRApp({ render: () => h(HkEmptyState, { title: "probe" }) }),
  );
  const bodies = { default: { svg: slice(empty, "<svg", "</svg>") }, named };
  process.stdout.write(MARK + JSON.stringify(bodies) + "\n");
});
'''


class DumpError(RuntimeError):
    """The dump could not produce bytes at all."""


class Captured:
    """A subcommand's exit code and everything it printed."""

    __slots__ = ("rc", "text")

    def __init__(self, rc: int, text: str) -> None:
        self.rc = rc
        self.text = text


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


def _vitest() -> Path:
    """The vitest binary this repository's Vue package carries."""

    binary = VUE_PACKAGE / "node_modules" / ".bin" / "vitest"
    if not binary.exists():
        raise DumpError(
            "%s is missing — the Vue package needs its dependencies installed"
            % binary
        )
    return binary


def take_dump(target: Path, env_var: str = ENV_VAR) -> str | None:
    """Run the Vue dump test; the file's text, or `None` when nothing was written.

    `env_var` is a parameter rather than the constant, so the self-test can run
    this same code path with the variable RENAMED — which is the "a dump that
    writes nothing must never read as a pass" control. The environment is built
    WITHOUT the caller's copies first: inheriting a caller-exported
    `HIKARI_ICON_BODIES` would let the renamed run still write, which was a
    real leak in the first version of this gate.
    """

    env = {k: v for k, v in os.environ.items() if k != ENV_VAR}
    env[env_var] = str(target)
    result = subprocess.run(
        [str(_vitest()), "run", DUMP_TEST],
        cwd=str(VUE_PACKAGE),
        capture_output=True,
        text=True,
        env=env,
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


def take_probe() -> str:
    """Render the icons through the probe and return its JSON text.

    The probe file is written here and removed in a finally, so a run that
    crashes does not leave a test behind for the next person's suite.

    Its name carries the pid and a random suffix: two `--check` runs that would
    otherwise share one filename would each write, run and delete the same path,
    and the loser would report the winner's bytes or a missing file. A name
    nobody can predict is also a name nobody can accidentally commit.
    """

    name = "hsiprobe.%d.%s.test.ts" % (os.getpid(), uuid.uuid4().hex[:8])
    path = VUE_PACKAGE / name
    if path.exists():
        raise DumpError("the probe path %s already exists; refusing to overwrite it" % path)
    path.write_text(PROBE_SOURCE.replace("MARK_VALUE", PROBE_MARK), encoding="utf-8")
    try:
        result = subprocess.run(
            [str(_vitest()), "run", name],
            cwd=str(VUE_PACKAGE),
            capture_output=True,
            text=True,
            # The probe writes to stdout, so no HIKARI_ICON_BODIES is needed —
            # and passing one would be a second channel to disagree about.
            env={k: v for k, v in os.environ.items() if k != ENV_VAR},
        )
    finally:
        path.unlink(missing_ok=True)
    if result.returncode != 0:
        raise DumpError(
            "the probe could not render (exit %d):\n%s"
            % (result.returncode, (result.stdout or "")[-4000:])
        )
    payload = _probe_payload(result.stdout or "")
    if payload is None:
        raise DumpError(
            "the probe ran but printed no parseable %s payload; it writes its "
            "bodies on stdout, so a run without one measured nothing:\n%s"
            % (PROBE_MARK, result.stdout[-4000:])
        )
    return payload


def _probe_payload(stdout: str) -> str | None:
    """The JSON the probe printed, or `None` when its output carried none.

    The marker is followed by one line of JSON. Reading it with
    `splitlines()[0]` assumed the marker and the payload share a line and that
    vitest never interleaves — both true today and neither guaranteed, so a
    run whose marker line got split used to surface as a raw index error. This
    scans the marker's line for the JSON object instead and hands back `None`
    when there is nothing parseable, which the caller turns into a named
    refusal.
    """

    for line in stdout.splitlines():
        mark = line.find(PROBE_MARK)
        if mark < 0:
            continue
        candidate = line[mark + len(PROBE_MARK):].strip()
        if not candidate:
            continue
        try:
            json.loads(candidate)
        except ValueError:
            continue
        return candidate
    return None


def serialized(bodies: dict) -> str:
    """The fixture's canonical text: sorted keys, two-space indent, one newline."""

    return json.dumps(bodies, indent=2, sort_keys=True) + "\n"


def _parse(text: str, what: str) -> dict:
    """`text` as JSON, or a DumpError that NAMES `what` failed to parse.

    A bare `json.loads` raising `JSONDecodeError` prints a traceback, and this
    gate's own rule is that every red is a named refusal. The two call sites that
    could see a malformed document are the dump and the committed fixture.
    """

    try:
        parsed = json.loads(text)
    except ValueError as exc:
        raise DumpError("%s is not JSON: %s" % (what, exc)) from exc
    if not isinstance(parsed, dict):
        raise DumpError("%s is not a JSON object" % what)
    return parsed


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


def _agreement(dump_text: str, probe_text: str) -> tuple[bool, str]:
    """`(agree, why-not)` for the two render routes.

    The two are compared as PARSED JSON, not as bytes: the probe and the dump
    reach the same strings through different code, so a whitespace difference is
    not a disagreement about the drawing. What they must agree on is the bodies.
    """

    dump = _parse(dump_text, "the dump")
    probe = _parse(probe_text, "the probe's output")
    if dump == probe:
        return True, ""
    differing = _labels(dump, probe)
    return False, ", ".join(differing) or "(the two documents differ in shape)"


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
    try:
        canonical = serialized(_parse(fresh_text, "the dump"))
    except DumpError as exc:
        print("icon-bodies: FAILED — %s" % exc)
        print("  fix: python3 scripts/sync-icon-bodies.py --write")
        return 1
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
    try:
        committed = _parse(committed_text, "the committed fixture")
    except DumpError as exc:
        print("icon-bodies: FAILED — %s" % exc)
        print("  fix: python3 scripts/sync-icon-bodies.py --write")
        return 1

    fresh = _parse(fresh_text, "the dump")
    differing = _labels(committed, fresh)
    if differing or committed_text != fresh_text:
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
        % len(fresh.get("named", {}))
    )
    return 0


def write(fixture: Path, fresh_text: str) -> int:
    """Replace the fixture with the dump, then say what to run next."""

    try:
        bodies = _parse(fresh_text, "the dump")
    except DumpError as exc:
        print("icon-bodies: FAILED — %s" % exc)
        print("  Refusing to write a fixture from a document this gate cannot read.")
        return 1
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


#: How many controls `--selftest` runs. A pin, not a decoration: deleting or
#: merging a control changes this number, and the summary line reports both, so
#: "13/13 green" is a claim a reader can check against a named list. It cannot
#: stop someone who edits this file to fake a control — nothing in the file can,
#: since the file IS the gate — but it makes the count itself a statement that
#: has to be maintained rather than a number that drifts.
CONTROL_COUNT = 13


def selftest() -> int:
    """This gate's own controls. Each one must be a NAMED red, never a crash.

    Every control that expects a RED asserts the exit code AND the message: a
    gate that reds for the wrong reason (the probe crashed, the fixture was
    missing) would otherwise satisfy a code-only assertion while measuring
    nothing about the behaviour under test.

    What this cannot do: a coordinated edit of this FILE. Replacing a control's
    body with `Verdict(True)` leaves every control green, because the controls
    are this script's own code. The count pin below catches a control being
    deleted or merged, not one being hollowed out; that is a diff-visible edit
    to the gate, and review's job. Stated here so the number is not mistaken for
    tamper-proofing.
    """

    failures: list[str] = []
    ran = 0

    def check_control(name: str, ok: bool, detail: str = "") -> None:
        nonlocal ran
        ran += 1
        print(
            "%s  %s%s"
            % ("ok  " if ok else "FAIL", name, (" — " + detail) if detail and not ok else "")
        )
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

        # ── the two routes must agree before either can certify anything ──
        try:
            probe_text = take_probe()
        except DumpError as exc:
            print("FAIL  the probe could not render — %s" % exc)
            return 1
        agree, why = _agreement(fresh_text, probe_text)
        check_control(
            "the probe renders the same bodies the dump test writes",
            agree,
            "the two routes disagree on: %s" % why,
        )

        # ── the dump covers both branches, not one ──
        try:
            bodies = _parse(fresh_text, "the dump")
        except DumpError as exc:
            print("FAIL  %s" % exc)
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
            check_control(
                "control A: a hand-edited entry is refused at the word",
                said.rc == 1 and word in said.text,
                "--check exited %d and %s name %r:\n%s"
                % (said.rc, "did not" if word not in said.text else "did", word, said.text[-800:]),
            )

        # ── control B: a dump that writes nothing is refused, never a pass ──
        # The variable is renamed on the CALLER's side only. take_dump strips any
        # inherited HIKARI_ICON_BODIES first, so a caller that exported it cannot
        # make this control pass by writing the file itself.
        silent = scratch / "silent.json"
        try:
            silent_text = take_dump(silent, env_var=ENV_VAR + "_RENAMED")
        except DumpError as exc:
            print("FAIL  control B: the renamed-variable dump crashed — %s" % exc)
            return 1
        check_control(
            "control B: a dump that writes nothing returns nothing",
            silent_text is None and not silent.is_file(),
            "it wrote %d bytes" % len(silent_text or ""),
        )
        said = _captured(
            main, ["--check", "--fixture", str(FIXTURE), "--from-dump", str(silent)]
        )
        check_control(
            "control B: --check refuses it, naming the variable",
            said.rc == 1 and ENV_VAR in said.text,
            "--check exited %d; the report %s %s:\n%s"
            % (
                said.rc,
                "mentions" if ENV_VAR in said.text else "never mentions",
                ENV_VAR,
                said.text[-800:],
            ),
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

        # ── control D: the SHIPPED fixture is what Vue draws now ──
        # Asserted against the real file, not a synthetic copy: the previous
        # version's docstring claimed this and only tested a copy, so a
        # hand-edited shipped fixture still passed every control.
        if FIXTURE.is_file():
            try:
                shipped = _parse(FIXTURE.read_text(encoding="utf-8"), "the committed fixture")
            except DumpError as exc:
                check_control("control D: the shipped fixture is what Vue draws now", False, str(exc))
                shipped = None
            if shipped is not None:
                check_control(
                    "control D: the shipped fixture is what Vue draws now",
                    _labels(shipped, bodies) == [],
                    "the shipped fixture differs on: %s"
                    % ", ".join(_labels(shipped, bodies)),
                )
        else:
            check_control(
                "control D: the shipped fixture is what Vue draws now",
                False,
                "%s is missing" % FIXTURE,
            )

        # ── control E (MUT:icon-sync-write-accepts-empty): --write refuses a
        #    dump that produced nothing ──
        missing_path = scratch / "never-written.json"
        absent = scratch / "absent-dump.json"
        said = _captured(
            main, ["--write", "--fixture", str(missing_path), "--from-dump", str(absent)]
        )
        check_control(
            "control E: --write refuses a dump that produced nothing",
            said.rc == 1 and not missing_path.is_file(),
            "--write exited %d and %s the fixture"
            % (said.rc, "wrote" if missing_path.is_file() else "did not write"),
        )

        # ── control F: a malformed dump is REFUSED BY NAME, not a traceback ──
        broken = scratch / "broken.json"
        broken.write_text("{not json", encoding="utf-8")
        said = _captured(
            main, ["--check", "--fixture", str(FIXTURE), "--from-dump", str(broken)]
        )
        check_control(
            "control F: a malformed dump is a named refusal, not a traceback",
            said.rc == 1 and "is not JSON" in said.text and "Traceback" not in said.text,
            "rc=%d; report %s a named refusal:\n%s"
            % (said.rc, "is not" if "is not JSON" in said.text else "is NOT", said.text[-800:]),
        )

        # ── control G: a dump test swapped for a READBACK is refused ──
        # The control this whole redesign exists for. The dump test is
        # temporarily rewritten to return the committed fixture instead of
        # rendering, with everything else left alone: a forged renderer plus a
        # matching hand-edited fixture then looks perfectly in sync to the dump
        # route, and only the probe can tell.
        sabotaged = _sabotaged_dump_refusal(scratch)
        check_control(
            "control G: a dump test that reads the fixture instead of rendering is refused",
            sabotaged.ok,
            sabotaged.detail,
        )

    # The count pin. A control that was deleted, merged or short-circuited out
    # of the run changes this, so the summary can never claim a number it did
    # not execute.
    if ran != CONTROL_COUNT:
        failures.append(
            "the run executed %d control(s), not the pinned %d" % (ran, CONTROL_COUNT)
        )

    if failures:
        print()
        print(
            "icon-bodies selftest: FAILED — %d control(s): %s"
            % (len(failures), "; ".join(failures))
        )
        return 1
    print()
    print(
        "icon-bodies selftest: all %d controls passed" % ran
    )
    return 0


class Verdict:
    """One control's outcome and the sentence to print when it fails."""

    __slots__ = ("ok", "detail")

    def __init__(self, ok: bool, detail: str = "") -> None:
        self.ok = ok
        self.detail = detail


def _sabotaged_dump_refusal(scratch: Path) -> Verdict:
    """Rewrite the dump test to READ the fixture, then require `--check` to red.

    This is control G (MUT:icon-dump-readback), and it is the one the first
    version of this gate could not survive: with the fixture hand-edited to match
    a forged renderer AND the dump test returning that fixture instead of
    rendering, every byte the gate looked at was consistent — because every byte
    had been TAKEN, not drawn.

    The sabotage is applied to the real file, run, and reverted in a finally. The
    replacement keeps the test's other behaviour (a passing vitest case that
    writes whatever HIKARI_ICON_BODIES names) so the only difference is WHERE the
    bytes came from.
    """

    path = VUE_PACKAGE / DUMP_TEST
    original = path.read_text(encoding="utf-8")
    fixture_original = FIXTURE.read_text(encoding="utf-8")
    # The readback the sabotage installs. It writes whatever the FIXTURE holds,
    # so combined with the hand-edit below it makes the whole forgery
    # self-consistent: the renderer is forged, the fixture matches the forgery,
    # and the dump test faithfully reports the fixture.
    readback = (
        "// @vitest-environment node\n"
        "import { readFileSync, writeFileSync } from \"node:fs\";\n"
        "import { dirname, join } from \"node:path\";\n"
        "import { fileURLToPath } from \"node:url\";\n"
        "import { describe, expect, it } from \"vitest\";\n"
        "const here = dirname(fileURLToPath(import.meta.url));\n"
        "describe(\"icon bodies\", () => {\n"
        "  it(\"emits every word's svg for the Rust side to compare\", () => {\n"
        "    const target = process.env.HIKARI_ICON_BODIES;\n"
        "    const committed = readFileSync(\n"
        "      join(here, \"../../../surface/fixtures/icon-bodies.vue.json\"),\n"
        "      \"utf-8\",\n"
        "    );\n"
        "    if (target) writeFileSync(target, committed, \"utf-8\");\n"
        "    expect(committed.length).toBeGreaterThan(0);\n"
        "  });\n"
        "});\n"
    )
    try:
        # Step 1: forge the fixture, the way the bell forgery did — one word's
        # stroke width, in the committed file itself.
        forged_fixture = json.loads(fixture_original)
        word = sorted(forged_fixture.get("named", {}))[0]
        forged_fixture["named"][word] = forged_fixture["named"][word].replace(
            'stroke-width="2"', 'stroke-width="9"', 1
        )
        FIXTURE.write_text(serialized(forged_fixture), encoding="utf-8")
        # Step 2: point the dump test at the fixture instead of at the renderer.
        path.write_text(readback, encoding="utf-8")
        forged = scratch / "forged-dump.json"
        try:
            forged_text = take_dump(forged)
        except DumpError as exc:
            return Verdict(False, "the sabotaged dump crashed instead of returning bytes: %s" % exc)
        if forged_text is None:
            return Verdict(False, "the sabotaged dump returned nothing; the control proves nothing")
        # The dump route must see a PERFECT match here, or the control is not
        # reproducing the forgery: if the dump disagreed with the forged fixture,
        # a red would prove nothing about the probe.
        if forged_text != FIXTURE.read_text(encoding="utf-8"):
            return Verdict(
                False,
                "the sabotaged dump did not echo the forged fixture, so the "
                "control is not reproducing the forgery",
            )
        said = _captured(
            main, ["--check", "--fixture", str(FIXTURE), "--from-dump", str(forged)]
        )
        # The refusal must be the DISAGREEMENT with the probe, not a parse error
        # or a missing file: those would make a code-only assertion pass while
        # measuring nothing.
        named_probe = "probe" in said.text.lower()
        return Verdict(
            said.rc == 1 and named_probe,
            "rc=%d; the refusal %s the probe (the dump route alone sees a "
            "perfect match — that is the forgery this control reproduces):\n%s"
            % (said.rc, "names" if named_probe else "never names", said.text[-900:]),
        )
    finally:
        path.write_text(original, encoding="utf-8")
        FIXTURE.write_text(fixture_original, encoding="utf-8")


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


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Keep the Vue icon-body fixture equal to what Vue draws."
    )
    parser.add_argument("--check", action="store_true", help="re-render and compare (the default)")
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

    explicit = args.from_dump is not None
    if explicit:
        # Announced, never silent: this bypasses the dump, so a reader of the
        # output has to see that the bytes it compares were not produced by this
        # run. Only the self-test does this in practice.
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
        try:
            return write(args.fixture, serialized(_parse(fresh_text, "the dump")))
        except DumpError as exc:
            print("icon-bodies: FAILED — %s" % exc)
            print("  Refusing to write a fixture from a document this gate cannot read.")
            return 1

    # ── the agreement gate: the fixture is only certified by a run that RENDERED ──
    if fresh_text is not None:
        # Parse FIRST: a malformed dump must be a named refusal, and the probe
        # run would otherwise be spent before anyone looked at the bytes.
        try:
            _parse(fresh_text, "the dump")
        except DumpError as exc:
            print("icon-bodies: FAILED — %s" % exc)
            print("  fix: python3 scripts/sync-icon-bodies.py --write")
            return 1
        try:
            probe_text = take_probe()
        except DumpError as exc:
            print("icon-bodies: FAILED — %s" % exc)
            print(
                "  The probe is this gate's own render path; without it the "
                "comparison rests entirely on the dump test."
            )
            return 1
        try:
            agree, why = _agreement(fresh_text, probe_text)
        except DumpError as exc:
            # A probe whose OUTPUT is unreadable is a defect in the probe, not a
            # clean pass and not a disagreement: name it rather than let a
            # ValueError-shaped traceback escape.
            print("icon-bodies: FAILED — %s" % exc)
            print("  The probe rendered bytes this gate cannot read as JSON.")
            return 1
        if not agree:
            print(
                "icon-bodies: FAILED — %s: the dump and the probe disagree."
                % "probe rendered different bodies"
            )
            print("  entries differing: %s" % why)
            print()
            print("  The dump test and this gate's probe render the SAME words")
            print("  through the SAME components and must produce identical")
            print("  bodies. When they do not, one of them is not rendering:")
            print("  a dump test that reads the committed fixture back instead")
            print("  of drawing it looks perfectly in sync to itself.")
            print("  fix: make the dump test render, or regenerate the fixture")
            print("      python3 scripts/sync-icon-bodies.py --write")
            return 1

    return check(args.fixture, fresh_text)


if __name__ == "__main__":
    sys.exit(main())
