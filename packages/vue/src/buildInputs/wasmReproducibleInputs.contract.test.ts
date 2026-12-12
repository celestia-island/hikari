// AI-generated: developed with the DeepSeek Harness agent (model
// DeepSeek-V4.1-Flash) directed and reviewed by langyo — SySL-1.0 §2.3
// disclosure.
//
// The wasm bindings are built at release time and published inside the npm
// package, so "rebuild the tagged commit and compare" has to be possible.
// Two releases built on the same runner image with the same rustc still
// produced different mermaid/highlight wasm (0.55.557 vs 0.55.558, same
// inputs.sha256), because the toolchain and the binding generator were
// floating. These assertions keep them from floating again.
//
// MUT:toolchain-floating — putting `channel = "stable"` back in
// rust-toolchain.toml reds the first case.
// MUT:jco-floating — changing the workflow's jco tag to `@1` (or dropping the
// version) reds the second.
// MUT:toolchain-skew — editing either the file's channel or the workflow's
// toolchain input alone reds the third.

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
/** packages/vue */
const VUE_DIR = resolve(HERE, "../..");
/** repository root */
const ROOT = resolve(VUE_DIR, "../..");
const TOOLCHAIN_PATH = resolve(ROOT, "rust-toolchain.toml");
const WORKFLOW_PATH = resolve(ROOT, ".github/workflows/npm-release.yml");

const toolchainFile = () => readFileSync(TOOLCHAIN_PATH, "utf8");
const workflow = () => readFileSync(WORKFLOW_PATH, "utf8");

/** An exact release, not a channel (`stable`/`beta`) — MUT:toolchain-floating. */
const EXACT_SEMVER = /^\d+\.\d+\.\d+$/;

function channelOf(toml: string): string {
  const match = toml.match(/^channel\s*=\s*"([^"]+)"/m);
  if (!match) throw new Error("rust-toolchain.toml carries no channel line");
  return match[1];
}

function workflowToolchain(yml: string): string {
  const match = yml.match(/uses:\s*dtolnay\/rust-toolchain@[^\n]+\n(?:\s*#.*\n)*\s*with:\n(?:.*\n)*?\s*toolchain:\s*"([^"]+)"/);
  if (!match) throw new Error("npm-release.yml names no rust toolchain input");
  return match[1];
}

function jcoTag(yml: string): string {
  const match = yml.match(/@bytecodealliance\/jco@([^\s\\"]+)/);
  if (!match) throw new Error("npm-release.yml installs no versioned jco");
  return match[1];
}

describe("wasm build inputs are pinned", () => {
  it("pins the Rust toolchain to an exact version", () => {
    const channel = channelOf(toolchainFile());
    expect(channel, "a channel name is not a version").toMatch(EXACT_SEMVER);
  });

  it("installs an exact jco, without the skip-if-present shortcut", () => {
    const yml = workflow();
    expect(jcoTag(yml), "jco must be an exact release").toMatch(EXACT_SEMVER);
    // `command -v jco` would let a runner's preinstalled copy win.
    expect(yml).not.toMatch(/command -v jco/);
  });

  it("keeps the workflow's toolchain and the file's channel in step", () => {
    expect(workflowToolchain(workflow())).toBe(channelOf(toolchainFile()));
  });
});
