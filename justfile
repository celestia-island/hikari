# Hikari Build System
#
# Usage:
#   just <recipe>        - Run specified recipe
#   just --list          - List all available recipes
#   just --summary       - Briefly list all recipe names
#
# Main tasks:
#   just wasm            - Generate the wasm bindings the Vue package consumes
#   just build           - Build everything (Release)
#   just build-dev       - Build everything (Debug)
#   just dev             - Development mode (build and start website)
#   just dev-by-agent    - Start dev server and exit when ready (for AI agent)
#   just fmt             - Format code
#   just clippy          - Run Clippy checks
#   just clean           - Clean build artifacts

set shell := ["bash", "-c"]
# Windows: PowerShell (the 5.1 floor ships with every Windows; pwsh 7 is
# NOT assumed). Linewise recipes must stay PS-5.1-safe: no `&&` chains,
# `cd X; cmd` instead of `cd X && cmd`. Bash-only recipes use
# [script('bash')] and need Git Bash (or WSL) when actually run.
set windows-shell := ["powershell.exe", "-NoLogo", "-NoProfile", "-Command", "[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; $PSDefaultParameterValues['*:Encoding']='utf8';"]
set unstable
set lists

# Repo definitions override the shared template's (imported above). Only the
# recipes directive lives here: common.just has carried the variables
# directive itself since devtools #304, and restating it would collide once
# `just fetch` stages .just/ (just >= 1.53 rejects the duplicate directive).
set allow-duplicate-recipes

# Shared celestia-devtools recipes — NOT in git. `import?` silently skips when
# absent, so this justfile parses pre-fetch. Bootstrap once: celestia-devtools
# init (or `just fetch` if already staged). Refresh after upgrades.
import? "./.just/celestia-devtools.just"

# Python command (platform adaptive)
py := if os_family() == "windows" { "python" } else { "python3" }

# External packager from sibling repository (tairitsu)
tairitsu_packager_manifest := "../tairitsu/packages/packager/Cargo.toml"
# Lagrange SSG binary — resolved via celestia-devtools locate (checks env
# vars, cargo [patch] config, sibling dir, git clone). Falls back to the
# standard sibling layout ../lagrange if devtools isn't installed.
lagrange_root := `celestia-devtools locate --crate lagrange 2>/dev/null || python -m celestia_devtools locate --crate lagrange 2>/dev/null || echo "../lagrange"`
lagrange_bin := lagrange_root + if os_family() == "windows" { "/target/release/lagrange.exe" } else { "/target/release/lagrange" }

# ------
# Core tasks
# ------

default:
    @just --list

# ------
# Infrastructure setup
# ------

# Check that tairitsu-packager is available from sibling repository
check-tairitsu-packager:
    @{{py}} -c "import pathlib,sys; p=pathlib.Path('{{tairitsu_packager_manifest}}'); sys.exit(0) if p.exists() else (print(f'[ERROR] Missing tairitsu-packager: {p}'), sys.exit(1))"

# Fetch lucide SVGs + repack the archive (optional - a fresh clone builds
# from the committed archive and needs neither)
fetch-icons:
    @{{py}} scripts/icons/fetch_lucide_icons.py
    @{{py}} scripts/icons/pack_lucide_data.py

# ------
# Build tasks
# ------

# Complete build (Debug mode)
build-dev: fetch-icons
    @echo "  →  Building workspace (Debug)..."
    @cargo build --workspace

# Complete build (Release mode)
build: fetch-icons
    @echo "  →  Building workspace (Release)..."
    @cargo build --workspace --release

# Build website with tairitsu-packager (production output to public/)
build-website: _check-lagrange
    @echo "  ╭──────────────────────────────────────────────────╮"
    @echo "  │  Building docs with lagrange SSG                 │"
    @echo "  ╰──────────────────────────────────────────────────╯"
    {{lagrange_bin}} build --src docs --out dist

# ------
# Development
# ------

