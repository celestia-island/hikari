#!/usr/bin/env python3
"""Run the two hikari workflows through GitHub's action linter when it is
available, and always through a YAML parse.

    python3 scripts/lint_workflows.py

`actionlint` is what catches an expression typo, an undefined `env` reference
or a step id that does not exist. It is not on the farm by default, so this
prints `SKIP` and still succeeds when it is absent: the YAML parse is the
floor, not the ceiling. Install it (`go install
github.com/rhysd/actionlint/cmd/actionlint@latest`, or the release binary) and
run this again to get the real answer.

Exit codes: 0 all workflows parse (and actionlint agreed, when present),
1 the YAML or actionlint found a problem, 2 a workflow file is missing.
"""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

import yaml

WORKFLOWS = (
    ".github/workflows/component-api.yml",
    ".github/workflows/rust-check.yml",
)


def main(argv: list[str] | None = None) -> int:
    root = Path(__file__).resolve().parent.parent
    status = 0
    for name in WORKFLOWS:
        path = root / name
        if not path.is_file():
            print(f"error: {name}: missing")
            status = 2
            continue
        try:
            documents = list(yaml.safe_load_all(path.read_text(encoding="utf-8")))
        except (OSError, yaml.YAMLError) as exc:
            print(f"error: {name}: {exc}")
            status = max(status, 1)
            continue
        print(f"yaml ok: {name} ({len(documents)} document(s))")

    actionlint = shutil.which("actionlint")
    if actionlint is None:
        print("actionlint: SKIP (not on PATH — the YAML parse above is the floor)")
        return status
    files = [str(root / name) for name in WORKFLOWS if (root / name).is_file()]
    run = subprocess.run([actionlint, *files], capture_output=True, text=True, check=False)
    if run.stdout or run.stderr:
        print((run.stdout + run.stderr).rstrip())
    print(f"actionlint: {'OK' if run.returncode == 0 else 'FAILED'}")
    return max(status, 1 if run.returncode else 0)


if __name__ == "__main__":
    sys.exit(main())
