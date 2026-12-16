#!/usr/bin/env node
// AI-generated: developed with the DeepSeek Harness agent (model
// DeepSeek-V4.1-Flash) directed and reviewed by langyo — SySL-1.0 §2.3
// disclosure.
//
// Keep the committed error-landing artifact's provenance marker in step
// with `packages/vue/package.json` — mechanically, on every version bump.
//
// WHY THIS EXISTS. The artifact is committed (see
// `build-error-landing.mjs` for the contract) and `errorLandingStandalone
// .test.ts` pins its provenance marker to the package version. A bump that
// does not restamp it is therefore red by construction, and twice in a row
// (npm 0.55.534 and 0.55.538) the release was discovered that way instead
// of being unable to leave that state in the first place:
//
//   0.55.534 — 36f5980f (#1710) bumped package.json alone; the release lane
//              died at the Vitest stage; #1712 restamped; the tag was re-pushed.
//   0.55.538 — 6e6741ee (#1728) repeated it; #1729 restamped.
//   0.55.539 — 6d8d2697 (#1730) finally carried both files in one commit.
//
// `package.json` now carries npm's `version` lifecycle hook
// (`node scripts/stamp-error-landing-version.ts`), which `npm version`
// runs exactly once between writing the new version and creating the
// version commit. Confirmed against npm 11 (`libnpmversion`): `preversion`
// → package.json is written → this `version` hook → `postversion`. A
// failing hook aborts the bump, so the version and its stamp cannot be
// committed apart — the two-file release commit becomes the default
// instead of a step somebody has to remember.
//
// WHAT IT WRITES. Exactly one parenthetical — the version field of
// `<meta name="hk-error-landing" content="v<island> <version> <sha>">`.
// The rest of the artifact is a build product of the page sources, not of
// the version number, so a bump cannot change its bytes and a bounded edit
// is the same change a rebuild would make. The guard is what makes that
// claim safe: the script first REBUILDS in memory and compares the two with
// the provenance marker neutralized (the committed copy still names the old
// version at this point — `npm version` has already written the new one).
// A disagreement means the page sources moved without the artifact being
// regenerated — a staleness no bump caused — and the script refuses to
// paper over it by stamping only the marker. That refusal leaves the tree
// mid-bump (package.json already written), so its message names both ways
// out instead of just saying "bump again".
//
// OUTSIDE `npm version` (a hand edit, `npm version --ignore-scripts`, a
// tool that writes package.json directly) nothing calls this hook, which is
// why `npm run check:error-landing` rehearses it on demand and the release
// lane runs the same check (`npm run check:error-landing`) over the tree it
// is about to publish, and why the drift test names the
// `gen:error-landing` command in its failure message.

import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// `build-error-landing.mjs` is the one driver still in JavaScript (its
// conversion is its own follow-up claim); a .ts module may import a .mjs one under
// type stripping, the reverse direction is the one that does not resolve.
import { ERROR_LANDING_OUTPUT, buildErrorLandingHtml } from "./build-error-landing.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
/** packages/vue — the same root `build-error-landing.mjs` reads from. */
const VUE_DIR = resolve(HERE, "..");
const PKG_PATH = resolve(VUE_DIR, "package.json");

/**
 * Every occurrence of the marker's NAME, whatever shape the rest of the tag
 * has (`v1 0.55.539 <dev>`, a legacy `1.2.3`, reordered attributes, a
 * hand-added duplicate in a comment). The artifact must carry exactly one
 * provenance marker; counting the name — not the shape this script happens
 * to rewrite — is what stops a second, differently-shaped marker from
 * surviving a restamp unnoticed.
 */
const MARKER_NAME_RE = /<meta\s[^>]*name="hk-error-landing"[^>]*>/g;

/**
 * The provenance marker in the shape this generator emits: island contract
 * version, package version, sha. Global so the read paths below agree with
 * {@link MARKER_NAME_RE} about how many markers there are.
 */