# Verify the lagrange binary exists, with a helpful error if not.
_check-lagrange:
    @{{py}} -c "import sys, pathlib; p = pathlib.Path(r'{{lagrange_bin}}'); sys.exit(0) if p.exists() else (print('[ERROR] lagrange not built: %s' % p), print('  Run: cd {{lagrange_root}} && cargo build --release'), sys.exit(1))"

# Development mode: build docs with lagrange + serve with file-watch auto-restart
# via malkuth. Watches docs/ for changes.
[script('python')]
dev:
    import os, shutil, subprocess, sys
    from datetime import datetime

    def log(msg):
        print(f"{datetime.now():%Y-%m-%d %H:%M:%S}  INFO hikari-dev: {msg}")

    def err(msg):
        print(f"{datetime.now():%Y-%m-%d %H:%M:%S} ERROR hikari-dev: {msg}", file=sys.stderr)

    lagrange_bin = r"{{lagrange_bin}}"
    lagrange_root = r"{{lagrange_root}}"
    if not os.path.isfile(lagrange_bin):
        err(f"lagrange not built: {lagrange_bin}")
        err(f"run: cd {lagrange_root} && cargo build --release")
        sys.exit(1)
    malkuth = os.environ.get("MALKUTH_BIN") or shutil.which("malkuth") or "../malkuth/target/release/malkuth"
    if shutil.which(malkuth) is None and not os.path.isfile(malkuth):
        malkuth = "../malkuth/target/release/malkuth.exe"
    if shutil.which(malkuth) is None and not os.path.isfile(malkuth):
        err("malkuth not found. Build it: cd ../malkuth && cargo build --release --features cli")
        sys.exit(1)
    log(f"supervising: {lagrange_bin} dev --src docs --out dist --port 3000")
    log("watching: docs")
    os.execvp(malkuth, [malkuth, "--watch", "docs", "--drain-secs", "2", "--",
                        lagrange_bin, "dev", "--src", "docs", "--out", "dist", "--port", "3000"])

# Start dev server (no watch, for AI agent)
dev-by-agent: _check-lagrange
    {{lagrange_bin}} build --src docs --out dist
    {{lagrange_bin}} dev --src docs --out dist --port 3000 --interval 999

# Alias for dev
serve: dev

# Development mode with file watching
watch:
    @just dev

watch-dev:
    @just dev

run: dev

# ------
# Code quality
# ------

# Format code with rustfmt
fmt:
    just fmt-toml
    @echo "  →  Formatting code..."
    @cargo fmt --all

# Run Clippy checks
clippy:
    @echo "  →  Running Clippy..."
    @cargo clippy --all-targets --all-features -- -D warnings

# Counted type-escape ratchet (L907 follow-up): the CI lane enforces the
# zero-escape rules; this LOCAL lane pins the counted assertions
# (as-assert / nonnull-assert) to .type-escapes-baseline.json — the count
# may only go DOWN. CI wiring waits until the fleet devtools pin carries
# `type-escapes --baseline` (master v0.14.2-67+ has it; the current
# 46e9551 pin predates the flag).
type-escape-ratchet:
    @echo "  →  Type-escape ratchet (counted tier)..."
    @celestia-devtools type-escapes --baseline .type-escapes-baseline.json

# Lower the ratchet deliberately: fix debt, then regenerate the ledger.
type-escape-ratchet-update:
    @echo "  →  Regenerating .type-escapes-baseline.json..."
    @celestia-devtools type-escapes --update-baseline .type-escapes-baseline.json

# ------
# wasm bindings
# ------

# Generate packages/vue/src/wasm/** — jco output, gitignored, run once per clone.
wasm:
    @echo "  →  Building wasm bindings..."
    @{{py}} packages/wasm/build.py

# Fail when the npm tarball would ship without those bindings (part of publish).
check-wasm-pack:
    @{{py}} packages/wasm/check_npm_pack.py

# ------
# Cleaning
# ------

# Clean build artifacts
[linux]
clean:
    @echo "  →  Cleaning..."
    @cargo clean 2>/dev/null || true
    @rm -rf packages/builder/src/generated public 2>/dev/null || true
    @echo "  ✓  Clean completed"

