"""Tests for `scripts/component_nav.py` (the generated component section).

Run:  python3 -m unittest discover -s scripts/tests -p 'component_nav_test.py'

Every case builds a small docs tree in a temp directory and drives the real
`generate` / `check` entry points over it, so what is pinned is the behaviour
a content wave meets, not an internal function. Mutation anchors:

* MUT:stale — a hand-edited component section fails `check` (the byte
  comparison is what keeps the section derived rather than edited).
* MUT:dead-link — a link inside the section that resolves to no page fails.
* MUT:parity — a translation whose `component.*` or `icon` differs from the
  default page's fails; `generate` copies the icon over.
* MUT:names — a `vue` name the barrel does not export and a `rust` name that
  is not a `#[component]` fn both fail.
* MUT:flat-first — business-layer single pages precede the composite groups.
* MUT:layer3-groups — the business layer's functional groups render like the
  other layers', each followed by the composite group its main page declares.
* MUT:untouched — bytes outside the two markers survive `generate`.
"""

from __future__ import annotations

import io
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))

import component_nav
import docs_common as dc

ROOT = dc.repo_root()

SITE = """
[site]
title = "Fixture"
[languages]
default = "en"
order = ["en", "zh-Hans", "ja"]
"""

TAXONOMY = """
[[layer]]
id = "layer1"
order = 10
icon = "component"
[layer.titles]
en = "Basic Components"
"zh-Hans" = "基础组件"
ja = "基本コンポーネント"

[[layer]]
id = "layer3"
order = 30
icon = "briefcase"
[layer.titles]
en = "Business Components"
"zh-Hans" = "业务组件"
ja = "業務コンポーネント"

[[group]]
id = "buttons"
layer = "layer1"
order = 10
icon = "pointer"
[group.titles]
en = "Buttons & Actions"
"zh-Hans" = "按钮与动作"
ja = "ボタンとアクション"

[[group]]
id = "text-inputs"
layer = "layer1"
order = 20
icon = "text-cursor-input"
[group.titles]
en = "Text Inputs"
"zh-Hans" = "文本输入"
ja = "テキスト入力"
"""

BARREL = """
export { default as HButton } from "./components/HkButton";
export { default as HInput } from "./components/HkInput";
export {
  useI18n,
  setLocale,
} from "./i18n/context";
export type { StepGuideItem } from "./components/HkStepGuide";
"""

RUST = """
#[component]
pub fn Button(props: ButtonProps) -> Element {
    rsx! { div {} }
}

/// A helper, not a component.
pub fn button_classes(props: &ButtonProps) -> String {
    String::new()
}

#[derive(Clone, PartialEq, Props)]
pub struct LegacyProps {
    pub x: bool,
}

#[deprecated(note = "use Stepper")]
pub async fn Steps(props: LegacyProps) {}
"""


def page(
    title: str,
    icon: str,
    layer: str,
    order: int,
    group: str | None = None,
    vue: str | None = "HButton",
    rust: str | None = "Button",
    parent: str | None = None,
    rust_parts: str | None = None,
) -> str:
    """A page. `icon=""` (the default) means the ordinary icon `star`; pass
    `icon=None` for a page that declares none."""
    if icon == "":
        icon = "star"
    lines = ["---", f"title: {title}"]
    if icon is not None:
        lines.append(f"icon: {icon}")
    lines += ["component:", f"  layer: {layer}"]
    if order is not None:
        lines.append(f"  order: {order}")
    if group:
        lines.append(f"  group: {group}")
    if vue:
        lines.append(f"  vue: {vue}")
    if rust:
        lines.append(f"  rust: {rust}")
    if rust_parts:
        lines.append(f"  rust_parts: [{rust_parts}]")
    if parent:
        lines.append(f"  parent: {parent}")
    lines += ["---", "", f"# {title}", ""]
    return "\n".join(lines)


GUIDES = "- [Hikari](./README.md)\n\n# Guides\n- [Architecture](./guides/ARCHITECTURE.md)\n"
MARKERS = "<!-- component-nav:start -->\n<!-- component-nav:end -->\n"


