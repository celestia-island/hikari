"""Tests for `scripts/i18n_parity.py` (the Vue↔Rust i18n bundle ratchet).

Run:  python3 -m unittest discover -s scripts/tests -p 'i18n_parity_test.py'

The behavioural tests drive the module's entry points (`check`,
`tighten_at`) directly over a temporary locale pair — a crate
`components.toml` tree and a Vue `components.json` tree — so what is pinned
is the behaviour a contributor meets, not an internal function. The CLI
surface (the `__main__` guard and argument plumbing) is pinned separately
by the subprocess selftest: MUT:cli exists because deleting the guard makes
the script a silent exit-0 no-op, which the trunk lane alone cannot see —
the lane step greps for the summary line precisely so a silent no-op turns
red there too.

Mutation anchors: MUT:C1 (the frozen key list: a same-name key that leaves
the surface is red until the key has left BOTH bundles and a reviewed PR
records it in `retired` — a cardinality-preserving
rename cannot hide; each vanished key names itself), MUT:C2 (an
aligned pin retires — both sides agreeing while pinned is red until
--tighten shrinks the set), MUT:C3 (a bundle that cannot parse is red,
never a pass), MUT:C4 (a fresh drift with no pin is red), MUT:C5 (a pin
whose crate literal moved no longer describes the drift and is red),
MUT:C6 (a locale carried by one tree only is red), MUT:C7 (--tighten
refuses to absorb a new drift; --allow-widen is the bootstrap that writes
today's drifts; the frozen key list only grows), MUT:S1 (a cross-file
shadow is red unpinned, red moved, and compares the LATER file's copy),
MUT:S2 (an aligned shadow pin retires through --tighten like a drift
pin), MUT:S3 (a bare unprefixed Vue key is a served, compared leaf),
MUT:S4 (a locale directory with no *.json bundle is a problem), MUT:S5
(shadow carriers are keyed by full relative path — two nested bundles
sharing a basename stay distinct), MUT:P1 (a pinned rename pair whose key
vanishes from EITHER side in ANY locale is red, naming the locale and the
side that lost it), MUT:P2 (a pinned rename pair whose values drift is red
naming BOTH values — a pair has no `drifts` escape; it is aligned or
dropped), MUT:P3 (--tighten writes the `pairs` section back verbatim — the
mapping is hand-measured, never derived from the trees), MUT:P5 (a
retirement tombstone whose crate key still lives reds — a pair leaves the
pin only through a reviewed tombstone), MUT:P4 (a
self-pair — both names equal — is a corrupt baseline), MUT:cli
(the tool runs when EXECUTED as a script — the subprocess selftest goes
red if the `__main__` guard is deleted).
"""

from __future__ import annotations

