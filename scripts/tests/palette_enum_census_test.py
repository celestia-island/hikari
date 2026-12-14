"""Tests for `scripts/palette_enum_census.py` (the palette enum census + ratchet).

Run:  python3 -m unittest discover -s scripts/tests -p 'palette_enum_census_test.py'

Each test builds a small synthetic tree in a temp dir and runs the census's
`main()` with `repo_root` pointed at it, so what is pinned is the exit code
and the named output a contributor meets, not an internal helper.

Mutation anchors: MUT:R1 (a dead enum above the baseline is exit 1 and
names itself), MUT:R2 (the baseline is a CEILING -- a dead count at or
under it exits 0), MUT:R3 (the ratchet only turns one way: RAISING
`DEAD_BASELINE` is not a way to make a dead enum pass, because the pin
compares the constant against the committed value, not only the tree),
MUT:F1 (a tree with no reference side outside palette/src is exit 2, never
a silent all-dead report), MUT:F2 (no classes dir at all is exit 2).
"""

from __future__ import annotations
import contextlib
import importlib.util
import io
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

def _load_census():
    """The script under test, loaded by path inside a function so the import
    block stays contiguous and at the top (both py-style rules)."""
    spec = importlib.util.spec_from_file_location("palette_enum_census", Path(__file__).resolve().parents[1] / "palette_enum_census.py")
    assert (spec is not None) and (spec.loader is not None)
    mod = importlib.util.module_from_spec(spec)
    # @dataclass resolves its module through sys.modules; an unregistered
    # module makes that lookup fail, so register before exec.
    sys.modules[spec.name] = mod
    spec.loader.exec_module(mod)
    return mod

#: The committed ratchet value. MUT:R3 -- `DEAD_BASELINE` in the script must
#: equal this: raising the constant to silence a new dead enum turns this
#: test red, so the only way past a dead enum is to give it a reader (or
#: remove it and lower the constant here too).
COMMITTED_DEAD_BASELINE = 0

#: Same shape for the docstring figure: the prose is parsed at import, so this
#: pins the PROSE value. A removal edits the docstring and this together.
COMMITTED_DOCSTRING_ENUM_COUNT = 32

#: Same for the SCOPE triple (total, CSS utility, unsuffixed component): a
#: committed value, so tree and prose drifting TOGETHER to a new figure is
#: red until someone edits this too -- the derived triple alone only pins
#: prose == tree, which a joint move satisfies.
COMMITTED_SCOPE = (86, 53, 1)

def _tree(*, classes: str, refs: dict[str, str] | None = None) -> Path:
    """A synthetic repo: `classes` goes under palette/src/classes, `refs`
    are `relative/path -> content` files elsewhere under packages/."""
    root = Path(tempfile.mkdtemp())
    cls = root / census.PALETTE_CLASSES
    cls.mkdir(parents = True)
    (cls / "components").mkdir()
    (cls / "components" / "mod.rs").write_text(classes, encoding = "utf-8")

    for rel, text in (refs or {}).items():
        p = root / rel
        p.parent.mkdir(parents = True, exist_ok = True)
        p.write_text(text, encoding = "utf-8")

    return root

def _enum(name: str, suffix: str) -> str:
    return f"#[derive(Debug, Clone, Copy)]\npub enum {name} {{\n    A,\n}}\n\n" f"impl UtilityClass for {name} {{\n    fn as_suffix(&self) -> &'static str {{\n" f"        match self {{\n            {name}::A => \"{suffix}\",\n        }}\n    }}\n}}\n"

def _run(root: Path) -> tuple[int, str, str]:
    out, err = io.StringIO(), io.StringIO()

    # Both docstring pins are about the REAL repo's docstring; a synthetic tree
    # has 1-2 enums and no such prose, so each figure is patched to match the
    # tree. Trade-off, stated: the 7 synthetic-tree tests below therefore run
    # with the pins DISABLED and cannot see a pin itself break. The four that
    # cover them do not go through here: `test_docstring_count_drift_is_exit_1`,
    # `test_the_committed_docstring_figure_is_the_ratchet`,
    # `test_the_scope_paragraph_names_the_unsuffixed_enums`, and
    # `test_unreadable_scope_paragraph_is_exit_1`.
    n_enums = len(census.palette_enums(root))

    with mock.patch.object(census, "repo_root", return_value = root), mock.patch.object(census, "DOCSTRING_ENUM_COUNT", n_enums), mock.patch.object(census, "DOCSTRING_SCOPE", (n_enums, 0, 0)):
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            rc = census.main()

    return rc, out.getvalue(), err.getvalue()