class NavTree(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        (self.root / "docs").mkdir()
        (self.root / "docs/lagrange.toml").write_text(SITE)
        (self.root / "docs/components.toml").write_text(TAXONOMY)
        (self.root / "packages/vue/src").mkdir(parents=True)
        (self.root / "packages/vue/src/index.ts").write_text(BARREL)
        (self.root / "packages/components/src").mkdir(parents=True)
        (self.root / "packages/components/src/button.rs").write_text(RUST)
        for locale in ("en", "zh-Hans", "ja"):
            folder = self.root / "docs" / locale
            folder.mkdir()
            (folder / "components").mkdir()
            (folder / "SUMMARY.md").write_text(GUIDES + MARKERS)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def add(self, locale: str, slug: str, body: str) -> Path:
        path = self.root / "docs" / locale / "components" / f"{slug}.md"
        path.write_text(body)
        return path

    def cli(self, *argv: str) -> tuple[int, str]:
        """Run the CLI entry point over the tree, capturing what it prints."""
        out = io.StringIO()
        with redirect_stdout(out):
            code = component_nav.main([*argv, "--root", str(self.root), "--no-icon-check"])
        return code, out.getvalue()

    def generate(self) -> int:
        return self.cli("generate")[0]

    def check(self, *extra: str) -> tuple[int, str]:
        return self.cli("check", *extra)

    # ── the happy path ──

    def test_generate_then_check_is_green_and_idempotent(self) -> None:
        self.add("en", "button", page("Button", "rectangle-horizontal", "layer1", 20, "buttons"))
        self.add("zh-Hans", "button", page("Button 按钮", "", "layer1", 20, "buttons"))
        self.assertEqual(self.generate(), 0)
        self.assertEqual(self.check()[0], 0)

        en = (self.root / "docs/en/SUMMARY.md").read_text()
        self.assertEqual(
            en,
            GUIDES
            + "<!-- component-nav:start -->\n"
            + "# Basic Components {icon=component}\n"
            + "## Buttons & Actions {icon=pointer}\n"
            + "- [Button](./components/button.md)\n\n"
            + "<!-- component-nav:end -->\n",
        )
        # An unused group and an empty layer emit no heading at all.
        self.assertNotIn("Text Inputs", en)
        self.assertNotIn("Business Components", en)
        # The untranslated language lists the page under the default title.
        self.assertIn("- [Button](./components/button.md)", (self.root / "docs/ja/SUMMARY.md").read_text())
        self.assertIn("- [Button 按钮](./components/button.md)", (self.root / "docs/zh-Hans/SUMMARY.md").read_text())
        # The icon was copied into the translation (MUT:parity).
        self.assertIn("icon: rectangle-horizontal\n", (self.root / "docs/zh-Hans/components/button.md").read_text())

        before = {p: p.read_bytes() for p in (self.root / "docs").rglob("*.md")}
        import io
        from contextlib import redirect_stdout

        out = io.StringIO()
        with redirect_stdout(out):
            self.assertEqual(component_nav.main(["generate", "--root", str(self.root), "--no-icon-check"]), 0)
        self.assertEqual({p: p.read_bytes() for p in (self.root / "docs").rglob("*.md")}, before)
        self.assertIn("0 icon(s) copied", out.getvalue())

    def test_bytes_outside_the_markers_are_untouched(self) -> None:
        # MUT:untouched — a CRLF-free odd tail, a trailing space, no final newline.
        tail = "# System\n- [Overview](./system/overview.md)   "
        for locale in ("en", "zh-Hans", "ja"):
            (self.root / "docs" / locale / "SUMMARY.md").write_text(GUIDES + "\n" + MARKERS + tail)
        self.add("en", "button", page("Button", "", "layer1", 20, "buttons"))
        self.assertEqual(self.generate(), 0)
        text = (self.root / "docs/ja/SUMMARY.md").read_text()
        self.assertTrue(text.startswith(GUIDES + "\n<!-- component-nav:start -->\n"), text)
        self.assertTrue(text.endswith("<!-- component-nav:end -->\n" + tail), text)
        self.assertEqual(self.check()[0], 0)

    def test_order_and_the_flat_first_rule(self) -> None:
        self.add("en", "fab", page("Fab", "", "layer1", 10, "buttons"))
        self.add("en", "button", page("Button", "", "layer1", 10, "buttons"))  # ties sort by slug
        self.add("en", "input", page("Input", "", "layer1", 5, "text-inputs"))
        self.add("en", "media-player", page("MediaPlayer", "play", "layer3", 10))
        self.add("en", "media-slider", page("MediaSlider", "audio-lines", "layer3", 1, rust=None, parent="media-player"))
        self.add("en", "terminal", page("Terminal", "", "layer3", 20, vue=None))
        self.add("en", "login-flow", page("LoginFlow", "log-in", "layer3", 5, rust=None))
        self.add("en", "sign-in-card", page("SignInCard", "user", "layer3", 1, rust=None, parent="login-flow"))
        self.assertEqual(self.generate(), 0)
        region = (self.root / "docs/en/SUMMARY.md").read_text().split(MARKERS.strip("\n")[0:0] or "<!-- component-nav:start -->")[1]
        self.assertEqual(
            region,
            "\n"
            "# Basic Components {icon=component}\n"
            "## Buttons & Actions {icon=pointer}\n"
            "- [Button](./components/button.md)\n"
            "- [Fab](./components/fab.md)\n"
            "\n"
            "## Text Inputs {icon=text-cursor-input}\n"
            "- [Input](./components/input.md)\n"
            "\n"
            "# Business Components {icon=briefcase}\n"
            "- [Terminal](./components/terminal.md)\n"  # flat pages first …
            "\n"
            "## LoginFlow {icon=log-in}\n"  # … then the composites, by the main page's order
            "- [LoginFlow](./components/login-flow.md)\n"
            "- [SignInCard](./components/sign-in-card.md)\n"
            "\n"
            "## MediaPlayer {icon=play}\n"
            "- [MediaPlayer](./components/media-player.md)\n"
            "- [MediaSlider](./components/media-slider.md)\n"
            "\n"
            "<!-- component-nav:end -->\n",
        )
        # A composite main page is NOT repeated in the flat list.
        self.assertEqual(region.count("- [MediaPlayer](./components/media-player.md)"), 1)
        self.assertEqual(self.check()[0], 0)

    def test_layer3_functional_groups_and_composites(self) -> None:
        """MUT:layer3-groups — the business layer groups like the other layers;
        a composite stays its own `##` group and follows the functional group
        its main page declares."""
        taxonomy = TAXONOMY + """
[[group]]
id = "media"
layer = "layer3"
order = 10
icon = "play"
[group.titles]
en = "Media"
"zh-Hans" = "媒体"
ja = "メディア"

[[group]]
id = "devtools"
layer = "layer3"
order = 20
icon = "terminal-square"
[group.titles]
en = "Dev Tools"
"zh-Hans" = "开发工具"
ja = "開発ツール"
"""
        (self.root / "docs/components.toml").write_text(taxonomy)
        self.add("en", "terminal", page("Terminal", "", "layer3", 20, "devtools", vue=None))
        self.add("en", "audio-player", page("AudioPlayer", "music", "layer3", 5, vue=None, group="media"))
        self.add("en", "media-player", page("MediaPlayer", "play", "layer3", 10, "media"))
        self.add("en", "media-slider", page("MediaSlider", "audio-lines", "layer3", 1, rust=None, parent="media-player", group="media"))
        self.add("en", "login-flow", page("LoginFlow", "log-in", "layer3", 5, rust=None, group="devtools"))
        self.add("en", "sign-in-card", page("SignInCard", "user", "layer3", 1, rust=None, parent="login-flow", group="devtools"))
        self.assertEqual(self.generate(), 0)
        region = (self.root / "docs/en/SUMMARY.md").read_text().split("<!-- component-nav:start -->")[1]
        self.assertEqual(
            region,
            "\n"
            "# Business Components {icon=briefcase}\n"
            "## Media {icon=play}\n"
            "- [AudioPlayer](./components/audio-player.md)\n"  # the group's singles …
            "\n"
            "## MediaPlayer {icon=play}\n"  # … then its composite as its own `##`
            "- [MediaPlayer](./components/media-player.md)\n"
            "- [MediaSlider](./components/media-slider.md)\n"
            "\n"
            "## Dev Tools {icon=terminal-square}\n"
            "- [Terminal](./components/terminal.md)\n"
            "\n"
            "## LoginFlow {icon=log-in}\n"  # the next group's composite
            "- [LoginFlow](./components/login-flow.md)\n"
            "- [SignInCard](./components/sign-in-card.md)\n"
            "\n"
            "<!-- component-nav:end -->\n",
        )
        self.assertEqual(self.check()[0], 0)
        # A grouped business layer requires `component.group` on every page.
        self.add("en", "orphan", page("Orphan", "", "layer3", 30, vue=None))
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("layer `layer3` is grouped: `component.group` is required", out)

    # ── negative controls ──

    def test_a_hand_edited_section_is_stale_and_its_links_checked(self) -> None:
        self.add("en", "button", page("Button", "", "layer1", 20, "buttons"))
        self.assertEqual(self.generate(), 0)
        path = self.root / "docs/zh-Hans/SUMMARY.md"
        good = path.read_text()
        path.write_text(good.replace("- [Button]", "- [Hand-edited Button]"))
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("docs/zh-Hans/SUMMARY.md: the component section is stale", out)  # MUT:stale

        path.write_text(good.replace("<!-- component-nav:end -->", "- [Ghost](./components/ghost.md)\n<!-- component-nav:end -->"))
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("dead link `./components/ghost.md`", out)  # MUT:dead-link
        self.assertIn("docs/zh-Hans/SUMMARY.md:10: dead link", out)

    def test_missing_or_duplicated_markers_fail(self) -> None:
        self.add("en", "button", page("Button", "", "layer1", 20, "buttons"))
        path = self.root / "docs/ja/SUMMARY.md"
        path.write_text(GUIDES)
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("docs/ja/SUMMARY.md: needs exactly one", out)
        self.assertEqual(self.cli("generate")[0], 2)

        path.write_text(GUIDES + MARKERS + MARKERS)
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("docs/ja/SUMMARY.md: needs exactly one", out)

    def test_a_translation_must_mirror_the_default_page(self) -> None:
        self.add("en", "button", page("Button", "rectangle-horizontal", "layer1", 20, "buttons"))
        self.add("zh-Hans", "button", page("Button 按钮", "rectangle-horizontal", "layer1", 21, "buttons"))
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("`component.order` is `21`; the en page says `20`", out)  # MUT:parity
        self.assertIn("docs/zh-Hans/components/button.md:6: `component.order`", out)

        self.add("zh-Hans", "button", page("Button 按钮", "rectangle-horizontal", "layer1", 20, "buttons", parent="button"))
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("`component.parent` is declared here but not on the en page", out)

        self.add("ja", "orphan", page("Orphan", "", "layer1", 1, "buttons"))
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("no `en` page `orphan` to translate", out)

    def test_names_are_checked_against_the_two_sources(self) -> None:
        self.add("en", "a", page("A", "", "layer1", 1, "buttons", vue="HGhost", rust="Button"))
        self.add("en", "b", page("B", "", "layer1", 2, "buttons", vue="HButton", rust="button_classes"))
        self.add("en", "c", page("C", "", "layer1", 3, "buttons", vue="HButton", rust="Button", rust_parts="Steps, Missing"))
        self.add("en", "d", page("D", "", "layer1", 4, "buttons", vue="HButton", rust=None))
        self.add("en", "e", page("E", "", "layer1", 5, "buttons", vue="useI18n", rust="Button"))
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("`component.vue` is `HGhost`: `packages/vue/src/index.ts` exports no such name", out)  # MUT:names
        self.assertIn("`component.rust` is `button_classes`: `pub fn button_classes(` exists (packages/components/src/button.rs:8) but carries no `#[component]`", out)
        self.assertIn("`component.rust_parts` is `Steps`: `pub fn Steps(` exists (packages/components/src/button.rs:18) but carries no `#[component]`", out)
        self.assertIn("`component.rust_parts` is `Missing`: no `pub fn Missing(`", out)
        self.assertNotIn("components/d.md", out)  # Vue-only pages are fine
        self.assertNotIn("components/e.md", out)  # a barrel name is a barrel name
        self.assertNotIn("components/a.md:5", out)

    def test_placement_and_composite_rules(self) -> None:
        self.add("en", "a", page("A", "", "layer3", 1, "buttons", vue=None))  # group on the flat layer
        self.add("en", "b", page("B", "", "layer1", 2, None, vue=None))  # no group on a grouped layer
        self.add("en", "c", page("C", "", "layer4", 3, None, vue=None))  # unknown layer
        self.add("en", "d", page("D", "", "layer1", 4, "nope", vue=None))  # unknown group
        self.add("en", "e", page("E", "", "layer1", 5, "buttons", parent="d", vue=None))  # parent outside layer3
        self.add("en", "f", page("F", "", "layer3", 6, None, vue=None, rust=None, parent="nowhere"))
        self.add("en", "g", page("G", "", "layer3", 7, None, vue=None, rust=None, parent="g"))
        self.add("en", "h", page("H", "", "layer3", 8, None, rust=None, parent="f"))
        self.add("en", "i", page("I", "", "layer3", 9, None, vue=None, rust=None))  # no implementation
        self.add("en", "j", page("J [x]", "a]b", "layer3", 10, None, vue=None, rust=None))
        self.add("en", "k", page("K", None, "layer3", None, vue=None, rust=None))  # no icon, no order
        self.add("en", "l", "---\ntitle: {broken\n---\n# L\n")  # frontmatter YAML cannot read
        code, out = self.check()
        self.assertEqual(code, 1)
        for expected in (
            "layer `layer3` is flat: `component.group` must be omitted",
            "layer `layer1` is grouped: `component.group` is required",
            "`component.layer` is `layer4`; declared layers: layer1, layer3",
            "`component.group` is `nope`; declared groups: buttons, text-inputs",
            "`component.parent` is only defined on the `layer3` layer",
            "`component.parent` is `nowhere`: no layer3 page has that slug",
            "`component.parent` names the page itself",
            "itself a sub-page; composites nest one level only",
            "the page documents no implementation",
            "docs/en/components/j.md: title `J [x]` contains `[ ] { }`",
            "docs/en/components/k.md: `icon` is missing",
            "docs/en/components/k.md: `component.order` is missing",
            "docs/en/components/l.md:2: `title` starts with `{`, which a YAML plain scalar cannot; quote the value",
        ):
            self.assertIn(expected, out)
        self.assertEqual(self.check("--strict-languages")[0], 1)

    def test_strict_languages_only_fails_on_untranslated_pages(self) -> None:
        self.add("en", "button", page("Button", "", "layer1", 20, "buttons"))
        self.add("zh-Hans", "button", page("Button 按钮", "", "layer1", 20, "buttons"))
        self.assertEqual(self.generate(), 0)
        code, out = self.check()
        self.assertEqual(code, 0)
        self.assertIn("note: ja has 1 page(s) not translated yet, listed under the en title: button", out)
        code, out = self.check("--strict-languages")
        self.assertEqual(code, 1)
        self.assertIn("ja has 1 untranslated page(s): button", out)
        self.assertNotIn("zh-Hans has", out)

    def test_generate_refuses_on_page_defects_and_fixes_icons(self) -> None:
        self.add("en", "button", page("Button", "rectangle-horizontal", "layer1", 20, "buttons", vue="HGhost"))
        code, out = self.cli("generate")
        self.assertEqual(code, 1)
        self.assertIn("generate refused", out)
        self.assertNotIn("component-nav:start -->\n#", (self.root / "docs/en/SUMMARY.md").read_text())

        self.add("en", "button", page("Button", "rectangle-horizontal", "layer1", 20, "buttons"))
        self.add("zh-Hans", "button", page("Button 按钮", "trash", "layer1", 20, "buttons"))
        self.add("ja", "button", page("Button", None, "layer1", 20, "buttons"))
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("docs/zh-Hans/components/button.md:3: `icon` is `trash`; the en page declares `rectangle-horizontal`", out)
        self.assertIn("docs/ja/components/button.md: `icon` is ``; the en page declares `rectangle-horizontal`", out)
        self.assertEqual(self.generate(), 0)
        for locale in ("zh-Hans", "ja"):
            text = (self.root / "docs" / locale / "components/button.md").read_text()
            self.assertIn("icon: rectangle-horizontal\ncomponent:", text)
        self.assertEqual(self.check()[0], 0)

    def test_a_non_english_title_keeps_no_literal_legacy_marker(self) -> None:
        # MUT:title-legacy-marker — the prefix strip consumed fr's translated
        # legacy marker twice (logo-legacy went out as `title: (ancien)`);
        # this check pins the guard that catches the whole defect family.
        self.add("en", "button", page("Button", "rectangle-horizontal", "layer1", 20, "buttons"))
        self.add("zh-Hans", "button", page("按钮（旧）", "rectangle-horizontal", "layer1", 20, "buttons"))
        self.add("ja", "button", page("ボタン（旧）", "rectangle-horizontal", "layer1", 20, "buttons"))
        # Sync the SUMMARYs first, then plant the DEFECT in a self-consistent
        # form (frontmatter + SUMMARY both carry the literal marker) — the
        # stale-section error must not preempt the per-page title check, or
        # the whole defect family ships gate-green (the fr escape, twice).
        self.assertEqual(self.generate(), 0)
        button = self.root / "docs/zh-Hans/components/button.md"
        button.write_text(button.read_text().replace("按钮（旧）", "按钮 (legacy)"))
        summary = self.root / "docs/zh-Hans/SUMMARY.md"
        summary.write_text(summary.read_text().replace("[按钮（旧）]", "[按钮 (legacy)]"))
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("docs/zh-Hans/components/button.md", out)
        self.assertIn("literal `(legacy)` marker", out)
        # ja carries the correct `（旧）` form — it must not be flagged.
        self.assertNotIn("docs/ja/components/button.md", out)

    def test_a_stray_markdown_file_under_components_is_refused(self) -> None:
        self.add("en", "notes", "---\ntitle: Notes\n---\n# Just notes\n")
        code, out = self.check()
        self.assertEqual(code, 1)
        self.assertIn("docs/en/components/notes.md: a markdown file directly under `components/` must be a component page", out)

    def test_an_unknown_lucide_icon_fails_when_the_install_is_present(self) -> None:
        icons = self.root / dc.LUCIDE_ICONS_DIR
        icons.mkdir(parents=True)
        (icons / "rectangle-horizontal.js").write_text("")
        self.add("en", "button", page("Button", "rectangle-horizontal", "layer1", 20, "buttons"))
        self.add("en", "fab", page("Fab", "no-such-icon", "layer1", 21, "buttons"))
        out = io.StringIO()
        with redirect_stdout(out):
            code = component_nav.main(["check", "--root", str(self.root)])  # the icon check is ON here
        self.assertEqual(code, 1)
        self.assertIn("docs/en/components/fab.md: icon `no-such-icon` is not a lucide icon hikari ships", out.getvalue())
        self.assertNotIn("components/button.md", out)


class RealSources(unittest.TestCase):
    """The name indexes against the real repository sources (no build needed)."""

    def test_barrel_names_the_pilot_uses(self) -> None:
        names = dc.barrel_exports(ROOT)
        for name in ("HkButton", "HButton", "HkFab", "HFabAction", "useI18n", "HColorSchemeDialog", "HkAvatarButton"):
            self.assertIn(name, names, name)
        self.assertEqual(names["HkFab"][0].module, "./components/HkFab")
        self.assertTrue((names["HkButton"][0].source_path(ROOT) or Path()).is_file())

    def test_rust_component_index_marks_the_attribute(self) -> None:
        index = dc.rust_components(ROOT)
        self.assertTrue(all(item.component_attr for item in index["Button"]))
        self.assertTrue(all(item.component_attr for item in index["AvatarButton"]))
        # #1866: `Steps` was removed by #1859; the surviving step components
        # are StepGuide/StepFlow.
        step_names = [n for n in index if "Step" in n]
        self.assertTrue(step_names, f"no step component in the index: {sorted(index)}")
        for n in step_names:
            self.assertTrue(all(item.component_attr for item in index[n]))
        self.assertFalse(all(item.component_attr for item in index["button_classes"]))
        self.assertEqual(len(index["Logo"]), 2)  # the legacy one and the mirror


if __name__ == "__main__":
    unittest.main()
