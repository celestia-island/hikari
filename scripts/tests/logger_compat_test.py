"""Compatibility tests for the scripts/utils/logger.py shim.

Run: python3 -m unittest discover -s scripts/tests -p 'logger_compat_test.py'

Mutation anchors: MUT:logger-shim-alias (dropping or renaming a legacy export
breaks the import surface), MUT:logger-shim-delegation (a private copy fails
the shared-class identity pin), MUT:logger-golden (any rendering drift breaks
the byte-for-byte golden), MUT:logger-widths (changed historical widths break
the width pins).
"""
from __future__ import annotations
import importlib.util
import io
import sys
import unittest
from datetime import datetime
from pathlib import Path
from unittest import mock
import celestia_devtools.core.logger as shared

LEGACY_EXPORTS = ("Logger", "SOURCE_WIDTH", "MODULE_WIDTH", "configure", "log", "debug", "info", "ok", "warn", "error", "section", "tag", "blank", "rule")

COMPAT_GOLDEN = 'hikari         12:00:01   INFO  scripts       logger shim ready\nhikari         12:00:01     OK  scripts       alias preserved\nhikari         12:00:01   WARN  scripts       wrapping a message that is long enough to test the\n                                              continuation column alignment at terminal width one\n                                              hundred columns\nhikari         12:00:01  ERROR  scripts       failure path\n==> compat\n\nscepter        12:00:01   INFO  foo           tagged line\nscepter        12:00:01   INFO  scepter       plain streamed line\n--------------------------------------------------------------------------------\n'

def _load_shim():
    """Load scripts/utils/logger.py under a private module name."""
    path = Path(__file__).resolve().parents[1] / "utils" / "logger.py"
    spec = importlib.util.spec_from_file_location("logger_compat_shim", path)
    assert (spec is not None) and (spec.loader is not None)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module

logger = _load_shim()

class fake_datetime:
    """Fixed clock used by the logger's _now hook."""

    @classmethod
    def now(cls):
        return datetime(2027, 1, 2, 12, 0, 1)

class logger_compat_test(unittest.TestCase):
    def test_legacy_exports_stay_available(self):
        # MUT:logger-shim-alias -- every historical export name always stays importable.
        self.assertEqual([name for name in LEGACY_EXPORTS if not hasattr(logger, name)], [])
        self.assertEqual(logger.__all__, list(LEGACY_EXPORTS))

    def test_logger_is_shared_class(self):
        # MUT:logger-shim-delegation -- the shim never carries a private copy.
        self.assertIs(logger.Logger, shared.logger)

    def test_default_widths_are_preserved(self):
        # MUT:logger-widths -- the historical column widths always stay 13 and 12.
        self.assertEqual((logger.SOURCE_WIDTH, logger.MODULE_WIDTH), (13, 12))
        self.assertEqual((shared.SOURCE_WIDTH, shared.MODULE_WIDTH), (13, 12))

    def test_rendered_output_matches_golden(self):
        # MUT:logger-golden -- the shared renderer always produces the historical bytes.
        with mock.patch.object(shared, "datetime", fake_datetime), mock.patch.object(shared, "_term_width", lambda default = 120: 100):
            buffer = io.StringIO()
            log = logger.Logger(source = "hikari", module = "scripts", stream = buffer)
            log.info("logger shim ready")
            log.ok("alias preserved")
            log.warn("wrapping a message that is long enough to test the continuation column alignment at terminal width one hundred columns")
            log.error("failure path")
            log.section("compat")
            log.blank()
            log.tag("scepter", "\x1b[2m12:00:01\x1b[0m  INFO scepter::foo: tagged line")
            log.tag("scepter", "plain streamed line")
            log.rule()
            self.assertEqual(buffer.getvalue(), COMPAT_GOLDEN)