census = _load_census()

class test_ratchet(unittest.TestCase):
    def test_dead_above_baseline_is_exit_1_and_named(self):
        # MUT:R1 -- a palette enum with no reader is refused, by name.
        refs = {"packages/x/src/lib.rs": "use hikari_palette::classes::LiveClass;\n"}
        root = _tree(classes = _enum("ZedClass", "zed") + _enum("LiveClass", "live"), refs = refs)
        rc, out, err = _run(root)
        self.assertEqual(rc, 1)
        self.assertIn("ZedClass", err)
        self.assertIn("baseline 0", err)

    def test_dead_at_or_under_baseline_exits_0(self):
        # MUT:R2 -- the baseline is a ceiling, not an exact count.
        refs = {"packages/x/src/lib.rs": "use hikari_palette::classes::LiveClass;\n"}
        root = _tree(classes = _enum("LiveClass", "live"), refs = refs)
        rc, out, _ = _run(root)
        self.assertEqual(rc, 0)
        self.assertIn("dead 0", out)

    def test_below_a_raised_baseline_exits_0(self):
        # MUT:R2, the half the shipped constant cannot exercise: with
        # DEAD_BASELINE at 0, `len(dead) <= 0` and `len(dead) == 0` are the
        # same predicate. Under a raised baseline one dead enum is UNDER the
        # ceiling and must pass -- an exact-count comparison would refuse it.
        refs = {"packages/x/src/lib.rs": "pub fn nothing() {}\n"}
        root = _tree(classes = _enum("ZedClass", "zed"), refs = refs)

        with mock.patch.object(census, "DEAD_BASELINE", 2):
            rc, out, _ = _run(root)

        self.assertEqual(rc, 0)
        self.assertIn("dead 1", out)

    def test_the_committed_baseline_is_the_ratchet(self):
        # MUT:R3 -- the constant may only go DOWN. Raising it in the script
        # (the way to silence a fresh dead enum without doing the work) reds
        # this; lowering it after a removal batch means editing both lines.
        self.assertEqual(census.DEAD_BASELINE, COMMITTED_DEAD_BASELINE)

    def test_docstring_count_drift_is_exit_1(self):
        # MUT:docstring-count-drift -- the docstring's enum figure is read by
        # nothing else; a removal that forgets it must red the run.
        refs = {"packages/x/src/lib.rs": "pub fn nothing() {}\n"}
        root = _tree(classes = _enum("ZedClass", "zed"), refs = refs)
        out, err = io.StringIO(), io.StringIO()
        patches = (mock.patch.object(census, "repo_root", return_value = root), mock.patch.object(census, "DOCSTRING_ENUM_COUNT", 2), mock.patch.object(census, "DOCSTRING_SCOPE", (1, 0, 0)), contextlib.redirect_stdout(out), contextlib.redirect_stderr(err))

        with contextlib.ExitStack() as stack:
            for p in patches:
                stack.enter_context(p)

            rc = census.main()

        self.assertEqual(rc, 1)
        self.assertIn("docstring says 2", err.getvalue())
        self.assertEqual(out.getvalue(), "")

    def test_the_committed_docstring_figure_is_the_ratchet(self):
        # MUT:docstring-figure-ratchet -- the figure is PARSED from the
        # docstring, so this pins the prose itself: a removal that edits the
        # tree but not the first paragraph (or lowers the prose to hide a
        # stray) reds here, the way COMMITTED_DEAD_BASELINE reds a raise.
        self.assertEqual(census.DOCSTRING_ENUM_COUNT, COMMITTED_DOCSTRING_ENUM_COUNT)

    def test_the_scope_paragraph_names_the_unsuffixed_enums(self):
        # MUT:scope-unsuffixed -- the census docstring's SCOPE paragraph was
        # prose no gate read; three reviewers changed it three times. This pins
        # its one checkable figure by MECHANICAL identity: the component class
        # enums without the `Class` suffix are exactly the `impl UtilityClass`
        # targets defined under classes/components/ whose name lacks it.
        # A second such enum reds this, and so does `Footer` gaining the suffix.
        classes = Path(census.__file__).resolve().parent.parent / "packages/palette/src/classes"
        impls = set()
        component_unsuffixed = set()

        for f in sorted(classes.rglob("*.rs")):
            found = set(re.findall(r"^impl UtilityClass for (\w+)", f.read_text(encoding = "utf-8"), re.MULTILINE))
            impls |= found

            if f.parent.name == "components":
                component_unsuffixed |= {n for n in found if not n.endswith("Class")}

        self.assertEqual(component_unsuffixed, {"Footer"})
        self.assertEqual(len({n for n in impls if n.endswith("Class")}), census.DOCSTRING_ENUM_COUNT)
        # The SCOPE paragraph's three figures are parsed from the prose; tie
        # each to the tree so the paragraph cannot drift from what it describes.
        suffixed_count = len({n for n in impls if n.endswith("Class")})
        self.assertEqual(census.DOCSTRING_SCOPE, (len(impls), len(impls) - suffixed_count - len(component_unsuffixed), len(component_unsuffixed)))
        self.assertEqual(census.DOCSTRING_SCOPE, COMMITTED_SCOPE)

    def test_unreadable_scope_paragraph_is_exit_1(self):
        # MUT:scope-unreadable -- the SCOPE figures are parsed, so prose that no
        # longer matches must refuse the run, the way an unreadable first line does.
        refs = {"packages/x/src/lib.rs": "pub fn nothing() {}\n"}
        root = _tree(classes = _enum("ZedClass", "zed"), refs = refs)
        out, err = io.StringIO(), io.StringIO()
        patches = (mock.patch.object(census, "repo_root", return_value = root), mock.patch.object(census, "DOCSTRING_ENUM_COUNT", 1), mock.patch.object(census, "DOCSTRING_SCOPE", (-1, -1, -1)), contextlib.redirect_stdout(out), contextlib.redirect_stderr(err))

        with contextlib.ExitStack() as stack:
            for p in patches:
                stack.enter_context(p)

            rc = census.main()

        self.assertEqual(rc, 1)
        self.assertIn("SCOPE paragraph", err.getvalue())
        self.assertEqual(out.getvalue(), "")

