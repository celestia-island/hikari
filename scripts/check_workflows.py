#!/usr/bin/env python3
"""Validate the pull-request lanes' YAML and shape.

    python3 scripts/check_workflows.py

The repository's two pull-request lanes must keep the shape the CI trigger
policy allows: a `pull_request` trigger with an explicit `types:` filter, a
`concurrency` group, `permissions` no wider than a read of the contents, a
fork guard on anything that compiles, and `timeout-minutes` on every job. This
checker pins all of it, so editing a lane cannot quietly widen what it does.

Add a lane here when you add a pull-request workflow. Exit codes: 0 clean,
1 a lane is missing or off-shape, 2 the YAML cannot be read at all.
"""

from __future__ import annotations

import sys
from pathlib import Path

import yaml

# The pull-request lanes and what each is allowed to execute. `hosted` means
# it runs on GitHub's runner (no shared infrastructure); `self-hosted` means
# it compiles on the farm and therefore needs a fork guard.
PARITY_NEEDLE = "component_parity.py check"

# The pull-request lanes, and how each must run.
LANES = {
    "rust-check.yml": "self-hosted",
}

# The trunk API lane carries the parity gate as one step. It is a `push:
# branches: [master]` lane (not a pull-request lane), so it gets a step-shaped
# pin instead of the trigger-shaped checks below: a step anyone can neutralise
# is a gate anyone can neutralise.
PINNED_STEPS = {"component-api.yml": PARITY_NEEDLE}

ALLOWED_PERMISSIONS = {"contents"}


def _triggers(doc: dict) -> dict:
    """`on:` reads back as the boolean True under YAML 1.1 (PyYAML)."""
    trig = doc.get(True, doc.get("on"))
    return trig if isinstance(trig, dict) else {}


def problems_of(path: Path, doc: dict, runner_class: str) -> list[str]:
    out: list[str] = []
    triggers = _triggers(doc)
    if not triggers:
        return [f"{path.name}: no `on:` mapping"]
    pull = triggers.get("pull_request")
    if not isinstance(pull, dict):
        out.append(f"{path.name}: `pull_request` must be a mapping with an explicit `types:` filter")
    elif not pull.get("types"):
        out.append(f"{path.name}: `pull_request` needs `types:` (an unfiltered event is what the policy forbids)")
    elif "edited" in pull["types"]:
        out.append(f"{path.name}: `pull_request: types:` must not include `edited` (it cancels its own predecessor)")
    if "push" in triggers and "branches" not in (triggers.get("push") or {}):
        out.append(f"{path.name}: a `push` trigger must carry `branches:`")

    if "concurrency" not in doc:
        out.append(f"{path.name}: no `concurrency:` block")
    perms = doc.get("permissions")
    if not isinstance(perms, dict) or set(perms) - ALLOWED_PERMISSIONS:
        out.append(f"{path.name}: `permissions:` must be a mapping over {sorted(ALLOWED_PERMISSIONS)} only")
    elif perms.get("contents") not in (None, "read"):
        out.append(f"{path.name}: `permissions.contents` must be `read`")

    jobs = doc.get("jobs")
    if not isinstance(jobs, dict) or not jobs:
        return out + [f"{path.name}: no jobs"]
    for name, job in jobs.items():
        if not isinstance(job, dict):
            out.append(f"{path.name}: job `{name}` is not a mapping")
            continue
        if "timeout-minutes" not in job:
            out.append(f"{path.name}: job `{name}` has no `timeout-minutes` (a hung job holds a farm slot forever)")
        runs_on = job.get("runs-on")
        self_hosted = isinstance(runs_on, list) and "self-hosted" in runs_on
        if runner_class == "self-hosted" and not self_hosted:
            out.append(f"{path.name}: job `{name}` must run on `[self-hosted, linux, x64, local]`")
        if self_hosted:
            guard = str(job.get("if") or "")
            if "github.event.pull_request.head.repo.full_name" not in guard:
                out.append(f"{path.name}: job `{name}` compiles PR code on a shared runner without a fork guard in `if:`")
    return out


PARITY_NEEDLE = "component_parity.py check"


def parity_pin(path: Path, needle: str) -> list[str]:
    """The parity gate step in the trunk API lane, pinned shut.

    Three separate ways to disarm a gate, all refused here: a missing step, a
    step that runs something else, and a step that runs the command but lets
    it fail (`continue-on-error: true` or a `|| true` tail)."""
    out: list[str] = []
    try:
        doc = yaml.safe_load(path.read_text(encoding="utf-8"))
    except (OSError, yaml.YAMLError) as exc:
        return [f"{path.name}: {exc}"]
    jobs = doc.get("jobs") if isinstance(doc, dict) else None
    steps = [
        step
        for job in (jobs or {}).values()
        if isinstance(job, dict)
        for step in (job.get("steps") or [])
        if isinstance(step, dict) and needle in str(step.get("run") or "")
    ]
    if not steps:
        return [f"{path.name}: no step runs `{needle}`"]
    for step in steps:
        label = step.get("name") or "the parity step"
        if step.get("continue-on-error") not in (None, False, "false"):
            out.append(f"{path.name}: `{label}` sets `continue-on-error` — the gate would always be green")
        run = str(step.get("run") or "")
        if "|| true" in run or "||true" in run:
            out.append(f"{path.name}: `{label}` ends its command with `|| true` — the gate would always be green")
    return out


def main(argv: list[str] | None = None) -> int:
    root = Path(__file__).resolve().parent.parent
    folder = root / ".github" / "workflows"
    failures: list[str] = []
    for name in PINNED_STEPS:
        path = folder / name
        if not path.is_file():
            failures.append(f"{name}: missing")
            continue
        failures.extend(parity_pin(path, PINNED_STEPS[name]))
    for name, runner_class in LANES.items():
        path = folder / name
        if not path.is_file():
            failures.append(f"{name}: missing")
            continue
        try:
            doc = yaml.safe_load(path.read_text(encoding="utf-8"))
        except (OSError, yaml.YAMLError) as exc:
            print(f"error: {name}: {exc}")
            return 2
        if not isinstance(doc, dict):
            failures.append(f"{name}: the top level is not a mapping")
            continue
        failures.extend(problems_of(path, doc, runner_class))
    for failure in failures:
        print(f"error: {failure}")
    if failures:
        print(f"workflows: FAILED — {len(failures)} problem(s) in {len(LANES)} pull-request lane(s)")
        return 1
    print(f"workflows: OK — {len(LANES)} pull-request lane(s) keep the policy shape")
    return 0


if __name__ == "__main__":
    sys.exit(main())
