// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * symbolRegistry.test.ts — the domain-injected symbol-path registry.
 *
 * The mechanism came up from shittim-chest's `scada/symbolRegistry.test.ts`;
 * the judgements migrated verbatim, and the cases the first host could not
 * express (its `NodeKind` enum made half of them unreachable) are added here
 * because a registry with no domain vocabulary has to defend itself.
 *
 * The `MUT:` ids name the rows of the PR's mutation table — each one is a
 * source edit that must turn a NAMED test below red.
 */
import { describe, expect, it } from "vitest";

import {
  MAX_SYMBOL_PATH_LENGTH,
  registerSymbols,
  resolveSymbolPath,
  type SymbolDeclaration,
  type SymbolPathSource,
} from "./symbolRegistry";

/** Two unrelated glyph vocabularies. The registry must know NEITHER: a
 *  domain-free mechanism resolves one overrides map against any number of
 *  key sets, which is what the first host could not demonstrate while its
 *  built-in table was an import. */
const DOMAIN_A: Readonly<Record<string, string>> = {
  pump: "M4 14 h20 v8 h-20 Z",
  tank: "M2 2 h44 v20 Z",
};
const DOMAIN_B: Readonly<Record<string, string>> = {
  smoke: "M0 0 L8 8",
};

/** An alphabet-legal path-data string of exactly `length` characters, with
 *  no leading or trailing whitespace: the registry trims before it measures, so
 *  a helper that ended mid-command would hand a "too long" fixture that is
 *  already short by the time the cap sees it. */
function pathOfLength(length: number): string {
  const unit = "M0 0 L1 1 ";
  const out = unit.repeat(Math.ceil(length / unit.length)).slice(0, length);
  const padded = out.trimEnd().padEnd(length, "0");
  expect(padded).toHaveLength(length);
  return padded;
}

/** The declarations a document states, in the registry's own input shape. */
function declarations(...items: SymbolDeclaration[]): unknown {
  return items;
}

describe("registerSymbols — registration", () => {
  it("maps a key-named declaration to its sanitized path", () => {
    // MUT:symbol-register — dropping the `overrides.set` call (or ignoring the
    // declarations) leaves the map empty and every node renders built-in.
    const r = registerSymbols(declarations({ id: "pump", svg: "M4 14 h20 v8 h-20 Z" }));
    expect(r.get("pump")).toBe("M4 14 h20 v8 h-20 Z");
  });

  it("is domain-free: one overrides map resolves against any key set", () => {
    // MUT:symbol-domain-injection — the registry holds no glyph table and no
    // key vocabulary, so the same map has to work for two hosts whose keys
    // have nothing in common.
    const r = registerSymbols(
      declarations({ id: "pump", svg: "M1 1 L2 2" }, { id: "tank", svg: "M3 3 L4 4" }),
    );
    expect(resolveSymbolPath("pump", r, DOMAIN_A)).toBe("M1 1 L2 2");
    expect(resolveSymbolPath("tank", r, DOMAIN_A)).toBe("M3 3 L4 4");
    expect(resolveSymbolPath("smoke", r, DOMAIN_B)).toBe("M0 0 L8 8");
    expect(resolveSymbolPath("pump", r, DOMAIN_B)).toBe("M1 1 L2 2");
  });

  it("keeps the LAST declaration of a repeated key", () => {
    // MUT:symbol-last-wins — a document layers a later override over an
    // earlier one; keeping the first instead inverts the layering.
    const r = registerSymbols(
      declarations({ id: "pump", svg: "M0 0" }, { id: "pump", svg: "M9 9" }),
    );
    expect(r.get("pump")).toBe("M9 9");
    expect(r.size).toBe(1);
  });

  it("stores the path trimmed and drops a whitespace-only one", () => {
    // MUT:symbol-trim — without the trim the stored value carries the padding
    // into the `d` attribute; without the blank check a padding-only `svg`
    // registers as an empty glyph.
    const r = registerSymbols(
      declarations(
        { id: "pump", svg: "  M0 0 L4 4\n" },
        { id: "tank", svg: " \t \n" },
      ),
    );
    expect(r.get("pump")).toBe("M0 0 L4 4");
    expect(r.has("tank")).toBe(false);
  });

  it("builds a fresh map per call (no state carried across documents)", () => {
    // MUT:symbol-state — a module-level accumulator would leak one document's
    // overrides into the next one rendered in the same process.
    const first = registerSymbols(declarations({ id: "pump", svg: "M0 0" }));
    const second = registerSymbols(declarations({ id: "tank", svg: "M1 1" }));
    expect(first.has("tank")).toBe(false);
    expect(second.has("pump")).toBe(false);
    expect(first).not.toBe(second);
  });

  it("refuses a blank or non-string id instead of registering under it", () => {
    // MUT:symbol-id-guard — an empty key can never be looked up, and a
    // non-string id would otherwise be stored as a key a lookup cannot hit.
    const r = registerSymbols(
      declarations(
        { id: "", svg: "M0 0" },
        { id: 42, svg: "M0 0" },
        { svg: "M0 0" },
        { id: "ok", svg: "M0 0" },
      ),
    );
    expect(r.size).toBe(1);
    expect(r.has("ok")).toBe(true);
  });
});

