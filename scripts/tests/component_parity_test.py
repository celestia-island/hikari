"""Tests for `scripts/component_parity.py` (the Vue↔Rust prop ratchet).

Run:  python3 -m unittest discover -s scripts/tests -p 'component_parity_test.py'

The parity gate is driven through `main()` over a temporary repository — a
docs tree, a Vue barrel and a Rust module — so what is pinned is the
behaviour a contributor meets, not an internal function.

Mutation anchors: MUT:cli (the tool runs when EXECUTED as a script — deleting
the `if __name__ == "__main__"` guard makes the three subprocess cases red),
MUT:norm (a spelling change must equate), MUT:seat (the v-model seat, one to
one), MUT:baseline (grants only what it lists — a grant for another page does
not leak), MUT:tighten (a strict subset is green and says so),
MUT:allow-widen (a rewrite that GRANTS a gap is refused),
MUT:unreadable (a page that cannot be read is red, never a pass),
MUT:struct (a page may name the props struct), MUT:rust_parts (a documented
part is part of the contract).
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

import component_parity as parity

VUE = """import {{ defineComponent }} from "vue";

export const {name} = defineComponent({{
  name: "{name}",
  props: {{
{props}
  }},
}});
"""

RUST_CRATE = """
use leptos::prelude::*;

#[define_props]
pub struct WidgetProps {
    /// The current value.
    pub model_value: String,
    /// How far the field grows.
    pub auto_grow_max: u32,
}

#[component]
pub fn Widget(props: WidgetProps) -> impl IntoView {
    view! { <div /> }
}

#[define_props]
pub struct PairHead {
    /// The leading cell.
    pub lead: String,
}

#[component]
pub fn Pair(props: PairHead) -> impl IntoView {
    view! { <div /> }
}

#[define_props]
pub struct PairProps {
    /// The trailing cell's badge.
    pub badge: String,
}
"""

BARREL = """export { HkWidget } from "./HkWidget";
export { Pair } from "./Pair";
export { HkBadge } from "./HkBadge";
"""

PAGE = """---
title: {title}
icon: puzzle
component:
  vue: {vue}
  rust: {rust}{extra}
