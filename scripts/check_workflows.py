#!/usr/bin/env python3
"""Validate the pull-request lanes' YAML and shape.

    python3 scripts/check_workflows.py
    python3 scripts/check_workflows.py --selftest

The repository's two pull-request lanes must keep the shape the CI trigger
policy allows: a `pull_request` trigger with an explicit `types:` filter, a
`concurrency` group, `permissions` no wider than a read of the contents, a
fork guard on anything that compiles, and `timeout-minutes` on every job. This
checker pins all of it, so editing a lane cannot quietly widen what it does.

The trunk API lane carries three gate steps, and each gate is pinned LINE by
LINE — not just by its `--selftest` warm-up: `component_parity.py check`,
the `docs_fences.py check-prose` step (selftest line, the unittest line and
the real `check-prose` run) and the `docs_fences.py check-prose-parity` step
(selftest line and the real run). Each needle must appear as its own exact
`run` line in some step, so a gate line that grew a `|| true` / `|| :` /
`; true` tail no longer matches and fails. A pinned step is also refused a
`continue-on-error`, ANY step-level `if:`, a JOB-level `if:` — on the job
that carries it or on ANY job of the workflow, because a `needs:`
predecessor with a falsy `if:` skips the whole chain — and a run that
disables errexit (`set +e` in any cluster shape, `set +o … errexit`) —
a gate a condition can keep from running, or whose failure a later line can
mask, is a gate that can be neutralised, statically falsy or not; a lane
that needs a conditional gate must change its trigger or the pin, in the
open. Known shape left unpinned by scope: `component_api.py check` (the first
step predates the pin and has never carried one).

Add a lane here when you add a pull-request workflow. Exit codes: 0 clean,
1 a lane or a pinned step is missing or off-shape, 2 the YAML cannot be read at
all or the command line is invalid.
"""

from __future__ import annotations

import argparse
import copy
import re
import sys
import tempfile
from pathlib import Path

import yaml

# The pull-request lanes, and how each must run.
LANES = {
    "rust-check.yml": "self-hosted",
}

# The trunk API lane's gate commands, pinned as exact run lines. Exact-line
# matching is what keeps the neighbours apart: `check-prose` is a prefix and
# a substring of `check-prose-parity`, so a substring search could never tell
# the two steps (or a selftest-only run) apart. Each gate is pinned by its
# REAL command line in addition to its `--selftest` warm-up line, and the
# prose step's unittest line is pinned too.
PARITY_NEEDLE = "python3 scripts/component_parity.py check"
PROSE_SELFTEST_NEEDLE = "python3 scripts/docs_fences.py check-prose --selftest"
PROSE_UNITTEST_NEEDLE = (
    "HIKARI_DOCS_SKIP_HEAVY=1 python3 -m unittest discover -s scripts/tests -p 'docs_fences_test.py'"
)
PROSE_NEEDLE = "python3 scripts/docs_fences.py check-prose"
PROSE_PARITY_SELFTEST_NEEDLE = "python3 scripts/docs_fences.py check-prose-parity --selftest"
PROSE_PARITY_NEEDLE = "python3 scripts/docs_fences.py check-prose-parity"
PINNED_STEPS = {
    "component-api.yml": (
        PARITY_NEEDLE,
        PROSE_SELFTEST_NEEDLE,
        PROSE_UNITTEST_NEEDLE,
        PROSE_NEEDLE,
        PROSE_PARITY_SELFTEST_NEEDLE,
        PROSE_PARITY_NEEDLE,
    ),
}

# Which fixture step each needle lives in for the selftest (0-based).
NEEDLE_STEPS = {
    PARITY_NEEDLE: 0,
    PROSE_SELFTEST_NEEDLE: 1,
    PROSE_UNITTEST_NEEDLE: 1,
    PROSE_NEEDLE: 1,
    PROSE_PARITY_SELFTEST_NEEDLE: 2,
    PROSE_PARITY_NEEDLE: 2,
}

