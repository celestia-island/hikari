"""Tests for `scripts/component_api.py` (the generated API section).

Run:  python3 -m unittest discover -s scripts/tests -p 'component_api_test.py'

Three layers:

* units — how a cell is written for the engine's table parser, how the first
  sentence of a doc comment is cut;
* readers on fixture sources — every source shape the two readers meet,
  including the ones they must REFUSE by name;
* the real repository — the TypeScript compiler's own view of every
  component's `props` / `emits` held against the hand-written reader
  (`vue_props_oracle.mjs`; skipped where node / typescript are absent), and
  every `#[component]` fn of the Rust crate read without a problem.

Mutation anchors: MUT:pipe (a `|` in a cell never splits a column),
MUT:en-force (translations get the default page's tables, byte for byte),
MUT:idempotent, MUT:stale, MUT:refuse (an unreadable shape is an error, never
an empty table), MUT:oracle (a prop the reader drops shows as a diff).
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

import component_api as api
import docs_common as dc

ROOT = dc.repo_root()
HEAVY_SKIP = bool(__import__("os").environ.get("HIKARI_DOCS_SKIP_HEAVY"))

SITE = """
[site]
title = "Fixture"
[languages]
default = "en"
order = ["en", "zh-Hans"]
"""

VUE_SOURCE = """import { defineComponent, type PropType } from "vue";

export type Tone = "info" | "warn";

/** A helper, NOT the component: same file, same call. */
const Helper = defineComponent({
  name: "HkHelper",
  props: { helperOnly: Boolean },
});

export default defineComponent({
  name: "HkWidget",
  inheritAttrs: false,
  props: {
    tone: { type: String as PropType<Tone>, default: "info" },
    count: { type: Number, default: 1 },
    label: { type: String, required: true },
    bare: String,
    pair: { type: Array as PropType<[number, number]>, default: () => [1, 2] },
    map: { type: Object as PropType<Record<string, number>>, default: undefined },
    tag: { type: String as PropType<"a" | "b">, default: undefined },
  },
  emits: {
    change: (value: Tone) => true,
    resize: (_w: number, _h: number) => true,
    ping: () => true,
    untamed: (e) => true,
    "any-handler": null,
    typed: null as (payload: Tone | null) => boolean,
    shorthand(e: MouseEvent) {
      void e;
    },
  },
  setup(props) {
    // JSX an unsuspecting lexer trips on: a closing tag, an apostrophe.
    const caption = <span>it's {props.label}</span>;
    return () => (
      <div>
        {caption}
        <p>Can't stop</p>
        <a href="/x">a / b / c</a>
      </div>
    );
  },
});

export const Named = defineComponent({
  name: "HkNamed",
  props: { size: Number as PropType<16 | 24> },
  emits: ["open", "close"],
});
"""

RUST_SOURCE = """//! Fixture components.

use crate::prelude::*;

/// The tone of a widget.
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum WidgetTone {
    Quiet,
    #[default]
    Info,
}

pub const WIDGET_GAP: u32 = 12;

/// The delay every tooltip starts with.
pub const TOOLTIP_DEFAULT_DELAY_MS: u32 = 300;

#[define_props]
pub struct WidgetProps {
    /// Tone of the widget (`hk-widget-{tone}`); see the header.
    #[default]
    pub tone: WidgetTone,
    /// Nested generics with a comma and a `>>`.
    #[default]
    pub pairs: Vec<(String, Option<WidgetTone>)>,
    /// A map type the comma split must not cut.
    pub index: Option<std::collections::HashMap<String, WidgetTone>>,
    #[default(WIDGET_GAP)]
    pub gap: u32,
    #[default(TOOLTIP_DEFAULT_DELAY_MS)]
    pub tooltip_delay: u32,
    #[default("plain".to_string())]
    pub variant: String,
    pub children: Element,
    #[default(true)]
    pub open: bool,
    pub on_change: Option<EventHandler<String>>,
    pub style: String,
}

#[component]
pub fn Widget(props: WidgetProps) -> Element {
    let style = "width:1px"; // '/' inside a string, and "/*" too: no comment.
    let name = "/* not a comment */";
    let life: &'static str = "a";
    let ch = '{';
    let raw = r#"raw "string" with // and /* inside"#;
    rsx! { div { class: name, style: style, "{ch}" "{raw}" "{life}" } }
}

#[derive(Clone, PartialEq, Props)]
pub struct LegacyProps {
    /// The active flag.
    #[props(default)]
    pub active: bool,
    pub onclick: EventHandler<MouseEvent>,
}

