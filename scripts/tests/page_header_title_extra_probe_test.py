"""Tests for `scripts/page_header_title_extra_probe.py` - the reference arm's identity.

Run:  python3 -m unittest discover -s scripts/tests -p 'page_header_title_extra_probe_test.py'

The probe's `--reference-json` gate ("no cell clips more than the reference
arm") is a gate only if the reference is ANOTHER sheet. The arms used to be
told apart by a path string, and on a trunk that already contains the change
the just recipe's default BASE (origin/master) hands over the very sheet under
test at another path - so the gate compared the sheet with itself and passed.
These tests pin the fix at both layers:

  probe  - sheetId is the sha256 of the compiled CSS. A reference carrying the
           same hash (whatever its path), or no hash at all, is refused with
           exit 2 before a single cell is rendered.
  recipe - `just title-extra-probe` refuses equal hashes with exit 2 and names
           the way out; an explicit pre-merge BASE runs both arms and exits 0.

The probe cases need the repo sass shim only; the recipe cases drive the real
lane (google-chrome + websocket-client + just) and skip when it is absent.

Mutation anchors: MUT:sheet-id (a path-shaped, missing or ignored sheetId goes
red - the same-content-other-path reference must exit 2, never the vacuous 0),
MUT:recipe-hash (a recipe that skips the hash comparison lets the default-BASE
self-comparison through to a measured exit 0), MUT:sheet-path (a --sheet path
is resolved against the cwd - drop the resolve and sass cannot find the sheet),
MUT:modes (--sheet-id next to --probe is refused, not silently reduced to the
hash), MUT:cli (the selftest runs when EXECUTED as a script and reports its
success line).
"""

from __future__ import annotations

import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest import mock

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))

import page_header_title_extra_probe as probe

REPO = probe.REPO_ROOT
PROBE = SCRIPTS / "page_header_title_extra_probe.py"
SHEET = REPO / "packages" / "vue" / "src" / "components" / "HkPageHeader.scss"
HASH_RE = re.compile(r"sha256:[0-9a-f]{64}")


def _sass() -> bool:
    return probe.SASS_BIN.exists()


def _lane() -> bool:
    """The manual lane's prerequisites: chrome, websocket-client, sass, just."""
    try:
        import websocket  # noqa: F401
    except ImportError:
        return False
    return bool(shutil.which("google-chrome")) and bool(shutil.which("just")) and _sass()


def _tail(res: subprocess.CompletedProcess) -> str:
    return res.stdout[-1200:] + res.stderr[-800:]


