// AI-generated: developed with the DeepSeek Harness agent (model
// DeepSeek-V4.1-Flash) directed and reviewed by langyo — SySL-1.0 `2.3
// disclosure.
//
// The wasm bindings are built at release time and published inside the npm
// package, so "rebuild the tagged commit and compare" has to be possible.
// Two releases built on the same runner image with the same rustc still
// produced different mermaid/highlight wasm (0.55.557 vs 0.55.558, same
// inputs.sha256), because the toolchain and the binding generator were
// floating. These assertions keep them from floating again, and keep every
// lane that runs cargo inside the tree on the toolchain it means to run.
//
// Why each lane installs the pin itself: a lane that installs a channel
// puts the wasm targets into the channel's directory, where the pinned
// toolchain cannot see them; a step that installs the pin without naming
// the targets leaves them to rustup's implicit sync (rustup 1.28.2,
// src/config.rs, ensure_installed: "installing it and the given components
// and targets if they aren't already installed"); a nightly or matrix leg
// that calls a bare `cargo` runs the pin instead. rustup's implicit install
// of the toolchain itself is not relied on either way (removed in 1.28.0,
// restored in 1.28.1, opt-out through RUSTUP_AUTO_INSTALL).
//
// No YAML parser is reachable from this package, so the workflows are read
// as text: comments are stripped, steps and jobs are split on their key
// lines, and a `run:` value is taken however YAML spells it. What these
// readers still cannot see is listed in the pull request body.
//
// Mutation ids, each naming the case it reds:
//   MUT:toolchain-floating     `pins the Rust toolchain to an exact version`
//   MUT:jco-floating, MUT:jco-comment, MUT:jco-probe, MUT:jco-unversioned —
//                              `installs an exact jco, without the
//                              skip-if-present shortcut`
//   MUT:toolchain-skew         `keeps the workflow's toolchain and the file's
//                              channel in step`
//   MUT:channel-lane, MUT:read-step, MUT:read-step-broken, MUT:step-enum,
//   MUT:step-comment, MUT:step-relabel, MUT:workflow-yaml, MUT:step-conditional,
//   MUT:apostrophe, MUT:read-id-quoted,
//   MUT:cargo-override-pinned, MUT:read-step-shadowed —
//                              `keeps every lane that runs the pin on the
//                              pinned toolchain`
//   MUT:lane-without-toolchain, MUT:nested-comment, MUT:nested-sibling,
//   MUT:nested-in-tree, MUT:job-indent, MUT:toolchain-step-deleted —
//                              `gives every job that runs cargo a toolchain
//                              step`
//   MUT:nightly-leg-bare, MUT:nightly-ref-leg-bare, MUT:matrix-leg-bare,
//   MUT:install-leg-bare, MUT:cargo-mid-line, MUT:cargo-wrong-toolchain,
//   MUT:block-chomp, MUT:cargo-quoted, MUT:cargo-shell-string,
//   MUT:cargo-continued, MUT:cargo-path, MUT:cargo-dash-spaces,
//   MUT:comment-in-quotes, MUT:cargo-continued-line, MUT:step-key —
//                              `names the non-pinned toolchain on every cargo
//                              call of a nightly or matrix leg`
//   MUT:cache-key, MUT:cache-comment, MUT:cache-restore —
//                              `keys every cargo cache on the toolchain file`
//   MUT:targets-implicit, MUT:step-boundary —
//                              `installs the file's targets on every step
//                              that installs the pin`
//   MUT:target-missing         `declares the wasm target the lanes compile for`
//   MUT:lane-step-deleted, MUT:lane-jco-deleted, MUT:builder-lane-unregistered,
//   MUT:builder-hook, MUT:builder-hook-dir, MUT:lane-job-split, MUT:lane-build-dropped,
//   MUT:step-conditional —
//                              `keeps the lanes that build the wasm bindings
//                              pinned`
//   MUT:env-override, MUT:rustup-override —
//                              `leaves the toolchain choice to the tree's
//                              file`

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
/** How a lane refers to the pin its read step exported. */
const PIN_REF = "$"+"{{ steps.toolchain.outputs.channel }}";
/** The matrix expression the clippy and test legs use for their toolchain. */
const MATRIX_TOOLCHAIN = "$"+"{{ matrix.toolchain }}";
/**
 * The lanes that run packages/wasm/build.py, directly or through the vue
 * package's pretest and prelint hooks. They produce the bindings, so the
 * pin and the jco install are required in them by name.
 */
