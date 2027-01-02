#!/usr/bin/env python3
"""Compatibility shim for the shared celestia-devtools logger.

The implementation lives in celestia_devtools.core.logger. This module keeps
hikari's historical import path (scripts/utils/logger.py) and the old class
name Logger, so existing scripts keep working unchanged:

    import logger as _log
    _log.configure(source="hikari", module="check")

celestia-devtools is pinned in scripts/requirements.txt. It is now a hard
dependency, not a vendored copy owned by this repository.
"""
from __future__ import annotations
from celestia_devtools.core.logger import MODULE_WIDTH, SOURCE_WIDTH, blank, configure, debug, error, info, log, logger as Logger, ok, rule, section, tag, warn

__all__ = ["Logger", "SOURCE_WIDTH", "MODULE_WIDTH", "configure", "log", "debug", "info", "ok", "warn", "error", "section", "tag", "blank", "rule"]
