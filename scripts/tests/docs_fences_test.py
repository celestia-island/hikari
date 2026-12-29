"""Tests for `scripts/docs_fences.py` and the fence scanner of `docs_common.py`.

Run:  python3 -m unittest discover -s scripts/tests -p 'docs_fences_test.py'

* identity — the known-answer vectors of SPEC §6;
* the scanner — every fence body of three markdown files FROZEN FROM THE
  ENGINE'S OWN PARSER (`fixtures/engine-fences/`, lagrange's parity fixture),
  byte for byte, plus the inline vectors of lagrange's port;
* the gates, each with a negative control that is KNOWN TO GO RED:
  - `check-parity` over a fixture docs tree;
  - `check-tsx` without a compiler (a fence that lacks `export default`) and,
    where node and the web package's install exist, with the real `vue-tsc`;
  - `check-rust`, where cargo and a prepared registry exist, with the real
    build (a fence that does not compile, a program that panics).  [comment-gate-ok: 说明该用例为何存在——负对照证明门禁能拒绝坏输入]
*  - `check-prose` over a fixture tree (a vertical tab splitlines would
    swallow, a repeated sentence under the length cap, the exemptions);
  - `check-prose-parity` over a fixture tree (non-component pages in scope,
    `--files` expanding to siblings, a deleted/truncated paragraph, a block-kind
    swap, an HTML placeholder and deleted list items / table rows red, the
    baseline ratchet and `--tighten`).

Set `HIKARI_DOCS_SKIP_HEAVY=1` to skip the two compiler-backed controls.
"""

from __future__ import annotations

import io
import json
import os
import shutil
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))

import docs_common as dc
import docs_fences as df

ROOT = dc.repo_root()
FIXTURES = SCRIPTS / "tests/fixtures/engine-fences"
HEAVY_SKIP = bool(os.environ.get("HIKARI_DOCS_SKIP_HEAVY"))
NODE = shutil.which("node")
TS_TOOLCHAIN = NODE is not None and (ROOT / df.VUE_TSC).is_file() and (ROOT / df.VUE_PACKAGE / "node_modules/typescript").is_dir()
CARGO = os.environ.get("CARGO") or shutil.which("cargo")
# A prepared cargo home means an offline registry is all there is.
OFFLINE = bool(os.environ.get("CARGO_HOME"))

SITE = """
[site]
title = "Fixture"
[languages]
default = "en"
order = ["en", "zh-Hans", "ja"]
"""

GOOD_TSX = 'import { HkButton } from "@celestia-island/hikari";\n\nexport default () => <HkButton label="Hi" />;\n'
BAD_TYPE_TSX = 'import { HkButton } from "@celestia-island/hikari";\n\nexport default () => (\n  <div>\n    <HkButton size={123} label="Hi" />\n  </div>\n);\n'
BAD_DEFAULT_TSX = "export default 42;\n"
GOOD_RUST = 'rsx! {\n    Button { variant: ButtonVariant::Primary, "Primary" }\n}'
BAD_TYPE_RUST = 'rsx! {\n    Button { variant: "primary", "Primary" }\n}'
PANIC_RUST = 'let index: Vec<u8> = Vec::new();\nlet _ = index[1];\nrsx! {\n    div { "never printed" }\n}'


def page(*fences: tuple[str, str]) -> str:
    """A component page whose body is the given `(info, body)` fences."""
    out = ["---", "title: Demo", "icon: star", "component:", "  layer: layer1", "  group: buttons", "  order: 10", "---", "", "# Demo", ""]
    for info, body in fences:
        out += [f"```{info}", body, "```", ""]
    return "\n".join(out)


def opening_line(text: str, ordinal: int) -> int:
    """1-based line of the `ordinal`-th (1-based) fence's OPENING line (a
    closing fence line starts with the same three backticks)."""
    seen = 0
    inside = False
    for number, line in enumerate(text.split("\n"), start=1):
        if line.startswith("```"):
            if not inside:
                seen += 1
                if seen == ordinal:
                    return number
            inside = not inside
    raise AssertionError("no such fence")


class Tree:
    """A throwaway root: `docs/` is written here; `packages/` links to the
    real repository so the compiler gates resolve the real library."""

    def __init__(self) -> None:
        self._tmp = tempfile.TemporaryDirectory(prefix="hikari-fences-test-")
        self.root = Path(self._tmp.name)
        (self.root / "docs").mkdir()
        (self.root / "docs/lagrange.toml").write_text(SITE)
        for locale in ("en", "zh-Hans", "ja"):
            (self.root / "docs" / locale / "components").mkdir(parents=True)
        (self.root / "packages").symlink_to(ROOT / "packages", target_is_directory=True)

    def write(self, locale: str, slug: str, text: str) -> Path:
        path = self.root / "docs" / locale / "components" / f"{slug}.md"
        path.write_text(text, encoding="utf-8")
        return path

    def write_rel(self, locale: str, rel: str, text: str) -> Path:
        path = self.root / "docs" / locale / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
        return path

    def run(self, *argv: str) -> tuple[int, str]:
        out = io.StringIO()
        err = io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = df.main([*argv, "--root", str(self.root)])
        return code, out.getvalue() + err.getvalue()

    def close(self) -> None:
        (self.root / "packages").unlink()  # the link goes first, by name
        self._tmp.cleanup()