import io
import json
import shutil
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
            merged = {"keys": [], "retired": [], "drifts": {}}
            merged.update(baseline)
            baseline_path = root / "baseline.json"
            baseline_path.write_text(json.dumps(merged), encoding="utf-8")
            buffer = io.StringIO()
            with redirect_stdout(buffer):
                problems, stats = ip.check(baseline_path, crate_tree, vue_tree)
            return problems, stats, buffer.getvalue()

    def test_clean_tree_passes(self):
        problems, stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"btn.ok": "OK"})},
            {"en/components.json": json_bundle({"btn.ok": "OK"})},
            {"keys": ["btn.ok"]},
        )
        self.assertEqual(problems, [])
        self.assertEqual(stats["shared_keys"], 1)

    def test_flat_leaf_shape_is_compared(self):
        # The vue key sits at the TOP level (the appended-at-the-bottom style
        # the runtime merges) — it must count exactly like the nested one.
        problems, stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"loadMore.loading": "加载中…"})},
            {"en/components.json": '{"hikari::loadMore.loading": "正在加载…"}\n'},
            {},
        )
        self.assertTrue(any("unpinned drift" in p for p in problems))
        self.assertEqual(stats["shared_keys"], 1)

    def test_unpinned_drift_is_red(self):
        # MUT:C4 — a fresh drift with no pin is red
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"btn.ok": "OK"})},
            {"en/components.json": json_bundle({"btn.ok": "Okay"})},
            {"keys": ["btn.ok"]},
        )
        self.assertTrue(any("unpinned drift" in p for p in problems))

    def test_pinned_drift_passes_while_divergent(self):
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"btn.ok": "OK"})},
            {"en/components.json": json_bundle({"btn.ok": "Okay"})},
            {"keys": ["btn.ok"], "drifts": {"en": {"btn.ok": "OK"}}},
        )
        self.assertEqual(problems, [])

    def test_aligned_pin_must_retire(self):
        # MUT:C2 — both sides agreeing while pinned is red until tighten
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"btn.ok": "OK"})},
            {"en/components.json": json_bundle({"btn.ok": "OK"})},
            {"keys": ["btn.ok"], "drifts": {"en": {"btn.ok": "OK"}}},
        )
        self.assertTrue(any("retire the pin" in p for p in problems))

    def test_moved_pin_is_red(self):
        # MUT:C5 — a pin whose crate literal moved no longer describes it
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"btn.ok": "OK2"})},
            {"en/components.json": json_bundle({"btn.ok": "Okay"})},
            {"keys": ["btn.ok"], "drifts": {"en": {"btn.ok": "OK"}}},
        )
        self.assertTrue(any("no longer describes" in p for p in problems))

    def test_moved_pin_crafted_value_still_refuses_tighten(self):
        # The retirement filter classifies reds by a message suffix; a pin
        # whose crate literal is CRAFTED to embed that phrase must still be
        # classified as blocking (the message ends with a fixed clause, and
        # values travel through repr, so the invariant holds — pin it).
        # MUT:C7
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            crate_tree = write_tree(
                root / "crate",
                {"en/components.toml": toml_bundle({"btn.ok": "OK — retire the pin"})})
            vue_tree = write_tree(
                root / "vue", {"en/components.json": json_bundle({"btn.ok": "Okay"})})
            baseline_path = root / "baseline.json"
            baseline_path.write_text(json.dumps(
                {"keys": ["btn.ok"], "retired": [],
                 "drifts": {"en": {"btn.ok": "OK"}}}), encoding="utf-8")
            problems, _stats = ip.check(baseline_path, crate_tree, vue_tree)
            self.assertTrue(any("no longer describes" in p for p in problems))
            buffer = io.StringIO()
            with redirect_stdout(buffer):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree)
            self.assertEqual(code, 1, "a crafted moved pin must not be absorbed")
            self.assertIn("may not rewrite over", buffer.getvalue())

    def test_missing_locale_is_red(self):
        # MUT:C6 — a locale carried by one tree only is red
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"}),
             "fr/components.toml": toml_bundle({"a.b": "y"})},
            {"en/components.json": json_bundle({"a.b": "x"})},
            {"keys": ["a.b"]},
        )
        self.assertTrue(any("locale sets differ" in p for p in problems))

    def test_mass_drop_names_its_keys(self):
        # MUT:C1 — mass-drop everywhere: every vanished key is named
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": json_bundle({"a.c": "x"})},
            {"keys": ["a.b"]},
        )
        self.assertTrue(any("no longer same-name on both sides" in p for p in problems))

    def test_count_preserving_rename_cannot_hide(self):
        # MUT:C1 — a count-preserving rename cannot hide
        # Every locale renames a.b -> a.z on BOTH sides at once: the count
        # stays 1, uniformity holds — only the frozen key list sees it.
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.z": "x"}),
             "fr/components.toml": toml_bundle({"a.z": "y"})},
            {"en/components.json": json_bundle({"a.z": "x"}),
             "fr/components.json": json_bundle({"a.z": "y"})},
            {"keys": ["a.b"]},
        )
        self.assertTrue(
            any("no longer same-name on both sides" in p for p in problems))

    def test_retired_key_leaves_cleanly(self):
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.new": "x"})},
            {"en/components.json": json_bundle({"a.new": "x"})},
            {"keys": ["a.old"], "retired": ["a.old"]},
        )
        self.assertEqual(problems, [])

    def test_retired_key_still_live_is_red(self):
        # MUT:C1 — retiring a key that is STILL on the shared surface
        # (retracted from one bundle only) must go red: a retired entry
        # never exempts a live key's values. The fixture is VUE-side-only:
        # the key lives in components.json, not in the crate — which is the
        # only shape that distinguishes the union surface from a
        # crate-only net (a crate-side fixture passes under both)
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({})},
            {"en/components.json": json_bundle({"a.b": "x"})},
            {"keys": ["a.b"], "retired": ["a.b"]},
        )
        self.assertTrue(any("still same-name on the shared surface" in p
                            for p in problems))

    def test_retired_key_still_live_is_red_from_crate_side(self):
        # MUT:C1 — the mirror direction: the key lives in the CRATE bundle
        # only, the vue side is empty. Together with the vue-side fixture
        # above this pins the union: a net narrowed to either single side
        # lets one of the two directions go silent
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": json_bundle({})},
            {"keys": ["a.b"], "retired": ["a.b"]},
        )
        self.assertTrue(any("still same-name on the shared surface" in p
                            for p in problems))

    def test_non_uniform_same_name_sets_are_red(self):
        # MUT:C1 — locale uniformity is keyed per NAME (order-independent)
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"}),
             "fr/components.toml": toml_bundle({"a.b": "y", "a.c": "z"})},
            {"en/components.json": json_bundle({"a.b": "x"}),
             "fr/components.json": json_bundle({"a.b": "y", "a.c": "z"})},
            {"keys": ["a.b"]},
        )
        self.assertTrue(any("must land in every locale" in p for p in problems))

    def test_unreadable_bundle_is_red(self):
        # MUT:C3 — a bundle that cannot parse names itself
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": "{ not json"},
            {},
        )
        self.assertTrue(any("unreadable json" in p for p in problems))

    def test_runtime_skipped_shapes_are_red(self):
        # null / deep object at top level: the runtime skips or binds them
        # silently — the gate names them instead.
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json":
                 '{"components": {"hikari::a.b": "x"}, "hikari::a.c": null}\n'},
            {},
        )
        self.assertTrue(any("skips it silently" in p for p in problems))
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json":
                 '{"components": {"hikari::a.b": "x", "hikari::a.c": {"d": "y"}}}\n'},
            {},
        )
        self.assertTrue(any("Object.assign" in p for p in problems))

    def test_bound_section_entries_and_arrays_are_named(self):
        # Section direct entries that Object.assign binds without producing
        # a string, and arrays whose strings land under index keys, each
        # name their own mechanism — none may pass silently.
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json":
                 '{"components": {"hikari::a.b": "x", "hikari::a.c": null}}\n'},
            {},
        )
        self.assertTrue(any("binds the null" in p for p in problems))
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json":
                 '{"components": {"hikari::a.b": "x", "hikari::a.c": 7}}\n'},
            {},
        )
        self.assertTrue(any("is of type int" in p for p in problems))
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json":
                 '{"components": {"hikari::a.b": "x"}, "hikari::a.c": ["y"]}\n'},
            {},
        )
        hit = [p for p in problems if "binds its index keys" in p]
        self.assertTrue(hit, "the list shape must name its index-key binding")
        self.assertTrue(any("Object.assign" in p for p in hit),
                        "the message must name Object.assign, which is what "
                        "spreads a top-level list (Object.entries only walks "
                        "the domain object)")
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": '["not an object"]\n'},
            {},
        )
        self.assertTrue(any("top level is not an object" in p for p in problems))

    def test_shadow_conflict_names_both_values(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            vue_file = root / "en" / "components.json"
            vue_file.parent.mkdir(parents=True)
            vue_file.write_text(
                '{"components": {"hikari::a.b": "nested"}, "hikari::a.b": "flat"}\n',
                encoding="utf-8")
            loaded = ip.load_vue(vue_file, problems := [])
            # Object.assign keeps whichever comes later in the file — the
            # compared value must be the one the runtime resolves to.
            self.assertEqual(loaded.get("a.b"), "flat")
        self.assertTrue(any("two values" in p for p in problems))

    def test_a_key_without_its_prefix_is_red(self):
        # Crate side: the `hk.` registration prefix is a hard convention — a
        # bare crate key is a problem, never a compared leaf. comment-gate-ok: pre-existing crate-side rule; behavior unchanged by this PR and pinned by the --selftest `bare-crate-key` scenario plus this assertion.
        problems, _stats, _ = self.run_check(
            {"en/components.toml": '[components]\na.b = "x"\n'},
            {"en/components.json": json_bundle({"a.b": "x"})},
            {},
        )
        self.assertTrue(any("lacks the" in p for p in problems))

    def test_a_bare_vue_key_is_a_served_leaf(self):
        # Vue side: the runtime serves every string leaf under its literal
        # key — the `hikari::` prefix is a components.json convention, not
        # a runtime one (time.json serves bare `common.time.*` keys). A
        # bare vue key therefore joins the same-name surface and its drift
        # is named, exactly like a prefixed key's. (MUT:S3.)
        problems, stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": '{"components": {"a.b": "y"}}\n'},
            {"keys": [], "retired": [], "drifts": {}},
        )
        self.assertFalse(any("lacks the" in p for p in problems))
        self.assertTrue(any("unpinned drift" in p for p in problems))

    def test_a_cross_file_shadow_is_named_and_pinned(self):
        # platform.json sorts after components.json, so the runtime shows
        # platform's copy; the disagreement is red until the baseline
        # `shadows` section pins that exact (locale, key, file values)
        # triple. (MUT:S1/MUT:S2 — pin, move-detect, retirement.)
        vue = {
            "en/components.json": json_bundle({"a.b": "old"}),
            "en/platform.json": '{"hikari::a.b": "new"}\n',
        }
        # The crate declares the RESOLVED ("new") value so the only question
        # each case answers is the shadow one.
        problems, stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "new"})}, vue, {})
        self.assertTrue(any("unpinned cross-file shadow" in p for p in problems))
        # The unpinned shadow is not yet a pin: the counter reads 0 here and
        # reads the baseline's section size once the pin exists.
        self.assertEqual(stats["shadows"], 0)
        # Pinned = green. The pin records every carrying file's value.
        pinned = {"en": {"a.b": {"components.json": "old", "platform.json": "new"}}}
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "new"})}, vue,
            {"keys": ["a.b"], "retired": [], "drifts": {}, "shadows": pinned})
        self.assertEqual(problems, [])
        # A moved shadow is red: the pin no longer describes the state.
        vue2 = {
            "en/components.json": json_bundle({"a.b": "old"}),
            "en/platform.json": '{"hikari::a.b": "changed"}\n',
        }
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "new"})}, vue2,
            {"keys": ["a.b"], "retired": [], "drifts": {}, "shadows": pinned})
        self.assertTrue(any("pinned shadow moved" in p for p in problems))
        # An aligned-away shadow must retire its pin — the same reviewed-PR
        # flow a drift pin uses.
        vue3 = {
            "en/components.json": json_bundle({"a.b": "same"}),
            "en/platform.json": '{"hikari::a.b": "same"}\n',
        }
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "new"})}, vue3,
            {"keys": ["a.b"], "retired": [], "drifts": {}, "shadows": pinned})
        self.assertTrue(any("no longer disagrees" in p for p in problems))

    def test_the_compared_vue_value_is_the_late_file_copy(self):
        # The crate↔vue drift comparison must use the value the RUNTIME
        # resolves — the later bundle's copy — not the shadowed one.
        # (MUT:S1's resolution half.)
        vue = {
            "en/components.json": json_bundle({"a.b": "old"}),
            "en/platform.json": '{"hikari::a.b": "new"}\n',
        }
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "new"})}, vue, {})
        # crate == runtime-resolved value: no drift, only the shadow itself.
        self.assertFalse(any("unpinned drift" in p for p in problems))
        self.assertTrue(any("unpinned cross-file shadow" in p for p in problems))

    def test_a_locale_dir_without_bundles_is_a_problem(self):
        # en/ exists on both sides but carries no *.json bundle on the vue
        # side — the runtime would merge nothing, and that is a problem,
        # never a silent empty map. (MUT:S4.)
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/README.md": "not a bundle\n"}, {})
        self.assertTrue(any("no *.json bundle" in p for p in problems))

    def test_escape_sequences_parse_per_format(self):
        problems, _stats, _ = self.run_check(
            {"en/components.toml": '[components]\nhk.a.b = "say \\"hi\\""\n'},
            {"en/components.json": '{"components": {"hikari::a.b": "say \\"hi\\""}}\n'},
            {"keys": ["a.b"]},
        )
        self.assertEqual(problems, [])

    def test_unreadable_baseline_is_named(self):
        # the fourth integrity guard: a corrupt baseline names itself —
        # exercised by every scenario for free, pinned here by name (MUT:C3)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            crate_tree = write_tree(
                root / "crate",
                {"en/components.toml": toml_bundle({"a.b": "x"})})
            vue_tree = write_tree(
                root / "vue", {"en/components.json": json_bundle({"a.b": "x"})})
            baseline_path = root / "baseline.json"
            baseline_path.write_text("{ not json", encoding="utf-8")
            problems, _stats = ip.check(baseline_path, crate_tree, vue_tree)
        self.assertTrue(any("unreadable baseline" in p for p in problems))

    def test_malformed_baseline_shape_is_named(self):
        # a baseline whose keys field is not a list is REFUSED with the
        # shape message, never a raw traceback (MUT:C3)
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": json_bundle({"a.b": "x"})},
            {"keys": {"a": "b"}},
        )
        self.assertTrue(any("baseline shape is not" in p for p in problems))

    def test_non_string_entries_are_named(self):
        # MUT:C3 — a baseline entry that is not a string names itself
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": json_bundle({"a.b": "x"})},
            {'keys': [1, 2]},
        )
        self.assertTrue(any("carries a non-string entry" in p for p in problems))

    def test_pin_left_surface_is_named(self):
        # a pinned key that LEAVES the surface (retracted from one bundle)
        # while its pin remains must be NAMED by the pin-liveness net's own
        # branch (MUT:C8) — with an ISOLATING fixture: no other frozen key,
        # so the frozen-shrink line has nothing to name and the assertion
        # can only be satisfied by this branch's own message
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": json_bundle({})},
            {"keys": [], "drifts": {"en": {"a.b": "x"}}},
        )
        self.assertTrue(any(
            "the pinned key is no longer same-name on both sides" in p
            for p in problems))
        self.assertFalse(any(
            "same-name surface shrank below the frozen baseline" in p
            for p in problems))

    def test_tighten_refusal_prints_every_blocking_problem(self):
        # the round-8 uncapping: a refusal must print EVERY blocking problem
        # (MUT:C7).
        # Rename one pinned key on both sides in TWELVE locales: the twelve
        # per-locale remedy lines (plus the shrink line) must all appear —
        # a silent first-ten slice would drop three of them
        locs = [f"l{i:02d}" for i in range(12)]
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            crate_tree = write_tree(
                root / "crate",
                {f"{loc}/components.toml": toml_bundle({"a.b": "v"}) for loc in locs})
            vue_tree = write_tree(
                root / "vue",
                {f"{loc}/components.json": json_bundle({"a.b": "v"}) for loc in locs})
            baseline_path = root / "baseline.json"
            baseline_path.write_text(json.dumps(
                {"keys": ["a.b"], "retired": [],
                 "drifts": {loc: {"a.b": "v"} for loc in locs}}), encoding="utf-8")
            # rename on both sides everywhere: every locale's pin turns stale
            for loc in locs:
                (crate_tree / loc / "components.toml").write_text(
                    toml_bundle({"a.c": "v"}), encoding="utf-8")
                (vue_tree / loc / "components.json").write_text(
                    json_bundle({"a.c": "v"}), encoding="utf-8")
            buffer = io.StringIO()
            with redirect_stdout(buffer):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree)
            self.assertEqual(code, 1)
            output = buffer.getvalue()
            named = [loc for loc in locs if f"{loc}/a.b" in output]
            self.assertEqual(len(named), 12,
                             f"the refusal printed only {len(named)} of 12 "
                             f"per-locale remedy lines")
            self.assertIn("13 blocking problem(s) above", output)

    def test_non_object_pin_map_is_named(self):
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": json_bundle({"a.b": "x"})},
            {"drifts": {"en": "x"}},
        )
        self.assertTrue(any("is not an object" in p for p in problems))

    def test_foreign_baseline_field_is_rejected(self):
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": json_bundle({"a.b": "x"})},
            {"stale_count": 1},
        )
        self.assertTrue(any("unexpected baseline field" in p for p in problems))

    def test_tighten_refuses_growth_and_widen_bootstraps(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            crate_tree = write_tree(root / "crate",
                                    {"en/components.toml": toml_bundle({"a.b": "OK"})})
            vue_tree = write_tree(root / "vue",
                                  {"en/components.json": json_bundle({"a.b": "Okay"})})
            baseline_path = root / "baseline.json"
            baseline_path.write_text(json.dumps(
                {"keys": [], "retired": [], "drifts": {}}))
            buffer = io.StringIO()
            with redirect_stdout(buffer):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree)
            self.assertEqual(code, 1, "tighten must refuse to absorb a new drift")
            self.assertIn("may not rewrite over", buffer.getvalue())
            self.assertIn("unpinned drift", buffer.getvalue())
            # bootstrap: --allow-widen requires the tree to have NO baseline
            # (the guard refuses when one exists), so bootstrap removes it.
            baseline_path.unlink()
            buffer = io.StringIO()
            with redirect_stdout(buffer):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree,
                                     allow_widen=True)
            self.assertEqual(code, 0)
            self.assertEqual(
                json.loads(baseline_path.read_text()),
                {"keys": ["a.b"], "retired": [],
                 "drifts": {"en": {"a.b": "OK"}}, "shadows": {},
                 "pairs": {}, "retired_pairs": []},
            )
            # Alignment retires the pin via a shrink; the frozen key list holds.
            (vue_tree / "en" / "components.json").write_text(
                json_bundle({"a.b": "OK"}), encoding="utf-8")
            with redirect_stdout(io.StringIO()):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree)
            self.assertEqual(code, 0)
            self.assertEqual(
                json.loads(baseline_path.read_text()),
                {"keys": ["a.b"], "retired": [], "drifts": {}, "shadows": {},
                 "pairs": {}, "retired_pairs": []},
            )
            # New shared keys join the frozen list.
            (crate_tree / "en" / "components.toml").write_text(
                '[components]\nhk.a.b = "OK"\nhk.a.c = "X"\n')
            (vue_tree / "en" / "components.json").write_text(
                '{"components": {"hikari::a.b": "OK", "hikari::a.c": "X"}}\n')
            with redirect_stdout(io.StringIO()):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree)
            self.assertEqual(code, 0)
            after = json.loads(baseline_path.read_text())
            self.assertEqual(after["keys"], ["a.b", "a.c"])

    def test_tool_runs_as_a_script(self):
        # MUT:cli — the __main__ guard: deleting it makes the script a
        # silent exit-0 no-op that the lane's verdict grep cannot see.
        # This asserts the printed summary line; the separately-pinned
        # derivation (that the number FOLLOWS the counter) lives in
        # test_scenario_count_is_derived.
        result = subprocess.run(
            [sys.executable, str(SCRIPTS / "i18n_parity.py"), "--selftest"],
            capture_output=True, text=True, timeout=120,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        # A change-detector, not a recited constant: bumping this number is
        # the review signal that a scenario was added or removed (the summary
        # itself prints len(ran), see test_scenario_count_is_derived).
        self.assertIn("selftest OK (30 fixture scenarios", result.stdout)

    def test_scenario_count_is_derived(self):
        # MUT:cli — the summary number must be DERIVED, not recited: on a
        # copy whose `ran.append` is neutralised the summary must report 0.
        # A hardcoded `21` (or any literal) survives that copy, so this is
        # the assertion that separates a count from a constant.
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "scripts").mkdir()
            src = (SCRIPTS / "i18n_parity.py").read_text(encoding="utf-8")
            mutated = src.replace("ran.append(name)", "pass  # neutralised")
            self.assertNotEqual(mutated, src, "the counter line moved")
            (root / "scripts" / "i18n_parity.py").write_text(
                mutated, encoding="utf-8")
            result = subprocess.run(
                [sys.executable, str(root / "scripts" / "i18n_parity.py"),
                 "--selftest"],
                capture_output=True, text=True, timeout=120,
            )
        self.assertIn("(0 fixture scenarios", result.stdout,
                      "the summary did not follow the counter")

    def test_cli_exit_follows_the_verdict(self):
        # MUT:C9 — the verdict->exit mapping, end to end: the script is
        # copied into a temp ROOT (its ROOT is <script>/..), so the CLI
        # resolves the temp trees and exits 1 on a red one. A check() that
        # printed FAILED but returned 0 would make the lane decorative
        # (pipefail carries this exit), so both directions are driven.
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "scripts").mkdir()
            shutil.copy(SCRIPTS / "i18n_parity.py", root / "scripts" / "i18n_parity.py")
            write_tree(root / "packages" / "i18n" / "src" / "locales",
                       {"en/components.toml": toml_bundle({"a.b": "OK"})})
            write_tree(root / "packages" / "vue" / "src" / "i18n" / "locales",
                       {"en/components.json": json_bundle({"a.b": "OK"})})
            (root / "scripts" / "i18n_parity_baseline.json").write_text(
                json.dumps({"keys": ["a.b"], "retired": [], "drifts": {}}),
                encoding="utf-8")
            script = str(root / "scripts" / "i18n_parity.py")
            clean = subprocess.run([sys.executable, script, "check"],
                                   capture_output=True, text=True, timeout=120)
            (root / "packages" / "vue" / "src" / "i18n" / "locales" / "en"
             / "components.json").write_text(json_bundle({"a.b": "Okay"}),
                                             encoding="utf-8")
            red = subprocess.run([sys.executable, script, "check"],
                                 capture_output=True, text=True, timeout=120)
        self.assertEqual(clean.returncode, 0, clean.stdout + clean.stderr)
        self.assertIn("check OK", clean.stdout)
        self.assertEqual(red.returncode, 1, red.stdout + red.stderr)
        self.assertIn("FAILED", red.stdout)

    def test_a_retired_pair_whose_crate_key_still_lives_is_red(self):
        # MUT:P5 — a pairs tombstone claims the rename left the surface; if
        # the crate side still serves the key anywhere, the retirement is a
        # lie and reds (the same shape as a retired same-name key that is
        # still live).
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"crate.fam.a": "Same"}),
             "fr/components.toml": toml_bundle({"crate.fam.a": "Idem"})},
            {"en/components.json": json_bundle({"vue.fam.a": "Same"}),
             "fr/components.json": json_bundle({"vue.fam.a": "Idem"})},
            {"keys": [], "retired": [], "drifts": {}, "pairs": {},
             "retired_pairs": ["crate.fam.a"]},
        )
        self.assertTrue(any(
            "still live in the crate bundle" in p for p in problems))

    def test_a_tombstoned_pair_with_no_crate_key_is_green(self):
        # The honest retirement: the crate key is gone, the tombstone stays.
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"other.key": "X"}),
             "fr/components.toml": toml_bundle({"other.key": "Y"})},
            {"en/components.json": json_bundle({"vue.fam.a": "Same"}),
             "fr/components.json": json_bundle({"vue.fam.a": "Idem"})},
            {"keys": [], "retired": [], "drifts": {},
             "retired_pairs": ["crate.fam.a"]},
        )
        self.assertEqual(
            [p for p in problems if "retired rename pair" in p], [])

    def test_a_pinned_pair_is_green_when_both_sides_agree(self):
        # A pair is a rename claim: the crate name and the vue name are one
        # string. Present everywhere, equal everywhere = the only green.
        problems, stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"crate.fam.a": "Same"}),
             "fr/components.toml": toml_bundle({"crate.fam.a": "Idem"})},
            {"en/components.json": json_bundle({"vue.fam.a": "Same"}),
             "fr/components.json": json_bundle({"vue.fam.a": "Idem"})},
            {"keys": [], "pairs": {"crate.fam.a": "vue.fam.a"}},
        )
        self.assertEqual(problems, [])
        self.assertEqual(stats["pairs"], 1)

    def test_a_pinned_pair_losing_its_vue_side_is_red(self):
        # MUT:P1 — the vue side lost the key in ONE locale: red names the
        # locale, the pair, and which side lost it (a rename must land
        # everywhere, on both sides).
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"crate.fam.a": "Same"}),
             "fr/components.toml": toml_bundle({"crate.fam.a": "Idem"})},
            {"en/components.json": json_bundle({"vue.fam.a": "Same"}),
             "fr/components.json": json_bundle({"vue.fam.other": "Idem"})},
            {"keys": [], "pairs": {"crate.fam.a": "vue.fam.a"}},
        )
        hits = [p for p in problems if "lost its vue key" in p]
        self.assertEqual(len(hits), 1, problems)
        self.assertIn("fr:", hits[0])
        self.assertIn("'crate.fam.a' -> 'vue.fam.a'", hits[0])
        self.assertIn("crate side still carries it", hits[0])

    def test_a_pinned_pair_losing_its_crate_side_is_red(self):
        # MUT:P1 — the mirror direction. A one-sided net lets one direction
        # go silent, so both are driven.
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"crate.fam.a": "Same"}),
             "fr/components.toml": toml_bundle({"crate.fam.other": "Idem"})},
            {"en/components.json": json_bundle({"vue.fam.a": "Same"}),
             "fr/components.json": json_bundle({"vue.fam.a": "Idem"})},
            {"keys": [], "pairs": {"crate.fam.a": "vue.fam.a"}},
        )
        hits = [p for p in problems if "lost its crate key" in p]
        self.assertEqual(len(hits), 1, problems)
        self.assertIn("fr:", hits[0])
        self.assertIn("vue side still carries it", hits[0])

    def test_a_pair_dropped_on_both_sides_is_red_not_silent(self):
        # MUT:P1 — a family that walks off BOTH sides in one locale still
        # reds: a pair left the surface must be removed by hand, not
        # discovered missing from a green run.
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"crate.fam.a": "Same"}),
             "fr/components.toml": toml_bundle({})},
            {"en/components.json": json_bundle({"vue.fam.a": "Same"}),
             "fr/components.json": json_bundle({})},
            {"keys": [], "pairs": {"crate.fam.a": "vue.fam.a"}},
        )
        hits = [p for p in problems if "lost its crate and vue key" in p]
        self.assertEqual(len(hits), 1, problems)
        self.assertIn("fr:", hits[0])

    def test_a_pinned_pair_whose_values_drift_names_both(self):
        # MUT:P2 — a pair has NO drift escape: unequal values are red and
        # BOTH values are named, so the fix (align, or drop the pair and
        # pin the drift under the vue name) is decidable from the message.
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"crate.fam.a": "Same"})},
            {"en/components.json": json_bundle({"vue.fam.a": "Different"})},
            {"keys": [], "pairs": {"crate.fam.a": "vue.fam.a"}},
        )
        hits = [p for p in problems if "no longer agrees" in p]
        self.assertEqual(len(hits), 1, problems)
        self.assertIn("crate='Same'", hits[0])
        self.assertIn("vue='Different'", hits[0])
        self.assertIn("align the copies", hits[0])
        # ...and a baseline that pins the same disagreement under the vue
        # name does NOT absorb it: the pair's own claim is unconditional.
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"crate.fam.a": "Same"})},
            {"en/components.json": json_bundle({"vue.fam.a": "Different"})},
            {"keys": [], "pairs": {"crate.fam.a": "vue.fam.a"},
             "drifts": {"en": {"crate.fam.a": "Same"}}},
        )
        self.assertTrue(any("no longer agrees" in p for p in problems))

    def test_a_self_pair_is_a_corrupt_baseline(self):
        # MUT:P4 — equal names are a same-name key, held by keys + drifts;
        # a pair there would let a hand edit dress it as a rename.
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": json_bundle({"a.b": "x"})},
            {"keys": ["a.b"], "pairs": {"a.b": "a.b"}},
        )
        self.assertTrue(any("is a self-pair" in p for p in problems))

    def test_a_non_string_pair_side_is_named(self):
        # a pair maps one name to one name; a non-string side is corrupt
        problems, _stats, _ = self.run_check(
            {"en/components.toml": toml_bundle({"a.b": "x"})},
            {"en/components.json": json_bundle({"a.b": "x"})},
            {"keys": ["a.b"], "pairs": {"a.b": ["a", "c"]}},
        )
        self.assertTrue(any("is not a string" in p for p in problems))

    def test_a_non_empty_tombstone_survives_tighten_verbatim(self):
        # MUT:P5 — the tighten write carries retired_pairs VERBATIM: a
        # non-empty tombstone must survive a maintenance tighten, not be
        # silently rewritten to an empty list (the exact bug class the
        # first cut of this channel shipped with).
        crate_files = {
            "en/components.toml": toml_bundle({"other.key": "X"}),
            "fr/components.toml": toml_bundle({"other.key": "Y"}),
        }
        vue_files = {
            "en/components.json": json_bundle({"vue.fam.a": "Same"}),
            "fr/components.json": json_bundle({"vue.fam.a": "Idem"}),
        }
        baseline = {"keys": [], "retired": [], "drifts": {},
                    "retired_pairs": ["crate.fam.a"]}
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            crate_tree = write_tree(root / "crate", crate_files)
            vue_tree = write_tree(root / "vue", vue_files)
            baseline_path = root / "baseline.json"
            baseline_path.write_text(json.dumps(baseline), encoding="utf-8")
            with redirect_stdout(io.StringIO()):
                rc = ip.tighten_at(baseline_path, crate_tree, vue_tree)
            self.assertEqual(rc, 0, "an honest tree must tighten clean")
            after = json.loads(baseline_path.read_text())
            self.assertEqual(
                after.get("retired_pairs"), ["crate.fam.a"],
                "the tighten write dropped the non-empty tombstone — "
                "the retired_pairs channel must be written back verbatim")

    def test_pairs_section_survives_tighten_verbatim(self):
        # MUT:P3 — the mapping is hand-measured: tighten writes it back
        # byte for byte and never derives it from the trees. The fixture
        # ALSO renames a pair alike on both sides, so a derived section
        # would visibly differ from the hand-written one.
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            crate_tree = write_tree(
                root / "crate",
                {"en/components.toml": toml_bundle({"a.b": "OK"})})
            vue_tree = write_tree(
                root / "vue", {"en/components.json": json_bundle({"a.b": "OK"})})
            baseline_path = root / "baseline.json"
            pins = {"crate.fam.a": "vue.fam.a"}
            baseline_path.write_text(json.dumps(
                {"keys": ["a.b"], "retired": [], "drifts": {},
                 "shadows": {}, "pairs": pins}), encoding="utf-8")
            # a family the trees pair up in a DIFFERENT way than the pin:
            # a derived section would write this one instead
            (crate_tree / "en" / "components.toml").write_text(
                toml_bundle({"a.b": "OK", "crate.fam.a": "Same"}), encoding="utf-8")
            (vue_tree / "en" / "components.json").write_text(
                json_bundle({"a.b": "OK", "vue.fam.a": "Same"}), encoding="utf-8")
            buffer = io.StringIO()
            with redirect_stdout(buffer):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree)
            self.assertEqual(code, 0, buffer.getvalue())
            after = json.loads(baseline_path.read_text())
            self.assertEqual(after["pairs"], pins)
            self.assertIn("1 rename pair(s) kept", buffer.getvalue())
            # bootstrap writes an EMPTY pairs section: pairs are added by
            # hand in a reviewed diff, never by --allow-widen. comment-gate-ok: restates the tighten-grow rule the P4 battery pins.
            baseline_path.unlink()
            with redirect_stdout(io.StringIO()):
                code = ip.tighten_at(baseline_path, crate_tree, vue_tree,
                                     allow_widen=True)
            self.assertEqual(code, 0)
            self.assertEqual(json.loads(baseline_path.read_text())["pairs"], {})

if __name__ == "__main__":
    unittest.main()