class SheetIdentity(unittest.TestCase):
    """MUT:sheet-id - an arm is its compiled CSS, never its path."""

    def setUp(self):
        if not _sass():
            self.skipTest("repo sass binary not installed")

    def test_same_sheet_at_another_path_has_the_same_hash(self):
        shipped = probe.sheet_hash(probe.compile_sheets(None))
        self.assertRegex(shipped, HASH_RE)
        with tempfile.TemporaryDirectory() as tmp:
            copy = Path(tmp) / "HkPageHeader.scss"
            shutil.copyfile(SHEET, copy)
            self.assertEqual(probe.sheet_hash(probe.compile_sheets(copy)), shipped)
            copy.write_text(SHEET.read_text(encoding="utf-8") + "\n.hk-probe-mut{color:red}\n", encoding="utf-8")
            self.assertNotEqual(probe.sheet_hash(probe.compile_sheets(copy)), shipped)

    @staticmethod
    def _reference(tmp: str, sheet_id, arm: str = "sheet=/elsewhere/HkPageHeader.scss") -> Path:
        path = Path(tmp) / "before.json"
        path.write_text(json.dumps({"arm": arm, "sheetId": sheet_id, "rows": []}), encoding="utf-8")
        return path

    @staticmethod
    def _probe_against(reference: Path, out: Path) -> tuple[int, str]:
        """The shipped arm against `reference`, with Chrome made impossible:"""
        buf = io.StringIO()
        with redirect_stdout(buf), mock.patch.object(
            probe, "capture", side_effect=AssertionError("a refused reference must not reach Chrome")
        ):
            rc = probe.main(["--probe", "--json", str(out), "--reference-json", str(reference)])
        return rc, buf.getvalue()

    def test_reference_with_this_hash_is_refused_before_any_measurement(self):
        # The live shape: `git show BASE:... > $ref/HkPageHeader.scss` on a
        # trunk that contains the change. Path differs, content does not.
        # MUT:sheet-id
        shipped = probe.sheet_hash(probe.compile_sheets(None))
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "after.json"
            rc, text = self._probe_against(self._reference(tmp, shipped), out)
            self.assertEqual(rc, 2, text)
            self.assertIn("REFERENCE REFUSED", text)
            self.assertIn(f"same sheet ({shipped})", text)
            self.assertNotIn("resolved font", text)  # the matrix table never printed
            record = json.loads(out.read_text(encoding="utf-8"))
            self.assertEqual(record["sheetId"], shipped)
            self.assertEqual(record["rows"], [])
            self.assertEqual(len(record["clipRegressions"]), 1)

    def test_reference_without_a_hash_is_refused(self):
        # A JSON from before sheetId was a hash (a path label), one with no
        # sheetId at all, and an empty one: none can prove a different sheet.
        with tempfile.TemporaryDirectory() as tmp:
            for legacy in ("sheet=repo (components/HkPageHeader.scss)", None, ""):
                rc, text = self._probe_against(
                    self._reference(tmp, legacy, arm="sheet=repo (components/HkPageHeader.scss)"),
                    Path(tmp) / "after.json",
                )
                self.assertEqual(rc, 2, (legacy, text))
                self.assertIn("no content hash", text)

    def test_sheet_id_mode_prints_the_hash_and_nothing_else(self):
        buf = io.StringIO()
        with redirect_stdout(buf):
            self.assertEqual(probe.main(["--sheet-id"]), 0)
        self.assertEqual(len(buf.getvalue().splitlines()), 1)
        self.assertRegex(buf.getvalue().strip(), HASH_RE)
        with tempfile.TemporaryDirectory() as tmp:
            copy = Path(tmp) / "HkPageHeader.scss"
            shutil.copyfile(SHEET, copy)
            other = io.StringIO()
            with redirect_stdout(other):
                self.assertEqual(probe.main(["--sheet-id", "--sheet", str(copy)]), 0)
            self.assertEqual(other.getvalue(), buf.getvalue())

    def test_relative_sheet_path_resolves_against_the_cwd(self):
        # MUT:sheet-path - `--sheet` is cwd-relative. Without the resolve in
        # compile_sheets() the relative path reaches sass's temp entry, which
        # resolves it against ITS directory and then the load path - neither
        # holds the sheet - and the compile dies with "Can't find stylesheet
        # to import" (exit 2). Both the repo root and a sub-directory of it
        # are covered: the base is the cwd, not the repo.
        absolute = io.StringIO()
        with redirect_stdout(absolute):
            self.assertEqual(probe.main(["--sheet-id", "--sheet", str(SHEET)]), 0)
        self.assertRegex(absolute.getvalue().strip(), HASH_RE)
        cases = (
            (REPO, "packages/vue/src/components/HkPageHeader.scss"),
            (REPO / "packages" / "vue", "src/components/HkPageHeader.scss"),
        )
        for cwd, relative in cases:
            with self.subTest(cwd=cwd):
                previous = os.getcwd()
                os.chdir(cwd)
                try:
                    out = io.StringIO()
                    with redirect_stdout(out):
                        rc = probe.main(["--sheet-id", "--sheet", relative])
                finally:
                    os.chdir(previous)
                self.assertEqual(rc, 0)
                self.assertEqual(out.getvalue(), absolute.getvalue())


class Cli(unittest.TestCase):
    """MUT:cli - the selftest success line is greppable and the dispatch runs."""

    def test_selftest_success_line(self):
        res = subprocess.run(
            [sys.executable, str(PROBE), "--selftest"], capture_output=True, text=True, timeout=300,
        )
        self.assertEqual(res.returncode, 0, res.stderr[-800:])
        self.assertRegex(res.stdout, r"^page-header-title-extra selftest: OK \(\d+ checks\)")

    def test_no_mode_prints_help_and_exits_two(self):
        out = io.StringIO()
        with redirect_stdout(out):
            rc = probe.main([])
        self.assertEqual(rc, 2)
        self.assertIn("--sheet-id", out.getvalue())

    def test_modes_are_mutually_exclusive(self):
        # MUT:modes - --sheet-id next to --probe used to print the hash and
        # exit 0 with the measurement silently dropped; argparse now refuses
        # the pair with its usage (exit 2).
        pairs = (["--sheet-id", "--probe"], ["--selftest", "--probe"], ["--selftest", "--sheet-id"])
        for pair in pairs:
            with self.subTest(pair=pair), redirect_stderr(io.StringIO()):
                try:
                    rc = probe.main(pair)
                except SystemExit as stopped:
                    self.assertEqual(stopped.code, 2)
                else:
                    self.fail(f"{pair} was accepted together (exit {rc})")