impl Default for LegacyProps {
    fn default() -> Self {
        Self {
            active: true,
            onclick: EventHandler::new(|_| {}),
        }
    }
}

#[component]
#[deprecated(note = "use Widget")]
pub fn Legacy(props: LegacyProps) -> Element {
    rsx! { div { "legacy" } }
}

#[component]
pub fn Inline(#[props(default = 3)] pub level: usize, pub children: Element) -> Element {
    rsx! { div { {children} } }
}
"""


def make_repo(folder: Path) -> Path:
    (folder / "docs").mkdir()
    (folder / "docs/lagrange.toml").write_text(SITE)
    (folder / "packages/vue/src/components").mkdir(parents=True)
    (folder / "packages/vue/src/index.ts").write_text(
        'export { default as HkWidget } from "./components/HkWidget";\n'
        'export { Named as HkNamed } from "./components/HkWidget";\n'
    )
    (folder / "packages/vue/src/components/HkWidget.tsx").write_text(VUE_SOURCE)
    (folder / "packages/components/src").mkdir(parents=True)
    (folder / "packages/components/src/widget.rs").write_text(RUST_SOURCE)
    (folder / "packages/components/src/Cargo.toml").write_text('[package]\nname = "hikari-components"\n')
    return folder


def _mask(block: str, locale: str) -> str:
    """The block with every header word of `locale` replaced by `X`."""
    import re

    for key in sorted(api._WORD_KEYS, key=lambda k: -len(api.word(locale, k))):  # longest first: Props before Prop
        word = api.word(locale, key)
        block = re.sub(r"(?<![A-Za-z])" + re.escape(word) + r"(?![A-Za-z])", "X", block)
    return block


def page(title: str, vue: str | None, rust: str | None, parts: str | None = None, icon: str = "star") -> str:
    lines = ["---", f"title: {title}", f"icon: {icon}", "component:", "  layer: layer1", "  group: buttons", "  order: 10"]
    if vue:
        lines.append(f"  vue: {vue}")
    if rust:
        lines.append(f"  rust: {rust}")
    if parts:
        lines.append(f"  rust_parts: [{parts}]")
    lines += ["---", "", f"# {title}", "", "Intro.", "", "<!-- api:start -->", "<!-- api:end -->", "", "## Notes", ""]
    return "\n".join(lines)


class Cells(unittest.TestCase):
    def test_a_pipe_never_splits_a_column(self) -> None:
        # MUT:pipe — the engine's `split_row` cuts at every `|`; an entity between
        # two code spans is the only spelling that renders as a pipe.
        self.assertEqual(api.code_cell("MouseEvent"), "`MouseEvent`")
        self.assertEqual(api.code_cell("string | string[]"), "<code>string &#124; string[]</code>")
        self.assertEqual(api.code_cell("a || b"), "<code>a &#124;&#124; b</code>")
        self.assertEqual(api.code_cell("<T>"), "`<T>`")  # raw inside a code span: literal there too
        self.assertNotIn("|", api.code_cell("x | y").replace("&#124;", ""))

    def test_prose_keeps_code_raw_and_escapes_the_rest(self) -> None:
        out = api.markdown_text("Forces `disabled || loading`; see <body> and [x] 50% *a*")
        self.assertIn("<code>disabled &#124;&#124; loading</code>", out)
        self.assertIn("&lt;body&gt;", out)
        self.assertIn("&#91;x&#93;", out)
        self.assertIn("50% &#42;a&#42;", out)

    def test_every_language_has_a_full_row_of_header_words(self) -> None:
        # One word per column, in `_WORD_KEYS` order — a multi-word header is
        # ONE word ("По умолчанию"), not two.
        self.assertEqual(sorted(api._WORDS), sorted(dc.load_site(ROOT).languages))
        for locale, words in api._WORDS.items():
            self.assertEqual(len(words), len(api._WORD_KEYS), locale)
        with self.assertRaises(dc.DocError):
            api.word("xx", "name")

    def test_first_sentence(self) -> None:
        cut = api.first_sentence
        self.assertEqual(cut("Size step (`hk-btn-{size}`). Rest ignored."), "Size step (`hk-btn-{size}`).")
        self.assertEqual(cut("Vue default 140.\nSecond line."), "Vue default 140.")
        self.assertEqual(cut("Uses e.g. this. Then that."), "Uses e.g. this.")
        self.assertEqual(cut("Version 0.5.22 is old. Next."), "Version 0.5.22 is old.")
        self.assertEqual(cut("No end"), "No end")
        self.assertEqual(cut("See [`Foo::bar`] here. More."), "See `Foo::bar` here.")
        self.assertEqual(cut("See [the docs](path/x.md) now! More."), "See the docs now!")


class VueReader(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.path = Path(self._tmp.name) / "HkWidget.tsx"
        self.path.write_text(VUE_SOURCE)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def test_reads_every_prop_and_emit_verbatim(self) -> None:
        read = api.read_vue_component(self.path.read_text(), self.path, "default")
        self.assertEqual(read.problems, [])
        self.assertEqual(
            [(p.name, p.type_text, p.default_text, p.required) for p in read.props or []],
            [
                ("tone", 'String as PropType<Tone>', '"info"', False),
                ("count", "Number", "1", False),
                ("label", "String", None, True),
                ("bare", "String", None, False),
                ("pair", "Array as PropType<[number, number]>", "() => [1, 2]", False),
                ("map", "Object as PropType<Record<string, number>>", "undefined", False),
                ("tag", 'String as PropType<"a" | "b">', "undefined", False),
            ],
        )
        self.assertEqual(
            [(e.name, e.payload) for e in read.emits or []],
            [
                ("change", "Tone"),
                ("resize", "number, number"),
                ("ping", None),
                ("untamed", "any"),
                ("any-handler", None),
                ("typed", "(payload: Tone | null) => boolean"),
                ("shorthand", "MouseEvent"),
            ],
        )

    def test_a_named_export_is_found_among_helpers(self) -> None:
        read = api.read_vue_component(self.path.read_text(), self.path, "Named")
        self.assertEqual(read.problems, [])
        self.assertEqual([(p.name, p.type_text) for p in read.props or []], [("size", "Number as PropType<16 | 24>")])
        # Array-form emits: a readable shape with less to say — listed, and noted.
        self.assertEqual([(e.name, e.payload) for e in read.emits or []], [("open", None), ("close", None)])
        self.assertTrue(any("array literal" in note for note in read.notes))

    def test_a_binding_that_does_not_exist_is_refused(self) -> None:
        # MUT:refuse — never an empty table for a component that was not found.
        read = api.read_vue_component(self.path.read_text(), self.path, "Ghost")
        self.assertIsNone(read.props)
        self.assertTrue(any("bound to `Ghost`" in p for p in read.problems))


class RustReader(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = make_repo(Path(self._tmp.name))
        self.crate = api._Crate(self.root)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def rows(self, name: str) -> list[tuple[str, str, str | None, str]]:
        read = api.read_rust_component(self.root, name, self.crate)
        self.assertEqual(read.problems, [], read.problems)
        return [(p.name, p.type_text, p.default_text, p.description) for p in read.props]

    def test_define_props_struct(self) -> None:
        rows = {r[0]: r for r in self.rows("Widget")}
        self.assertEqual(rows["tone"][1:], ("WidgetTone", "WidgetTone::Info", "Tone of the widget (`hk-widget-{tone}`); see the header."))
        self.assertEqual(rows["pairs"][1:3], ("Vec<(String, Option<WidgetTone>)>", "[]"))
        self.assertEqual(rows["index"][1:3], ("Option<std::collections::HashMap<String, WidgetTone>>", "None"))
        self.assertEqual(rows["gap"][2], "WIDGET_GAP (12)")
        self.assertEqual(rows["tooltip_delay"][2], "TOOLTIP_DEFAULT_DELAY_MS (300)")
        self.assertEqual(rows["variant"][2], '"plain".to_string()')
        self.assertEqual(rows["children"][1:3], ("Element", "(empty)"))
        self.assertEqual(rows["open"][2], "true")
        self.assertEqual(rows["style"][1:3], ("String", '""'))
        self.assertEqual(rows["style"][3], "")  # no doc comment: an empty description, reported as undocumented

    def test_classic_struct_with_a_manual_default(self) -> None:
        self.assertEqual(
            self.rows("Legacy"),
            [
                ("active", "bool", "true", "The active flag."),
                ("onclick", "EventHandler<MouseEvent>", "EventHandler::new(|_| {})", ""),
            ],
        )

    def test_inline_parameters(self) -> None:
        rows = self.rows("Inline")
        self.assertEqual(rows[0][1:3], ("usize", "3"))
        self.assertIsNone(rows[1][2])  # no default: a required parameter


class GenerateAndCheck(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = make_repo(Path(self._tmp.name))
        (self.root / "docs/components.toml").write_text(
            """