describe("registerSymbols — the path-data guard", () => {
  it("refuses svg that is not pure path data (tags, quotes, url, asset, CSS)", () => {
    // MUT:symbol-sanitize — the value lands in a `<path d>` attribute; without
    // the alphabet test every one of these is registered and rendered.
    const r = registerSymbols(
      declarations(
        { id: "tag", svg: "<path d='M0 0'/>" },
        { id: "quote", svg: 'M0 0" onload="alert(1)' },
        { id: "url", svg: "M0 0 L4 4;url(evil)" },
        { id: "asset", svg: "asset:svg/tank.svg" },
        { id: "js", svg: "javascript:alert(1)" },
        { id: "backtick", svg: "M0 0`x" },
        { id: "ok", svg: "M0 0 L4,4 L8 8Z" },
      ),
    );
    for (const id of ["tag", "quote", "url", "asset", "js", "backtick"]) {
      expect(r.has(id), id).toBe(false);
    }
    expect(r.get("ok")).toBe("M0 0 L4,4 L8 8Z");
  });

  it("refuses separators the SVG grammar does not have", () => {
    // MUT:symbol-separators — `\s` (the ten-way shorthand) would also admit
    // NBSP, `\v` and `\f`; those are not the characters an SVG parser reads
    // back, so the glyph would be silently wrong.
    const r = registerSymbols(
      declarations(
        { id: "nbsp", svg: "M0 0\u00a0L4 4" },
        { id: "vtab", svg: "M0 0\u000bL4 4" },
        { id: "formfeed", svg: "M0 0\u000cL4 4" },
        { id: "newline", svg: "M0 0\nL4 4" },
      ),
    );
    for (const id of ["nbsp", "vtab", "formfeed"]) expect(r.has(id), id).toBe(false);
    expect(r.get("newline")).toBe("M0 0\nL4 4");
  });

  it("refuses a string that is not a path at all", () => {
    // MUT:symbol-not-a-path — the alphabet alone admits `----`, `1.1` and
    // `,,,`, none of which is a path; they would register a glyph that
    // renders nothing, which is worse than the built-in pictogram.
    const r = registerSymbols(
      declarations(
        { id: "dashes", svg: "----" },
        { id: "digits", svg: "1.1" },
        { id: "commas", svg: ",,," },
        { id: "relative", svg: "m0 0 l4 4" },
        { id: "absolute", svg: "M0 0 L4 4" },
      ),
    );
    for (const id of ["dashes", "digits", "commas"]) expect(r.has(id), id).toBe(false);
    // Both moveto spellings are legal as the FIRST command.
    expect(r.get("relative")).toBe("m0 0 l4 4");
    expect(r.get("absolute")).toBe("M0 0 L4 4");
  });

  it("refuses an over-long path and keeps one exactly at the cap", () => {
    // MUT:symbol-length — without the cap a 4 KiB+ `d` fans out to every node
    // of the key. The boundary is pinned on BOTH sides: a cap that also
    // refuses the last legal character would be a regression of its own.
    // MUT:symbol-cap-drift — the boundary alone says "whatever the constant
    // is"; the cap VALUE is host-facing (authored documents are validated
    // against it), so the literal is pinned here too.
    expect(MAX_SYMBOL_PATH_LENGTH).toBe(4096);
    const atCap = pathOfLength(MAX_SYMBOL_PATH_LENGTH);
    const overCap = pathOfLength(MAX_SYMBOL_PATH_LENGTH + 1);
    const r = registerSymbols(
      declarations(
        { id: "at-cap", svg: atCap },
        { id: "over-cap", svg: overCap },
      ),
    );
    expect(r.get("at-cap")).toBe(atCap);
    expect(r.has("over-cap")).toBe(false);
  });
});

describe("registerSymbols — the document boundary", () => {
  it("a non-array input yields an empty map without throwing", () => {
    // MUT:symbol-array-guard — a document field that failed validation
    // upstream, or a hand-built document, reaches this function directly;
    // `for…of` over 42 would throw and take the whole render down.
    for (const bad of [42, "M0 0", {}, null, undefined, true]) {
      expect(registerSymbols(bad).size, String(bad)).toBe(0);
    }
  });

  it("skips non-object and partially-typed entries instead of throwing", () => {
    // MUT:symbol-entry-guard — `entry.svg` off `null` / a string / a number
    // throws; one rotten declaration must not cost the rest of the document.
    const rotten: unknown[] = [
      null,
      "M0 0",
      42,
      { id: "numeric", svg: 42 },
      { id: "nested", svg: { d: "M0 0" } },
      { id: "nullish", svg: null },
      { id: "ok", svg: "M0 0" },
    ];
    const r = registerSymbols(rotten);
    expect(r.size).toBe(1);
    expect(r.get("ok")).toBe("M0 0");
  });
});