class Identity(unittest.TestCase):
    def test_spec_vectors(self) -> None:
        tsx = "export default () => <p>hi</p>;"
        rust = 'rsx! {\n    Button { variant: ButtonVariant::Primary, "Primary" }\n}'
        self.assertEqual(dc.tsx_key(tsx), "bd2c999f818e038e")
        self.assertEqual(dc.rust_key(rust), "40c87bf3a1fd738a")
        self.assertEqual(dc.demo_id(tsx, rust), "3c385dc6dcf16ae2")
        self.assertEqual(dc.demo_id(tsx, None), "07256a06c2996d42")
        self.assertEqual(dc.demo_id(None, rust), "7f096bcfabbb70bb")
        # The engine's wrapper, byte for byte (SPEC §1.2).
        self.assertEqual(
            df.RUST_HEAD + rust + "\n" + df.RUST_TAIL,
            "use hikari_components::*;\nuse hikari_components::prelude::*;\n\nfn main() {\n    let vnode: VNode = {\n"
            + rust
            + "\n    };\n    print!(\"{}\", vnode.render_to_html());\n}\n",
        )
        # A body's first line is line 6 of the generated file: the offset a compiler diagnostic refers to.
        self.assertEqual(df.RUST_HEAD.count("\n") + 1, df.RUST_BODY_FIRST_LINE)
        self.assertEqual(df.MIRRORED_CRATES, ("tairitsu-vdom", "tairitsu-hooks", "tairitsu-macros"))


class Scanner(unittest.TestCase):
    def test_reproduces_the_engine_parser_byte_for_byte(self) -> None:
        expected = json.loads((FIXTURES / "engine-fences.json").read_text(encoding="utf-8"))
        self.assertIn("_provenance", expected)  # the frozen output of lagrange's Rust block scanner
        crlf = "\ufeff" + (FIXTURES / "crlf.lf.md").read_text(encoding="utf-8").replace("\n", "\r\n")
        sources = {
            "cases.md": (FIXTURES / "cases.md").read_text(encoding="utf-8"),
            "crlf.md": crlf,
            "more.md": (FIXTURES / "more.md").read_text(encoding="utf-8"),
        }
        for name, source in sources.items():
            with self.subTest(fixture=name):
                self.assertEqual([fence.code for fence in dc.scan_fences(source)], expected[name])
        first = dc.scan_fences(sources["cases.md"])[0]
        self.assertEqual((first.info, first.line), ("rust", 5))

    def test_the_port_own_vectors(self) -> None:
        # The same cases lagrange's TypeScript port pins against the engine.
        md = "- item one\n\n  ```hikari tsx\n  export default () => <p>hi</p>;\n      indented twice as far\n  ```\n- item two\n\n"
        fences = dc.scan_fences(md)
        self.assertEqual([(f.line, f.code) for f in fences], [(3, "export default () => <p>hi</p>;\n    indented twice as far\n")])
        fences = dc.scan_fences("intro\n\n```hikari tsx\nexport default () => <p>hi</p>;\nnot closed")
        self.assertEqual(fences[0].code, "export default () => <p>hi</p>;\nnot closed\n")
        fences = dc.scan_fences("```hikari tsx\r\nimport { ref } from \"vue\";\r\nexport default () => <p>hi</p>;\r\n```\r\n")
        self.assertEqual(fences[0].code, 'import { ref } from "vue";\nexport default () => <p>hi</p>;\n')
        self.assertEqual(dc.live_fence_source("export default () => <p>hi</p>;\n\n\n   \n\t\n"), "export default () => <p>hi</p>;")
        # Rust's `trim_end` is the Unicode White_Space property: U+001C is not one of them.
        self.assertEqual(dc.live_fence_source("x\n\u001c"), "x\n\u001c")
        self.assertEqual(dc.frontmatter_body_line("---\ntitle: x\n---\n```hikari tsx\nT\n```\n"), 3)
        self.assertEqual(dc.frontmatter_body_line("---\ntitle: x\n\nbody"), 0)  # not frontmatter without a closing fence
        self.assertEqual(len(dc.scan_fences("---\ntitle: x\n---\n```hikari tsx\nT\n```\n")), 1)

    def test_only_the_routed_info_strings_are_live(self) -> None:
        self.assertEqual(dc.live_fence_kind("hikari tsx"), "tsx")
        self.assertEqual(dc.live_fence_kind("hikari:tsx"), "tsx")
        self.assertEqual(dc.live_fence_kind("hikari rust"), "rust")
        self.assertEqual(dc.live_fence_kind("hikari:rust"), "rust")
        self.assertEqual(dc.live_fence_kind("hikari"), "rust")
        for info in ("hikari  tsx", "hikari tsx title=x", "hikari TSX", "tsx", ""):
            self.assertIsNone(dc.live_fence_kind(info), info)