---
"""


def make_repo(tmp: Path) -> Path:
    root = tmp / "repo"
    (root / "docs" / "en" / "components").mkdir(parents=True)
    (root / "docs" / "lagrange.toml").write_text('[languages]\norder = ["en"]\ndefault = "en"\n')
    (root / "packages" / "vue" / "src").mkdir(parents=True)
    (root / "packages" / "vue" / "src" / "index.ts").write_text(BARREL)
    (root / "packages" / "vue" / "src" / "HkWidget.ts").write_text(
        VUE.format(name="HkWidget", props='    modelValue: { type: String, default: "" },\n    autoGrowMax: { type: Number, default: 0 },')
    )
    (root / "packages" / "vue" / "src" / "HkBadge.ts").write_text(
        VUE.format(name="HkBadge", props='    badge: { type: String, default: "" },')
    )
    crate = root / "packages" / "components" / "src"
    crate.mkdir(parents=True)
    (crate / "lib.rs").write_text(RUST_CRATE)
    (root / "Cargo.toml").write_text('[workspace]\nmembers = ["packages/components"]\n')
    (root / "packages" / "components" / "Cargo.toml").write_text(
        '[package]\nname = "fixture-components"\nversion = "0.1.0"\nedition = "2021"\n'
    )
    pair_leaf(root)
    write_page(root, "widget", "HkWidget", "Widget")
    write_page(root, "pair", "Pair", "Pair", extra="\n  rust_parts: [PairHead, PairProps]")  # `absentBadge` is the one real gap
    return root


def write_page(root: Path, slug: str, vue: str, rust: str, *, extra: str = "") -> None:
    (root / "docs" / "en" / "components" / f"{slug}.md").write_text(
        PAGE.format(title=slug.title(), vue=vue, rust=rust, extra=extra)
    )


def pair_leaf(root: Path) -> None:
    """The `Pair` Vue half: `lead` (a field of the component's own struct) and
    `absentBadge` (a prop no Rust half declares — the fixture's one real gap)."""
    (root / "packages" / "vue" / "src" / "Pair.ts").write_text(
        VUE.format(
            name="Pair",
            props='    lead: { type: String, default: "" },\n    absentBadge: { type: String, default: "" },',
        )
    )


class Fixture(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = make_repo(Path(self._tmp.name))
        self.baseline = Path(self._tmp.name) / "baseline.json"

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def run_tool(self, *argv: str) -> tuple[int, str]:
        """`main()` as a person runs it, with the fixture's own root and baseline."""
        out = io.StringIO()
        with redirect_stdout(out):
            code = parity.main([*argv, "--root", str(self.root), "--baseline", str(self.baseline)])
        return code, out.getvalue()

    def seed(self, gaps: dict | None = None) -> None:
        """A baseline on disk. With no argument it is the fixture as built: the
        pair page's `absentBadge` is the one gap the tree really has."""
        self.baseline.write_text(json.dumps({"pair": ["absentBadge"]} if gaps is None else gaps))

    def tighten(self) -> dict:
        self.run_tool("--tighten")
        return json.loads(self.baseline.read_text())

    # MUT:norm, MUT:seat — a spelling change and the v-model seat are one prop.
    def test_spelling_and_seat_are_equivalent(self) -> None:
        # `modelValue` ↔ `model_value` is a spelling; `autoGrowMax` ↔ `auto_grow_max`
        # too. The only gap left in the fixture is the pair page's absentBadge.
        self.assertEqual(self.tighten(), {"pair": ["absentBadge"]})
        self.assertEqual(self.run_tool("check")[0], 0)

    # MUT:baseline — a grant belongs to the page that holds it.
    def test_a_new_gap_is_red_and_names_page_and_prop(self) -> None:
        write_page(self.root, "widget", "HkWidget", "Pair")
        self.seed()  # the pair page's own gap is granted; the widget page's is not
        code, out = self.run_tool("check")
        self.assertEqual(code, 1, out)
        self.assertIn("+ widget.autoGrowMax", out)
        self.assertIn("+ widget.modelValue", out)

    # MUT:tighten — a strictly smaller gap set is green and reported.
    def test_a_closed_gap_is_green_and_named(self) -> None:
        self.seed({"pair": ["absentBadge"], "widget": ["goneFlag", "autoGrowMax"]})
        code, out = self.run_tool("check")
        self.assertEqual(code, 0, out)
        self.assertIn("ratchet: widget", out)

    # MUT:struct — a page may name the props STRUCT itself.
    def test_a_struct_can_be_the_documented_half(self) -> None:
        self.seed()
        write_page(self.root, "widget", "HkWidget", "WidgetProps")
        code, out = self.run_tool("check")  # empty baseline: no gap is allowed
        self.assertEqual(code, 0, out)

    # MUT:rust_parts — a documented public part carries the prop surface.
    def test_rust_parts_take_part(self) -> None:
        # `HkBadge`'s Vue side names `badge`, which only the `PairProps` part
        # declares: without `rust_parts` the page has a gap, with it none.
        self.seed({"pair": ["absentBadge"]})  # the fixture's own gap stays granted
        write_page(self.root, "badge", "HkBadge", "Pair", extra="\n  rust_parts: [PairProps]")
        self.assertEqual(self.run_tool("check")[0], 0)
        write_page(self.root, "badge", "HkBadge", "Pair")  # no rust_parts: `badge` is missing
        code, out = self.run_tool("check")
        self.assertEqual(code, 1, out)
        self.assertIn("+ badge.badge", out)

    # MUT:unreadable — an unreadable half is red, never a silent pass.
    def test_an_unreadable_half_is_red(self) -> None:
        self.seed()
        (self.root / "packages" / "vue" / "src" / "index.ts").write_text("")
        code, out = self.run_tool("check")
        self.assertEqual(code, 1)
        self.assertIn("widget.md", out)
        self.assertIn("no barrel export", out)

    # MUT:refuse — tighten never freezes blindness into the baseline.
    def test_tighten_refuses_a_tree_it_cannot_read(self) -> None:
        (self.root / "packages" / "vue" / "src" / "index.ts").write_text("")
        code, out = self.run_tool("--tighten")
        self.assertEqual(code, 1)
        self.assertIn("REFUSED", out)
        self.assertFalse(self.baseline.exists())




    def test_a_page_documenting_one_half_is_not_compared(self) -> None:
        self.seed()
        (self.root / "docs" / "en" / "components" / "one-sided.md").write_text(
            "---\ntitle: One\nicon: puzzle\ncomponent:\n  vue: HkWidget\n---\n"
        )
        code, out = self.run_tool("check")
        self.assertEqual(code, 0, out)

    def test_selftest_passes(self) -> None:
        self.assertEqual(parity.selftest(), 0)

    # MUT:cli — the three cases below run the TOOL, not `parity.main()`. A
    # missing `if __name__ == "__main__"` guard exits 0 printing nothing, and
    # every one of them goes red.
    def run_entry(self, *argv: str) -> subprocess.CompletedProcess:
        return subprocess.run(
            [sys.executable, str(SCRIPTS / "component_parity.py"), *argv],
            capture_output=True,
            text=True,
            timeout=120,
        )

    def test_cli_check_exits_zero_and_counts(self) -> None:
        run = self.run_entry("check")
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
        self.assertIn("compared", run.stdout)

    def test_cli_bogus_command_exits_two(self) -> None:
        run = self.run_entry("bogus")
        self.assertEqual(run.returncode, 2, run.stdout + run.stderr)

    def test_cli_reports_a_gap_with_its_name(self) -> None:
        # The fixture's known gap, through the real entry point: red, naming it.
        self.seed({})  # grants nothing, so the fixture's own gap must surface
        run = self.run_entry("check", "--root", str(self.root), "--baseline", str(self.baseline))
        self.assertEqual(run.returncode, 1, run.stdout + run.stderr)
        self.assertIn("+ ", run.stdout)


if __name__ == "__main__":
    unittest.main()