class test_fail_closed(unittest.TestCase):
    def test_no_reference_side_is_exit_2(self):
        # MUT:F1 -- only palette/src/classes on disk: every enum would read
        # as dead. Refuse instead of reporting.
        root = Path(tempfile.mkdtemp())
        cls = root / census.PALETTE_CLASSES
        cls.mkdir(parents = True)
        (cls / "components").mkdir()
        (cls / "components" / "mod.rs").write_text(_enum("ZedClass", "zed"), encoding = "utf-8")
        rc, out, err = _run(root)
        self.assertEqual(rc, 2)
        self.assertEqual(out, "")
        self.assertIn("nothing to scan", err)

    def test_no_classes_dir_is_exit_2(self):
        # MUT:F2 -- the palette itself is missing.
        root = Path(tempfile.mkdtemp())
        (root / "packages" / "x").mkdir(parents = True)
        rc, _, err = _run(root)
        self.assertEqual(rc, 2)
        self.assertIn("no *Class enum", err)

    def test_a_real_partial_checkout_with_palette_rs_is_not_refused(self):
        # The palette crate's own src/*.rs outside classes/ IS a reference
        # side; a tree with it reports honestly (all-dead is a real answer).
        refs = {"packages/palette/src/lib.rs": "pub fn nothing() {}\n"}
        root = _tree(classes = _enum("ZedClass", "zed"), refs = refs)
        rc, out, _ = _run(root)
        self.assertEqual(rc, 1)  # one dead, above baseline
        self.assertIn("dead 1", out)

class test_classification(unittest.TestCase):
    def test_comment_only_and_live(self):
        # MUT:C1 -- a prose mention is a use (comment-only), a code mention
        # is live; neither is dead.
        lib = "use hikari_palette::classes::CodeClass;\n// ProseClass used to live here\n"
        refs = {"packages/x/src/lib.rs": lib}
        root = _tree(classes = _enum("ProseClass", "prose") + _enum("CodeClass", "code"), refs = refs)
        rc, out, _ = _run(root)
        self.assertEqual(rc, 0)
        self.assertIn("live 1, comment-only 1, dead 0", out)

