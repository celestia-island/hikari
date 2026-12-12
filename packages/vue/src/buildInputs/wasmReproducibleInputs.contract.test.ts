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
//   MUT:cargo-override-pinned, MUT:read-step-shadowed —
//                              `keeps every lane that runs the pin on the
//                              pinned toolchain`
//   MUT:lane-without-toolchain, MUT:nested-comment, MUT:nested-sibling,
//   MUT:toolchain-step-deleted —
//                              `gives every job that runs cargo a toolchain
//                              step`
//   MUT:nightly-leg-bare, MUT:nightly-ref-leg-bare, MUT:matrix-leg-bare,
//   MUT:install-leg-bare, MUT:cargo-mid-line, MUT:cargo-wrong-toolchain,
//   MUT:block-chomp, MUT:cargo-quoted, MUT:cargo-shell-string,
//   MUT:cargo-continued, MUT:cargo-path, MUT:comment-in-quotes —
//                              `names the non-pinned toolchain on every cargo
//                              call of a nightly or matrix leg`
//   MUT:cache-key, MUT:cache-comment, MUT:cache-restore —
//                              `keys every cargo cache on the toolchain file`
//   MUT:targets-implicit, MUT:step-boundary —
//                              `installs the file's targets on every step
//                              that installs the pin`
//   MUT:target-missing         `declares the wasm target the lanes compile for`
//   MUT:lane-step-deleted, MUT:lane-jco-deleted, MUT:builder-lane-unregistered,
//   MUT:lane-job-split, MUT:step-conditional —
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
 * of the line (MUT:comment-in-quotes).
 */
function stripComment(line: string): string {
  let quote = "";
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === "#" && (i === 0 || /\s/.test(line[i - 1]))) {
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
    const match = raw.match(/^([ \t]*)(- )?run:(.*)$/);
    if (!match) continue;
    continuation = new RegExp("^" + match[1] + (match[2] ? "  " : "") + "[ \\t]+\\S");
    const header = match[3].trim();
    // a block header carries no script itself; the lines below are the script
    if (/^[|>][-+]?[0-9]*$/.test(header)) continue;
    shell.push(scalarOf("run:" + match[3], "run") ?? match[3].trim());
  }
  return shell;
}

/** Every step begins with a key line: `- name:`, `- uses:`, `- run:`, … */
const STEP_BOUNDARY = /(?=^[ \t]*- [A-Za-z_][\w-]*:)/m;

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
    .filter((chunk) => /^[ \t]*- [A-Za-z_][\w-]*:/.test(chunk))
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

/**
 * A step that must take the pin: it is not a leg on another toolchain, or it
 * names every target the file declares, so a relabelled step never escapes
 * the pin (MUT:step-relabel).
 */
function mustTakePin(step: ToolchainStep, declared: string[]): boolean {
  return !namesOtherToolchain(step) || declared.every((target) => targetsOf(step.step).has(target));
}