[windows]
clean:
    @pwsh.exe -NoLogo -Command "echo '  →  Cleaning...'; cargo clean; if (Test-Path packages/builder/src/generated) { Remove-Item -Recurse -Force packages/builder/src/generated }; if (Test-Path public) { Remove-Item -Recurse -Force public }; echo '  ✓  Clean completed'"

# ------
# E2E Testing (Python framework — needs a running tairitsu-debug server)
# ------

# Check the tairitsu-debug server the capture commands talk to
e2e-health:
    @{{py}} scripts/e2e/cli.py health

# Capture screenshots for every known route
e2e-batch url="http://localhost:3000":
    @echo "  →  Capturing every route..."
    @{{py}} scripts/e2e/cli.py batch --url "{{url}}" --output target/e2e_screenshots
    @echo "  ✓  Screenshots saved to: target/e2e_screenshots/"

# Capture a single route
e2e-test route="/":
    @{{py}} scripts/e2e/cli.py capture --route "{{route}}" --output "target/e2e_screenshots/route.png"

# Inspect one route (layout, console errors) and print the JSON report
e2e-inspect route="/":
    @{{py}} scripts/e2e/cli.py inspect --route "{{route}}" --json

# Replay a recorded command sequence from a JSON file
e2e-interactive input:
    @{{py}} scripts/e2e/cli.py interactive --input "{{input}}" --output-dir target/e2e_screenshots

# ------
# Unit Testing
# ------

# Run all tests
test:
    @echo "  →  Running tests..."
    @cargo test --workspace

# Run tests with output
test-verbose:
    @cargo test --workspace -- --nocapture

# ------
# Surface icon parity
# ------

# Keep packages/surface/fixtures/icon-bodies.vue.json equal to what Vue draws.
#
# The fixture is the Vue half of the drawing comparison in
# packages/surface/src/render_tests.rs. It is a COPY of a dump taken from
# packages/vue, so it goes stale the moment HkIcon, iconRegistry or the lucide
# pin moves — and the Rust side then compares against an old account of the
# other renderer.
#
# The gate renders the icons TWO ways and requires them to agree before either
# is compared to the fixture: the dump test, and a probe the script writes and
# deletes. One route alone is not a trust root — a dump test that reads the
# fixture back instead of drawing it agrees with itself perfectly. What the two
# routes still cannot catch is a coordinated edit of both (see the script's
# docstring); that is a diff-visible edit to the gate, which is review's job.
#
# The self-test runs first: the controls are code too, so they are exercised
# rather than trusted.
#
# Needs packages/vue's dependencies; it shells out to ./node_modules/.bin/vitest.
icon-bodies-check:
    @echo "  →  Checking the Vue icon-body gate's own controls..."
    @{{py}} scripts/sync-icon-bodies.py --selftest
    @echo "  →  Checking the Vue icon-body fixture..."
    @{{py}} scripts/sync-icon-bodies.py --check

# Regenerate it. Only run this once you know WHY it drifted: it replaces the
# ground truth with whatever Vue draws now, and the test above is what says
# whether the two sides still agree.
icon-bodies-write:
    @{{py}} scripts/sync-icon-bodies.py --write

# ------
# Utilities
# ------

# Update dependencies
update:
    @echo "  →  Updating dependencies..."
    @cargo update

# Generate SCSS bundle manually
generate-scss:
    @cargo build --manifest-path packages/builder/Cargo.toml

# ------
# Aggregate gate
# ------

# Everything this repository can check without a browser, a network fetch or a
# wasm build:
#
#   fmt-check          cargo fmt --all -- --check        (fmt.yml)
#   clippy             cargo clippy --all-targets --all-features -D warnings
#                                                        (clippy.yml)
#   test-all-features  cargo test --workspace --all-features   (test.yml)
#   icon-bodies-check  the Vue drawing fixture still matches what Vue draws
#   surface-parity     the two renderers agree on the shipped fixture
#   island-contract    the markdown island's two routes agree on the corpus
#                      (needs ISLAND_ADAPTER — a tairitsu checkout; the recipe
#                      SKIPS with a notice rather than reding when it is unset,
#                      because the adapter is a tairitsu file, not hikari's)
#   published-surface  a packed @celestia-island/hikari tarball can RESOLVE the
#                      markdown island (no alias, no sibling package, no
#                      undeclared bare specifier)
#
# NOT included, because they need something this recipe will not fetch for you:
# the wasm bindings (`packages/wasm/build.py`) that packages/vue's own test suite and
# vue-tsc type check import — that pair is the "web: vitest + vue-tsc" job in
# .github/workflows/ci-hosted.yml, which builds them first. Run those two
# directly when the Vue package is what you changed.
[no-exit-message]
ci: fmt-check clippy test-all-features icon-bodies-check surface-parity-check published-surface island-contract
    @echo "  ✓  Every aggregate gate passed."

