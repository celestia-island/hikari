import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { HkCountdownNumber } from "./HkCountdownNumber";

/**
 * The package-root EMISSION pin for HkCountdownNumber, read WITHOUT
 * importing the barrel: `import * as barrel from "../index"` drags the
 * mermaid engine (and its gitignored jco bindings) into the suite, so a
 * clean checkout could not load it. The barrel statement itself is the
 * contract a consumer sees — this pins both family spellings.
 */
const here = dirname(fileURLToPath(import.meta.url));

function emittedAliases(): Record<string, string> {
  const source = readFileSync(join(here, "..", "index.ts"), "utf-8");
  const statement = /export\s*\{([^}]*)\}\s*from\s*"(\.\/components\/HkCountdownNumber)"/g;
  const out: Record<string, string> = {};
  for (const match of source.matchAll(statement)) {
    for (const entry of match[1].split(",")) {
      const parts = entry.trim().split(/\s+as\s+/);
      if (parts.length === 2) out[parts[1].trim()] = parts[0].trim();
    }
  }
  return out;
}

describe("the package root re-exports the flip odometer", () => {
  it("exports the component and the H- alias from src/index.ts", () => {
    // MUT:barrel-export-dropped — deleting either line reds this.
    expect(emittedAliases()).toEqual({
      HCountdownNumber: "HkCountdownNumber",
      HkCountdownNumber: "HkCountdownNumber",
    });
  });

  it("ships a named component under HkCountdownNumber", () => {
    expect(HkCountdownNumber.name).toBe("HkCountdownNumber");
  });
});
