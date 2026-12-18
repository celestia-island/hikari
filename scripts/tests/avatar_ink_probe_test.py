"""Tests for `scripts/avatar_ink_probe.py` (the rendered ink-centre probe).

Run:  python3 -m unittest discover -s scripts/tests -p 'avatar_ink_probe_test.py'

The probe renders the four avatar grammars with the REAL compiled sheets
and measures the glyph ink centroid against calibration discs carried in
the same screenshot. `--probe` needs chrome + pillow + websocket-client,
so the offline suite pins everything a contributor can break without
those: the stripper (old-engine arm), the mirrored component anatomy in
the fixture, the centroid math, and the calibration gate that must
reject a lying run instead of reporting numbers.

Mutation anchors: MUT:strip (a stripper that leaves live text-box
declarations, or eats prose/rules around a real block, goes red here),
MUT:anatomy (a fixture that stops mirroring the four component
grammars' markup goes red), MUT:centroid (an offset in the ink-centroid
math goes red against known placements), MUT:calib (a calibration gate
that passes an unmeasurable or drifted run goes red), MUT:cli (the tool
runs when EXECUTED as a script — deleting the __main__ guard makes the
subprocess case red).
"""

from __future__ import annotations

import io
import subprocess
import sys
import unittest
from contextlib import redirect_stdout
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))

import avatar_ink_probe as probe


class Stripper(unittest.TestCase):
    """MUT:strip — the old-engine arm depends on a faithful strip."""

    def test_removes_real_blocks_and_comment_prose(self):
        # rv1995-adv S2-4: a comment quoting a PARENTHESISED @supports used
        # to steer the at-rule scan and eat the rules after it. Comments are
        # stripped wholesale first - they render nothing, so removing them
        # cannot change what the sheet does - and then the real blocks go.
        sample = (
            'a{x:y}\n'
            '/* @supports (text-box: trim-both cap alphabetic) prose */\n'
            'victim{k:v}\n'
            '@supports (x: y) {b{c:d}}\n'
            'e{f:g}'
        )
        out = probe.strip_supports(sample)
        self.assertNotIn('b{c:d}', out)
        self.assertIn('a{x:y}', out)
        self.assertIn('e{f:g}', out)
        self.assertNotIn('@supports', out)
        # rv1995-mut: without the prestrip, the old scanner consumed the
        # comment, this victim rule AND the real block in one pseudo-region,
        # which left a dangling /* fragment and kept every @supports
        # assertion trivially true. The victim rule and the residue check
        # make that scan shape visible.
        self.assertIn('victim{k:v}', out)
        self.assertNotIn('/*', out)

    def test_compiled_sheet_left_without_live_text_box(self):
        if not probe.SASS_BIN.exists():
            self.skipTest('repo sass binary not installed')
        css = probe.compile_sheets()
        stripped = probe.strip_supports(css)
        live = [
            ln for ln in stripped.splitlines()
            if 'text-box' in ln and not ln.lstrip().startswith(('*', '/*'))
        ]
        self.assertEqual(live, [])


class Fixture(unittest.TestCase):
    """MUT:anatomy — the fixture must mirror the components, verbatim."""

    GRAMMARS = (
        'button class="s-admin-header-avatar" data-k="trigger-a-D"',
        'span class="s-user-avatar-chip" data-k="chip-a-D"',
        'div class="hk-avatar hk-avatar-md" data-k="hkavatar-a-D"',
        'class="hk-menu-identity-item__avatar" data-k="menu-a-D"',
        # The glyph-bearing INNER spans: the CSS hits these classes, so a
        # renamed inner span would leave the fixture measuring unstyled text
        # while every outer-class needle still passes (rv1995-mut S2-A).
        '<span class="s-user-avatar">',
        '<span class="hk-avatar-fallback">',
        '<span class="hk-menu-identity-item__fallback">',
    )

    def test_mirrors_all_four_grammars_deterministically(self):
        page = probe.build_page('/*css*/')
        for needle in self.GRAMMARS:
            self.assertIn(needle, page)
        # rv1995-mut S2-A': the s-user-avatar needle is shared by the
        # trigger and the chip cells - presence alone cannot tell which
        # side lost the class, so the COUNT is the real oracle.
        self.assertEqual(page.count('<span class="s-user-avatar">'), 2 * len(probe.GLYPHS))
        self.assertEqual(page, probe.build_page('/*css*/'))

    def test_font_override_is_a_rule_not_a_bare_value(self):
        # The regression this pins: a bare font list was injected as a
        # stylesheet, dropped silently, and every page measured the default
        # stack — the matrix looked font-invariant (all rows equal).
        # MUT:anatomy-font-override (member of the MUT:anatomy family in the
        # module docstring)
        name, rule = probe.FONT_STACKS[0]
        self.assertTrue(rule.lstrip().startswith('.'), 'override must be a selector rule')
        self.assertIn('font-family', rule)
        page = probe.build_page('/*css*/', rule)
        self.assertIn(rule, page)

    def test_selfie_carries_ruler_and_howto(self):
        selfie = probe.build_selfie('/*css*/')
        self.assertIn('class="ruler"', selfie)
        self.assertIn('整页截图', selfie)