# The avatar letter-fallback ink probe: renders the four avatar grammars with
# the real compiled sheets and measures the glyph ink centroid against
# calibration discs carried in the same screenshot. MANUAL lane — it needs
# google-chrome + pillow + websocket-client + the repo sass shim (node via
# packages/vue/node_modules) on the host, so it is NOT wired
# into `ci` (workspace CI rules keep heavy lanes dispatch-only). Run it
# before/after touching any avatar-centering CSS and record the table in the PR.
avatar-ink-probe:
    @echo "  →  Probing avatar ink centring (calibrated; negative = ink above centre)..."
    {{py}} scripts/avatar_ink_probe.py --selftest
    {{py}} scripts/avatar_ink_probe.py --probe

# The page-header titleExtra probe: renders the real compiled sheets with the
# markup the components emit and measures where a slot item (24px icon button,
# badge, plain chip) sits against the title's cap / x / ink bands, across font
# stacks, both title line-heights, the dense variant and every script the
# family ships (Latin + accents, Cyrillic, Greek, Hangul, Thai, Arabic, CJK).
# MANUAL lane for the same reason as avatar-ink-probe. Override BASE=<ref> to
# compare against something other than the merge base.
#
# Two arms, one file different: the REFERENCE arm is the sheet from the merge
# base, the shipped arm is measured against it cell by cell and fails if any
# cell clips more than the reference. The shipped sheet itself is held to zero
# clipping by the coordinator, so both checks should pass on a clean tree.
#
# The arms are told apart by the CONTENT HASH of their compiled CSS (the
# probe's sheetId), never by path: on a trunk that already contains the
# change the default BASE hands over the very sheet under test, and a sheet
# compared with itself cannot regress. Equal hashes exit 2 BEFORE anything is
# measured, and the message names the way out: BASE=<the commit before the
# merge>. Negative cases live in scripts/tests/page_header_title_extra_probe_test.py.
title-extra-probe:
    @echo "  →  Probing page-header titleExtra centring (negative = slot sits above the title band)..."
    {{py}} scripts/page_header_title_extra_probe.py --selftest
    @ref=$(mktemp -d); \
    trap '[ -n "$ref" ] && rm -rf "$ref"' EXIT; \
    base="${BASE:-origin/master}"; \
    git show "$base:packages/vue/src/components/HkPageHeader.scss" > "$ref/HkPageHeader.scss" || { \
        echo "  ✗ cannot read HkPageHeader.scss from $base" >&2; exit 1; }; \
    ref_id=$({{py}} scripts/page_header_title_extra_probe.py --sheet-id --sheet "$ref/HkPageHeader.scss") || exit $?; \
    ship_id=$({{py}} scripts/page_header_title_extra_probe.py --sheet-id) || exit $?; \
    if [ "$ref_id" = "$ship_id" ]; then \
        echo "  ✗ BASE=$base compiles to the same CSS as the shipped sheet ($ship_id): the clip comparison would be the sheet against itself." >&2; \
        echo "    Running on master, where the sheet is already merged? Pass an explicit BASE=<pre-merge commit>." >&2; \
        exit 2; fi; \
    {{py}} scripts/page_header_title_extra_probe.py --probe --sheet "$ref/HkPageHeader.scss" --allow-clip --json "$ref/before.json" || exit $?; \
    {{py}} scripts/page_header_title_extra_probe.py --probe --json "$ref/after.json" --reference-json "$ref/before.json"