@unittest.skipIf(HEAVY_SKIP, "HIKARI_DOCS_SKIP_HEAVY=1")
class ParityGate(unittest.TestCase):
    def test_a_translation_whose_fence_differs_goes_red(self) -> None:
        tree = Tree()
        try:
            tree.write("en", "demo", page(("hikari tsx", GOOD_TSX), ("hikari rust", GOOD_RUST)))
            tree.write("zh-Hans", "demo", page(("hikari tsx", GOOD_TSX), ("hikari rust", GOOD_RUST)))
            tree.write("ja", "demo", page(("hikari tsx", GOOD_TSX), ("hikari rust", 'rsx! {\n    div { "drifted" }\n}')))
            code, out = tree.run("check-parity")
            self.assertEqual(code, 1)  # the known-red control
            self.assertIn("docs/ja/components/demo.md: live example #2 (rust) differs from the en page's #2 (rust) (docs/en/components/demo.md)", out)
            tree.write("ja", "demo", page(("hikari tsx", GOOD_TSX), ("hikari rust", GOOD_RUST)))
            code, out = tree.run("check-parity")
            self.assertEqual(code, 0, out)
            self.assertIn("check-parity OK", out)
            # One fence fewer is a drift too.
            tree.write("zh-Hans", "demo", page(("hikari tsx", GOOD_TSX)))
            code, out = tree.run("check-parity")
            self.assertEqual(code, 1)
            self.assertIn("live example nothing differs from the en page's #2 (rust)", out)
        finally:
            tree.close()


@unittest.skipIf(HEAVY_SKIP, "HIKARI_DOCS_SKIP_HEAVY=1")
class TsxGate(unittest.TestCase):
    def test_a_fence_without_export_default_fails_before_any_compiler(self) -> None:
        tree = Tree()
        try:
            text = page(("hikari tsx", 'import { HkButton } from "@celestia-island/hikari";\n\nconst Demo = () => <HkButton label="Hi" />;'))
            tree.write("en", "demo", text)
            code, out = tree.run("check-tsx")
            self.assertEqual(code, 1)  # the known-red control
            self.assertIn(f"docs/en/components/demo.md:{opening_line(text, 1)}: the TSX example does not `export default`", out)
            self.assertNotIn("vue-tsc", out)  # refused before any compiler ran
            tree.write(
                "en",
                "demo",
                page(("hikari tsx", 'import { HkButton } from "@celestia-island/hikari";\n\nconst Demo = () => <HkButton label="Hi" />;\n\nexport { Demo as default };')),
            )
            code = tree.run("check-tsx")[0]  # `as default` counts: the compiler decides from here
            self.assertEqual(code, 0 if TS_TOOLCHAIN else df._EXIT_ENV)
        finally:
            tree.close()

    @unittest.skipUnless(TS_TOOLCHAIN, "node or the web package's install is absent")
    def test_the_real_vue_tsc_gate_bites(self) -> None:
        tree = Tree()
        try:
            good = dc.tsx_key(GOOD_TSX)
            text = page(("hikari tsx", GOOD_TSX), ("hikari tsx", BAD_TYPE_TSX), ("hikari tsx", BAD_DEFAULT_TSX))
            tree.write("en", "demo", text)
            tree.write("zh-Hans", "demo", text)
            code, out = tree.run("check-tsx")
            self.assertEqual(code, 1, out)  # the known-red control: the compiler is the authority
            # The type error is reported on its own markdown line: the fence's
            # opening line + the body line (`<HkButton size={123} …>` is body line 5).
            line = opening_line(text, 2) + 5
            self.assertIn(f"docs/en/components/demo.md:{line}:", out)
            self.assertIn("TS2322: Type 'number' is not assignable", out)
            self.assertIn(f"the same example in docs/zh-Hans/components/demo.md:{opening_line(text, 2)}", out)
            self.assertIn(
                "TS2322: (the default export) Type 'Promise<{ default: number; }>' is not assignable to type 'Promise<{ default: Component; }>'",
                out,
            )
            self.assertNotIn(good, out)  # the valid example contributes nothing: the gate is not simply red
            tree.write("en", "demo", page(("hikari tsx", GOOD_TSX)))
            tree.write("zh-Hans", "demo", page(("hikari tsx", GOOD_TSX)))
            code, out = tree.run("check-tsx")
            self.assertEqual(code, 0, out)
            self.assertIn("check-tsx OK — 1 TSX example(s) in 2 page(s)", out)
            # `--files` narrows the gate to the given pages.
            tree.write("ja", "other", page(("hikari tsx", BAD_TYPE_TSX)))
            self.assertEqual(tree.run("check-tsx", "--files", str(tree.root / "docs/en/components/demo.md"))[0], 0)
            self.assertEqual(tree.run("check-tsx")[0], 1)
        finally:
            tree.close()


