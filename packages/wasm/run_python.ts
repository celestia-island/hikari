#!/usr/bin/env node
/**
 * Cross-platform launcher for the wasm build lane's Python scripts.
 *
 * Why this exists: the pnpm hooks (pretest/prebuild/prelint/prepublishOnly)
 * spelling `python3` literally never reached ensure_bindings on a Windows
 * checkout — there `python3` is the Store alias, a stub that exits 9009
 * (2026-12-24). Node is always the pnpm runtime here, so the hook goes
 * through this shim, which probes candidates by RUNNING them (`--version`)
 * and uses the first that answers: python3 (POSIX), python (Windows), py.
 *
 * Usage: node packages/wasm/run_python.mjs <script.py> [args...]
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("usage: run_python.mjs <script.py> [args...]");
  process.exit(2);
}
const script = resolve(args[0]);
if (!existsSync(script)) {
  console.error(`error: script not found: ${script}`);
  process.exit(2);
}

// Ordered candidates: on Windows python3 is the Store stub, so try python
// first and let the probe decide; on POSIX python3 is the real name.
const order = process.platform === "win32"
  ? ["python", "py", "python3"]
  : ["python3", "python"];

function answers(cmd) {
  const r = spawnSync(cmd, ["--version"], { stdio: ["ignore", "pipe", "pipe"] });
  return r.status === 0;
}

const python = order.find(answers);
if (!python) {
  console.error(
    "error: no Python interpreter found (tried " + order.join(", ") + "). " +
      "Install Python 3 and re-run."
  );
  process.exit(127);
}
const result = spawnSync(python, [script, ...args.slice(1)], { stdio: "inherit" });
if (result.error) {
  console.error(String(result.error));
  process.exit(127);
}
process.exit(result.status === null ? 1 : result.status);
