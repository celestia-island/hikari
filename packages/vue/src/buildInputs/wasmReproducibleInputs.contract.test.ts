// AI-generated: developed with the DeepSeek Harness agent (model
// DeepSeek-V4.1-Flash) directed and reviewed by langyo — SySL-1.0 §2.3
// disclosure.
//
// The wasm bindings are built at release time and published inside the npm
// package, so "rebuild the tagged commit and compare" has to be possible.
// Two releases built on the same runner image with the same rustc still
// produced different mermaid/highlight wasm (0.55.557 vs 0.55.558, same
// inputs.sha256), because the toolchain and the binding generator were
// floating. These assertions keep them from floating again, and keep every
// lane that runs cargo inside the tree on the pinned toolchain.
//
// Why each lane installs the pin itself: a lane that installs a channel
// puts the wasm targets into the channel's directory, where the pinned
// toolchain cannot see them; a step that installs the pin without naming
// the targets leaves them to rustup's implicit sync; a nightly or matrix
// leg that calls a bare `cargo` runs the pin instead. rustup's implicit
// install is not relied on either way (removed in 1.28.0, restored in
// 1.28.1, opt-out through RUSTUP_AUTO_INSTALL).
//
// Mutation ids, each naming the case that pins it:
//   MUT:toolchain-floating  a channel name instead of a version —
//                           `pins the Rust toolchain to an exact version`
//   MUT:jco-floating, MUT:jco-comment, MUT:jco-probe, MUT:jco-unversioned —
//                           a floating, comment-only, probed or unversioned
//                           jco install — `installs an exact jco, …`
//   MUT:toolchain-skew      the file's channel or the release lane's input
//                           moved alone — `keeps the workflow's toolchain and
//                           the file's channel in step`
//   MUT:channel-lane, MUT:read-step, MUT:read-step-broken, MUT:step-enum,
//   MUT:step-comment        a lane on the stable channel, a job consuming the
//                           pin without a working read step, a step the
//                           enumerator misreads, or a comment relabelling a
//                           pinned step — `keeps every lane that runs the pin
//                           on the pinned toolchain`
//   MUT:step-boundary       a script step's comment relabelling the pinned
//                           step before it — `installs the file's targets on
//                           every step that installs the pin`
//   MUT:lane-without-toolchain, MUT:nested-comment — a cargo job with no
//                           toolchain step, or exempted as a nested checkout
//                           by a comment — `gives every job that calls cargo a
//                           toolchain step`
//   MUT:nightly-leg-bare, MUT:nightly-ref-leg-bare, MUT:matrix-leg-bare,
//   MUT:cargo-mid-line, MUT:cargo-wrong-toolchain, MUT:block-chomp — a bare
//                           cargo, or one naming a toolchain the job did not
//                           install, in a job on another toolchain —
//                           `names the non-pinned toolchain on every cargo …`
//   MUT:cache-key           a cargo cache keyed without the toolchain file —
//                           `keys every cargo cache on the toolchain file`
//   MUT:targets-implicit    a pinned step without the file's targets —
//                           `installs the file's targets on every step …`
//   MUT:target-missing      a --target the file does not declare —
//                           `declares the wasm target the lanes compile for`

import { readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
/** packages/vue */
const VUE_DIR = resolve(HERE, "../..");
/** repository root */
const ROOT = resolve(VUE_DIR, "../..");
const TOOLCHAIN_PATH = resolve(ROOT, "rust-toolchain.toml");
const WORKFLOWS_DIR = resolve(ROOT, ".github/workflows");
const RELEASE_WORKFLOW = "npm-release.yml";
/** How a lane refers to the pin the read step exported. */
const PIN_REF = "${{ steps.toolchain.outputs.channel }}";

const toolchainFile = () => readFileSync(TOOLCHAIN_PATH, "utf8");
const workflow = (name: string): string => readFileSync(resolve(WORKFLOWS_DIR, name), "utf8");

/** An exact release, not a channel: `1.100.1`, never `stable`/`beta` (MUT:toolchain-floating). */
const EXACT_SEMVER = /^\d+\.\d+\.\d+$/;

function channelOf(toml: string): string {
  const match = toml.match(/^channel\s*=\s*"([^"]+)"/m);
  if (!match) throw new Error("rust-toolchain.toml carries no channel line");
  return match[1];
}

