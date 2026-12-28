#!/usr/bin/env python3
"""Validate the pull-request lanes' YAML and shape.

    python3 scripts/check_workflows.py
    python3 scripts/check_workflows.py --selftest

The repository's two pull-request lanes must keep the shape the CI trigger
policy allows: a `pull_request` trigger with an explicit `types:` filter, a
`concurrency` group, `permissions` no wider than a read of the contents, a
fork guard on anything that compiles, and `timeout-minutes` on every job. This
checker pins all of it, so editing a lane cannot quietly widen what it does.

The trunk API lane carries three gate steps (`component_parity.py check`,
`docs_fences.py check-prose` and `docs_fences.py check-prose-parity`); each is
pinned shut — a missing step, a step that runs something else, or one that
lets itself be neutralised (`continue-on-error` or a `|| true` tail) fails.

Add a lane here when you add a pull-request workflow. Exit codes: 0 clean,
1 a lane or a pinned step is missing or off-shape, 2 the YAML cannot be read at
all or the command line is invalid.
"""

from __future__ import annotations

import argparse
import copy
import sys
import tempfile
from pathlib import Path

import yaml

# The pull-request lanes, and how each must run.
LANES = {
    "rust-check.yml": "self-hosted",
}

# The trunk API lane carries its gates as steps. It is a `push: branches:
# [master]` lane (not a pull-request lane), so each gate gets a step-shaped
# pin instead of the trigger-shaped checks below: a step anyone can neutralise
# is a gate anyone can neutralise. The prose needles include `--selftest` so
# the prose and prose-parity steps stay distinct (a bare `check-prose` is a
# prefix of `check-prose-parity`).
PARITY_NEEDLE = "component_parity.py check"
PROSE_NEEDLE = "docs_fences.py check-prose --selftest"
PROSE_PARITY_NEEDLE = "docs_fences.py check-prose-parity --selftest"
PINNED_STEPS = {
    "component-api.yml": (PARITY_NEEDLE, PROSE_NEEDLE, PROSE_PARITY_NEEDLE),
}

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


def parity_pin(path: Path, needle: str) -> list[str]:
    """One pinned gate step in the trunk API lane, pinned shut.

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


def pinned_problems(path: Path, needles: tuple[str, ...]) -> list[str]:
    """Every pin failure of one workflow's pinned needles."""
    out: list[str] = []
    for needle in needles:
        out.extend(parity_pin(path, needle))
    return out


def selftest() -> int:
    """Offline fixtures for the pin: the three trunk gates pass clean, and
    each gate hidden, neutralised with `continue-on-error`, or given a `|| true`
    tail goes red."""
    base = {
        "on": {"push": {"branches": ["master"]}},
        "jobs": {
            "gate": {
                "runs-on": "ubuntu-latest",
                "timeout-minutes": 5,
                "steps": [
                    {"name": "parity", "run": "python3 scripts/component_parity.py check"},
                    {
                        "name": "prose",
                        "run": "python3 scripts/docs_fences.py check-prose --selftest\npython3 scripts/docs_fences.py check-prose",
                    },
                    {
                        "name": "prose-parity",
                        "run": "python3 scripts/docs_fences.py check-prose-parity --selftest\npython3 scripts/docs_fences.py check-prose-parity",
                    },
                ],
            }
        },
    }
    needles = PINNED_STEPS["component-api.yml"]
    failures: list[str] = []
    cases = 0

    def check(name: str, problems: list[str], want_fragment: str | None) -> None:
        nonlocal cases, failures
        cases += 1
        if want_fragment is None:
            if problems:
                failures.append(f"{name}: wanted no problem, got {problems}")
        elif not any(want_fragment in problem for problem in problems):
            failures.append(f"{name}: wanted {want_fragment!r}, got {problems}")

    def worktree_for(doc: dict):
        tmp = tempfile.TemporaryDirectory()
        path = Path(tmp.name) / ".github" / "workflows" / "component-api.yml"
        path.parent.mkdir(parents=True)
        path.write_text(yaml.safe_dump(doc), encoding="utf-8")
        return tmp, path

    def case(name: str, mutate, needle: str, want_fragment: str | None) -> None:
        doc = copy.deepcopy(base)
        mutate(doc["jobs"]["gate"]["steps"])
        tmp, path = worktree_for(doc)
        try:
            check(name, parity_pin(path, needle), want_fragment)
        finally:
            tmp.cleanup()

    # The clean fixture passes every pinned gate (each needle resolves to one step).
    tmp, path = worktree_for(base)
    try:
        check("clean fixture passes all pins", pinned_problems(path, needles), None)
        for needle in needles:
            check(f"clean fixture pins {needle}", parity_pin(path, needle), None)
    finally:
        tmp.cleanup()

    for index, needle in enumerate(needles):
        case(f"missing pinned step ({needle})", lambda steps, i=index: steps.pop(i), needle, "no step runs")
        case(
            f"continue-on-error on pinned step ({needle})",
            lambda steps, i=index: steps[i].__setitem__("continue-on-error", True),
            needle,
            "continue-on-error",
        )
        case(
            f"|| true on pinned step ({needle})",
            lambda steps, i=index: steps[i].__setitem__("run", str(steps[i]["run"]) + " || true"),
            needle,
            "|| true",
        )
    if failures:
        for failure in failures:
            print(f"error: workflows selftest: {failure}")
        print(f"workflows: selftest FAILED — {len(failures)} case(s) of {cases}")
        return 1
    print(f"workflows: selftest OK — {cases} case(s)")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Validate the CI lanes and pin the gates")
    parser.add_argument("--selftest", action="store_true", help="offline self-test on inline fixtures")
    args = parser.parse_args(argv)
    if args.selftest:
        return selftest()
    root = Path(__file__).resolve().parent.parent
    folder = root / ".github" / "workflows"
    failures: list[str] = []
    for name, needles in PINNED_STEPS.items():
        path = folder / name
        if not path.is_file():
            failures.append(f"{name}: missing")
            continue
        failures.extend(pinned_problems(path, needles))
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
