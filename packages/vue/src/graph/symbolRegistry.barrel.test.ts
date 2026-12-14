// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * The public barrel guard for the graph layer's symbol registry.
 *
 * `symbolRegistry.test.ts` reaches the module through "./symbolRegistry"; a
 * dropped line in `index.ts` is invisible to it and to every host of this
 * repo, and would only surface as a deep-import in the first consumer (whose
 * renderer lives in another repository entirely — a `../../lib/…` style import
 * there is exactly the fork this layer exists to prevent). The three types
 * ride the same file: each is imported from the BARREL and used below, so a
 * dropped `export type` turns vue-tsc red here.
 */
import { describe, expect, it } from "vitest";

import * as barrel from "../index";
import type { SymbolDeclaration, SymbolOverrides, SymbolPathSource } from "../index";
import {
  MAX_SYMBOL_PATH_LENGTH as directMax,
  registerSymbols as directRegister,
  resolveSymbolPath as directResolve,
} from "./symbolRegistry";

const source: SymbolPathSource = { pump: "M0 0" };
const declarations: SymbolDeclaration[] = [{ id: "pump", svg: "M1 1" }];
const overrides: SymbolOverrides = directRegister(declarations);

describe("the public barrel", () => {
  it("exports the symbol registry from the package root", () => {
    // MUT:barrel-symbol-registry-dropped — a consumer must never deep-import
    // the graph layer; the barrel is the only entry it is allowed to use.
    expect(barrel.registerSymbols).toBe(directRegister);
    expect(barrel.resolveSymbolPath).toBe(directResolve);
    expect(barrel.MAX_SYMBOL_PATH_LENGTH).toBe(directMax);
    // The cap is a host-facing number, so it is pinned to its literal value as
    // well as to the module: a silent drift changes which authored documents
    // validate after an upgrade.
    // MUT:symbol-cap-drift
    expect(barrel.MAX_SYMBOL_PATH_LENGTH).toBe(4096);
  });

  it("resolves through the barrel exactly as through the module", () => {
    expect(overrides.get("pump")).toBe("M1 1");
    const r = barrel.registerSymbols(declarations);
    expect(barrel.resolveSymbolPath("pump", r, source)).toBe("M1 1");
    expect(barrel.resolveSymbolPath("tank", r, { tank: "M2 2" })).toBe("M2 2");
    expect(barrel.resolveSymbolPath("tank", r, source)).toBeUndefined();
  });
});