# The tails and joins that let a failing command report success: `|| true`,
# `|| :`, `|| exit 0`, `; true`, `; :` — plus errexit being switched off, so
# a later `true` line can mask a failed gate.
_NEUTRALIZED = re.compile(r"\|\|\s*(?:true|:|exit\s+0\b)|;\s*(?:true|:)(?:\s|$)")
# Errexit goes off in more shapes than `set +e`: `set +eu`, `set +eux`,
# `set +eo pipefail` and `set +o pipefail +e` all disable it too, so the
# check runs per `set`-line: if ANY `+cluster` on the line carries an `e`,
# or the line combines `set +o` with the word `errexit`, errexit is off.
_ERREXIT_CLUSTER = re.compile(r"\+([A-Za-z]+)")


def _run_disables_errexit(run: str) -> bool:
    for line in run.splitlines():
        if not re.search(r"\bset\s+\+", line):
            continue
        if any("e" in cluster.lower() for cluster in _ERREXIT_CLUSTER.findall(line)):
            return True
        if "errexit" in line.lower():
            return True
    return False

ALLOWED_PERMISSIONS = {"contents"}

# The pin's self-reference: these needles are what keep the gates armed, so
# the pin set asserts its own shape — dropping a needle or a selftest case
# fails the selftest until the constants are consciously updated together.
PINNED_NEEDLE_COUNT = 6
EXPECTED_SELFTEST_CASES = 54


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


def _job_steps(doc: dict) -> list[tuple[str, dict, dict]]:
    """`(job name, job, step)` for every mapping step of every job."""
    jobs = doc.get("jobs") if isinstance(doc, dict) else None
    return [
        (str(job_name), job, step)
        for job_name, job in (jobs or {}).items()
        if isinstance(job, dict)
        for step in (job.get("steps") or [])
        if isinstance(step, dict)
    ]


def _step_label(step: dict) -> str:
    return str(step.get("name") or "the pinned step")


def parity_pin(path: Path, needle: str) -> list[str]:
    """One pinned gate command, pinned shut.

    A pinned gate dies six ways, all refused here: the exact command line is
    missing from every step; the step sets `continue-on-error`; the step or
    its whole JOB carries an `if:` condition (a gate a condition can skip is
    a gate that can be silenced, statically falsy or not); a line of its run
    grew a success-noise tail (`|| true`, `|| :`, `|| exit 0`, `; true`,
    `; :`); or the run disabled errexit (`set +e` / `set +o errexit`), which
    lets a later line mask a failed gate."""
    out: list[str] = []
    try:
        doc = yaml.safe_load(path.read_text(encoding="utf-8"))
    except (OSError, yaml.YAMLError) as exc:
        return [f"{path.name}: {exc}"]
    entries = _job_steps(doc)
    matched = [
        entry
        for entry in entries
        if needle in [line.strip() for line in str(entry[2].get("run") or "").splitlines() if line.strip()]
    ]
    if not matched:
        # Name a tampered gate line precisely instead of only "missing".
        for _, _, step in entries:
            run = str(step.get("run") or "")
            if needle in run and (_NEUTRALIZED.search(run) or _run_disables_errexit(run)):
                out.append(
                    f"{path.name}: `{_step_label(step)}` runs `{needle}` under a success-noise tail — "
                    "the gate would always be green"
                )
        if not out:
            out.append(f"{path.name}: no step runs `{needle}` as its own line")
        return out
    for job_name, job, step in matched:
        label = _step_label(step)
        if step.get("continue-on-error") not in (None, False, "false"):
            out.append(f"{path.name}: `{label}` sets `continue-on-error` — the gate would always be green")
        if "if" in step:
            out.append(
                f"{path.name}: `{label}` sets an `if:` condition — a pinned gate must run unconditionally; "
                "a condition that can skip it is a way to silence it"
            )
        if "if" in job:
            out.append(
                f"{path.name}: job `{job_name}` sets an `if:` condition — the pinned gate inside must run "
                "unconditionally; a condition that can skip the job is a way to silence it"
            )
        run = str(step.get("run") or "")
        if _NEUTRALIZED.search(run):
            out.append(f"{path.name}: `{label}` ends a command with a success-noise tail — the gate would always be green")
        if _run_disables_errexit(run):
            out.append(
                f"{path.name}: `{label}` disables errexit (`set +e` and its variants) — a failed gate no longer fails the step"
            )
    return out


