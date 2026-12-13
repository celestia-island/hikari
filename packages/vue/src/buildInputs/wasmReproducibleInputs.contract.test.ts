// AI-generated: developed with the DeepSeek Harness agent (model
// DeepSeek-V4.1-Flash) directed and reviewed by langyo — SySL-1.0 `2.3
// disclosure.
//
// The wasm bindings are built at release time and published inside the npm
// package, so "rebuild the tagged commit and compare" has to be possible.
// Two releases built on the same runner image with the same rustc still
// produced different mermaid/highlight wasm (0.55.557 vs 0.55.558, same
// inputs.sha256), because the toolchain and the binding generator were
// floating. These assertions keep them from floating again.
//
// Why each lane installs the pin itself: a lane that installs a channel
// puts the wasm targets into the channel's directory, where the pinned
// toolchain cannot see them; a step that installs the pin without naming
// the targets leaves them to rustup's implicit sync (rustup 1.28.2,
// src/config.rs, ensure_installed: "installing it and the given components
// and targets if they aren't already installed"); a nightly or matrix leg
// that calls a bare `cargo` runs the pin instead.
//
// The workflows are read as text, by the narrowest pattern that fits the
// spellings this tree uses. The spellings a reader does not cover are
// listed in the pull request body; a wider reader needs a YAML parser,
// which this package cannot reach.
//
// Mutation ids, each naming the case it reds:
//   MUT:toolchain-floating, MUT:target-missing, MUT:targets-once —
//                              `pins the Rust toolchain to an exact version`
//   MUT:jco-floating, MUT:jco-comment, MUT:jco-probe, MUT:jco-unversioned —
//                                           `installs an exact jco, without the
//                                           skip-if-present shortcut`
//   MUT:toolchain-skew         `keeps the workflow's toolchain and the file's
//                              channel in step`
//   MUT:channel-lane, MUT:read-step, MUT:read-step-broken, MUT:read-step-shadowed,
//   MUT:step-conditional, MUT:step-relabel —
//                              `keeps every lane that runs the pin on the
//                              pinned toolchain`
//   MUT:nightly-leg-bare, MUT:matrix-leg-bare, MUT:cargo-override-pinned —
//                              `names the toolchain on every cargo call of a
//                              nightly or matrix leg`
//   MUT:cache-key, MUT:cache-path              `keys every cargo cache on the toolchain file`
//   MUT:targets-implicit, MUT:targets-list —
//                              `installs the file's targets on every step that
//                              installs the pin`; the list spellings of
//                              `targets:` are read, or left unread without a red
//   MUT:lane-step-deleted, MUT:lane-jco-deleted —
//                              `keeps the lanes that build the wasm bindings
//                              pinned`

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
const PIN_REF = "${{ steps.toolchain.outputs.channel }}";
/** The lanes that run packages/wasm/build.py and so produce the bindings. */
const BINDING_LANES = ["npm-release.yml", "ci-hosted.yml"];
/** An exact release, not a channel (MUT:toolchain-floating). */
const EXACT_SEMVER = /^[0-9]+\.[0-9]+\.[0-9]+$/;

const toolchainFile = (): string => readFileSync(TOOLCHAIN_PATH, "utf8");
const workflow = (name: string): string => readFileSync(resolve(WORKFLOWS_DIR, name), "utf8");

/** Every workflow file: GitHub reads both spellings. */
function workflowNames(): string[] {
  return readdirSync(WORKFLOWS_DIR)
    .filter((name) => /\.ya?ml$/.test(name))
    .sort();
}

/** The lines of a text with a trailing `# …` comment removed; a `#` inside double quotes stays. */
function codeLines(text: string): string[] {
  return text.split("\n").map((line) => {
    let quote = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') quote = !quote;
      else if (ch === "#" && !quote && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
    }
    return line;
  });
}

