#!/usr/bin/env python3
"""Keep `fixtures/icon-bodies.vue.json` in sync with what Vue actually draws.

    python3 scripts/sync-icon-bodies.py           # check (CI + local default)
    python3 scripts/sync-icon-bodies.py --write   # regenerate the fixture

The fixture is the Vue half of `every_word_draws_the_same_picture_as_vue_not_
just_the_same_class`: the Rust test `include_str!`s it and compares drawing for
drawing. It is a COPY of a dump taken from the Vue package, so without a gate it
silently goes stale the moment `HkIcon`, `iconRegistry` or a lucide pin moves —
and then the Rust side is comparing against an old account.

That is not hypothetical: review round 8 built a SELF-CONSISTENT forgery by
redirecting `lucide_map.py`'s `bell` to `circle-arrow-up`, repacking, and then
hand-editing the fixture's `bell` entry to match. Every gate stayed green while
Rust drew a circled arrow and Vue drew a bell. The `arrow-up` defect had simply
moved out of the vocabulary and into the fixture.

So the check runs the SAME dump the test runs (`HIKARI_ICON_BODIES` pointed at a
temp file), and compares it to the committed bytes. Exit codes: 0 in sync,
1 drifted (or the dump could not run), 2 usage.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
FIXTURE = REPO_ROOT / "packages" / "surface" / "fixtures" / "icon-bodies.vue.json"
DUMP_TEST = "src/surface/iconBodies.dump.test.ts"


def dump(target: Path) -> None:
    """Run the Vue dump with an explicit output path."""
    vue = REPO_ROOT / "packages" / "vue"
    vitest = vue / "node_modules" / ".bin" / "vitest"
    if not vitest.exists():
        raise SystemExit(
            "error: %s is missing — install packages/vue first" % vitest
        )
    result = subprocess.run(
        [str(vitest), "run", DUMP_TEST],
        cwd=str(vue),
        capture_output=True,
        text=True,
        env=dict(os.environ, HIKARI_ICON_BODIES=str(target)),
    )
    if result.returncode != 0:
        raise SystemExit("error: the Vue icon dump failed:\n" + result.stdout[-4000:])


def serialized(bodies: dict) -> str:
    return json.dumps(bodies, indent=2, sort_keys=True) + "\n"


def main(argv: list | None = None) -> int:
    argv = sys.argv[1:] if argv is None else argv
    write = "--write" in argv
    unknown = [a for a in argv if a not in ("--write",)]
    if unknown:
        print("error: unknown argument(s): %s" % " ".join(unknown))
        return 2

    handle, name = tempfile.mkstemp(suffix=".icon-bodies.json")
    os.close(handle)
    fresh = Path(name)
    try:
        dump(fresh)
        fresh_text = serialized(json.loads(fresh.read_text(encoding="utf-8")))
    finally:
        fresh.unlink(missing_ok=True)

    if write:
        FIXTURE.write_text(fresh_text, encoding="utf-8")
        print("icon-bodies: wrote %s (%d words)" % (FIXTURE.name, len(json.loads(fresh_text))))
        # `--write` is the one command that can launder a Vue-side change: it
        # replaces the ground truth with whatever Vue draws NOW. This gate cannot
        # tell "the fixture was stale" from "Vue started drawing something else",
        # so the answer has to come from the comparison that consumes the fixture.
        print()
        print("NEXT: run the comparison that consumes this file —")
        print("      cargo test -p hikari-surface --features render")
        print("  It is the only gate that notices the two sides stopped agreeing.")
        print("  If it goes red, the fix belongs in the renderer, not in this fixture.")
        return 0

    if not FIXTURE.is_file():
        print("error: %s is missing — run with --write" % FIXTURE)
        return 1

    committed = FIXTURE.read_text(encoding="utf-8")
    if committed != fresh_text:
        committed_words = json.loads(committed) if committed.strip() else {}
        fresh_words = json.loads(fresh_text)
        drifted = sorted(
            word
            for word in set(committed_words) | set(fresh_words)
            if committed_words.get(word) != fresh_words.get(word)
        )
        print(
            "icon-bodies: DRIFTED — the committed fixture is not what Vue draws now."
        )
        print("  words differing: %s" % (", ".join(drifted) or "(whitespace only)"))
        print("  fix: python3 scripts/sync-icon-bodies.py --write")
        return 1

    print(
        "icon-bodies: in sync (%d words)" % len(json.loads(fresh_text))
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
