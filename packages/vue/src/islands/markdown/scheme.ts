/**
 * The dangerous-URL rule — ONE definition, shared by the island and by
 * `runtime/hyperlink.ts`.
 *
 * WHY THIS FILE EXISTS. The island must not import from the Vue package (it has
 * to load in a plain Node realm for the contract gate), and `hyperlink.ts` is a
 * general-purpose module that has nothing to do with markdown. So the predicate
 * was duplicated, and a `drift.test.ts` was written to keep the two copies
 * honest. The reviewer's measurement showed what a drift TEST can and cannot do:
 * with the scheme set hard-coded inside that test, adding `|jar` to ONE copy left
 * all 21 assertions green while the two predicates already disagreed about
 * `jar:`. A test that samples a fixed list cannot see a set grow.
 *
 * So the rule is no longer duplicated: it lives here, this file imports nothing,
 * and BOTH consumers import it. There is nothing left to drift. It is its own
 * module rather than a block inside `index.ts` so that importing it does not pull
 * the markdown engines towards non-markdown callers — `hyperlink.ts` is used by
 * ordinary components.
 */

/**
 * The schemes that execute script or reach local files if a browser navigates to
 * them.
 *
 * `blob:` and `filesystem:` are here because a blob minted by the page is
 * same-origin HTML, and one click away from running script in it. A legitimate
 * download should carry `download`, not ride a hyperlink.
 *
 * Exported as a LIST (not only baked into a regex) so a caller can enumerate it
 * — that is what lets a test assert agreement over the whole set instead of over
 * a sample of it.
 */
export const DANGEROUS_SCHEMES = [
  "javascript",
  "vbscript",
  "data",
  "file",
  "blob",
  "filesystem",
] as const;

const DANGEROUS_SCHEME_PATTERN = new RegExp("^(?:" + DANGEROUS_SCHEMES.join("|") + ")$");

/** The scheme a URL declares, lowercased, or `null` when it declares none. */
export function schemeOf(candidate: string): string | null {
  const match = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(candidate.trim());
  return match?.[1]?.toLowerCase() ?? null;
}

/**
 * True when `href` would execute script (or reach local files) if a browser
 * navigated to it.
 *
 * Never true for http(s)/mailto/tel/relative/fragment, and never true for a
 * custom scheme such as `vscode:` — those keep flowing to the host's coordinator,
 * which decides what to do with them.
 */
export function isDangerousUrl(href: string): boolean {
  if (typeof href !== "string") return false;
  const direct = schemeOf(href);
  if (direct !== null) return DANGEROUS_SCHEME_PATTERN.test(direct);
  // No clean scheme at the front: re-test after removing what engines skip (a
  // tab, newline or NUL inside the scheme is dropped by the parser).
  const squeezed = schemeOf(href.replace(/[\u0000-\u0020]/g, ""));
  return squeezed !== null && DANGEROUS_SCHEME_PATTERN.test(squeezed);
}