@unittest.skipIf(HEAVY_SKIP, "HIKARI_DOCS_SKIP_HEAVY=1")
class RustGate(unittest.TestCase):
    @unittest.skipUnless(CARGO, "cargo is not on PATH")
    def test_the_real_cargo_gate_bites(self) -> None:
        tree = Tree()
        cache_parent = Path(os.environ["CARGO_TARGET_DIR"]) / "hikari-docs-selftest" if os.environ.get("CARGO_TARGET_DIR") else None
        cache_parent.mkdir(parents=True, exist_ok=True) if cache_parent else None
        cache = cache_parent or Path(tempfile.mkdtemp(prefix="hikari-fences-cache-"))
        try:
            text = page(("hikari rust", GOOD_RUST), ("hikari rust", BAD_TYPE_RUST), ("hikari rust", PANIC_RUST))
            tree.write("en", "demo", text)
            tree.write("zh-Hans", "demo", text)
            argv = ["check-rust", "--cache-dir", str(cache)] + (["--offline"] if OFFLINE else [])
            code, out = tree.run(*argv)
            if code == df._EXIT_ENV:  # a dependency that does not build: this host is not prepared
                self.skipTest(out.strip().splitlines()[-1] if out.strip() else "cargo environment not prepared")
            self.assertEqual(code, 1, out)  # the known-red control
            # The compile error names the fence and its own line: the offending
            # statement is body line 2 of the second fence.
            self.assertIn(f"docs/en/components/demo.md:{opening_line(text, 2) + 2}: [compile] rsx! {{", out)
            self.assertIn(f"the same example in docs/zh-Hans/components/demo.md:{opening_line(text, 2)}", out)
            self.assertIn("mismatched types", out)
            self.assertIn(f"docs/en/components/demo.md:{opening_line(text, 3)}: [run] exited with 101", out)  # the panic
            self.assertNotIn(dc.rust_key(GOOD_RUST), out)
            tree.write("en", "demo", page(("hikari rust", GOOD_RUST)))
            tree.write("zh-Hans", "demo", page(("hikari rust", GOOD_RUST)))
            code, out = tree.run(*argv)
            if code == df._EXIT_ENV:
                self.skipTest("cargo environment not prepared")
            self.assertEqual(code, 0, out)
            self.assertIn("check-rust OK — 1 Rust example(s) built and rendered in 2 page(s)", out)
        finally:
            tree.close()
            if cache_parent is None:
                shutil.rmtree(cache, ignore_errors=True)


class ProseGate(unittest.TestCase):
    """`check-prose` over a fixture tree — the file-walking half that the
    in-process `--selftest` cannot reach: how the page is split into lines,
    which prefixes are exempt, and what the exit code is.  [comment-gate-ok: 文件遍历半边的负对照——证明门禁在真页面上会拒绝拼接与 splitlines 会吞掉的控制符]"""

    def test_clean_pages_pass(self) -> None:
        tree = Tree()
        self.addCleanup(tree._tmp.cleanup)
        # A heading of 4,001 characters and a table row with a repeated cell
        # are exempt from the length rule; the repetition rule still reads the
        # table row, so this page must fail on THAT line and nothing else.
        tree.write("en", "table", page() + chr(10) + "# " + df.prose_distinct(4001) + chr(10) + "| " + ("x y z " * 300) + " |" + chr(10))
        code, out = tree.run("check-prose")
        self.assertEqual(code, 1, out)
        self.assertIn("docs/en/components/table.md", out)
        self.assertEqual(out.count("repeats"), 1, out)
        self.assertNotIn("line is", out, "the heading and the table row are exempt from the length rule")

    def test_a_leading_bom_and_typography_pass(self) -> None:
        tree = Tree()
        self.addCleanup(tree._tmp.cleanup)
        tree.write("en", "clean", page() + chr(10) + chr(0xFEFF) + "leading BOM" + chr(10) + "a" + chr(0xA0) + "b" + chr(0x200B) + "c" + chr(9) + "tab" + chr(10))
        code, out = tree.run("check-prose")
        self.assertEqual(code, 0, out)

    def test_a_vertical_tab_is_seen_as_a_control_character(self) -> None:
        # str.splitlines() would treat this vertical tab as a line break and
        # hide it; splitting on the newline alone catches it —
        # MUT:prose-splitlines (splitlines() instead of split(chr(10))) reddens this.
        tree = Tree()
        self.addCleanup(tree._tmp.cleanup)
        tree.write("en", "vt", page() + chr(10) + "a vertical" + chr(11) + "tab" + chr(10))
        code, out = tree.run("check-prose")
        self.assertEqual(code, 1, out)
        self.assertIn("U+000B", out)

    def test_a_repeated_sentence_under_the_length_cap_is_a_splice(self) -> None:
        # The incident shape: 39 characters x 25 = 975, far under 4,000, and
        # a stride-20 scan would have walked past it.
        tree = Tree()
        self.addCleanup(tree._tmp.cleanup)
        tree.write("en", "splice", page() + chr(10) + ("The same sentence over and over again. " * 25) + chr(10))
        code, out = tree.run("check-prose")
        self.assertEqual(code, 1, out)
        self.assertIn("repeats", out)

    def test_selftest_runs_before_the_tree_is_read(self) -> None:
        # Straight into main with a root that cannot be read: Tree.run would
        # append its own --root after this one and argparse keeps the LAST,
        # so the first cut of this test never exercised the broken tree at
        # all. MUT:prose-selftest-after-pageset (a selftest placed after
        # page_set()) reddens this.
        out = io.StringIO()
        err = io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = df.main(["check-prose", "--selftest", "--root", "/nonexistent/docs-root"])
        self.assertEqual(code, 0, out.getvalue() + err.getvalue())
        self.assertIn("selftest OK", out.getvalue())

    def test_selftest_is_refused_for_other_commands(self) -> None:
        out = io.StringIO()
        err = io.StringIO()
        with redirect_stdout(out), redirect_stderr(err), self.assertRaises(SystemExit):
            df.main(["check-parity", "--selftest", "--root", "/nonexistent/docs-root"])
        self.assertIn("check-prose / check-prose-parity only", err.getvalue())