def _workflow_job_if_problems(path: Path) -> list[str]:
    """ANY job-level `if:` in the checked workflow is refused — a `needs:`
    predecessor with a falsy `if:` skips every job chained after it, which is
    the same silence as a step-level condition, one level up. The trunk lane
    carries no conditional jobs, so the sweep has no collateral there; a lane
    that truly needs one changes the pin in the open."""
    out: list[str] = []
    try:
        doc = yaml.safe_load(path.read_text(encoding="utf-8"))
    except (OSError, yaml.YAMLError) as exc:
        return [f"{path.name}: {exc}"]
    jobs = doc.get("jobs") if isinstance(doc, dict) else None
    for job_name, job in (jobs or {}).items():
        if isinstance(job, dict) and "if" in job:
            out.append(
                f"{path.name}: job `{job_name}` sets an `if:` condition — a pinned lane runs every job "
                "unconditionally; a needs-chain that a condition can skip is a way to silence the gate"
            )
    return out


def pinned_problems(path: Path, needles: tuple[str, ...]) -> list[str]:
    """Every pin failure of one workflow: the per-needle step pins plus the
    workflow-wide job-level `if:` sweep."""
    out: list[str] = []
    for needle in needles:
        out.extend(parity_pin(path, needle))
    out.extend(_workflow_job_if_problems(path))
    return out