/** A job key: two spaces of indentation, quoted or bare, with or without a trailing comment. */
const JOB_BOUNDARY = /(?=^  (?:"[^"\n]+"|[A-Za-z0-9_.-]+):[ \t]*(?:#.*)?$)/m;

/** The jobs of a workflow text, as the text from one job key to the next. */
const jobs = (text: string): string[] => text.split(JOB_BOUNDARY).slice(1);

/**
 * The token after `cargo` for every cargo invocation: the toolchain override
 * (`+nightly`, `+${ … }}`) or the subcommand, whatever it is. `cargo` counts
 * at line start, after a shell separator, after an opening quote or bracket,
 * or as a path ending in `/cargo` (MUT:cargo-path, MUT:cargo-mid-line).
 */
const CARGO_CALL = /(?:^|[\s;&|(){}"'`])(?:[^\s"'`]*\/)?cargo[ \t]+(\+\$\{\{[^}]*\}\}|[^\s"']+)(?=[ \t]|$)/g;

function cargoCalls(shell: string[]): string[] {
  const calls: string[] = [];
  for (const line of shell) {
    for (const match of stripComment(line).matchAll(CARGO_CALL)) calls.push(match[1]);
  }
  return calls;
}

/**
 * The shell lines of a job that run in this tree. A `cd` into another
 * checkout takes the rest of its line with it, and a line that is only the
 * `cd` takes the `&& …` line after it. A comment never earns the exemption
 * (MUT:nested-comment, MUT:nested-sibling).
 */
function treeShell(job: string): string[] {
  const lines = shellLines(job).map(stripComment);
  return lines.map((line, i) => {
    const afterCd = i > 0 && /^[ \t]*cd[ \t]+[\w./~-]+[ \t]*$/.test(lines[i - 1]) && /^[ \t]*(?:&&|;)/.test(line);
    if (afterCd) return "";
    const cd = line.match(/\bcd[ \t]+[\w./~-]+[ \t]*(?:$|&&|;)/);
    return cd ? line.slice(0, cd.index) : line;
  });
}

/** The read step, as written: its `$(…)` holds the sed that reads the file. */
const READ_STEP = /\bid:[ \t]*toolchain[ \t]*\n[ \t]*shell:[ \t]*bash[ \t]*\n[ \t]*run:[ \t]*echo "channel=\$\((.+rust-toolchain\.toml)\)" >> "\$GITHUB_OUTPUT"/;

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
    const declared = fileTargets(file);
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
        const taking = here.filter((step) => mustTakePin(step, declared));
        for (const step of taking) {
          pinned += 1;
          expect(takesPin(name, step, channelOf(file)), name + ": a step that installs the pin must take it from the file").toBe(true);
        }
        // in a job that runs the pin, a call naming another toolchain runs that
        // one instead (MUT:cargo-override-pinned)
        if (taking.length) {
          for (const call of cargoCalls(treeShell(job))) {
            expect(call, name + ": a cargo call names a toolchain in a job that runs the pin").not.toMatch(/^\+/);
          }
        }
        // a step that is skipped, or allowed to fail, installs nothing (MUT:step-conditional)
        for (const step of parsed.filter((found) => taking.some((taken) => taken.step === found) || scalarOfStep(found, "id") === "toolchain")) {
          expect(scalarOfStep(step, "if"), name + ": a step that installs or reads the pin is not conditional").toBeUndefined();
          expect(scalarOfStep(step, "continue-on-error"), name + ": a step that installs or reads the pin is not allowed to fail").toBeUndefined();
        }
        // a job that reads the pin installs it exactly once, on a step that takes it
        if (/\bid:[ \t]*toolchain[ \t]*$/m.test(job)) {
          expect(here.length, name + ": a job that reads the pin has one toolchain step").toBe(1);
          expect(taking.length, name + ": the job's toolchain step must take the pin").toBe(1);
        }
        if (!job.includes(PIN_REF)) continue;
        const read = job.match(READ_STEP);
        if (!read) throw new Error(name + " consumes the pin without a read step");
        const value = execFileSync("bash", ["-c", read[1]], { cwd: ROOT, encoding: "utf8" }).trim();
        expect(value, name + " read step must produce the file's channel").toBe(channelOf(file));
        // a later line writing the same output would win over the read (MUT:read-step-shadowed)
        const writers = shellLines(job).filter((line) => /channel=.*GITHUB_OUTPUT/.test(stripComment(line)));
        expect(writers.length, name + ": more than one line writes the channel").toBe(1);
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
    const declared = fileTargets(toolchainFile());
    let legs = 0;
    for (const name of workflowNames()) {
      for (const job of jobs(workflow(name))) {
        const installed = toolchainSteps(job).filter((step) => !mustTakePin(step, declared));
        if (!installed.length) continue;
        legs += 1;
        const expected = installed.map((step) => (step.ref === "nightly" ? "nightly" : step.toolchain ?? ""));
        for (const call of cargoCalls(treeShell(job))) {
          expect(call, name + ": bare cargo in a job that does not install the pin").toMatch(/^\+/);
          expect(expected, name + ": cargo names a toolchain the job does not install").toContain(call.slice(1));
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
      for (const step of toolchainSteps(workflow(name)).filter((found) => mustTakePin(found, declared))) {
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
        if (!shell.some((line) => /packages\/wasm\/build\.py|ensure_bindings\.py/.test(line))) continue;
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
  });
  it("leaves the toolchain choice to the tree's file", () => {
    for (const name of workflowNames()) {
      expect(codeLines(workflow(name)).some((line) => /^[ \t]*RUSTUP_TOOLCHAIN[ \t]*:/.test(line)), name + " sets RUSTUP_TOOLCHAIN").toBe(false);
      expect(
        shellLines(workflow(name)).some((line) => /\bRUSTUP_TOOLCHAIN[ \t]*=/.test(stripComment(line))),
        name + " sets RUSTUP_TOOLCHAIN on a command",
      ).toBe(false);
      expect(
        shellLines(workflow(name)).some((line) => /\brustup[ \t]+override\b/.test(stripComment(line))),
        name + " sets a rustup override",
      ).toBe(false);
    }
  });
});
