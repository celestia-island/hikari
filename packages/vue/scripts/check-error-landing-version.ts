#!/usr/bin/env node
// AI-generated: developed with the DeepSeek Harness agent (model
// DeepSeek-V4.1-Flash) directed and reviewed by langyo — SySL-1.0 §2.3
// disclosure.
//
// Fail-closed preflight for the release lane: is the COMMITTED
// error-landing artifact's provenance marker in step with the version this
// tree is about to publish?
//
// WHY. `package.json` carries npm's `version` lifecycle hook
// (`stamp-error-landing-version.ts`), so a bump made THROUGH `npm version`
// restamps the artifact by itself — no memory, no red run. But `npm version`
// is not the only way a version moves: a hand edit of package.json, a
// direct `npm version` outside the hook (the lane's own "Bump version" step
// is `--no-git-tag-version`, which the tag lane never even needs), or any
// tool that rewrites the field skips the hook silently. This check closes
// that gap on BOTH release lanes: the tag lane runs it before the Vitest
// shards (a stale stamp fails in seconds), and the dispatch lane runs it
// again after its bump (the hook restamps; this verifies).
//
// It reads the declared version, not a hint: the lane calls it after its own
// bump step, so it judges the tree exactly as it is about to be published —
// no argument to grow stale against the tag / dispatch version.
//
// NOT the drift gate: byte equality of the artifact with a fresh build is
// `errorLandingStandalone.test.ts`'s job (it re-runs the generator). This
// check is only "the marker names the version in package.json".
//
//   0 — the committed marker carries packages/vue/package.json's version
//   1 — it does not (or the marker is missing); the fix is printed

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// `build-error-landing.mjs` is the one driver still in JavaScript (its conversion
// is its own follow-up claim); a .ts module may import a .mjs one under type
// stripping, the reverse direction is the one that does not resolve.
import { ERROR_LANDING_OUTPUT } from "./build-error-landing.mjs";
import { provenanceVersion } from "./stamp-error-landing-version.ts";

/** packages/vue */
const VUE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PKG_PATH = resolve(VUE_DIR, "package.json");
const REL_ARTIFACT = ERROR_LANDING_OUTPUT.replace(VUE_DIR + "/", "packages/vue/");

const declared = JSON.parse(readFileSync(PKG_PATH, "utf8")).version;
const artifact = readFileSync(ERROR_LANDING_OUTPUT, "utf8");
const committed = provenanceVersion(artifact);
// A second marker is a hand-edit accident, not a version question; count by
// NAME so a differently-shaped duplicate cannot hide behind the shape match.
const markers = artifact.match(/<meta\s[^>]*name="hk-error-landing"[^>]*>/g) ?? [];

if (markers.length !== 1) {
  process.stderr.write(
    [
      `error-landing version check FAILED: ${REL_ARTIFACT} carries ${markers.length} ` +
        "hk-error-landing markers, expected exactly one.",
      "",
      "Regenerate it rather than editing the marker by hand:",
      "",
      "  npm run gen:error-landing      # from packages/vue/",
      `  git add ${REL_ARTIFACT}`,
      "",
    ].join("\n"),
  );
  process.exit(1);
}

if (committed === declared) {
  process.stdout.write(
    `error-landing version check OK: ${REL_ARTIFACT} carries the package version ${declared}\n`,
  );
  process.exit(0);
}

process.stderr.write(
  [
    "error-landing version check FAILED: the committed error-landing artifact does not carry",
    `the version this tree declares.`,
    `  packages/vue/package.json (version)                     : ${declared}`,
    `  ${REL_ARTIFACT} (provenance marker) : ${committed ?? "<no marker — file has no provenance meta>"}`,
    "",
    "The release would die at the Vitest stage (errorLandingStandalone.test.ts pins the marker).",
    "",
    "Fix, from packages/vue/:",
    "",
    "  npm run gen:error-landing      # regenerate the artifact at this version",
    `  git add ${REL_ARTIFACT}`,
    "",
    "Then commit it. Whether package.json belongs in that commit depends on where the",
    "mismatch came from:",
    "  - the bump is uncommitted in this worktree -> commit BOTH files together (the",
    "    release-PR shape: package.json and its embedded artifact stamp move as one);",
    "  - HEAD already declares this version and the artifact lags -> the bump landed",
    "    without the stamp; commit the artifact as a follow-up.",
    "",
    "A bump made through `npm version` runs this restamp by itself (package.json's",
    "`version` script) — a version that reached the tree any other way needs it by hand.",
    "",
  ].join("\n"),
);
process.exit(1);