# Formatting CHECK (the non-destructive twin of `just fmt`).
fmt-check:
    @echo "  →  Checking formatting..."
    @cargo fmt --all -- --check

# The workspace test suite at its widest feature set, which is the set the
# Tests lane runs.
test-all-features:
    @echo "  →  Running the workspace suite (all features)..."
    @cargo test --workspace --all-features

# The two renderers, compared on the shipped fixture.
surface-parity-check:
    @echo "  →  Checking surface parity..."
    {{py}} scripts/surface_parity.py --selftest
    {{py}} scripts/surface_parity.py --check

# The published surface: the tarball npm would receive must be able to resolve
# the markdown island. Aliases are development configuration and a consumer gets
# only the tarball, so this checks the PACKED FILE SET — it is the gate that
# would have caught a bare specifier no consumer can install.
# The SUCCESS LINES are asserted, not just the exit codes. A gate whose
# `--selftest` dispatch is broken exits 0 having run nothing — exit status alone
# cannot tell that apart from a pass, and no control inside the script can see it
# (the controls are what did not run). The caller is the only observer that can.
# TWO ASSERTIONS, both load-bearing:
#   1. the gate's SUCCESS LINE, anchored at line start. A failing self-test quotes
#      its child's healthy output in the failure detail, so an unanchored grep
#      matched inside a FAILED run;
#   2. the gate's EXIT STATUS. \`… | tee \` makes the pipeline status tee's, so a
#      gate that printed OK and then exited 1 still looked green — a regression
#      against the previous two-line recipe, where just aborted per line.
published-surface:
    @echo "  →  Checking the published surface resolves the markdown island..."
    @set -o pipefail; out=$$(mktemp); \
        {{py}} scripts/check_published_markdown_island.py --selftest 2>&1 | tee "$$out"; rc=$${PIPESTATUS[0]}; \
        if [ $$rc -ne 0 ]; then echo "  ✗ self-test exited $$rc"; rm -f "$$out"; exit 1; fi; \
        grep -qE '^published-surface selftest: OK \(' "$$out" || { \
            echo '  ✗ the self-test did not report success (did it run at all?)'; \
            rm -f "$$out"; exit 1; }; \
        {{py}} scripts/check_published_markdown_island.py --check 2>&1 | tee "$$out"; rc=$${PIPESTATUS[0]}; \
        if [ $$rc -ne 0 ]; then echo "  ✗ check exited $$rc"; rm -f "$$out"; exit 1; fi; \
        grep -qE '^published-surface: OK \(' "$$out" || { \
            echo '  ✗ the check did not report success (did it run at all?)'; \
            rm -f "$$out"; exit 1; }; \
        rm -f "$$out"


island-contract:
    @echo "  →  Checking the markdown island contract..."
    @if [ -z "$$ISLAND_ADAPTER" ]; then \
        echo "  ⚠  SKIP: ISLAND_ADAPTER is unset (needs a tairitsu checkout:"; \
        echo "     <tairitsu>/packages/browser-glue/src/runtime/islandMarkdown.ts)"; \
    else \
        set -o pipefail; out=$$(mktemp); \
        {{py}} scripts/island_contract.py --selftest 2>&1 | tee "$$out"; rc=$${PIPESTATUS[0]}; \
        if [ $$rc -ne 0 ]; then echo "  ✗ self-test exited $$rc"; rm -f "$$out"; exit 1; fi; \
        grep -qE '^island-contract selftest: OK \(' "$$out" || { \
            echo '  ✗ the self-test did not report success (did it run at all?)'; \
            rm -f "$$out"; exit 1; }; \
        {{py}} scripts/island_contract.py --check 2>&1 | tee "$$out"; rc=$${PIPESTATUS[0]}; \
        if [ $$rc -ne 0 ]; then echo "  ✗ check exited $$rc"; rm -f "$$out"; exit 1; fi; \
        grep -qE '^island-contract: OK \(' "$$out" || { \
            echo '  ✗ the check did not report success (did it run at all?)'; \
            rm -f "$$out"; exit 1; }; \
        rm -f "$$out"; \
    fi
