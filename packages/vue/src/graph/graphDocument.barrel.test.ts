/**
 * graphDocument.barrel.test.ts — the public barrel guard for the graph
 * document reader.
 *
 * Every other test in this slice reaches the module through its own path, so
 * deleting the export lines from `src/index.ts` leaves them passing while an
 * external consumer finds nothing. This file is the one that notices. Same
 * shape as `components/HkCalendarHeatmap.barrel.test.ts`.
 */

import { describe, expect, it } from "vitest";

import * as barrel from "../index";

describe("the public barrel", () => {
  it("exports the reader, the version pin and the two vocabularies", () => {
    expect(typeof barrel.migrateGraphDocument).toBe("function");
    expect(barrel.GRAPH_DOCUMENT_VERSION).toBe(1);
    expect(Array.isArray(barrel.GRAPH_DOCUMENT_MIGRATIONS)).toBe(true);
    expect(barrel.GRAPH_DOCUMENT_MIGRATIONS).toHaveLength(0);
    expect(barrel.GRAPH_EDGE_STYLES).toEqual(["straight", "bezier", "orthogonal", "spine"]);
    expect(barrel.GRAPH_ANCHOR_MODES).toEqual([
      "center",
      "nearest",
      "top",
      "bottom",
      "left",
      "right",
      "top-left",
      "fan",
    ]);
  });

  it("exports the envelope through the same reader a consumer calls", () => {
    const result = barrel.migrateGraphDocument({
      version: 1,
      nodes: [{ id: "a", x: 0, y: 0, w: 10, h: 10 }],
      edges: [],
      viewport: { x: 0, y: 0, k: 1 },
    });
    expect(result.ok).toBe(true);
  });
});