describe("resolveSymbolPath — resolution", () => {
  it("prefers the registered override for the same key", () => {
    // MUT:symbol-override-wins — the override must win over the built-in, and
    // only for its own key.
    const r = registerSymbols(declarations({ id: "pump", svg: "M1 1 L2 2" }));
    expect(resolveSymbolPath("pump", r, DOMAIN_A)).toBe("M1 1 L2 2");
    expect(resolveSymbolPath("tank", r, DOMAIN_A)).toBe(DOMAIN_A.tank);
    // Idempotent and byte-identical: two calls, same answer.
    expect(resolveSymbolPath("tank", r, DOMAIN_A)).toBe(DOMAIN_A.tank);
  });

  it("falls back to the domain's built-in when nothing overrides", () => {
    // MUT:symbol-fallback — resolving only the override map leaves every
    // non-overridden node without a glyph.
    const empty = registerSymbols(declarations());
    expect(resolveSymbolPath("pump", empty, DOMAIN_A)).toBe(DOMAIN_A.pump);
    expect(empty.size).toBe(0);
  });

  it("reads the built-in source as a record, a Map or a function", () => {
    // MUT:symbol-source-shapes — a host keys its glyphs its own way; all
    // three shapes must answer identically.
    const empty = registerSymbols(declarations());
    const asRecord: SymbolPathSource = DOMAIN_A;
    const asMap: SymbolPathSource = new Map(Object.entries(DOMAIN_A));
    const asFunction: SymbolPathSource = (key: string) => DOMAIN_A[key];
    expect(resolveSymbolPath("pump", empty, asRecord)).toBe(DOMAIN_A.pump);
    expect(resolveSymbolPath("pump", empty, asMap)).toBe(DOMAIN_A.pump);
    expect(resolveSymbolPath("pump", empty, asFunction)).toBe(DOMAIN_A.pump);
  });

  it("returns undefined when neither side has a glyph (no invented default)", () => {
    // MUT:symbol-no-invented-default — a placeholder glyph invented here would
    // render a domain-less shape on every unknown key and hide the gap.
    const empty = registerSymbols(declarations());
    expect(resolveSymbolPath("unknown-key", empty, DOMAIN_A)).toBeUndefined();
    expect(resolveSymbolPath("unknown-key", empty, new Map())).toBeUndefined();
    expect(resolveSymbolPath("unknown-key", empty, () => undefined)).toBeUndefined();
  });

  it("never reads a prototype member as a glyph", () => {
    // MUT:symbol-proto-leak — reading the record through the prototype chain
    // hands `Object.prototype.toString` (a function) to a `d` attribute, and a
    // polluted prototype would become a pictogram for every key.
    const empty = registerSymbols(declarations());
    for (const key of ["toString", "constructor", "valueOf", "__proto__", "hasOwnProperty"]) {
      expect(resolveSymbolPath(key, empty, {}), key).toBeUndefined();
      expect(resolveSymbolPath(key, empty, { [key]: "M0 0" }), key).toBe("M0 0");
    }
    // MUT:symbol-proto-leak — the inheritance shape the string check CANNOT
    // catch: a STRING reached through the prototype chain. Only the
    // own-property guard refuses it, so this pair is what goes red when that
    // guard is weakened (the function members above are already refused by
    // `typeof` alone).
    const inherited = Object.create({ pump: "M9 9" });
    expect(inherited.pump).toBe("M9 9");
    expect(resolveSymbolPath("pump", empty, inherited)).toBeUndefined();
  });

  it("ignores a built-in member that is not a string", () => {
    // MUT:symbol-source-type — a record is host code, but a host can still
    // build it wrongly (`{ pump: 42 }`); the resolver answers `undefined`
    // rather than handing a non-string to a `d` attribute.
    const empty = registerSymbols(declarations());
    // A host table built from dynamic data: the type says `string`, the value
    // is not. Mutating after construction keeps the fixture honest without a
    // cast — and this file is inside the `vue-tsc` program, so a fixture that
    // did not type-check would be a red gate, not a red test.
    const wrong: SymbolPathSource = { pump: "M0 0" };
    Object.assign(wrong, { pump: 42 });
    expect(resolveSymbolPath("pump", empty, wrong)).toBeUndefined();
    // MUT:symbol-source-type — the `Map` shape answers the SAME way for the
    // same stored value, so the table guards are shape-independent rather than
    // a property of the record branch. `Map.prototype.set.call` is the untyped
    // door an `any`-typed loader walks; the assertion after it proves the
    // number really did land in the map.
    const wrongMap = new Map<string, string>([["pump", "M0 0"]]);
    Map.prototype.set.call(wrongMap, "pump", 42);
    expect(typeof wrongMap.get("pump")).toBe("number");
    expect(resolveSymbolPath("pump", empty, wrongMap)).toBeUndefined();
  });

  it("does not mutate the overrides it is given", () => {
    // A resolver that wrote back (e.g. caching the built-in into the map)
    // would turn one document's render into the next one's defaults.
    const r = registerSymbols(declarations({ id: "pump", svg: "M1 1 L2 2" }));
    resolveSymbolPath("tank", r, DOMAIN_A);
    resolveSymbolPath("unknown-key", r, DOMAIN_A);
    expect([...r.keys()]).toEqual(["pump"]);
    expect(r.get("pump")).toBe("M1 1 L2 2");
  });
});
