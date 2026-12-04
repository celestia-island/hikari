// Types for scripts/stamp-error-landing-version.mjs — the npm `version`
// hook that keeps the committed error-landing artifact's provenance marker
// in step with packages/vue/package.json. The drift test
// (src/errorReporting/errorLandingStandalone.test.ts) drives the swap on the
// committed artifact; vue-tsc has no JS sources in its program, so this
// declaration is what keeps that import typed — the same seam
// `build-error-landing.d.mts` gives the generator.

/** `<version>` field of the provenance marker, or `null` when absent. */
export declare function provenanceVersion(html: string): string | null;

/**
 * Rewrite the version field of the artifact's provenance marker
 * (`<meta name="hk-error-landing" content="v<island> <version> <sha>">`),
 * leaving every other byte alone. Throws when the marker is missing — a
 * silent no-op would leave a stale artifact to fail the release lane.
 */
export declare function restampProvenance(html: string, version: string): string;