PARITY_PAGE = {
    "en": "# Demo\n\n## Shape\n\nA sentence.\n\nAnother sentence.\n",
    "zh-Hans": "# 演示\n\n## 形状\n\n一句话。\n\n另一句话。\n",
    "ja": "# デモ\n\n## 形\n\n一文です。\n\nもう一文です。\n",
}


class ProseParityGate(unittest.TestCase):
    """`check-prose-parity` over a fixture tree: the default scope is every
    paired page (not only components/), `--files` expands a copy to its
    language siblings, a deleted or truncated paragraph goes red, and the
    baseline ratchet allows the known gap while a new one fails.  [comment-gate-ok: 文件遍历半边的负对照——证明门禁在真页面上会因删段/截断而红并点名条目]"""

    def _write_page(self, tree: Tree, rel: str, texts: dict[str, str] | None = None) -> None:
        for locale, text in (texts or PARITY_PAGE).items():
            tree.write_rel(locale, rel, text)

    def test_default_scope_covers_non_component_pages_and_files_expands_siblings(self) -> None:
        tree = Tree()
        try:
            self._write_page(tree, "design/guide.md")
            self._write_page(tree, "components/demo.md")
            baseline = tree.root / "baseline.json"
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            code, out = tree.run("check-prose-parity", "--all", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            self.assertIn("2 paired path(s) / 6 file(s) compared", out)
            self.assertIn("scope: every docs/<locale>/<path> present in 2+ languages", out)
            # A violation on a design page fails the default gate: the other
            # gates' component-page default skips design pages, so this gate
            # is the only net here. MUT:prose-parity-design-page — delete the
            # deleted-paragraph branch and the run below flips to rc=0.
            tree.write_rel("zh-Hans", "design/guide.md", PARITY_PAGE["zh-Hans"].replace("一句话。\n\n", ""))
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/guide.md [zh-Hans]: blocks[shape]:got=1,want=2", out)
            # --files accepts the en copy and still compares the zh-Hans sibling.
            code, out = tree.run(
                "check-prose-parity", "--files", str(tree.root / "docs/en/design/guide.md"), "--baseline", str(baseline)
            )
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/guide.md [zh-Hans]: blocks[shape]:got=1,want=2", out)
            self.assertIn("--files selection expanded to every language copy", out)
            # A clean selection passes while a violation on another page waits.
            tree.write_rel("zh-Hans", "design/guide.md", PARITY_PAGE["zh-Hans"])
            tree.write_rel("ja", "components/demo.md", PARITY_PAGE["ja"].replace("一文です。\n\n", ""))
            code, out = tree.run(
                "check-prose-parity", "--files", str(tree.root / "docs/en/design/guide.md"), "--baseline", str(baseline)
            )
            self.assertEqual(code, 0, out)
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ components/demo.md [ja]: blocks[shape]:got=1,want=2", out)
        finally:
            tree.close()

    def test_negative_control_red_and_baseline_ratchet(self) -> None:
        tree = Tree()
        try:
            self._write_page(tree, "design/guide.md")
            baseline = tree.root / "baseline.json"
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            # A missing baseline is a gate that cannot run (exit 2), not a pass.
            code, out = tree.run("check-prose-parity", "--baseline", str(tree.root / "missing.json"))
            self.assertEqual(code, 2, out)
            self.assertIn("no prose parity baseline", out)
            # A deleted paragraph: red, and the exact entry is named.
            tree.write_rel("zh-Hans", "design/guide.md", PARITY_PAGE["zh-Hans"].replace("一句话。\n\n", ""))
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/guide.md [zh-Hans]: blocks[shape]:got=1,want=2", out)
            # Tighten refuses to widen an existing baseline without --allow-widen.
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("tighten REFUSED", out)
            code, out = tree.run("check-prose-parity", "--tighten", "--allow-widen", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            # The baselined gap is now green...
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            self.assertIn("1 page(s) with a known gap (2 entry(s))", out)
            # ...but truncating another paragraph in the same dirty page is a new entry.
            tree.write_rel("zh-Hans", "design/guide.md", "# 演示\n\n## 形状\n\n一句话\n\n另一句话。\n")
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/guide.md [zh-Hans]: punct[shape.0]:'话'", out)
            # Restoring closes the gap: the ratchet names it and the BLIND
            # check refuses a non-empty baseline over zero gaps, so the human
            # must tighten; the tightened empty baseline is green.
            tree.write_rel("zh-Hans", "design/guide.md", PARITY_PAGE["zh-Hans"])
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("ratchet: design/guide.md [zh-Hans]: blocks[shape]:got=1,want=2 可收紧", out)
            self.assertIn("BLIND", out)
            # Tighten shrinks the baseline back to empty.
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            self.assertEqual(
                df.load_prose_parity_baseline(baseline),
                ({}, {"design/guide.md": ["en", "ja", "zh-Hans"]}),
            )
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            # --files cannot tighten: it would drop the other pages from the baseline.
            code, out = tree.run(
                "check-prose-parity", "--tighten", "--files", str(tree.root / "docs/en/design/guide.md"), "--baseline", str(baseline)
            )
            self.assertEqual(code, 2, out)
            self.assertIn("--files would drop the other pages", out)
        finally:
            tree.close()

    def test_heading_and_punctuation_entries_are_named_red(self) -> None:
        tree = Tree()
        try:
            self._write_page(tree, "design/guide.md")
            baseline = tree.root / "baseline.json"
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            tree.write_rel("zh-Hans", "design/guide.md", "# 演示\n\n一句话。\n\n另一句话。\n")
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/guide.md [zh-Hans]: headings[shape]:got=none,want=2", out)
            tree.write_rel("zh-Hans", "design/guide.md", PARITY_PAGE["zh-Hans"].replace("一句话。", "一句话."))
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/guide.md [zh-Hans]: punct[shape.0]:'.'", out)
        finally:
            tree.close()

    def test_section_slug_keys_survive_a_synchronized_section_insertion(self) -> None:
        tree = Tree()
        try:
            zh_gap = PARITY_PAGE["zh-Hans"].replace("一句话。\n\n", "")
            self._write_page(tree, "design/guide.md", {"en": PARITY_PAGE["en"], "ja": PARITY_PAGE["ja"], "zh-Hans": zh_gap})
            baseline = tree.root / "baseline.json"
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            self.assertIn("1 page(s) with a known gap (2 entry(s))", out)
            # Insert a clean (empty) section in EVERY language before the
            # section whose gap is registered: an ordinal key would shift the
            # gap from [2] to [3] and turn into +/ratchet noise; the slug key
            # leaves it unchanged. MUT:prose-entry-index-key — putting the
            # ordinal back makes this check fail.
            inserted = {
                "en": PARITY_PAGE["en"].replace("## Shape\n\n", "## Inserted\n\n## Shape\n\n"),
                "ja": PARITY_PAGE["ja"].replace("## 形\n\n", "## 挿入\n\n## 形\n\n"),
                "zh-Hans": zh_gap.replace("## 形状\n\n", "## 插入\n\n## 形状\n\n"),
            }
            self._write_page(tree, "design/guide.md", inserted)
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            self.assertIn("1 page(s) with a known gap (2 entry(s))", out)
            self.assertNotIn("ratchet:", out)
            # Renaming the en heading changes that section's key: the new key
            # is a + entry and the old key is a ratchet line.
            renamed = dict(inserted)
            renamed["en"] = renamed["en"].replace("## Shape\n\n", "## Shape Guide\n\n")
            self._write_page(tree, "design/guide.md", renamed)
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/guide.md [zh-Hans]: blocks[shape-guide]:got=1,want=2", out)
            self.assertIn("ratchet: design/guide.md [zh-Hans]: blocks[shape]:got=1,want=2 可收紧", out)
        finally:
            tree.close()

    def test_the_baseline_entry_key_format_marker_is_pinned_and_migrated(self) -> None:
        tree = Tree()
        try:
            self._write_page(tree, "design/guide.md")
            baseline = tree.root / "baseline.json"
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            data = json.loads(baseline.read_text(encoding="utf-8"))
            self.assertEqual(data["entry-key-format"], "section-slug-v1")
            # A pre-slug baseline (no marker, ordinal keys) is refused with
            # exit 2 and the migration instruction instead of a 1527-entry diff.
            data.pop("entry-key-format")
            data["design/guide.md"] = {"zh-Hans": ["blocks[2]:got=1,want=2"]}
            baseline.write_text(json.dumps(data), encoding="utf-8")
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 2, out)
            self.assertIn("entry-key format", out)
            self.assertIn("--tighten --allow-widen", out)
            # Our fixture has no visible gap now, so make one to exercise the
            # migration rewrite: tighten without --allow-widen refuses when the
            # new key would add an entry, with the flag it rewrites and pins
            # the marker again.
            self._write_page(tree, "design/guide.md", {"en": PARITY_PAGE["en"], "ja": PARITY_PAGE["ja"], "zh-Hans": PARITY_PAGE["zh-Hans"].replace("一句话。\n\n", "")})
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("tighten REFUSED", out)
            code, out = tree.run("check-prose-parity", "--tighten", "--allow-widen", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            data = json.loads(baseline.read_text(encoding="utf-8"))
            self.assertEqual(data["entry-key-format"], "section-slug-v1")
            self.assertIn("blocks[shape]:got=1,want=2", data["design/guide.md"]["zh-Hans"])
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
        finally:
            tree.close()

    def test_files_scope_ignores_baseline_entries_of_other_pages(self) -> None:
        tree = Tree()
        try:
            self._write_page(tree, "design/guide.md")
            self._write_page(tree, "components/demo.md")
            baseline = tree.root / "baseline.json"
            tree.write_rel("zh-Hans", "components/demo.md", PARITY_PAGE["zh-Hans"].replace("一句话。\n\n", ""))
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            code, out = tree.run(
                "check-prose-parity", "--files", str(tree.root / "docs/en/design/guide.md"), "--baseline", str(baseline)
            )
            self.assertEqual(code, 0, out)
            self.assertIn("0 page(s) with a known gap (0 entry(s))", out)
            self.assertNotIn("BLIND", out)
            self.assertNotIn("ratchet:", out)
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            self.assertIn("1 page(s) with a known gap (2 entry(s))", out)
        finally:
            tree.close()

    def test_block_kind_html_placeholder_and_list_table_entries_are_named_red(self) -> None:
        kinds = {
            "en": "# T\n\n## S\n\nA sentence.\n\n- one\n",
            "zh-Hans": "# T\n\n## S\n\n一句话。\n\n- 一\n",
            "ja": "# T\n\n## S\n\n一文です。\n\n- 一\n",
        }
        rows = {
            "en": "# T\n\n## S\n\nA sentence.\n\n- one\n- two\n- three\n\n| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\n",
            "zh-Hans": "# T\n\n## S\n\n一句话。\n\n- 一\n- 二\n- 三\n\n| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\n",
            "ja": "# T\n\n## S\n\n一文です。\n\n- 一\n- 二\n- 三\n\n| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\n",
        }
        tree = Tree()
        try:
            self._write_page(tree, "design/kinds.md", kinds)
            self._write_page(tree, "design/rows.md", rows)
            self._write_page(tree, "design/guide.md")
            baseline = tree.root / "baseline.json"
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            # Same block count, swapped kinds (para/list): the kind sequence names it.
            tree.write_rel("zh-Hans", "design/kinds.md", "# T\n\n## S\n\n- 一。\n\n一句话。\n")
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/kinds.md [zh-Hans]: kinds[s]:got=list,para,want=para,list", out)
            tree.write_rel("zh-Hans", "design/kinds.md", kinds["zh-Hans"])
            # A paragraph hidden behind an HTML comment is a different kind.
            tree.write_rel(
                "zh-Hans", "design/guide.md", PARITY_PAGE["zh-Hans"].replace("一句话。\n\n", "<!-- 隐藏的句子。 -->\n\n")
            )
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/guide.md [zh-Hans]: kinds[shape]:got=html,para,want=para,para", out)
            tree.write_rel("zh-Hans", "design/guide.md", PARITY_PAGE["zh-Hans"])
            # A deleted bullet changes the section's list-item count.
            tree.write_rel("zh-Hans", "design/rows.md", rows["zh-Hans"].replace("- 二\n", ""))
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/rows.md [zh-Hans]: list-items[s]:got=2,want=3", out)
            tree.write_rel("zh-Hans", "design/rows.md", rows["zh-Hans"])
            # A deleted table row changes the section's table-row count.
            tree.write_rel("zh-Hans", "design/rows.md", rows["zh-Hans"].replace("| 3 | 4 |\n", ""))
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/rows.md [zh-Hans]: table-rows[s]:got=2,want=3", out)
            tree.write_rel("zh-Hans", "design/rows.md", rows["zh-Hans"])
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
        finally:
            tree.close()

    def test_nested_list_items_are_counted(self) -> None:
        nested = {
            "en": "# T\n\n## S\n\n- one\n  - sub one\n  - sub two\n- two\n",
            "zh-Hans": "# T\n\n## S\n\n- 一\n  - 子一\n  - 子二\n- 二\n",
            "ja": "# T\n\n## S\n\n- 一\n  - 子一\n  - 子二\n- 二\n",
        }
        tree = Tree()
        try:
            self._write_page(tree, "design/nested.md", nested)
            baseline = tree.root / "baseline.json"
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            # Removing a nested sub-item changes the list-item count, so the
            # indented item lines must be counted too.
            tree.write_rel("zh-Hans", "design/nested.md", nested["zh-Hans"].replace("  - 子二\n", ""))
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/nested.md [zh-Hans]: list-items[s]:got=3,want=4", out)
            tree.write_rel("zh-Hans", "design/nested.md", nested["zh-Hans"])
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
        finally:
            tree.close()

    def test_length_ratio_autolink_and_link_only_rules(self) -> None:
        tree = Tree()
        try:
            self._write_page(tree, "design/guide.md")
            baseline = tree.root / "baseline.json"
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            # Dropping most of a translated paragraph keeps the block count
            # and the final period intact — the length ratio names it.
            tree.write_rel("zh-Hans", "design/guide.md", PARITY_PAGE["zh-Hans"].replace("一句话。", "一句。"))
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ design/guide.md [zh-Hans]: len-ratio[shape.0]:got=0.22,want=0.24..4.00", out)
            tree.write_rel("zh-Hans", "design/guide.md", PARITY_PAGE["zh-Hans"])
            # A paragraph that continues with a Markdown autolink stays ONE
            # paragraph (no para/html split), so the wrapping position is not
            # a block boundary and no entry appears.
            self._write_page(
                tree,
                "design/autolink.md",
                {
                    "en": "# T\n\n## S\n\nThe framework hosts the components; see\n<https://github.com/example/project> for the current API. Nothing else changed.\n",
                    "zh-Hans": "# T\n\n## S\n\n框架承载了这些组件的宿主职责；详情见当前 API 文档页面。除此之外没有任何其他变化。\n",
                    "ja": "# T\n\n## S\n\nフレームワークがコンポーネントをホストします。詳細は API を参照。他に変更はありません。\n",
                },
            )
            code, out = tree.run(
                "check-prose-parity", "--files", str(tree.root / "docs/en/design/autolink.md"), "--baseline", str(baseline)
            )
            self.assertEqual(code, 0, out)
            # A link-only line (a license reference) needs no sentence period.
            license_text = "# T\n\n## S\n\n[Demo License (DL), Version 1.0](../../../LICENSE)\n"
            self._write_page(tree, "design/license.md", {"en": license_text, "zh-Hans": license_text, "ja": license_text})
            code, out = tree.run(
                "check-prose-parity", "--files", str(tree.root / "docs/en/design/license.md"), "--baseline", str(baseline)
            )
            self.assertEqual(code, 0, out)
        finally:
            tree.close()

    def test_language_coverage_ratchet(self) -> None:
        tree = Tree()
        try:
            self._write_page(tree, "design/guide.md")
            baseline = tree.root / "baseline.json"
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            # Deleting one language's copy loses registered coverage: red,
            # naming the loss (it used to only become a ratchet hint).
            (tree.root / "docs/zh-Hans/design/guide.md").unlink()
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ languages: design/guide.md: lost zh-Hans", out)
            # A --files selection does not see the whole tree: the coverage
            # loss stays unreported there, and the full-tree run is the net.
            # MUT:page-languages-scope — T-b/T-c probes in mut.md hit exactly these.
            # comment-gate-ok: pinned by the rc=0 plus assertNotIn(languages:) assertions directly below.
            code, out = tree.run(
                "check-prose-parity", "--files", str(tree.root / "docs/en/design/guide.md"), "--baseline", str(baseline)
            )
            self.assertEqual(code, 0, out)
            self.assertNotIn("languages:", out)
            # Recording the loss is a widening: refused without the flag.
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("tighten REFUSED", out)
            self.assertIn("languages: design/guide.md: lost zh-Hans", out)
            code, out = tree.run("check-prose-parity", "--tighten", "--allow-widen", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            self.assertIn("WIDENED", out)
            # A translation landing later is a ratchet line, never a failure.
            # MUT:page-languages-ratchet — re-gaining a language turns this red.
            # comment-gate-ok: pinned by the ratchet assertion directly below.
            tree.write_rel("zh-Hans", "design/guide.md", PARITY_PAGE["zh-Hans"])
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            self.assertIn("ratchet: languages: design/guide.md: gained zh-Hans", out)
            # A brand-new page in one language only needs registration.
            tree.write_rel("ja", "design/only-ja.md", PARITY_PAGE["ja"])
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn(
                "+ languages: design/only-ja.md: new single-language page (docs/ja/design/only-ja.md)", out
            )
            # Registration is the FLAG-FREE path the message names: --tighten
            # records the new single-language page without --allow-widen (a
            # content gap or a coverage LOSS would still be refused here),
            # and the check goes green afterwards.
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            self.assertNotIn("REFUSED", out)
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            # Deleting the registered single page is a coverage LOSS again:
            # red, and recording it needs --allow-widen.
            (tree.root / "docs/ja/design/only-ja.md").unlink()
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("+ languages: design/only-ja.md: lost ja", out)
            code, out = tree.run("check-prose-parity", "--tighten", "--baseline", str(baseline))
            self.assertEqual(code, 1, out)
            self.assertIn("tighten REFUSED", out)
            code, out = tree.run("check-prose-parity", "--tighten", "--allow-widen", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            # A translation on a third language is free coverage: a ratchet
            # line, never a failure.
            # MUT:page-languages-ratchet — same ratchet semantics, third language.
            # comment-gate-ok: pinned by the ratchet assertion directly below.
            tree.write_rel("ko", "design/guide.md", PARITY_PAGE["en"])
            code, out = tree.run("check-prose-parity", "--baseline", str(baseline))
            self.assertEqual(code, 0, out)
            self.assertIn("ratchet: languages: design/guide.md: gained ko", out)
        finally:
            tree.close()

    def test_selftest_runs_before_the_tree_is_read(self) -> None:
        out = io.StringIO()
        err = io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = df.main(["check-prose-parity", "--selftest", "--root", "/nonexistent/docs-root"])
        self.assertEqual(code, 0, out.getvalue() + err.getvalue())
        self.assertIn("check-prose-parity selftest OK", out.getvalue())


class Scope(unittest.TestCase):
    def test_default_scope_is_the_component_pages_and_all_reaches_the_legacy_ones(self) -> None:
        tree = Tree()
        try:
            tree.write("en", "demo", page(("hikari tsx", GOOD_TSX)))
            legacy = tree.root / "docs/en/components/layer1"
            legacy.mkdir()
            (legacy / "old.md").write_text("```hikari:tsx\nexport default () => <p>legacy</p>;\n```\n")
            (tree.root / "docs/en/components/old_snake.md").write_text("```hikari\nrsx! { div { \"x\" } }\n```\n")
            out = io.StringIO()
            with redirect_stdout(out):
                self.assertEqual(df.main(["list", "--root", str(tree.root)]), 0)
            self.assertEqual(len(out.getvalue().splitlines()), 1)  # the flat, kebab-case pages only
            with redirect_stdout(io.StringIO()) as all_out:
                self.assertEqual(df.main(["list", "--all", "--root", str(tree.root)]), 0)
            self.assertEqual(len(all_out.getvalue().splitlines()), 3)
            with redirect_stdout(io.StringIO()):
                self.assertEqual(df.main(["list", "--files", str(tree.root / "docs/en/components/old_snake.md"), "--root", str(tree.root)]), 0)
        finally:
            tree.close()


if __name__ == "__main__":
    unittest.main()