const BINDING_LANES = ["npm-release.yml", "ci-hosted.yml"];
/**
 * A job builds the bindings when it runs the builder script or its guard, or
 * a pnpm script of the vue package whose pre-hook runs the guard
 * (MUT:builder-hook).
 */
// the vue package's scripts by either directory flag and with or without run (MUT:builder-hook-dir)
const BINDING_RUN = /packages\/wasm\/build\.py|ensure_bindings\.py|(?:^|[ \t])pnpm(?:[ \t]+(?:-C|--dir)[ \t]+packages\/vue)?[ \t]+(?:run[ \t]+)?(?:install[ \t]+[^\n]*&&[ \t]*)?(?:test|lint|build)(?:[ \t]|$)/;
/** An exact release, not a channel (MUT:toolchain-floating). */
const EXACT_SEMVER = /^\d+\.\d+\.\d+$/;

const toolchainFile = (): string => readFileSync(TOOLCHAIN_PATH, "utf8");
const workflow = (name: string): string => readFileSync(resolve(WORKFLOWS_DIR, name), "utf8");

/** Every workflow file: GitHub reads both spellings (MUT:workflow-yaml). */
function workflowNames(): string[] {
  return readdirSync(WORKFLOWS_DIR)
    .filter((name) => /\.ya?ml$/.test(name))
    .sort();
}

/**
 * The line up to its comment: a `#` outside quotes, at line start or after
 * whitespace. A `#` inside quotes does not start a comment; it stays part
 * of the line (MUT:comment-in-quotes). A quote opens a value only where a
 * value starts (after `:`, `-`, whitespace or the line start), so an
 * apostrophe inside a name does not (MUT:apostrophe).
 */
function stripComment(line: string): string {
  let quote = "";
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    const before = line[i - 1] ?? " ";
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") {
      // a value starts after the line start, whitespace, `:`, `-` or a separator
      const before = line.slice(0, i);
      if (/^[ \t]*(?:[-:][ \t]*)?(?:[\w.-]+[ \t]*:[ \t]*|-[ \t]*)?(?:&&|;)?[ \t]*$/.test(before) || /[\s:&;|(]\s*$/.test(before)) quote = ch;
    } else if (ch === "#" && /[\s]/.test(before)) {
      return line.slice(0, i);
    }
  }
  return line;
}

const codeLines = (text: string): string[] => text.split("\n").map(stripComment);