class Recipe(unittest.TestCase):
    """MUT:recipe-hash - `just title-extra-probe` refuses a self-comparison."""

    @classmethod
    def setUpClass(cls):
        if not _lane():
            raise unittest.SkipTest(
                "manual lane not installed: needs google-chrome + websocket-client + the repo sass shim + just")

    @staticmethod
    def _just(base: str | None) -> subprocess.CompletedProcess:
        env = {k: v for k, v in os.environ.items() if k != "BASE"}
        if base is not None:
            env["BASE"] = base
        return subprocess.run(["just", "title-extra-probe"], cwd=REPO, env=env,
                              capture_output=True, text=True, timeout=900)

    def test_default_base_on_a_trunk_that_contains_the_sheet_is_refused(self):
        # The default BASE is origin/master. On master - any tree whose sheet
        # is the trunk's - that is the sheet under test: the recipe must exit
        # 2 BEFORE measuring, and the message must say why and the way out.
        same = subprocess.run(
            ["git", "diff", "--quiet", "origin/master", "--", str(SHEET)], cwd=REPO,
        ).returncode == 0
        if not same:
            self.skipTest("the working sheet differs from origin/master: the default BASE is a genuine other sheet here")
        res = self._just(None)
        self.assertEqual(res.returncode, 2, _tail(res))
        text = res.stdout + res.stderr
        self.assertIn("BASE=origin/master", text)
        self.assertIn("master", text)
        self.assertIn("BASE=<pre-merge commit>", text)
        self.assertRegex(text, HASH_RE)
        self.assertNotIn("probe - sheet=", text)  # nothing was measured

    def test_same_sheet_at_another_path_as_reference_is_refused(self):
        # The probe layer, end to end: a REAL reference run of the shipped
        # sheet from a copy path, then the shipped arm against it. Before the
        # hash this exited 0 with "no cell clips more than the reference".
        with tempfile.TemporaryDirectory() as tmp:
            copy = Path(tmp) / "HkPageHeader.scss"
            shutil.copyfile(SHEET, copy)
            before, after = Path(tmp) / "before.json", Path(tmp) / "after.json"
            ref = subprocess.run(
                [sys.executable, str(PROBE), "--probe", "--sheet", str(copy), "--allow-clip", "--json", str(before)],
                cwd=REPO, capture_output=True, text=True, timeout=600,
            )
            self.assertEqual(ref.returncode, 0, _tail(ref))
            res = subprocess.run(
                [sys.executable, str(PROBE), "--probe", "--json", str(after), "--reference-json", str(before)],
                cwd=REPO, capture_output=True, text=True, timeout=600,
            )
            self.assertEqual(res.returncode, 2, _tail(res))
            self.assertIn("REFERENCE REFUSED", res.stdout)
            self.assertIn("same sheet", res.stdout)
            self.assertEqual(json.loads(after.read_text(encoding="utf-8"))["rows"], [])

    def test_explicit_pre_merge_base_runs_both_arms_and_passes(self):
        # The way out the refusal names: BASE=<the commit before the sheet's
        # last change>. The reference is then another sheet (the pristine one
        # clips - announced), the shipped arm is compared cell by cell, and
        # nothing clips more than before. If this reddens with a clip
        # REGRESSION line, the sheet regressed against its previous version:
        # that is the lane working, not the recipe failing. MUT:recipe-hash
        last = subprocess.run(
            ["git", "log", "-1", "--format=%H", "--", str(SHEET)], cwd=REPO,
            capture_output=True, text=True, check=True,
        ).stdout.strip()
        base = subprocess.run(
            ["git", "rev-parse", "--verify", f"{last}^"], cwd=REPO, capture_output=True, text=True,
        ).stdout.strip()
        if not base:
            self.skipTest("the sheet's last commit has no parent (shallow clone)")
        res = self._just(base)
        self.assertEqual(res.returncode, 0, _tail(res))
        ids = re.findall(r"^sheetId (sha256:[0-9a-f]{64})", res.stdout, re.M)
        self.assertEqual(len(ids), 2, res.stdout[:2000])
        self.assertNotEqual(ids[0], ids[1])
        self.assertIn("clip check: no cell clips more than the reference arm", res.stdout)
        self.assertIn("and nothing is clipped", res.stdout)


if __name__ == "__main__":
    unittest.main()