def selftest() -> int:
    """Offline fixtures for the pin: the clean fixture passes every needle,
    and each gate hidden, replaced, conditioned (`if:`, falsy or dynamic),
    neutralised with `continue-on-error` or a success-noise tail — or demoted
    to its `--selftest` warm-up only — goes red."""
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
                        "run": "\n".join(
                            [
                                PROSE_SELFTEST_NEEDLE,
                                PROSE_UNITTEST_NEEDLE,
                                PROSE_NEEDLE,
                            ]
                        ),
                    },
                    {
                        "name": "prose-parity",
                        "run": PROSE_PARITY_SELFTEST_NEEDLE + "\n" + PROSE_PARITY_NEEDLE,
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

    def drop_line(needle: str):
        def mutate(steps: list[dict]) -> None:
            index = NEEDLE_STEPS[needle]
            lines = [line for line in str(steps[index]["run"]).splitlines() if line.strip() != needle]
            steps[index]["run"] = "\n".join(lines)

        return mutate

    for needle in needles:
        step_index = NEEDLE_STEPS[needle]
        case(
            f"missing pinned step ({needle})",
            lambda steps, i=step_index: steps.pop(i),
            needle,
            "no step runs",
        )
        case(
            f"continue-on-error on pinned step ({needle})",
            lambda steps, i=step_index: steps[i].__setitem__("continue-on-error", True),
            needle,
            "continue-on-error",
        )
        case(
            f"if: false on pinned step ({needle})",
            lambda steps, i=step_index: steps[i].__setitem__("if", "false"),
            needle,
            "sets an `if:` condition",
        )
        case(
            f"if: dynamic on pinned step ({needle})",
            lambda steps, i=step_index: steps[i].__setitem__("if", "${{ github.event_name == 'workflow_dispatch' }}"),
            needle,
            "sets an `if:` condition",
        )
        case(
            f"|| true on pinned step ({needle})",
            lambda steps, i=step_index: steps[i].__setitem__("run", str(steps[i]["run"]) + " || true"),
            needle,
            "success-noise tail",
        )
        case(
            f"gate line demoted to selftest only ({needle})",
            drop_line(needle),
            needle,
            "no step runs",
        )

    # Tail variants beyond `|| true`: the same silences, named the same way.
    case(
        "|| : on the parity gate",
        lambda steps: steps[0].__setitem__("run", PARITY_NEEDLE + " || :"),
        PARITY_NEEDLE,
        "success-noise tail",
    )
    case(
        "; true on the parity gate",
        lambda steps: steps[0].__setitem__("run", PARITY_NEEDLE + "; true"),
        PARITY_NEEDLE,
        "success-noise tail",
    )
    case(
        "|| exit 0 on the prose-parity gate",
        lambda steps: steps[2].__setitem__("run", PROSE_PARITY_SELFTEST_NEEDLE + "\n" + PROSE_PARITY_NEEDLE + " || exit 0"),
        PROSE_PARITY_NEEDLE,
        "success-noise tail",
    )

    # The JOB the pinned step lives in is part of the pin: a job-level `if:`
    # can skip the gate exactly like a step-level one.
    def job_case(name: str, mutate_job, needle: str, want_fragment: str | None) -> None:
        doc = copy.deepcopy(base)
        mutate_job(doc["jobs"]["gate"])
        tmp, path = worktree_for(doc)
        try:
            check(name, parity_pin(path, needle), want_fragment)
        finally:
            tmp.cleanup()

    job_case(
        "job if: false over the parity gate",
        lambda job: job.__setitem__("if", "false"),
        PARITY_NEEDLE,
        "sets an `if:` condition",
    )
    job_case(
        "job if: dynamic over the parity gate",
        lambda job: job.__setitem__("if", "${{ github.event_name == 'workflow_dispatch' }}"),
        PARITY_NEEDLE,
        "sets an `if:` condition",
    )
    # errexit switched off inside the run lets a later line mask a failed
    # gate even though the gate line itself still matches its needle.
    case(
        "set +e in the pinned step run",
        lambda steps: steps[2].__setitem__(
            "run", PROSE_PARITY_SELFTEST_NEEDLE + "\nset +e\n" + PROSE_PARITY_NEEDLE + "\ntrue"
        ),
        PROSE_PARITY_NEEDLE,
        "disables errexit",
    )
    case(
        "set +o errexit in the pinned step run",
        lambda steps: steps[0].__setitem__("run", PARITY_NEEDLE + "\nset +o errexit\ntrue"),
        PARITY_NEEDLE,
        "disables errexit",
    )
    case(
        "set +eu cluster in the pinned step run",
        lambda steps: steps[0].__setitem__("run", PARITY_NEEDLE + "\nset +eu\ntrue"),
        PARITY_NEEDLE,
        "disables errexit",
    )
    case(
        "set +o pipefail +e in the pinned step run",
        lambda steps: steps[0].__setitem__("run", PARITY_NEEDLE + "\nset +o pipefail +e\ntrue"),
        PARITY_NEEDLE,
        "disables errexit",
    )

    # The needs-chain bypass: a `needs:` predecessor with an `if:` skips the
    # whole chain, so ANY job-level `if:` in the workflow is refused.
    def workflow_case(name: str, mutate_doc, want_fragment: str | None) -> None:
        doc = copy.deepcopy(base)
        mutate_doc(doc)
        tmp, path = worktree_for(doc)
        try:
            check(name, pinned_problems(path, needles), want_fragment)
        finally:
            tmp.cleanup()

    def add_skipping_dummy(doc: dict) -> None:
        doc["jobs"]["gate"]["needs"] = ["dummy"]
        doc["jobs"]["dummy"] = {
            "if": "false",
            "runs-on": "ubuntu-latest",
            "timeout-minutes": 5,
            "steps": [{"name": "noop", "run": "true"}],
        }

    workflow_case("a needs: dummy with if: false is refused", add_skipping_dummy, "sets an `if:` condition")
    workflow_case(
        "a deploy-stage job with if: is refused",
        lambda doc: doc["jobs"].__setitem__(
            "deploy",
            {
                "if": "${{ github.ref == 'refs/heads/master' }}",
                "runs-on": "ubuntu-latest",
                "timeout-minutes": 5,
                "steps": [{"name": "noop", "run": "true"}],
            },
        ),
        "sets an `if:` condition",
    )

    # The pin set asserts its own shape: a needle dropped from PINNED_STEPS
    # (or a case block dropped from below) desynchronizes these counts and
    # fails here, so the selftest cannot quietly shrink its own coverage.
    if len(needles) != PINNED_NEEDLE_COUNT:
        failures.append(
            f"the pinned needle set changed: {len(needles)} != {PINNED_NEEDLE_COUNT} — "
            "update PINNED_NEEDLE_COUNT and the case matrix together"
        )
    if cases != EXPECTED_SELFTEST_CASES:
        failures.append(
            f"the selftest case matrix changed: {cases} != {EXPECTED_SELFTEST_CASES} — "
            "update EXPECTED_SELFTEST_CASES and re-run the offline mutation pins together"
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