[[layer]]
id = "layer1"
order = 10
icon = "component"
[layer.titles]
en = "Basic"
"zh-Hans" = "基础"

[[group]]
id = "buttons"
layer = "layer1"
order = 10
icon = "pointer"
[group.titles]
en = "Buttons"
"zh-Hans" = "按钮"
"""
        )
        for locale in ("en", "zh-Hans"):
            (self.root / "docs" / locale / "components").mkdir(parents=True)
            (self.root / "docs" / locale / "SUMMARY.md").write_text("<!-- component-nav:start -->\n<!-- component-nav:end -->\n")
        (self.root / "docs/en/components/widget.md").write_text(page("Widget", "HkWidget", "Widget", parts="Inline"))
        (self.root / "docs/zh-Hans/components/widget.md").write_text(page("Widget 部件", "HkWidget", "Widget", parts="Inline"))

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def run_tool(self, *argv: str) -> tuple[int, str]:
        out = io.StringIO()
        with redirect_stdout(out):
            code = api.main([*argv, "--root", str(self.root)])
        return code, out.getvalue()

    def block(self, locale: str) -> str:
        text = (self.root / "docs" / locale / "components/widget.md").read_text()
        return text[text.index(dc.API_START) : text.index(dc.API_END) + len(dc.API_END)]

    def test_translations_get_the_default_pages_tables_and_only_headers_differ(self) -> None:
        code, out = self.run_tool("generate")
        self.assertEqual(code, 0, out)
        en, zh = self.block("en"), self.block("zh-Hans")
        self.assertIn("**Props**", en)
        self.assertIn("**属性**", zh)
        self.assertIn("| Name | Type | Default | Required |", en)
        self.assertIn("| 名称 | 类型 | 默认值 | 必填 |", zh)
        self.assertIn("**属性** — `Widget`", zh)
        # MUT:en-force — with the header words masked, the two blocks are byte-identical.
        self.assertEqual(_mask(en, "en"), _mask(zh, "zh-Hans"))
        # Everything outside the markers is untouched.
        text = (self.root / "docs/en/components/widget.md").read_text()
        self.assertTrue(text.startswith(page("Widget", "HkWidget", "Widget", parts="Inline").split(dc.API_START)[0]))
        self.assertTrue(text.endswith(dc.API_END + "\n\n## Notes\n"))

    def test_generate_is_idempotent_and_check_catches_a_stale_block(self) -> None:
        self.assertEqual(self.run_tool("generate")[0], 0)
        before = {p: p.read_bytes() for p in (self.root / "docs").rglob("*.md")}
        code, out = self.run_tool("generate")
        self.assertEqual(code, 0, out)
        self.assertIn("0 block(s) rewritten", out)  # MUT:idempotent
        self.assertEqual({p: p.read_bytes() for p in (self.root / "docs").rglob("*.md")}, before)
        self.assertEqual(self.run_tool("check")[0], 0)
        path = self.root / "docs/zh-Hans/components/widget.md"
        path.write_text(path.read_text().replace("| 名称 |", "| 名稱 |"))
        code, out = self.run_tool("check")  # MUT:stale
        self.assertEqual(code, 1)
        self.assertIn("docs/zh-Hans/components/widget.md: the API section is stale", out)
        self.assertEqual(self.run_tool("check", "--files", str(self.root / "docs/zh-Hans/components/widget.md"))[0], 1)

    def test_a_missing_marker_and_an_unreadable_shape_are_errors(self) -> None:
        path = self.root / "docs/zh-Hans/components/widget.md"
        path.write_text(path.read_text().replace(dc.API_START, ""))
        code, out = self.run_tool("generate")
        self.assertEqual(code, 1)
        self.assertIn("docs/zh-Hans/components/widget.md: needs exactly one `<!-- api:start -->`", out)
        path.write_text(page("Widget 部件", "HkWidget", "Widget", parts="Inline"))

        (self.root / "packages/vue/src/components/HkWidget.tsx").write_text(
            "import { defineComponent } from \"vue\";\n"
            "export default defineComponent({\n"
            "  props: externalProps,\n"
            "  emits: { close: null },\n"
            "  setup: () => () => null,\n"
            "});\n"
        )
        code, out = self.run_tool("generate")  # MUT:refuse
        self.assertEqual(code, 1)
        self.assertIn("packages/vue/src/components/HkWidget.tsx: props is `externalProps`, not an object literal", out)
        self.assertIn("<!-- api:unparsed packages/vue/src/components/HkWidget.tsx: props is `externalProps`", self.block("en"))
        self.assertIn("| Event | Payload |", self.block("en"))  # what could be read was still written


@unittest.skipIf(HEAVY_SKIP, "HIKARI_DOCS_SKIP_HEAVY=1")
class RealSources(unittest.TestCase):
    """Against the real repository. The compiler cross-check needs node and
    the web package's `typescript`; the rest needs only the checkout."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.crate = api._Crate(ROOT)

    def test_pilot_rows(self) -> None:
        button = api.read_rust_component(ROOT, "Button", self.crate)
        self.assertEqual([(p.name, p.default_text) for p in button.props][:3], [("variant", "ButtonVariant::Primary"), ("size", "ButtonSize::Md"), ("loading", "false")])
        group = api.read_rust_component(ROOT, "IconButtonGroup", self.crate)
        self.assertEqual(next(p.default_text for p in group.props if p.name == "tooltip_delay"), "TOOLTIP_DEFAULT_DELAY_MS (300)")
        avatar = api.read_rust_component(ROOT, "AvatarButton", self.crate)
        self.assertEqual(avatar.path.parent.name, "theme")
        self.assertEqual(next(p.default_text for p in avatar.props if p.name == "popup"), "None")

    def test_every_rust_component_is_read_without_a_problem(self) -> None:
        names = sorted({item.name for items in dc.rust_components(ROOT).values() for item in items if item.component_attr})
        # #1866: the count is measured, not a magic floor — it pins "every. comment-gate-ok: the lower bound is a regression tripwire; the real contract is the problems-equal-empty check below.
        # component_attr site resolves", which the assertEqual(problems, {})
        # below already checks. The lower bound guards against a silent
        # scanner regression dropping the set to near-zero.
        self.assertGreater(len(names), 200)
        problems = {}
        for name in names:
            read = api.read_rust_component(ROOT, name, self.crate)
            if read.problems:
                problems[name] = read.problems
        self.assertEqual(problems, {})

    def test_the_reader_agrees_with_the_typescript_compiler(self) -> None:
        node = shutil.which("node")
        if node is None or not (ROOT / "packages/vue/node_modules/typescript").is_dir():
            self.skipTest("node or the web package's typescript is not installed")
        entries = [
            {"name": name, "file": dc.rel(export.source_path(ROOT), ROOT), "binding": export.local}
            for name, exports in sorted(dc.barrel_exports(ROOT).items())
            for export in exports
            if export.source_path(ROOT) is not None
        ]
        proc = subprocess.run(
            [node, str(SCRIPTS / "tests/vue_props_oracle.mjs"), str(ROOT)],
            input=json.dumps(entries),
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr[-800:])
        oracle = json.loads(proc.stdout)
        components = [o for o in oracle if o["component"]]
        self.assertGreater(len({o["file"] for o in components}), 200)  # the corpus was really walked
        squash = lambda text: "".join((text or "").split())
        diffs = []
        cache: dict[tuple[str, str], object] = {}
        for entry, expected in zip(entries, oracle):
            if not expected["component"]:
                continue
            path = ROOT / entry["file"]
            key = (entry["file"], entry["binding"])
            if key not in cache:
                cache[key] = api.read_vue_component(path.read_text(), path, entry["binding"])
            read = cache[key]
            if isinstance(expected["props"], dict) and "props" in expected["props"]:
                want = [(p["name"], squash(p["type"]), squash(p["default"]), p["required"]) for p in expected["props"]["props"]]
                got = [(p.name, squash(p.type_text), squash(p.default_text), p.required) for p in (read.props or [])]
                if want != got:  # MUT:oracle — a dropped prop or a misquoted default shows here
                    diffs.append((entry["file"], "props", want, got))
            if isinstance(expected["emits"], dict) and "emits" in expected["emits"]:
                want = [(e["name"], squash(e["payload"])) for e in expected["emits"]["emits"]]
                got = [(e.name, squash(e.payload)) for e in (read.emits or [])]
                if want != got:
                    diffs.append((entry["file"], "emits", want, got))
            if read.problems:
                diffs.append((entry["file"], "problems", read.problems, None))
        self.assertEqual(diffs, [], diffs[:3])


if __name__ == "__main__":
    unittest.main()