class test_mechanism_prose(unittest.TestCase):
    """The mechanism paragraph tells a reader which lines count as a
    reference, and it is prose. This pins it to the scan it describes: the
    roots and the `//` rule it names are the ones the scan uses.

    MUT: mechanism-prose -- wording it back to "anywhere outside
    palette/src/classes", dropping `examples/` or `docs/` from the root list,
    or changing the `//` rule in the wording without the code reds this."""

    def test_a_doc_mention_is_a_comment_only_use(self):
        # MUT: doc-mention -- the paragraph says a doc mention counts as a
        # use: a `.md` mention makes the enum comment-only, never dead.
        refs = {"docs/x/page.md": "DocClass is described here.\n"}
        root = _tree(classes = _enum("DocClass", "doc"), refs = refs)
        rc, out, _ = _run(root)
        self.assertEqual(rc, 0)
        self.assertIn("live 0, comment-only 1, dead 0", out)

    def test_the_paragraph_names_the_scan_it_describes(self):
        doc = " ".join((census.__doc__ or "").split())
        self.assertIn("the enum's name occurs as a whole identifier on a `.rs` line that does not start with `//`, in the files this scan reads (`.rs`/`.md` under `packages/` and `examples/`, `.md` under `docs/`)", doc)
        self.assertIn("* `dead` -- zero occurrences of the bare identifier in any `.rs` or `.md` under `packages/` and `examples/`, and any `.md` under `docs/`, outside `palette/src/classes` itself.", doc)
        self.assertIn("`.md` prose and `//` lines are what `comment-only` is", doc)
        self.assertIn("An import, a `<Name>::` use, a bare mention in code and an identifier that merely shares the spelling all count the same", doc)
        self.assertIn("So `live` is an upper bound on \"used\".", doc)

    def test_a_longer_identifier_is_not_a_use_of_the_short_one(self):
        # MUT: whole-identifier -- the paragraph says the name occurs as a
        # whole identifier, so `ZedClassic` must not read as a use of ZedClass.
        refs = {"packages/x/src/lib.rs": "use hikari_palette::classes::LiveClass;\nuse hikari_palette::classes::ZedClassic;\n"}
        root = _tree(classes = _enum("ZedClass", "zed") + _enum("LiveClass", "live"), refs = refs)
        rc, out, err = _run(root)
        self.assertEqual(rc, 1)
        self.assertIn("live 1, comment-only 0, dead 1", out)
        self.assertIn("ZedClass", err)

    def test_a_call_counts_as_a_use_not_only_an_import(self):
        # MUT: any-rs-line -- the paragraph says any `.rs` line counts, so a
        # `ClassesBuilder::add(CallClass::A)` call makes the enum live even
        # when no `use` line names it.
        refs = {"packages/x/src/lib.rs": "let b = ClassesBuilder::new().add(CallClass::A);\n"}
        root = _tree(classes = _enum("CallClass", "call"), refs = refs)
        rc, out, _ = _run(root)
        self.assertEqual(rc, 0)
        self.assertIn("live 1, comment-only 0, dead 0", out)

    def test_the_scan_roots_are_the_ones_the_paragraph_names(self):
        self.assertEqual(tuple(census.SCAN_ROOTS), ("packages", "examples"))
        root = Path(tempfile.mkdtemp())
        for rel in ("packages/p/a.rs", "packages/p/a.md", "examples/e/b.rs", "examples/e/b.md", "docs/d/c.md", "docs/d/c.rs", "other/o.rs"):
            target = root / rel
            target.parent.mkdir(parents = True, exist_ok = True)
            target.write_text("x", encoding = "utf-8")
        names = sorted(p.name for p in census.rs_and_md(root))
        self.assertEqual(names, ["a.md", "a.rs", "b.md", "b.rs", "c.md"])

    def test_the_double_slash_rule_is_the_one_the_paragraph_names(self):
        self.assertTrue(census.is_comment_line("// x", ".rs"))
        self.assertTrue(census.is_comment_line("   // x", ".rs"))
        self.assertFalse(census.is_comment_line("let x = 1; // y", ".rs"))
        self.assertTrue(census.is_comment_line("prose", ".md"))

if __name__ == "__main__":
    unittest.main()