function fileTargets(toml: string): string[] {
  const match = toml.match(/^targets\s*=\s*\[([^\]]*)\]/m);
  if (!match) throw new Error("rust-toolchain.toml declares no targets");
  return [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

/** The `with:` block that follows the release lane's toolchain step. */
function releaseToolchainInput(yml: string): string {
  const step = yml.match(/uses:\s*dtolnay\/rust-toolchain@(\S+)[^\n]*\n((?:[ \t]+[^\n]*\n|\n)*)/);
  if (!step) throw new Error("npm-release.yml has no rust-toolchain step");
  const input = step[2].match(/toolchain:\s*"?([^"\s]+)"?/);
  if (!input) throw new Error("the release lane's toolchain step names no toolchain");
  return input[1];
}

/**
 * Workflows whose toolchain step takes the pin from the file: none of them
 * may install a channel directly, and each must hand the pin to the action.
 */
function workflowNames(): string[] {
  return readdirSync(WORKFLOWS_DIR).filter((name) => name.endsWith(".yml"));
}

/**
 * Every toolchain step in the given text, as [action ref, step body].
 * A step runs from its `- name:` / `- uses:` line to the next one, so a
 * with-block cannot swallow the step that follows it, and a top-level
 * comment after a run line cannot swallow a whole job (MUT:step-enum).
 */
function toolchainSteps(yml: string): Array<{ ref: string; with: string }> {
  const steps: Array<{ ref: string; with: string }> = [];
  // split on step boundaries; keep the delimiter attached to the following chunk
  // `- run:` starts a step too, so a script's comment cannot reach back
  // into the toolchain step before it (MUT:step-boundary)
  const chunks = yml.split(/(?=^[ \t]*- (?:name|uses|run):)/m);
  for (const chunk of chunks) {
    const m = chunk.match(/uses:\s*dtolnay\/rust-toolchain@([^\s]+)/);
    if (!m) continue;
    steps.push({ ref: m[1], with: chunk.slice(m.index ?? 0) });
  }
  return steps;
}

/**
 * Every cargo invocation in the shell text of a job, as the token after
 * `cargo`: the toolchain override (`+nightly`, `+…`) or the subcommand.
 * Only `run:` lines and the bodies of `run: |` blocks are read (a step's
 * name may mention cargo); a call starts at a line start, after a shell
 * separator (`&&`, `;`, `|`) or after leading VAR=value assignments;
 * comment lines do not count.
 */
function shellLines(text: string): string[] {
  const shell: string[] = [];
  let inBlock = false;
  let indent = "";
  for (const raw of text.split("\n")) {
    const run = raw.match(/^(\s*)(?:- )?run: (.*)$/);
    if (run) {
      // |, |- , |+ and their folded forms all open a script block (MUT:block-chomp)
      inBlock = /^[|>][-+]?$/.test(run[2].trim());
      indent = run[1] + "  ";
      if (!inBlock) shell.push(run[2]);
      continue;
    }
    if (inBlock) {
      // a block line is indented past its run: key; the first line that is
      // not closes the block
      if (raw.trim() === "" || raw.startsWith(indent) || /^\s*$/.test(raw)) shell.push(raw); else inBlock = false;
    }
  }
  return shell;
}

