// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * symbolRegistry.ts — the domain-injected symbol-path registry.
 *
 * A graph document may override the pictogram that a node key draws with:
 * "the key is `pump`, but paint it with THIS path". The generic half of that
 * is MECHANISM and lives here; the glyph table is domain DATA and stays with
 * the domain.
 *
 *   1. REGISTRATION — `registerSymbols` turns an authored declarations array
 *      into a `key → path` map, applying the two guards below on the way in.
 *      Declarations come off a document, so the array is `unknown`-typed at
 *      that boundary and every entry is validated here rather than trusted
 *      from the caller's types.
 *   2. RESOLUTION — `resolveSymbolPath` answers "the registered override for
 *      this key, else the domain's built-in pictogram". The built-in side is
 *      supplied per call (a record, a `Map`, or a lookup function), so the
 *      registry ships no glyph table and knows no key vocabulary: keys are
 *      plain strings, and a closed node-kind enum, a scene type or any other
 *      domain word never appears in this file.
 *
 * The two guards keep an override from becoming an injection or a
 * document-wide rendering cost:
 *
 *  - **Path data only.** The registered value ends up inside a `<path d>`,
 *    so anything outside the SVG path alphabet is refused and the built-in
 *    pictogram stays. `asset:`-style references die on the same test (the
 *    colon is not a path character) — this module resolves no assets, and a
 *    separate clause would only re-state that.
 *  - **`MAX_SYMBOL_PATH_LENGTH`.** One override fans out to EVERY node of its
 *    key, so a multi-megabyte `d` is a per-node rendering cost. 4096 is
 *    ~13x the longest hand-authored 28×28 glyph and far below anything a
 *    real pictogram needs, so legitimate content never hits the cap.
 *
 * Pure and stateless across calls: `registerSymbols` always builds a fresh
 * map, so two documents — or two renders of one document — cannot leak
 * overrides into each other.
 *
 * The mechanism is lifted from shittim-chest's `scada/symbolRegistry.ts`,
 * whose `buildSymbolOverrides` / `resolveNodePath` / `builtinPath` split it
 * at the same seam. The built-in table there (`topologySymbols`) is the first
 * consumer's domain data and deliberately does NOT travel: chest keeps it and
 * passes it in through the resolution parameter.
 */

/** SVG path-data alphabet: the command letters (`MmLlHhVvCcSsQqTtAaZz`), the
 *  numeric alphabet (digits, sign, exponent, decimal point, comma) and the
 *  grammar's OWN separators — #x20 #x9 #xA #xD, spelled out rather than
 *  `\s`, which would also admit NBSP, `\v` and `\f`: a path built from
 *  those is not the string an SVG parser reads back. Anything else (`<`,
 *  quotes, backticks, `;`, `(`, `url(`, `asset:` — the colon is not a path
 *  character) cannot appear in a `d` attribute and is refused. */
const PATH_DATA = /^[MmLlHhVvCcSsQqTtAaZz0-9eE,.+ \t\n\r-]+$/;

/** A path-data string begins with a moveto command (SVG 1.1 §8.3: "a path
 *  data segment must begin with a moveto"). The alphabet above cannot say
 *  that: `----`, `1.1` and `,,,` are alphabet-legal and are not a path at
 *  all, so a declaration that survives the alphabet is still refused here
 *  instead of registering a glyph that silently renders nothing. */
const PATH_START = /^[Mm]/;

/** Length cap for ONE registered path. One override fans out to every node
 *  of its key; 4096 is ~13x the longest hand-authored 28×28 pictogram and
 *  far below the multi-megabyte `d` strings that would otherwise map
 *  document-wide. Over-long paths are REFUSED (not truncated): a truncated
 *  path is a broken glyph, while a refusal keeps the built-in pictogram. */
export const MAX_SYMBOL_PATH_LENGTH = 4096;

/** The registered overrides: symbol key → sanitized path data. Read-only to
 *  the resolver, mutable at the point of registration. */
export type SymbolOverrides = ReadonlyMap<string, string>;

/** One authored declaration as a document states it: the key whose built-in
 *  pictogram it replaces, plus its raw `svg` path data. Type-narrowed by
 *  `registerSymbols` — the fields are `unknown` because a document is only
 *  schema-validated, never type-checked. */
export interface SymbolDeclaration {
  readonly id?: unknown;
  readonly svg?: unknown;
}