const PROVENANCE_RE = /<meta name="hk-error-landing" content="v(\d+) ([^" ]+) ([^"]+)">/g;

/** `<version>` field of the provenance marker, or `null` when absent. */
export function provenanceVersion(html: string): string | null {
  return [...html.matchAll(PROVENANCE_RE)][0]?.[2] ?? null;
}

/** The marker matches of `html` — the artifact carries exactly one. */
function provenanceMatches(html: string): RegExpMatchArray[] {
  return [...html.matchAll(PROVENANCE_RE)];
}

/** `content="v1 0.55.539 <dev>"` → `content="v1 0.55.540 <dev>"`. */
export function restampProvenance(html: string, version: string): string {
  const markers = [...html.matchAll(MARKER_NAME_RE)];
  if (markers.length !== 1) {
    throw new Error(
      `error-landing stamp: the artifact carries ${markers.length} hk-error-landing markers, ` +
        "expected exactly one — regenerate it with `npm run gen:error-landing` instead of " +
        "picking a winner",
    );
  }
  const matches = provenanceMatches(html);
  if (matches.length !== 1) {
    throw new Error(
      "error-landing stamp: the artifact's marker is not in the shape this generator emits " +
        `(<meta name="hk-error-landing" content="v<island> <version> <sha>">) — found ` +
        `${JSON.stringify(markers[0][0])}; regenerate it with \`npm run gen:error-landing\``,
    );
  }
  const [, island, , sha] = matches[0];
  return html.replace(
    PROVENANCE_RE,
    () => `<meta name="hk-error-landing" content="v${island} ${version} ${sha}">`,
  );
}

/** `packages/vue` path as it reads from the repo root, for messages. */
function relVue(path: string): string {
  return path.replace(VUE_DIR + "/", "packages/vue/");
}

async function main(): Promise<void> {
  // The committed artifact always carries `<dev>` as its sha, so its bytes
  // never depend on HEAD (see the generator's determinism contract).
  const version = JSON.parse(readFileSync(PKG_PATH, "utf8")).version;
  const committed = readFileSync(ERROR_LANDING_OUTPUT, "utf8");

  process.stdout.write(
    `error-landing stamp: package version is ${version}, regenerating to verify…\n`,
  );
  const { html: fresh } = await buildErrorLandingHtml();

  // Guard: the rebuild must reproduce the committed bytes once the committed
  // marker's version field is swapped to the package version — anything else
  // means the page sources moved without the artifact being regenerated.
  // Judge it by comparing the two on equal footing (both normalized to a
  // neutral version), never by assuming the committed file is already
  // stamped: at the moment npm hands us the new version, it is NOT.
  //
  // Both sides are also required to carry exactly ONE marker by NAME. The
  // normalization below erases whatever it matches, so a second marker in
  // another shape would normalize to nothing on both sides and pass — the
  // uniqueness assertion is what keeps that from being a false green.
  if (
    [...fresh.matchAll(MARKER_NAME_RE)].length !== 1 ||
    [...committed.matchAll(MARKER_NAME_RE)].length !== 1
  ) {
    throw new Error(
      "error-landing stamp: the artifact (committed or fresh) does not carry exactly one " +
        "hk-error-landing marker — regenerate it with `npm run gen:error-landing`",
    );
  }
  const versionNeutral = (html: string): string => html.replace(PROVENANCE_RE, "__MARKER__");
  if (versionNeutral(fresh) !== versionNeutral(committed)) {
    throw new Error(
      "error-landing stamp: the committed artifact is NOT the current version of a fresh " +
        "build — the page sources moved without the artifact being regenerated.\n" +
        `The bump already wrote ${version} into packages/vue/package.json; this tree is now ` +
        "mid-bump (package.json ahead of the artifact). Recover with either:\n" +
        "  npm run gen:error-landing   # regenerate at the new version, then commit both files\n" +
        "  git checkout -- packages/vue/package.json   # abandon this bump, fix the sources first",
    );
  }
  if (provenanceVersion(committed) === version) {
    process.stdout.write("error-landing stamp: artifact already carries the package version\n");
    return;
  }

  const expected = restampProvenance(committed, version);
  writeFileSync(ERROR_LANDING_OUTPUT, expected, "utf8");
  process.stdout.write(
    `error-landing stamp: wrote ${relVue(ERROR_LANDING_OUTPUT)} ` +
      `(provenance v${provenanceMatches(expected)[0][1]} ${version})\n`,
  );
}

// `realpath` so a symlinked invocation still runs: comparing the raw argv
// path against `import.meta.url` (the real path) would silently no-op — the
// same "looks wired, does nothing" failure this script exists to remove.
const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === new URL(`file://${realpathSync(resolve(process.argv[1]))}`).href;

if (invokedDirectly) {
  await main();
}