function cargoCalls(text: string): string[] {
  const calls: string[] = [];
  for (const line of shellLines(text)) {
    const code = line.replace(/\s#.*$/, "");
    // the token after cargo is a toolchain override, a subcommand, or an
    // expression such as ${{ matrix.toolchain }} — read up to the next space
    for (const m of code.matchAll(/(?:^|[\s;&|(])cargo\s+(\S+)(?=\s|$)/g)) {
      if (m[1] === "install" || m[1] === "audit" || m[1] === "deny" || m[1] === "metadata") continue;
      calls.push(m[1]);
    }
  }
  return calls;
}

/**
 * True when the job's shell (comments aside) first changes into a nested
 * checkout that pins its own toolchain, so its cargo calls are not this
 * tree's; a comment cannot earn the exemption (MUT:nested-comment).
 */
function runsInNestedCheckout(text: string): boolean {
  const shell = shellLines(text).map((l) => l.replace(/\s#.*$/, "")).join("\n");
  return /\bcd\s+[\w./-]+\s*\n\s*&&\s*cargo|\bcd\s+[\w./-]+\s*&&\s*cargo/.test(shell);
}

/** A step that means a channel other than the pin: nightly, or a matrix leg. */
function namesOtherToolchain(step: { ref: string; with: string }): boolean {
  const code = step.with.split("\n").map((l) => l.replace(/\s#.*$/, "")).join("\n");
  return step.ref === "nightly" || /^\s*toolchain:\s*(nightly|\$\{\{ matrix\.toolchain \}\})\s*$/m.test(code);
}
describe("wasm build inputs are pinned", () => {
  it("pins the Rust toolchain to an exact version", () => {
    const channel = channelOf(toolchainFile());
    expect(channel, "a channel name is not a version").toMatch(EXACT_SEMVER);
  });

  it("installs an exact jco, without the skip-if-present shortcut", () => {
    // MUT:jco-floating, MUT:jco-comment — checked in every workflow that
    // installs jco: ci-hosted builds the same bindings for the test lane.
    let installs = 0;
    for (const name of workflowNames()) {
      const yml = workflow(name);
      // MUT:jco-unversioned — an install that names jco without any version is
      // a floating install too, so the search is for the package, not for a tag
      if (!/@bytecodealliance\/jco\b/.test(yml)) continue;
      installs += 1;
      const line = yml.match(/^(.*npm install --global @bytecodealliance\/jco@(\d+\.\d+\.\d+))\s*$/m);
      if (!line) throw new Error(name + " installs jco without an exact version on its own line");
      expect(line[2], name + ": jco must be an exact release").toMatch(EXACT_SEMVER);
      // any "is it already there?" probe (MUT:jco-probe) would let a runner's
      // preinstalled copy win
      expect(yml, name + " probes for jco").not.toMatch(/\b(command -v|type -p|hash|which)\s+jco\b/);
      expect(yml.match(/npm install --global @bytecodealliance\/jco@/g)?.length, name + " must have one jco install").toBe(1);
    }
    expect(installs, "no workflow installs jco").toBeGreaterThan(0);
  });

  it("keeps the workflow's toolchain and the file's channel in step", () => {
    expect(releaseToolchainInput(workflow(RELEASE_WORKFLOW))).toBe(channelOf(toolchainFile()));
  });

  it("keeps every lane that runs the pin on the pinned toolchain", () => {
    let pinned = 0;
    for (const name of workflowNames()) {
      const yml = workflow(name);
      // MUT:channel-lane — a step that installs the stable channel fights the file
      expect(yml, name + " installs the stable channel").not.toMatch(/dtolnay\/rust-toolchain@stable\b/);
      expect(yml, name + " passes toolchain: stable").not.toMatch(/^\s*toolchain:\s*stable\s*$/m);
      // every dtolnay step in the file must be seen by the enumerator (MUT:step-enum)
      const seen = toolchainSteps(yml);
      expect(seen.length, name + ": toolchain steps not all enumerated").toBe((yml.match(/dtolnay\/rust-toolchain@/g) ?? []).length);
      for (const step of seen) {
        if (namesOtherToolchain(step)) continue;
        pinned += 1;
        // the release lane writes the pin literally (the in-step case holds it
        // to the file); every other lane reads it at run time
        const literal = step.with.match(/toolchain:\s*"?(\d+\.\d+\.\d+)"?/);
        if (name === RELEASE_WORKFLOW && literal) {
          expect(literal[1], name + " literal pin must equal the file").toBe(channelOf(toolchainFile()));
        } else {
          expect(step.with, name + " must hand the pin to the action").toMatch(/toolchain:\s*\$\{\{ steps\.toolchain\.outputs\.channel \}\}/);
        }
        expect(step.ref, name + " must take an explicit toolchain input").toBe("master");
      }
      // a job that consumes the pin must be the one that reads it, and the
      // read must really produce the file's channel: run the step's sed
      // against the file (MUT:read-step, MUT:read-step-broken)
      for (const job of yml.split(/^  [a-zA-Z0-9_-]+:\s*$/m).slice(1)) {
        if (!job.includes(PIN_REF)) continue;
        // the whole $(…) of the read step, e.g. sed -nE '…' rust-toolchain.toml
        const cmd = job.match(/id: toolchain\s*\n\s*shell: bash\s*\n\s*run: echo "channel=\$\((.+rust-toolchain\.toml)\)"/);
        if (!cmd) throw new Error(name + " consumes the pin without a read step");
        const read = execFileSync("bash", ["-c", cmd[1]], { cwd: ROOT, encoding: "utf8" }).trim();
        expect(read, name + " read step must produce the file's channel").toBe(channelOf(toolchainFile()));
      }
    }
    expect(pinned, "no lane installs the pinned toolchain").toBeGreaterThan(0);
  });

  it("gives every job that calls cargo a toolchain step", () => {
    // MUT:lane-without-toolchain — a new lane that runs cargo and installs
    // nothing would run whatever the tree's file says, unchecked.
    let jobs = 0;
    for (const name of workflowNames()) {
      for (const job of workflow(name).split(/^  [a-zA-Z0-9_-]+:\s*$/m).slice(1)) {
        if (!cargoCalls(job).length) continue;
        if (runsInNestedCheckout(job)) continue; // pins its own toolchain
        jobs += 1;
        expect(toolchainSteps(job).length, name + ": a job calls cargo without a toolchain step").toBeGreaterThan(0);
      }
    }
    expect(jobs, "no cargo job found").toBeGreaterThan(0);
  });

  it("names the non-pinned toolchain on every cargo call of a nightly or matrix leg", () => {
    // MUT:nightly-leg-bare — a job that installs nightly or a matrix toolchain
    // must say so on every cargo call; a bare cargo would run the pinned
    // toolchain instead. Decided per job, by action ref or by input, the same
    // rule namesOtherToolchain applies to the pinned-lane check. The other
    // ids of this case: MUT:nightly-ref-leg-bare, MUT:matrix-leg-bare,
    // MUT:cargo-mid-line, MUT:cargo-wrong-toolchain, MUT:block-chomp.
    let legs = 0;
    for (const name of workflowNames()) {
      for (const job of workflow(name).split(/^  [a-zA-Z0-9_-]+:\s*$/m).slice(1)) {
        if (!toolchainSteps(job).some((step) => namesOtherToolchain(step))) continue;
        legs += 1;
        // the override must name the toolchain the job installed: +nightly
        // for a nightly step, +${{ matrix.toolchain }} for a matrix leg
        // (MUT:cargo-wrong-toolchain)
        const expected = toolchainSteps(job)
          .filter((step) => namesOtherToolchain(step))
          .map((step) => step.ref === "nightly" ? "nightly" : (step.with.match(/toolchain:\s*(\S+)/)?.[1] ?? "").replace(/^"|"$/g, ""));
        for (const call of cargoCalls(job)) {
          expect(call, name + ": bare cargo in a job that does not install the pin").toMatch(/^\+/);
          expect(expected, name + ": cargo names a toolchain the job does not install").toContain(call.slice(1));
        }
      }
    }
    expect(legs, "no nightly or matrix job found").toBeGreaterThan(0);
  });


  it("keys every cargo cache on the toolchain file", () => {
    // MUT:cache-key — a cache that ignores the pin would hand a lane the
    // previous toolchain's build output after a bump. Every actions/cache
    // step whose path holds cargo output (a cargo home or target/) counts,
    // whether its key uses hashFiles or not.
    let caches = 0;
    for (const name of workflowNames()) {
      for (const chunk of workflow(name).split(/(?=^[ \t]*- (?:name|uses|run):)/m)) {
        if (!/uses:\s*actions\/cache@/.test(chunk)) continue;
        if (!/(cargo|target\/)/.test(chunk)) continue;
        caches += 1;
        expect(chunk, name + " cargo cache key").toMatch(/key:[^\n]*rust-toolchain\.toml/);
      }
    }
    expect(caches, "no cargo cache found").toBeGreaterThan(0);
  });

  it("installs the file's targets on every step that installs the pin", () => {
    // MUT:targets-implicit — the file's targets reach a lane through rustup's
    // implicit sync, which a step that installs the pin explicitly does not
    // run: the first cargo call of that lane would then download them, or
    // compile for a target it does not have. Each pinned step names them.
    const declared = fileTargets(toolchainFile());
    expect(declared.length).toBeGreaterThan(0);
    let pinned = 0;
    for (const name of workflowNames()) {
      for (const step of toolchainSteps(workflow(name))) {
        if (namesOtherToolchain(step)) continue;
        pinned += 1;
        const installed = new Set(
          (step.with.match(/^\s*targets:\s*(.+)$/m)?.[1] ?? "").split(/[,\s]+/).filter(Boolean),
        );
        for (const target of declared) {
          expect(installed.has(target), name + " installs the pin without " + target).toBe(true);
        }
      }
    }
    expect(pinned, "no step installs the pin").toBeGreaterThan(0);
  });

  it("declares the wasm target the lanes compile for", () => {
    const targets = fileTargets(toolchainFile());
    expect(targets).toContain("wasm32-wasip2");
    // every --target the workflows pass to cargo must be installable from the
    // file (MUT:target-missing)
    for (const name of workflowNames()) {
      for (const m of workflow(name).matchAll(/--target[=\s]+([a-z0-9_-]+)/g)) {
        expect(targets, name + " builds for " + m[1]).toContain(m[1]);
      }
    }
  });
});