/** The value of `key:` on that line as YAML spells it, quoted or plain. */
function scalarOf(line: string, key: string): string | undefined {
  const match = line.match(new RegExp("^\\s*(?:- )?" + key + ":(?:[ \\t]+(.*?))?[ \\t]*$"));
  if (!match) return undefined;
  const value = match[1] ?? "";
  const quoted = value.match(/^(["'])(.*)\1$/);
  return quoted ? quoted[2] : value;
}

/** The value of a `key = "…"` line of the toolchain file (TOML). */
function tomlScalar(file: string, key: string): string | undefined {
  const lines = file.split("\n").filter((line) => new RegExp("^" + key + "[ \\t]*=").test(line));
  if (lines.length !== 1) throw new Error("rust-toolchain.toml states " + key + " " + lines.length + " times");
  const match = lines[0].match(/^[^=]*=[ \\t]*(["'])([^"']+)\1/);
  return match?.[2];
}

function channelOf(file: string): string {
  const channel = tomlScalar(file, "channel");
  if (!channel) throw new Error("rust-toolchain.toml carries no channel line");
  return channel;
}

function fileTargets(file: string): string[] {
  const bodies = file.split("\n").filter((line) => /^targets[ \\t]*=/.test(line));
  if (bodies.length !== 1) throw new Error("rust-toolchain.toml states targets " + bodies.length + " times");
  const match = file.match(/^targets[ \\t]*=[ \\t]*\[([\s\S]*?)\]/m);
  if (!match) throw new Error("rust-toolchain.toml declares no targets");
  return [...match[1].matchAll(/["']([^"']+)["']/g)].map((found) => found[1]);
}

/**
 * The shell lines of every `run:` in the text. A `run:` value is read
 * however YAML spells it: a block (`|`, `>`, with any chomping), a quoted or
 * plain scalar, or a plain scalar continued on the lines below it
 * (MUT:block-chomp, MUT:cargo-quoted, MUT:cargo-continued).
 */
function shellLines(text: string): string[] {
  const shell: string[] = [];
  let continuation: RegExp | null = null;
  for (const raw of text.split("\n")) {
    if (continuation) {
      // a run value goes on while the lines stay deeper than its key
      if (raw.trim() === "" || continuation.test(raw)) {
        shell.push(raw);
        continue;
      }
      continuation = null;
    }
    const match = raw.match(/^([ \t]*)(-[ \t]+)?run:(.*)$/);
    if (!match) continue;
    continuation = new RegExp("^" + match[1] + (match[2] ? "  " : "") + "[ \\t]+\\S");
    const header = match[3].trim();
    // a block header carries no script itself; the lines below are the script
    if (/^[|>](?:[-+]?[0-9]+|[-+])$/.test(header)) continue;
    shell.push(scalarOf("run:" + match[3], "run") ?? match[3].trim());
  }
  return shell;
}

/** Every step begins with a key line: `- name:`, `- uses:`, `- run:`, … */
// a dash and its key may be separated by any run of spaces (MUT:cargo-dash-spaces)
// the first key of a step is a step key: a list item of the on: block, such as
// a schedule entry, is not a step (MUT:step-key)
const STEP_KEYS = "name|uses|run|id|shell|env|if|with|working-directory|continue-on-error|timeout-minutes";
const STEP_BOUNDARY = new RegExp("(?=^[ \\t]*-[ \\t]+(?:" + STEP_KEYS + ")[ \\t]*:)", "m");

interface Step {
  /** the step's text, from its first key line to the next step's */
  chunk: string;
  /** the same, without comments */
  lines: string[];
  /** the shell lines of its `run:` values */
  shell: string[];
}

/**
 * The steps of the text. A step runs from its first key line to the next
 * step's; a comment in a later script does not reach back into it
 * (MUT:step-boundary).
 */
function steps(text: string): Step[] {
  return text
    .split(STEP_BOUNDARY)
    .filter((chunk) => new RegExp("^[ \\t]*-[ \\t]+(?:" + STEP_KEYS + ")[ \\t]*:").test(chunk))
    .map((chunk) => ({ chunk, lines: codeLines(chunk), shell: shellLines(chunk) }));
}

const scalarOfStep = (step: Step, key: string): string | undefined => {
  for (const line of step.lines) {
    const value = scalarOf(line, key);
    if (value !== undefined) return value;
  }
  return undefined;
};

interface ToolchainStep {
  /** the step that was read */
  step: Step;
  /** the part of `uses:` after the `@` */
  ref: string;
  /** the step's `toolchain:` input, when it has one */
  toolchain: string | undefined;
}

/** The steps of a text whose action is dtolnay/rust-toolchain. */
const toolchainSteps = (text: string): ToolchainStep[] => toolchainStepsOf(steps(text));

/** Among parsed steps, the ones whose action is dtolnay/rust-toolchain. */
function toolchainStepsOf(parsed: Step[]): ToolchainStep[] {
  const found: ToolchainStep[] = [];
  for (const step of parsed) {
    const uses = scalarOfStep(step, "uses");
    if (!uses?.startsWith("dtolnay/rust-toolchain@")) continue;
    found.push({
      step,
      ref: uses.slice("dtolnay/rust-toolchain@".length),
      toolchain: scalarOfStep(step, "toolchain"),
    });
  }
  return found;
}

/** A step that installs a channel other than the pin: nightly, or a matrix leg. */
function namesOtherToolchain(step: ToolchainStep): boolean {
  return step.ref === "nightly" || step.toolchain === "nightly" || step.toolchain === MATRIX_TOOLCHAIN;
}

/** A step that takes the pin: the read step's output, or the release lane's literal. */
function takesPin(name: string, step: ToolchainStep, channel: string): boolean {
  if (step.toolchain === PIN_REF) return true;
  return name === RELEASE_WORKFLOW && step.toolchain === channel && EXACT_SEMVER.test(channel);
}

/** The targets a step installs. */
function targetsOf(step: Step): Set<string> {
  return new Set((scalarOfStep(step, "targets") ?? "").split(/[,\s]+/).filter(Boolean));
}

/** A step that must take the pin: it is not a leg on nightly or on the matrix (MUT:step-relabel). */
const mustTakePin = (step: ToolchainStep): boolean => !namesOtherToolchain(step);

/** Whether any toolchain step of the job takes the pin. */
const mustTakePinJob = (steps: ToolchainStep[]): boolean => steps.some((step) => mustTakePin(step));

/**
 * The jobs of a workflow text, as the text from one job key to the next.
 * A job key is a key indented as deep as the first key under `jobs:`,
 * quoted or bare, with or without a trailing comment: the indentation is
 * read from the file, not fixed (MUT:job-indent).
 */
function jobs(text: string): string[] {
  const lines = codeLines(text);
  const start = lines.findIndex((line) => /^jobs:/.test(line));
  if (start < 0) return [];
  const first = lines.slice(start + 1).find((line) => /^[ \t]+\S/.test(line));
  if (!first) return [];
  const indent = (first.match(/^[ \t]+/) ?? "")[0].replace(/[ \t]/g, (c) => (c === "\t" ? "\\t" : " "));
  // the indentation is whatever the file uses (MUT:job-indent)
  const key = new RegExp("^" + indent + "(?:\"[^\"]+\"|[A-Za-z0-9_.-]+):[ \\t]*(?:#.*)?$", "m");
  // the keys above jobs: are not jobs; the block ends at the next key at column zero
  const block = lines.slice(start + 1);
  const end = block.findIndex((line) => /^\S/.test(line));
  const body = end < 0 ? block : block.slice(0, end);
  const firstJob = body.findIndex((line) => key.test(line));
  return firstJob < 0 ? [] : body.slice(firstJob).join("\n").split(new RegExp("(?=" + key.source + ")", "m")).filter(Boolean);
}

/**
 * The token after `cargo` for every cargo invocation: the toolchain override
 * (`+nightly`, `+${ … }}`) or the subcommand, whatever it is. `cargo` counts
 * at line start, after a shell separator, after an opening quote or bracket,
 * or as a path ending in `/cargo` (MUT:cargo-path, MUT:cargo-mid-line).
 */
const CARGO_CALL = /(?:^|[\s;&|(){}"'`])(?:[^\s"'`]*\/)?(?:rustup[ \t]+run[ \t]+([^\s"'`]+)[ \t]+)?(?:[^\s"'`]*\/)?cargo[ \t]+(\+[$]\{\{[^}]*\}\}|[^\s"']+)(?=[ \t]|$)/g;

function cargoCalls(shell: string[]): string[] {
  const calls: string[] = [];
  const code = shell.map(stripComment);
  code.forEach((line, i) => {
    for (const match of line.matchAll(CARGO_CALL)) {
      let token = match[1] ? "+" + match[1] : match[2];
      // a line continued with a backslash carries its token on the next line (MUT:cargo-continued-line)
      if (token === "\\\\" || token === "\\") token = (code[i + 1] ?? "").trim().split(/[ \t]+/)[0] ?? "";
      calls.push(token);
    }
  });
  return calls;
}

/**
 * The shell lines of a job that run in this tree. A `cd` into another
 * checkout takes the rest of its line with it, and a line that is only that
 * `cd` takes every line after it in the same script. Another checkout
 * is a directory some `actions/checkout` step of the job declares by its
 * `path:` input, or a path that leaves the tree (`..`, `~`,
 * absolute), quoted or not; a `cd` to a directory of this tree does not
 * earn it, and neither does a comment (MUT:nested-comment, MUT:nested-sibling,
 * MUT:nested-in-tree).
 */
function treeShell(job: string): string[] {
  // one entry per step: the shell lines of its run values, so a cd holds for
  // the rest of the script it is in and no longer
  const parsed = steps(job);
  const scripts = parsed.map((step) => step.shell.map(stripComment));
  // directories other checkouts are placed in by this job
  const nested = [...new Set(
    parsed
      .filter((step) => /^actions\/checkout(?:\/[a-z]+)?@/.test(scalarOfStep(step, "uses") ?? ""))
      .map((step) => scalarOfStep(step, "path") ?? ".")
      .filter((path) => path !== "." && !path.includes("${{")),
  )].map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  // the target of a cd into another checkout: a declared checkout path, or a
  // path that leaves the tree (a .. segment, ~, or an absolute path)
  const away = new RegExp("\\bcd[ \\t]+(?:(?:\"|')?(?:" + (nested.join("|") || "(?!)") + "|(?:~|\\/)[\\w./~-]*|(?:[\\w./~-]*\\/)?\\.\\.(?:[\\/][\\w./~-]*)*)(?:\"|')?)[ \\t]*(?:$|&&|;)");
  const out: string[] = [];
  for (const script of scripts) {
    let left = false;
    for (const line of script) {
      const cd = line.match(away);
      if (cd) {
        out.push(line.slice(0, cd.index));
        // a bare cd holds from the next line on; with && or ; only that line
        left = /^[ \t]*cd[ \t]/.test(line) && !/&&|;/.test(line.slice(cd.index));
      } else {
        out.push(left ? "" : line);
      }
    }
  }
  return out;
}

describe("wasm build inputs are pinned", () => {
  it("pins the Rust toolchain to an exact version", () => {
    expect(channelOf(toolchainFile()), "a channel name is not a version").toMatch(EXACT_SEMVER);
  });

  it("installs an exact jco, without the skip-if-present shortcut", () => {
    let installs = 0;
    for (const name of workflowNames()) {
      const shell = shellLines(workflow(name)).map(stripComment);
      for (const line of shell.filter((found) => /@bytecodealliance\/jco\b/.test(found))) {
        expect(line, name + ": jco is installed by one exact npm command").toMatch(
          /^[ \t]*npm install --global @bytecodealliance\/jco@(\d+\.\d+\.\d+)[ \t]*$/,
        );
        installs += 1;
      }
      // any "is it already there?" probe (MUT:jco-probe) would let a runner's
      // preinstalled copy win
      expect(shell.filter((line) => /\b(?:command -v|type -p|hash|which)[ \t]+jco\b/.test(line)).length, name + " probes for jco").toBe(0);
    }
    expect(installs, "no workflow installs jco").toBeGreaterThan(0);
  });

  it("keeps the workflow's toolchain and the file's channel in step", () => {
    const toolchains = toolchainSteps(workflow(RELEASE_WORKFLOW));
    expect(toolchains.length, "the release lane installs one toolchain").toBe(1);
    expect(toolchains[0].toolchain).toBe(channelOf(toolchainFile()));
  });

  it("keeps every lane that runs the pin on the pinned toolchain", () => {
    const file = toolchainFile();
    let pinned = 0;
    for (const name of workflowNames()) {
      const code = codeLines(workflow(name)).join("\n");
      // a step that installs the stable channel fights the file
      expect(code, name + " installs the stable channel").not.toMatch(/dtolnay\/rust-toolchain@stable\b/);
      expect(code, name + " passes toolchain: stable").not.toMatch(/^[ \t]*(?:- )?toolchain:[ \t]*stable[ \t]*$/m);
      const seen = toolchainSteps(code);
      // every mention of the action is a step the reader sees
      expect(seen.length, name + ": toolchain steps not all enumerated").toBe((code.match(/dtolnay\/rust-toolchain@/g) ?? []).length);
      for (const job of jobs(code)) {
        const parsed = steps(job);
        const here = toolchainStepsOf(parsed);
        const taking = here.filter((step) => mustTakePin(step));
        for (const step of taking) {
          pinned += 1;
          expect(takesPin(name, step, channelOf(file)), name + ": a step that installs the pin must take it from the file").toBe(true);
        }
        // a job may also install another toolchain for one of its steps; a call
        // that names a toolchain must then name one the job installed
        // (MUT:cargo-override-pinned)
        const legs = here
          .map((step) => (step.ref === "nightly" ? "nightly" : step.toolchain ?? ""))
          // the pin the job installs is a toolchain a call may name too
          .concat(mustTakePinJob(here) ? [PIN_REF.slice(2, -2).trim(), channelOf(file)] : []);
        for (const call of cargoCalls(treeShell(job)).filter((found) => found.startsWith("+"))) {
          expect(legs, name + ": a cargo call names a toolchain the job does not install").toContain(call.slice(1));
        }
        // a step that is skipped, or allowed to fail, installs nothing (MUT:step-conditional)
        for (const step of parsed.filter((found) => taking.some((taken) => taken.step === found) || scalarOfStep(found, "id") === "toolchain")) {
          expect(scalarOfStep(step, "if"), name + ": a step that installs or reads the pin is not conditional").toBeUndefined();
          expect(scalarOfStep(step, "continue-on-error"), name + ": a step that installs or reads the pin is not allowed to fail").toBeUndefined();
        }
        // a job that reads the pin takes it on exactly one step; it may install
        // other toolchains for other steps beside it
        // the id is read as a value, so a quoted spelling keeps the guard (MUT:read-id-quoted)
        if (parsed.some((step) => scalarOfStep(step, "id") === "toolchain")) {
          expect(taking.length, name + ": a job that reads the pin takes it on one toolchain step").toBe(1);
        }
        if (!job.includes(PIN_REF)) continue;
        // the read is the line of the step id'd toolchain that writes the channel,
        // however its run value is spelled; its $(…) is executed (MUT:read-step-broken)
        const reader = parsed.find((step) => scalarOfStep(step, "id") === "toolchain");
        if (!reader) throw new Error(name + " consumes the pin without a read step");
        const writers = reader.shell.map(stripComment).filter((line) => /(?:^|[\s"'=&])channel=.*GITHUB_OUTPUT/.test(line));
        expect(writers.length, name + ": the read step writes the channel on one line (MUT:read-step-shadowed)").toBe(1);
        const read = writers[0].match(/\$\((.+rust-toolchain\.toml)\)/);
        if (!read) throw new Error(name + " read step reads no toolchain file");
        const value = execFileSync("bash", ["-c", read[1]], { cwd: ROOT, encoding: "utf8" }).trim();
        expect(value, name + " read step must produce the file's channel").toBe(channelOf(file));
        // no other step of the job writes the channel: a later line would win
        const others = shellLines(job).filter((line) => !reader.shell.includes(line)).filter((line) => /(?:^|[\s"'=&])channel=.*GITHUB_OUTPUT/.test(stripComment(line)));
        expect(others.length, name + ": another line writes the channel").toBe(0);
      }
    }
    expect(pinned, "no step installs the pin").toBeGreaterThan(0);
  });

  it("gives every job that runs cargo a toolchain step", () => {
    let runners = 0;
    for (const name of workflowNames()) {
      for (const job of jobs(workflow(name))) {
        if (!cargoCalls(treeShell(job)).length) continue;
        runners += 1;
        expect(toolchainSteps(job).length, name + ": a job runs cargo without a toolchain step").toBeGreaterThan(0);
      }
    }
    expect(runners, "no job runs cargo").toBeGreaterThan(0);
  });

  it("names the non-pinned toolchain on every cargo call of a nightly or matrix leg", () => {
    let legs = 0;
    for (const name of workflowNames()) {
      for (const job of jobs(workflow(name))) {
        const others = toolchainSteps(job).filter((step) => !mustTakePin(step));
        if (!others.length) continue;
        legs += 1;
        // the toolchains this job installs besides the pin, as a cargo call names them
        const installed = others.map((step) => (step.ref === "nightly" ? "nightly" : step.toolchain ?? ""));
        const hasPin = toolchainSteps(job).some((step) => mustTakePin(step));
        for (const call of cargoCalls(treeShell(job))) {
          // a bare call runs the pin when the job installs it (MUT:cargo-override-pinned)
          if (call.startsWith("+")) {
            expect(installed, name + ": cargo names a toolchain the job does not install").toContain(call.slice(1));
          } else if (!hasPin) {
            expect(call, name + ": bare cargo in a job that does not install the pin").toMatch(/^\+/);
          }
        }
      }
    }
    expect(legs, "no nightly or matrix job found").toBeGreaterThan(0);
  });

  it("keys every cargo cache on the toolchain file", () => {
    let caches = 0;
    for (const name of workflowNames()) {
      for (const step of steps(workflow(name))) {
        if (!/^actions\/cache(\/[a-z]+)?@/.test(scalarOfStep(step, "uses") ?? "")) continue;
        if (!step.chunk.includes("target/") && !/cargo/i.test(step.chunk)) continue;
        caches += 1;
        expect(scalarOfStep(step, "key") ?? "", name + " cargo cache key").toContain("rust-toolchain.toml");
      }
    }
    expect(caches, "no cargo cache found").toBeGreaterThan(0);
  });

  it("installs the file's targets on every step that installs the pin", () => {
    const declared = fileTargets(toolchainFile());
    let pinned = 0;
    for (const name of workflowNames()) {
      for (const step of toolchainSteps(workflow(name)).filter((found) => mustTakePin(found))) {
        pinned += 1;
        const installed = targetsOf(step.step);
        for (const target of declared) {
          expect(installed.has(target), name + " installs the pin without " + target).toBe(true);
        }
      }
    }
    expect(pinned, "no step installs the pin").toBeGreaterThan(0);
  });

  it("declares the wasm target the lanes compile for", () => {
    const declared = fileTargets(toolchainFile());
    expect(declared).toContain("wasm32-wasip2");
    for (const name of workflowNames()) {
      for (const line of shellLines(workflow(name))) {
        for (const target of stripComment(line).matchAll(/--target[=\s]+([a-z0-9_-]+)/g)) {
          expect(declared, name + " builds for " + target[1]).toContain(target[1]);
        }
      }
    }
  });

  it("keeps the lanes that build the wasm bindings pinned", () => {
    const file = toolchainFile();
    const declared = fileTargets(file);
    let builders = 0;
    for (const name of workflowNames()) {
      for (const job of jobs(workflow(name))) {
        const shell = shellLines(job).map(stripComment);
        if (!shell.some((line) => BINDING_RUN.test(line))) continue;
        builders += 1;
        expect(BINDING_LANES, name + " runs the binding builder but is not a binding lane").toContain(name);
        const parsed = steps(job);
        const pinned = toolchainStepsOf(parsed).filter((step) => !namesOtherToolchain(step));
        expect(pinned.length, name + ": a job that builds the bindings installs the pin on exactly one step").toBe(1);
        expect(takesPin(name, pinned[0], channelOf(file)), name + " binding job takes the pin from the file").toBe(true);
        for (const target of declared) {
          expect(targetsOf(pinned[0].step).has(target), name + " binding job installs " + target).toBe(true);
        }
        const jco = shell.filter((line) => /@bytecodealliance\/jco\b/.test(line));
        expect(jco.length, name + " binding job installs jco exactly once").toBe(1);
        for (const installer of parsed.filter((step) => step.shell.some((line) => /@bytecodealliance\/jco\b/.test(stripComment(line))))) {
          expect(scalarOfStep(installer, "if"), name + ": the jco install is not conditional (MUT:step-conditional)").toBeUndefined();
          expect(scalarOfStep(installer, "continue-on-error"), name + ": the jco install is not allowed to fail").toBeUndefined();
        }
      }
    }
    expect(builders, "no job builds the bindings").toBeGreaterThan(0);
    for (const name of BINDING_LANES) {
      // a binding lane that stopped building the bindings is no longer held by
      // this case (MUT:lane-build-dropped)
      const builds = jobs(workflow(name)).some((job) => shellLines(job).map(stripComment).some((line) => BINDING_RUN.test(line)));
      expect(builds, name + " binding lane builds the bindings in some job").toBe(true);
    }
  });
  it("leaves the toolchain choice to the tree's file", () => {
    const pin = channelOf(toolchainFile());
    /** The value of a RUSTUP_TOOLCHAIN assignment that leaves the choice on the file: empty, the read step's output, or the pin itself. */
    const same = (value: string): boolean => {
      const v = value.trim().replace(/^["']|["']$/g, "").trim();
      return v === "" || v === "${{ steps.toolchain.outputs.channel }}" || v === pin;
    };
    const byKey = /^[ \t]*(?:-[ \t]+)?(?:env:[ \t]+)?RUSTUP_TOOLCHAIN[ \t]*:[ \t]*(.*)$/;
    const inline = /\bRUSTUP_TOOLCHAIN[ \t]*=[ \t]*([^ \t;&|]+)/;
    for (const name of workflowNames()) {
      // set to anything else, the variable moves the choice off the file
      // (MUT:env-override)
      expect(
        codeLines(workflow(name)).some((line) => {
          const found = line.match(byKey);
          return found !== null && !same(found[1]);
        }),
        name + ": RUSTUP_TOOLCHAIN is set to another toolchain",
      ).toBe(false);
      expect(
        shellLines(workflow(name)).some((line) => {
          const found = stripComment(line).match(inline);
          return found !== null && !same(found[1]);
        }),
        name + ": RUSTUP_TOOLCHAIN is set to another toolchain on a command",
      ).toBe(false);
      expect(
        shellLines(workflow(name)).some((line) => /\brustup[ \t]+override\b/.test(stripComment(line))),
        name + " sets a rustup override",
      ).toBe(false);
    }
  });
});