/** The domain's built-in pictograms for the keys a document does not
 *  override. Three shapes, because the fallback belongs to the host and hosts
 *  key their glyphs differently:
 *
 *  - a plain record (`{ pump: "M…" }`) — the common case, a hand-authored
 *    table;
 *  - a `Map` — the same data when it is built up at runtime;
 *  - a lookup function — a host whose glyphs are already behind a resolver
 *    with its own internal fallback (chest's `topologySymbolPath`).
 *
 *  Both TABLE shapes are guarded the same way: the stored value has to be a
 *  string, so a table built from dynamic data cannot hand a number (or a
 *  function) to a `d` attribute. They differ only in where a value may come
 *  from — a record is read through its OWN data properties (the prototype
 *  chain would otherwise hand `toString` / `constructor` to the attribute,
 *  and a polluted `Object.prototype` would become a pictogram for every key),
 *  while a `Map` carries no prototype-chain hazard to defend against.
 *  `undefined` means "this domain has no glyph for that key".
 *
 *  A lookup FUNCTION is the one shape without guards: it is host code
 *  answering for itself, and its return value is trusted as given. A host that
 *  wants the table guarantees must pass a record or a `Map` (spelling its
 *  generic fallback out in the table) instead of a function. */
export type SymbolPathSource =
  | Readonly<Record<string, string | undefined>>
  | ReadonlyMap<string, string>
  | ((key: string) => string | undefined);

/** A glyph has to be a string. Both table shapes declare string values, but a
 *  host can build its table from dynamic data (a record mutated after
 *  construction, an `any`-typed loader filling a `Map`), so the runtime check
 *  is the honest one — and it is the SAME check for both, which is what keeps
 *  resolution shape-independent. */
function asPath(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** Read `key` out of the domain's built-in source. A record answers through
 *  its own data properties only; a `Map` or a function is asked directly. */
function builtinOf(source: SymbolPathSource, key: string): string | undefined {
  if (typeof source === "function") return source(key);
  if (source instanceof Map) return asPath(source.get(key));
  // The OWN descriptor IS the guard: `getOwnPropertyDescriptor` answers
  // `undefined` for an inherited member, so neither a prototype chain nor a
  // polluted `Object.prototype` can answer for a key at all. An accessor is
  // not a glyph either — only a data property carries a `value` to draw with.
  return asPath(Object.getOwnPropertyDescriptor(source, key)?.value);
}

/**
 * Turn an authored declarations array into the override map of a document.
 *
 * Refused on the way in (the entry is dropped, the loop continues — one bad
 * declaration never costs the rest of the document):
 *
 *  - a `svg` that is not a string, is blank after trimming, is longer than
 *    `MAX_SYMBOL_PATH_LENGTH`, is outside the path-data alphabet, or does not
 *    start with a moveto command;
 *  - an `id` that is not a non-empty string.
 *
 * Accepted entries are stored trimmed, keyed verbatim: the key is whatever
 * the document (or the host's schema) called the symbol, and `resolveSymbolPath`
 * compares it literally. A key the host never produces is inert data, not an
 * error — filtering it would need a runtime copy of the host's key set, which
 * is exactly the domain knowledge this module refuses to hold.
 *
 * A repeated key keeps the LAST declaration (map-write order), so a document
 * can layer a later override over an earlier one.
 *
 * The input is `unknown` on purpose: it is a document field, and hand-built
 * documents reach this function too. A non-array yields an empty map and
 * never throws; non-object entries are skipped rather than read into.
 */
export function registerSymbols(declarations: unknown): Map<string, string> {
  const overrides = new Map<string, string>();
  if (!Array.isArray(declarations)) return overrides;
  for (const entry of declarations) {
    if (entry === null || typeof entry !== "object") continue;
    const { id, svg } = entry;
    if (typeof id !== "string" || id.length === 0) continue;
    if (typeof svg !== "string") continue;
    const path = svg.trim();
    if (path.length === 0 || path.length > MAX_SYMBOL_PATH_LENGTH) continue;
    if (!PATH_START.test(path) || !PATH_DATA.test(path)) continue;
    overrides.set(id, path);
  }
  return overrides;
}

/**
 * The path data for `key`: the document's registered override when one
 * exists, else the DOMAIN's built-in pictogram.
 *
 * The two sides are deliberately asymmetric. An override is DOCUMENT input —
 * untrusted, guarded by `registerSymbols` before it is ever stored. A
 * built-in is HOST code with its own glyph table, so it is trusted as given
 * and not re-sanitized here; a host that wants the same guards on it can run
 * its table through `registerSymbols` first.
 *
 * `undefined` means "neither side has a glyph for this key". The registry
 * does not invent a placeholder — what an un-glyphed key should look like is a
 * domain decision, so the caller picks its own fallback glyph (the first
 * consumer's `topologySymbolPath` already falls back internally and never
 * returns `undefined`).
 */
export function resolveSymbolPath(
  key: string,
  overrides: SymbolOverrides,
  builtins: SymbolPathSource,
): string | undefined {
  const override = overrides.get(key);
  if (override !== undefined) return override;
  return builtinOf(builtins, key);
}