class Centroid(unittest.TestCase):
    """MUT:centroid — known ink placements must come back within 0.05px."""

    def _disc_pixels(self, size, dpr, truth):
        px = [255.0] * (size * size)
        for jj in range(size):
            for ii in range(size):
                dx = ii + 0.5 - 27.0
                dy = jj + 0.5 - 27.0
                if dx * dx + dy * dy <= 21.0 ** 2:
                    px[jj * size + ii] = 220.0
        # An asymmetric rim arc (top half only) lives between the 0.92 mask
        # and the drawn disc edge: a measurement mask inflated past 0.92
        # swallows it, the extra darkness sits ABOVE centre, and the centroid
        # leaves the tolerance - the offline guard for the rim-leak incident
        # recorded in the docstring (rv1995-mut S2-B).
        for jj in range(size):
            for ii in range(size):
                dx = ii + 0.5 - 27.0
                dy = jj + 0.5 - 27.0
                rr = (dx * dx + dy * dy) ** 0.5
                if dy < 0 and 19.6 <= rr <= 20.4:
                    px[jj * size + ii] = 60.0
        dot_top = int(round(27.0 + truth * dpr - 6.0))
        for jj in range(dot_top, dot_top + 12):
            for ii in range(23, 31):
                px[jj * size + ii] = 60.0
        return px

    def test_known_offsets_measure_true(self):
        size, dpr = 48, 2.0
        for truth in (-6.0, -3.0, 0.0, 3.0, 6.0):
            got = probe.ink_offsets(
                self._disc_pixels(size, dpr, truth), size, size,
                [(3.0, 3.0, 21.0, 21.0)], dpr)[0]
            self.assertIsNotNone(got)
            self.assertAlmostEqual(got, truth, delta=0.05)

    def test_unmeasurable_cell_is_none_never_zero(self):
        px = [255.0] * (48 * 48)
        self.assertIsNone(probe.ink_offsets(px, 48, 48, [(3.0, 3.0, 21.0, 21.0)], 2.0)[0])


class CalibrationGate(unittest.TestCase):
    """MUT:calib — a lying run must fail the gate, not print numbers."""

    def test_exact_passes_and_drift_fails(self):
        self.assertTrue(probe.calibration_ok(list(probe.CALIB_OFFSETS)))
        self.assertFalse(probe.calibration_ok([o + 0.2 for o in probe.CALIB_OFFSETS]))

    def test_unmeasurable_fails(self):
        self.assertFalse(probe.calibration_ok([None] * len(probe.CALIB_OFFSETS)))

    def test_short_and_empty_lists_fail(self):
        # rv1995-adv S1-3: zip() truncation turned a partial calibration
        # into a pass; the gate must demand every disc it calibrates.
        self.assertFalse(probe.calibration_ok([]))
        self.assertFalse(probe.calibration_ok(list(probe.CALIB_OFFSETS)[:2]))


class Cli(unittest.TestCase):
    """MUT:cli — the success line is greppable and the dispatch really runs."""

    def test_selftest_success_line(self):
        res = subprocess.run(
            [sys.executable, str(SCRIPTS / 'avatar_ink_probe.py'), '--selftest'],
            capture_output=True, text=True, timeout=300,
        )
        self.assertEqual(res.returncode, 0, res.stderr[-800:])
        self.assertRegex(res.stdout, r'^avatar-ink-probe selftest: OK \(n=\d+\)')

    def test_no_mode_prints_help_and_exits_two(self):
        out = io.StringIO()
        with redirect_stdout(out):
            rc = probe.main([])
        self.assertEqual(rc, 2)
        self.assertIn('--probe', out.getvalue())


if __name__ == "__main__":
    unittest.main()
