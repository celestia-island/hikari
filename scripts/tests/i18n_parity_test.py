"""Tests for `scripts/i18n_parity.py` (the Vue↔Rust i18n bundle ratchet).

Run:  python3 -m unittest discover -s scripts/tests -p 'i18n_parity_test.py'

The gate is driven through `main()` over a temporary locale pair — a crate
`components.toml` tree and a Vue `components.json` tree — so what is pinned
is the behaviour a contributor meets, not an internal function.

Mutation anchors: MUT:C1 (the floor over the same-name surface: shrink it
everywhere and the check refuses; a key missing in one locale but not its
siblings refuses too), MUT:C2 (an aligned pin retires — both sides agreeing
while pinned is red until --tighten shrinks the set), MUT:C3 (a bundle that
cannot parse is red, never a pass), MUT:C4 (a fresh drift with no pin is
red), MUT:C5 (a pin whose crate literal moved no longer describes the drift
and is red), MUT:C6 (a locale carried by one tree only is red),
MUT:C7 (--tighten refuses to absorb a new drift; --allow-widen is the
bootstrap that writes today's drifts and the floor only grows), MUT:cli
(the tool runs when EXECUTED as a script — the subprocess selftest goes
red if the `__main__` guard is deleted).
"""

from __future__ import annotations

import io
import json
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))

import i18n_parity as ip


def write_tree(root: Path, files: dict[str, str]) -> Path:
    for rel, text in files.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    return root


def toml_bundle(pairs: dict[str, str]) -> str:
    lines = ["[components]"]
    lines += [f'hk.{key} = "{value}"' for key, value in pairs.items()]
    return "\n".join(lines) + "\n"


def json_bundle(pairs: dict[str, str]) -> str:
    body = ", ".join(
        json.dumps(f"hikari::{key}") + ": " + json.dumps(value)
        for key, value in pairs.items()
    )
    return '{"components": {' + body + "}}\n"


class I18nParityTest(unittest.TestCase):
    def run_check(self, crate_files, vue_files, baseline):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            crate_tree = write_tree(root / "crate", crate_files)
            vue_tree = write_tree(root / "vue", vue_files)
            baseline_path = root / "baseline.json"
            baseline_path.write_text(json.dumps(baseline), encoding="utf-8")
            buffer = io.StringIO()
            with redirect_stdout(buffer):
                problems, stats = ip.check(baseline_path, crate_tree, vue_tree)
            return problems, stats, buffer.getvalue()

    def test_clean_tree_passes(self):
        problems, stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"btn.ok": "OK"})},
            {"en/components.json": json_bundle({"btn.ok": "OK"})},
            {"floor": 1, "drifts": {}},
        )
        self.assertEqual(problems, [])
        self.assertEqual(stats["shared_keys"], 1)

    def test_unpinned_drift_is_red(self):  # MUT:C4
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"btn.ok": "OK"})},
            {"en/components.json": json_bundle({"btn.ok": "Okay"})},
            {"floor": 1, "drifts": {}},
        )
        self.assertTrue(any("unpinned drift" in p for p in problems))

    def test_pinned_drift_passes_while_divergent(self):
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"btn.ok": "OK"})},
            {"en/components.json": json_bundle({"btn.ok": "Okay"})},
            {"floor": 1, "drifts": {"en": {"btn.ok": "OK"}}},
        )
        self.assertEqual(problems, [])

    def test_aligned_pin_must_retire(self):  # MUT:C2
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"btn.ok": "OK"})},
            {"en/components.json": json_bundle({"btn.ok": "OK"})},
            {"floor": 1, "drifts": {"en": {"btn.ok": "OK"}}},
        )
        self.assertTrue(any("retire the pin" in p for p in problems))

    def test_moved_pin_is_red(self):  # MUT:C5
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"btn.ok": "OK2"})},
            {"en/components.json": json_bundle({"btn.ok": "Okay"})},
            {"floor": 1, "drifts": {"en": {"btn.ok": "OK"}}},
        )
        self.assertTrue(any("no longer describes" in p for p in problems))

    def test_missing_locale_is_red(self):  # MUT:C6
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"}),
             "fr/components.toml": toml_bundle({"a.b": "y"})},
            {"en/components.json": json_bundle({"a.b": "x"})},
            {"floor": 1, "drifts": {}},
        )
        self.assertTrue(any("locale sets differ" in p for p in problems))

    def test_floor_bites_when_surface_shrinks(self):  # MUT:C1
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": json_bundle({"a.c": "x"})},
            {"floor": 1, "drifts": {}},
        )
        self.assertTrue(any("below the baseline floor" in p for p in problems))

    def test_non_uniform_same_name_sets_are_red(self):  # MUT:C1
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"}),
             "fr/components.toml": toml_bundle({"a.b": "y", "a.c": "z"})},
            {"en/components.json": json_bundle({"a.b": "x"}),
             "fr/components.json": json_bundle({"a.b": "y", "a.c": "z"})},
            {"floor": 1, "drifts": {}},
        )
        self.assertTrue(any("same-name key set differs" in p for p in problems))

    def test_unreadable_bundle_is_red(self):  # MUT:C3
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": "{ not json"},
            {"floor": 0, "drifts": {}},
        )
        self.assertTrue(any("unreadable json" in p for p in problems))

    def test_escape_sequences_parse_per_format(self):
        problems, _stats, _ = self.run_check(
            {"en/components.toml": '[components]\nhk.a.b = "say \\"hi\\""\n'},
            {"en/components.json": '{"components": {"hikari::a.b": "say \\"hi\\""}}\n'},
            {"floor": 1, "drifts": {}},
        )
        self.assertEqual(problems, [])

    def test_tighten_refuses_growth_and_widen_bootstraps(self):  # MUT:C7
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            crate_tree = write_tree(root / "crate",
                                    {"en/components.toml": toml_bundle({"a.b": "OK"})})
            vue_tree = write_tree(root / "vue",
                                  {"en/components.json": json_bundle({"a.b": "Okay"})})
            baseline_path = root / "baseline.json"
            baseline_path.write_text(json.dumps({"floor": 1, "drifts": {}}),
                                     encoding="utf-8")
            buffer = io.StringIO()
            with redirect_stdout(buffer):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree)
            self.assertEqual(code, 1, "tighten must refuse to absorb a new drift")
            self.assertIn("would grow", buffer.getvalue())
            buffer = io.StringIO()
            with redirect_stdout(buffer):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree,
                                     allow_widen=True)
            self.assertEqual(code, 0)
            self.assertEqual(
                json.loads(baseline_path.read_text()),
                {"floor": 1, "drifts": {"en": {"a.b": "OK"}}},
            )
            # Alignment retires the pin via a shrink; the floor never falls. (MUT:C2 / MUT:C7)
            (vue_tree / "en" / "components.json").write_text(
                json_bundle({"a.b": "OK"}), encoding="utf-8")
            with redirect_stdout(io.StringIO()):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree)
            self.assertEqual(code, 0)
            self.assertEqual(
                json.loads(baseline_path.read_text()),
                {"floor": 1, "drifts": {}},
            )

    def test_tool_runs_as_a_script(self):  # MUT:cli
        result = subprocess.run(
            [sys.executable, str(SCRIPTS / "i18n_parity.py"), "--selftest"],
            capture_output=True, text=True, timeout=120,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("selftest OK", result.stdout)


if __name__ == "__main__":
    unittest.main()