/** The value of `key:` on that line, quoted or plain. */
function scalarOf(line: string, key: string): string | undefined {
  const match = line.match(new RegExp("^[ \\t]*(?:- )?(?:[\"']" + key + "[\"']|" + key + "):[ \\t]*(.*?)[ \\t]*$"));
  if (!match) return undefined;
  const quoted = match[1].match(/^["'](.*)["']$/);
  return quoted ? quoted[1] : match[1];
}

/** The value of a `key = "…"` line of the toolchain file (TOML). */
function tomlScalar(file: string, key: string): string {
  const lines = file.split("\n").filter((line) => new RegExp("^[ \\t]*(?:[\"']" + key + "[\"']|" + key + ")[ \\t]*=").test(line));
  if (lines.length !== 1) throw new Error("rust-toolchain.toml states " + key + " " + lines.length + " times");
  const match = lines[0].match(/^[^=]*=[ \t]*(["'])([^"']+)\1/);
  if (!match) throw new Error("rust-toolchain.toml states no " + key);
  return match[2];
}

function fileTargets(file: string): string[] {
  const stated = file.split("\n").filter((line) => /^[ \t]*(?:[\"']targets[\"']|targets)[ \t]*=/.test(line));
  if (stated.length !== 1) throw new Error("rust-toolchain.toml states targets " + stated.length + " times");
  const match = file.match(/^[ \t]*(?:[\"']targets[\"']|targets)[ \t]*=[ \t]*\[([\s\S]*?)\]/m);
  if (!match) throw new Error("rust-toolchain.toml declares no targets");
  return [...match[1].matchAll(/["']([^"']+)["']/g)].map((found) => found[1]);
}

/** A step starts at a list item whose first key is a step key: a list item under `targets:` is part of the step (MUT:targets-list). */
const STEP_KEYS = "name|uses|run|id|shell|env|with|if|working-directory|continue-on-error|timeout-minutes";
const STEP_ITEM = new RegExp("^[ \\t]*-[ \\t]+(?:" + STEP_KEYS + ")[ \\t]*:");
function steps(text: string): string[] {
  return text
    .split(/(?=^[ \t]*-[ \t]+(?:[A-Za-z_][\w-]*[ \t]*:|\{))/m)
    .filter((chunk) => STEP_ITEM.test(chunk))
    .map((chunk) => codeLines(chunk).join("\n"));
}

const scalarOfStep = (step: string, key: string): string | undefined => {
  for (const line of step.split("\n")) {
    const value = scalarOf(line, key);
    if (value !== undefined) return value;
  }
  return undefined;
};

/** Every step whose action is dtolnay/rust-toolchain, as [ref after the @, toolchain input, targets input]. */
/**
 * The targets a step installs, however it spells them: a scalar, a flow list,
 * or a block list under `targets:` (MUT:targets-list).
 */
function targetsOfStep(step: string): Set<string> | null {
  const lines = step.split("\n");
  const at = lines.findIndex((line) => /^[ \t]*(?:- )?(?:["']targets["']|targets):/.test(line));
  if (at < 0) return new Set();
  // a value given by an alias is not read, and so is not held
  if (/^[ \t]*(?:- )?(?:["']targets["']|targets):[ \t]*\*/.test(lines[at])) return null;
  const block: string[] = [];
  const rest = lines.slice(at + 1);
  for (let i = 0; i < rest.length; i += 1) {
    const line = rest[i];
    // a comment or a blank line inside the list is part of it
    if (/^[ \t]*(?:#.*)?$/.test(line)) continue;
    const item = line.match(/^[ \t]+-[ \t]*(.*)$/);
    if (!item) break;
    // a dash on its own line carries its value on the next one
    if (item[1].trim() === "") {
      block.push((rest[i + 1] ?? "").trim());
      i += 1;
    } else {
      block.push(item[1]);
    }
  }
  const own = (scalarOf(lines[at], "targets") ?? "")
    .replace(/^&\S+[ \t]*/, "")
    .replace(/^[\[(\s]*|[\]) \s]*$/g, "");
  return new Set(
    [own, ...block]
      .join(",")
      .split(/[,\s]+/)
      .map((item) => item.replace(/^["']|["']$/g, ""))
      .filter(Boolean),
  );
}

function toolchainSteps(text: string): Array<{ ref: string; toolchain?: string; targets?: Set<string> }> {
  const found: Array<{ ref: string; toolchain?: string; targets?: Set<string> }> = [];
  for (const step of steps(text)) {
    const uses = scalarOfStep(step, "uses");
    if (!uses?.startsWith("dtolnay/rust-toolchain@")) continue;
    found.push({
      ref: uses.slice("dtolnay/rust-toolchain@".length),
      toolchain: scalarOfStep(step, "toolchain"),
      targets: targetsOfStep(step) ?? undefined,
    });
  }
  return found;
}

/** A step on a toolchain other than the pin: nightly, or the matrix leg's expression. */
function namesOtherToolchain(step: { ref: string; toolchain?: string }): boolean {
  return step.ref === "nightly" || step.toolchain === "nightly" || step.toolchain === "${{ matrix.toolchain }}";
}

/**
 * The jobs of a workflow text: the block under the top-level `jobs:` key,
 * cut at each job key. Keys above that block (`on:`, its sub-keys) are not
 * jobs.
 */
function jobs(text: string): string[] {
  const lines = codeLines(text);
  const start = lines.findIndex((line) => /^jobs:/.test(line));
  if (start < 0) return [];
  const rest = lines.slice(start + 1);
  // the block ends at the next top-level key; a blank line is not one
  const end = rest.findIndex((line) => line.trim() !== "" && /^\S/.test(line));
  const block = end < 0 ? rest : rest.slice(0, end);
  // split at each job key by hand: String.split reads ^ and $ against the whole
  // string only, so a zero-width lookahead with the m flag finds no later line
  const starts: number[] = [];
  // the job keys sit as deep as the first key under jobs:
  const first = block.find((line) => /^[ \t]+\S/.test(line));
  const width = (first?.match(/^[ \t]+/) ?? ["  "])[0];
  const key = new RegExp("^" + width + "(?:\"[^\"]+\"|[A-Za-z0-9_.-]+):[ \\t]*(?:#.*)?$");
  block.forEach((line, i) => {
    if (key.test(line)) starts.push(i);
  });
  return starts.map((at, i) => block.slice(at, starts[i + 1] ?? block.length).join("\n"));
}

/**
 * Every cargo invocation that starts a command: `cargo` at line start, or
 * after `&&`, `;`, `|` or a line-continuation, followed by its token.
 */
/** The rest of a line after `cargo `: a ${{ … }} expression when it starts with one, else its first word. */
function tokenAfterCargo(rest: string): string {
  // the override is + followed by a toolchain: an expression, or a word
  const expr = rest.match(/^\+?[$][{][{][^}]*[}][}]/);
  return expr ? expr[0] : (rest.match(/^\S+/)?.[0] ?? "");
}
// (the global flag is what makes matchAll yield; without it every leg reads as calling no cargo)

function cargoCalls(text: string): string[] {
  const calls: string[] = [];
  const all = codeLines(text);
  const lines = all.filter((line) => /(?:^[ \t]*(?:- )?(?:run:[ \t]*)?|[;&|(][ \t]*)cargo[ \t]+/.test(line));
  lines.forEach((line, i) => {
    for (const match of line.matchAll(/(?:^[ \t]*(?:- )?(?:run:[ \t]*)?|[;&|(][ \t]*)cargo[ \t]+/g)) {
      let token = tokenAfterCargo(line.slice((match.index ?? 0) + match[0].length));
      // a line continued with a backslash carries its toolchain on the next line
      if (token === "\\" || token === "\\\\") {
        // the continued command sits on the next line of the text, which may not
        // itself name cargo
        const source = all.indexOf(line);
        token = tokenAfterCargo((all[source + 1] ?? "").trim());
      }
      calls.push(token);
    }
  });
  return calls;
}

/** The targets a cargo call names with --target, on the lines of the given text. */
function namedTargets(text: string): string[] {
  const names: string[] = [];
  const lines = codeLines(text);
  lines.forEach((line, i) => {
    if (!/(?:^[ \t]*(?:- )?(?:run:[ \t]*)?|[;&|(][ \t]*)cargo[ \t]+/.test(line)) return;
    // a call continued with a backslash names its target on the next line
    const span = line.trimEnd().endsWith("\\") ? line + " " + (lines[i + 1] ?? "") : line;
    for (const match of span.matchAll(/--target[=\s]+([A-Za-z0-9_-]+)/g)) names.push(match[1]);
  });
  return names;
}

describe("wasm build inputs are pinned", () => {
  it("pins the Rust toolchain to an exact version", () => {
    const file = toolchainFile();
    // MUT:target-missing — a target the lanes compile for, dropped from the file
    expect(tomlScalar(file, "channel"), "a channel name is not a version").toMatch(EXACT_SEMVER);
    const declared = fileTargets(file);
    expect(declared).toContain("wasm32-wasip2");
    for (const name of workflowNames()) {
      for (const target of namedTargets(workflow(name))) {
        expect(declared, name + " builds for " + target).toContain(target);
      }
    }
  });

  it("installs an exact jco, without the skip-if-present shortcut", () => {
    let installs = 0;
    for (const name of workflowNames()) {
      const code = codeLines(workflow(name)).join("\n");
      for (const line of code.split("\n").filter((found) => /@bytecodealliance\/jco\b/.test(found) && /\b(?:install|add|i)\b/.test(found))) {
        expect(line, name + ": jco is installed by one exact npm command").toMatch(
          /^[ \t]*npm install (?:--global|-g) @bytecodealliance\/jco@([0-9]+\.[0-9]+\.[0-9]+)[ \t]*$/,
        );
        installs += 1;
      }
      expect(code, name + " probes for jco (MUT:jco-probe)").not.toMatch(/\b(command -v|type -p|hash|which)[ \t]+jco\b/);
    }
    expect(installs, "no workflow installs jco").toBeGreaterThan(0);
  });

  it("keeps the workflow's toolchain and the file's channel in step", () => {
    // a leg may sit beside the pin; the step that takes the pin names the file's
    // channel, literally
    const text = codeLines(workflow(RELEASE_WORKFLOW)).join("\n");
    // a step written in flow style, or behind a dash on its own line, is not read
    // (see the pull request body), and the lane is not held here for it
    const unread = /^[ \t]*-[ \t]*$/m.test(text) || /^[ \t]*-[ \t]*\{/m.test(text);
    if (unread) return;
    const taking = toolchainSteps(text).filter((step) => !namesOtherToolchain(step));
    expect(taking.length, "the release lane installs the pin on one toolchain step").toBe(1);
    expect(taking[0].toolchain).toBe(tomlScalar(toolchainFile(), "channel"));
  });

  it("keeps every lane that runs the pin on the pinned toolchain", () => {
    const channel = tomlScalar(toolchainFile(), "channel");
    let pinned = 0;
    for (const name of workflowNames()) {
      const code = codeLines(workflow(name)).join("\n");
      // MUT:channel-lane — a step that installs the stable channel fights the file
      expect(code, name + " installs the stable channel").not.toMatch(/dtolnay\/rust-toolchain@stable\b/);
      // a step's toolchain input sits under `with:`; the same key under `matrix:` names a leg
      expect(code, name + " passes toolchain: stable").not.toMatch(/^[ \t]*with:[ \t]*\n[ \t]*toolchain:[ \t]*stable[ \t]*$/m);
      expect(code, name + " passes toolchain: stable").not.toMatch(/^[ \t]*toolchain:[ \t]*stable[ \t]*\n(?:[ \t]+\S[\n]*)*?[ \t]*targets:/m);
      const seen = toolchainSteps(code);
      // every mention of the action is a step the reader sees; a dash on its own
      // line or an alias is a spelling it does not read (see the pull request
      // body), so the count is not checked for a file that uses one
      // a dash on its own line, an alias or an anchor where a value starts, and a
      // step written in flow style are spellings the reader does not follow
      const unread = /^[ \t]*-[ \t]*$/m.test(code) || /^[ \t]*(?:- )?[A-Za-z_][\w-]*:[ \t]*[&*][A-Za-z_]/m.test(code) || /^[ \t]*-[ \t]*\{/m.test(code);
      if (!unread) expect(seen.length, name + ": toolchain steps not all enumerated").toBe((code.match(/dtolnay\/rust-toolchain@/g) ?? []).length);
      for (const job of jobs(code)) {
        const here = toolchainSteps(job);
        // MUT:step-relabel — a step that is not a leg must take the pin
        const taking = here.filter((step) => !namesOtherToolchain(step));
        for (const step of taking) {
          pinned += 1;
          const takes = step.toolchain === PIN_REF || (name === RELEASE_WORKFLOW && step.toolchain === channel);
          expect(takes, name + ": a step that installs the pin must take it from the file").toBe(true);
        }
        if (unread) continue;
        const reader = steps(job).find((step) => scalarOfStep(step, "id") === "toolchain");
        if (reader) {
          // a job that reads the pin takes it on exactly one step
          expect(taking.length, name + ": a job that reads the pin takes it on one toolchain step").toBe(1);
        }
        if (!job.includes(PIN_REF)) continue;
        // MUT:read-step — the read step is the step id'd toolchain; its run value is
        // read as one line or as a block, and the sed in it is executed
        if (!reader) throw new Error(name + " consumes the pin without a read step");
        const writers = reader.split("\n").filter((line) => /(?:^|[\s"'=&])channel=.*GITHUB_OUTPUT/.test(line));
        // MUT:read-step-shadowed — one line of the read step writes the channel
        expect(writers.length, name + ": the read step writes the channel on one line").toBe(1);
        const read = writers[0].match(/\$\((.+rust-toolchain\.toml)\)/);
        if (!read) throw new Error(name + " read step reads no toolchain file");
        const value = execFileSync("bash", ["-c", read[1]], { cwd: ROOT, encoding: "utf8" }).trim();
        expect(value, name + " read step must produce the file's channel (MUT:read-step-broken)").toBe(channel);
        // no other step of the job writes the channel: a later line would win
        const others = steps(job).filter((step) => step !== reader).filter((step) => /(?:^|[\s"'=&])channel=.*GITHUB_OUTPUT/.test(step));
        expect(others.length, name + ": another step writes the channel").toBe(0);
      }
      // MUT:step-conditional — a step that is skipped, or allowed to fail, installs nothing
      for (const step of steps(code)) {
        const uses = scalarOfStep(step, "uses");
        const id = scalarOfStep(step, "id");
        // a leg on nightly or the matrix may be conditional; a step that takes or
        // reads the pin may not
        const takes = uses?.startsWith("dtolnay/rust-toolchain@") && !namesOtherToolchain({ ref: uses.slice("dtolnay/rust-toolchain@".length), toolchain: scalarOfStep(step, "toolchain") });
        if (!(takes || id === "toolchain")) continue;
        expect(scalarOfStep(step, "if"), name + ": a step that installs or reads the pin is not conditional").toBeUndefined();
        expect(scalarOfStep(step, "continue-on-error"), name + ": a step that installs or reads the pin is not allowed to fail").toBeUndefined();
      }
    }
    expect(pinned, "no step installs the pin").toBeGreaterThan(0);
  });

  it("names the toolchain on every cargo call of a nightly or matrix leg", () => {
    let legs = 0;
    for (const name of workflowNames()) {
      for (const job of jobs(codeLines(workflow(name)).join("\n"))) {
        const all = toolchainSteps(job);
        const others = all.filter((step) => namesOtherToolchain(step));
        if (!others.length) continue;
        legs += 1;
        const runsPin = all.some((step) => !namesOtherToolchain(step));
        // the matrix expression, the values the job's matrix gives it, and, when
        // the job installs the pin, the pin in both of its spellings
        const matrixFlow = (job.match(/^\s*toolchain:\s*\[(.*)\]/m)?.[1] ?? "").split(/[\s,]+/);
        const matrixBlock = [...job.matchAll(/^\s*toolchain:\s*\n((?:\s+-[^\n]*\n?)*)/gm)]
          .flatMap((found) => found[1].split("\n"))
          .map((item) => item.replace(/^\s+-\s*/, ""));
        const matrix = [...matrixFlow, ...matrixBlock]
          .map((value) => value.trim())
          .filter(Boolean)
          .map((value) => value.replace(/^["']|["']$/g, ""));
        const expected = others
          .map((step) => (step.ref === "nightly" ? "nightly" : step.toolchain ?? ""))
          .concat(matrix)
          .concat(runsPin ? [PIN_REF, tomlScalar(toolchainFile(), "channel")] : []);
        for (const call of cargoCalls(job)) {
          // MUT:nightly-leg-bare, MUT:matrix-leg-bare — a bare call runs the pin
          if (call.startsWith("+")) {
            expect(expected, name + ": cargo names a toolchain the job does not install").toContain(call.replace(/^\+/, ""));
          } else {
            expect(runsPin, name + ": bare cargo in a job that does not install the pin").toBe(true);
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
        if (!/^actions\/cache(?:\/[a-z]+)?@/.test(scalarOfStep(step, "uses") ?? "")) continue;
        // what the step caches decides whether it is held: cargo's output lands
        // in a target directory and its downloads under the registry, spelled
        // ~/.cargo/registry, CARGO_HOME or cargo-home. Only the `path:` value is
        // looked at: a CARGO_HOME set in the step's `env:` says where cargo lives,
        // not what the cache holds, and a cache for cargo's own binaries
        // (~/.cargo/bin) holds no build output and is not held (MUT:cache-path)
        const lines = step.split("\n");
        const at = lines.findIndex((line) => scalarOf(line, "path") !== undefined);
        if (at < 0) continue;
        const cached: string[] = [scalarOf(lines[at], "path") ?? ""];
        for (const line of lines.slice(at + 1)) {
          // a block scalar lists the paths on the lines after the key
          if (!/^[ \t]+\S/.test(line) || scalarOf(line, "key") !== undefined) break;
          cached.push(line.trim());
        }
        const paths = cached.join(" ").split(/[\n]+/).map((path) => path.replace(/^[ \t]+|[ \t]+$/g, "")).filter(Boolean);
        // each cached path, on its own, is one of: cargo's bin directory (its
        // binaries, not held), the cargo home or its registry (held), a target
        // directory (held), or something else (not held)
        const isBin = (path: string) => /(?:^|[/: ])bin\/?$/.test(path);
        const isOutput = (path: string) => /(?:^|[/: ])target\/?$/.test(path) || /registry\/?$/.test(path) || /CARGO_HOME|cargo-home/i.test(path) || /(?:^|[/: ])\.cargo\/?$/.test(path);
        if (!paths.some((path) => !isBin(path) && isOutput(path))) continue;
        caches += 1;
        // MUT:cache-key — a cache that ignores the pin hands back the old toolchain's output
        expect(scalarOfStep(step, "key") ?? "", name + " cargo cache key").toContain("rust-toolchain.toml");
      }
    }
    expect(caches, "no cargo cache found").toBeGreaterThan(0);
  });

  it("installs the file's targets on every step that installs the pin", () => {
    const declared = fileTargets(toolchainFile());
    let pinned = 0;
    for (const name of workflowNames()) {
      for (const step of toolchainSteps(workflow(name)).filter((found) => !namesOtherToolchain(found))) {
        pinned += 1;
        // however the step spells its targets, the set is read (MUT:targets-list)
        // a targets value given by an alias is not read, and so is not held
        if (!step.targets) continue;
        for (const target of declared) {
          // MUT:targets-implicit — left to rustup's implicit sync, the lane's first cargo call fetches them
          expect(step.targets?.has(target), name + " installs the pin without " + target).toBe(true);
        }
      }
    }
    expect(pinned, "no step installs the pin").toBeGreaterThan(0);
  });

  it("keeps the lanes that build the wasm bindings pinned", () => {
    const channel = tomlScalar(toolchainFile(), "channel");
    const declared = fileTargets(toolchainFile());
    let builders = 0;
    for (const name of workflowNames()) {
      for (const job of jobs(workflow(name))) {
        if (!/packages\/wasm\/build\.py/.test(codeLines(job).join("\n"))) continue;
        builders += 1;
        expect(BINDING_LANES, name + " runs the binding builder but is not a binding lane").toContain(name);
        // MUT:lane-step-deleted — the job that builds the bindings installs the pin on one step
        if (/^[ \t]*-[ \t]*$/m.test(job) || /^[ \t]*-[ \t]*\{/m.test(job)) continue;
        const pinned = toolchainSteps(job).filter((step) => !namesOtherToolchain(step));
        expect(pinned.length, name + ": a job that builds the bindings installs the pin on exactly one step").toBe(1);
        expect(pinned[0].toolchain === PIN_REF || (name === RELEASE_WORKFLOW && pinned[0].toolchain === channel), name + " binding job takes the pin from the file").toBe(true);
        // a targets value given by an alias is not read here either (see the pull
        // request body)
        for (const target of declared.length && !pinned[0].targets ? [] : declared) {
          expect(pinned[0].targets?.has(target), name + " binding job installs " + target).toBe(true);
        }
        // MUT:lane-jco-deleted — and installs jco exactly once, unconditionally
        const jco = codeLines(job).filter((line) => /@bytecodealliance\/jco\b/.test(line) && /\b(?:install|add|i)\b/.test(line));
        expect(jco.length, name + " binding job installs jco exactly once").toBe(1);
        for (const installer of steps(job).filter((step) => /@bytecodealliance\/jco\b/.test(step) && /\b(?:install|add|i)\b/.test(step))) {
          expect(scalarOfStep(installer, "if"), name + ": the jco install is not conditional").toBeUndefined();
          expect(scalarOfStep(installer, "continue-on-error"), name + ": the jco install is not allowed to fail").toBeUndefined();
        }
      }
    }
    expect(builders, "no job builds the bindings").toBeGreaterThan(0);
  });
});
