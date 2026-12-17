#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The `MdiIcon` Display string → lucide icon name table.

`MdiIcon` is a closed enum and `get()` is called with its `Display` output, so
the packed archive is keyed by that string (see `pack_lucide_data.py`). This
module is the ONE place that says which lucide glyph each Display string
draws; a future icon therefore costs a one-line diff instead of a
re-adjudication.

Every target must name a module that exists in the lucide release the Vue
package pins (`packages/vue/package.json` → `lucide-vue-next`):
`packages/vue/node_modules/lucide-vue-next/dist/esm/icons/<name>.js`.
`lucide_map_test.py` enforces three things: every `MdiIcon` Display string has
a row here, every row's target file exists, and the display set parsed out of
`mdi_minimal.rs` equals this table's keys. The same script is run by
`packages/icons/tests/lucide_data_tests.rs` under `cargo test`.

Row provenance: every row is consumed under `packages/**` today (the
`MdiIcon::<Variant>` scan in `lucide_map_test.py` counts them). The rows
first adjudicated per family carry dated inline `ruled 2026-12-08` comments
below (A-8 is a Display-aliasing prose note at the end of this header, and
A-4's `panel` has no row of its own: the map spells it `dock-window`); the
names first adopted as the library's own obvious match are grouped in
`UNCONSUMED_NAME_MATCH` below with the one-line reason, and `SAME_NAME` lists
the rows whose Display string already IS the lucide name. `grip-vertical`
was added for the table drag grip (`MdiIcon::GripVertical`).

Two Display strings are shared by two variants each (`Account`/`User` →
`account`, `List`/`FormatListBulleted` → `format-list-bulleted`): a
Display-keyed archive gives both aliases one glyph by construction, which is
the A-8 ruling.
"""
from __future__ import annotations

# Display string → lucide name. Sorted by Display string.
LUCIDE_MAP: dict[str, str] = {
    "account": "user",
    "account-group": "users",
    "alert": "circle-alert",
    "alert-outline": "triangle-alert",
    "arrow-expand": "maximize-2",
    "arrow-expand-horizontal":  # A-2 (ruled 2026-12-08)
        "move-horizontal",
    "arrow-right": "arrow-right",
    "arrow-up": "circle-arrow-up",
    "auto-fix": "wand-sparkles",
    "bell": "bell",
    "bell-outline":  # A-9 (ruled 2026-12-08)
        "bell",
    "book": "book",
    "book-open": "book-open",
    "calendar": "calendar",
    "chart-timeline": "chart-spline",
    "chat": "message-square",
    "checkbox-marked": "square-check",
    "checkbox-marked-circle": "circle-check",
    "check": "check",
    "chevron-double-right": "chevrons-right",
    "chevron-down": "chevron-down",
    "chevron-left": "chevron-left",
    "chevron-right": "chevron-right",
    "chevron-triple-up": "chevrons-up-down",
    "chevron-up": "chevron-up",
    "circle": "circle",
    "clock-outline": "clock",
    "close": "x",
    "code-braces": "braces",
    "cog": "settings",
    "content-copy": "copy",
    "credit-card": "credit-card",
    "cube-outline":  # A-5 (ruled 2026-12-08)
        "box",
    "cursor-default": "mouse-pointer",
    "dock-window": "panel-right",
    "dots-horizontal": "ellipsis",
    "file-edit": "file-pen",
    "format-align-center": "text-align-center",
    "format-align-left": "text-align-start",
    "format-align-right": "text-align-end",
    "format-bold": "bold",
    "format-italic": "italic",
    "format-list-bulleted": "list",
    "format-list-numbered": "list-ordered",
    "format-underline": "underline",
    "fullscreen": "maximize",
    "fullscreen-exit": "minimize",
    "gesture-tap": "hand",
    "grip-vertical": "grip-vertical",
    "graph": "chart-line",
    "heart": "heart",
    "help": "circle-question-mark",
    "home": "house",
    "image": "image",
    "information": "info",
    "layers": "layers",
    "lightning-bolt": "zap",
    "loading":  # A-3 (ruled 2026-12-08)
        "loader-circle",
    "magnify": "search",
    "magnify-plus": "zoom-in",
    "mail": "mail",
    "marker": "map-pin",
    "menu": "menu",
    "message-reply": "message-circle",
    "microphone": "mic",
    "minus": "minus",
    "moon-waning-crescent": "moon-star",
    "music": "music",
    "package": "package",
    "palette": "palette",
    "pause": "pause",
    "pencil": "pencil",
    "play": "play",
    "plus": "plus",
    "pulse":  # A-1 (ruled 2026-12-08)
        "activity",
    "source-branch": "git-branch",
    "star": "star",
    "stop": "square",
    "swap-horizontal": "arrow-left-right",
    "table": "table",
    "tag": "tag",
    "text-box":  # A-7 (ruled 2026-12-08)
        "text-cursor-input",
    "text-box-edit": "square-pen",
    "toggle-switch": "toggle-right",
    "translate": "languages",
    "tree": "tree-pine",
    "trophy-award":  # A-10 (ruled 2026-12-08)
        "award",
    "tune": "sliders-horizontal",
    "upload": "upload",
    "view-column":  # A-6 (ruled 2026-12-08)
        "columns-2",
    "view-dashboard": "layout-dashboard",
    "volume-high": "volume-2",
    "volume-mute": "volume-x",
    "white-balance-sunny": "sun",
}

# The unconsumed Display strings (no `MdiIcon::` reference reaches them today),
# mapped by the library's own obvious name. Kept as one block so the §2 rows
# can be reviewed apart from this name-match tail; every entry must agree with
# LUCIDE_MAP (checked by lucide_map_test.py).
UNCONSUMED_NAME_MATCH = {
    "arrow-right": "arrow-right",  # lucide's plain right arrow
    "auto-fix": "wand-sparkles",  # MDI's magic wand ⇔ lucide's sparkle wand
    "book-open": "book-open",
    "chart-timeline": "chart-spline",  # MDI's time series ⇔ lucide's spline chart
    "checkbox-marked": "square-check",  # MDI's ticked box ⇔ lucide's checked square
    "chevron-double-right": "chevrons-right",  # "double" ⇔ "chevrons"
    "chevron-triple-up": "chevrons-up-down",  # MDI's triple arrow ⇔ chevrons pair
    "circle": "circle",
    "credit-card": "credit-card",
    "cursor-default": "mouse-pointer",  # MDI's default cursor ⇔ lucide's pointer
    "gesture-tap": "hand",  # the tap gesture's own glyph
    "graph": "chart-line",  # a named line chart in both libraries
    "mail": "mail",
    "message-reply": "message-circle",  # reply = the outgoing speech bubble
    "music": "music",
    "pencil": "pencil",
    "stop": "square",  # lucide retired stop-circle; square is its stop glyph
    "table": "table",
    "text-box-edit": "square-pen",  # a box with a pen in it
    "toggle-switch": "toggle-right",
    "tree": "tree-pine",  # lucide's generic tree; the family is decorative
    "white-balance-sunny": "sun",
}

# Display strings whose MDI kebab already IS the lucide name.
SAME_NAME = {
    "arrow-right",
    "book",
    "book-open",
    "calendar",
    "check",
    "chevron-down",
    "chevron-left",
    "chevron-right",
    "chevron-up",
    "circle",
    "credit-card",
    "heart",
    "image",
    "layers",
    "mail",
    "menu",
    "minus",
    "music",
    "package",
    "palette",
    "pause",
    "pencil",
    "play",
    "plus",
    "star",
    "table",
    "tag",
    "upload",
}


def lucide_name(display: str) -> str | None:
    """The lucide icon name for a `MdiIcon` Display string, if mapped."""
    return LUCIDE_MAP.get(display)
