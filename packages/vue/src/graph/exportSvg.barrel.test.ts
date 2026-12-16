/**
 * exportSvg.barrel.test.ts — the public barrel guard for the graph exporter.
 *
 * Every other test in this slice reaches the module through its own path, so
 * deleting the export lines from `src/index.ts` leaves them passing while an
 * external consumer finds nothing. This file is the one that notices. Same
 * shape as `graphDocument.barrel.test.ts` and
 * `theme/solarGlobeMap.export.contract.test.ts`.
 */

import { describe, expect, it } from "vitest";

import * as barrel from "../index";

import {
  GRAPH_SVG_EDGE_FONT_SIZE,
  GRAPH_SVG_EDGE_STROKE_WIDTH,
  GRAPH_SVG_FONT_FAMILY,
  GRAPH_SVG_NAMESPACE,
  GRAPH_SVG_NODE_FONT_SIZE,
  GRAPH_SVG_NODE_RADIUS,
  GRAPH_SVG_NODE_STROKE_WIDTH,
  exportGraphSvg,
  graphSvgViewBox,
} from "./exportSvg";

describe("the public barrel", () => {
  it("exports the exporter and the frame it inverts", () => {
    // MUT:barrel-export-svg-dropped (the `exportGraphSvg` line deleted from the
    // root barrel: the type gate fails first, TS2339 on this line, and the
    // runtime assertion below would fail too)
    expect(barrel.exportGraphSvg).toBe(exportGraphSvg);
    expect(barrel.graphSvgViewBox).toBe(graphSvgViewBox);
  });

  it("exports the defaults a host has to be able to read back", () => {
    // The numbers are the board's own CSS values
    // (`packages/vue/src/styles/theme/scale.scss:33/44` and
    // `packages/vue/src/components/HkBoard.scss:74`); a host that wants an
    // export to match the surface it came from compares against these, so they
    // are public surface.
    expect(barrel.GRAPH_SVG_NODE_RADIUS).toBe(GRAPH_SVG_NODE_RADIUS);
    expect(barrel.GRAPH_SVG_NODE_STROKE_WIDTH).toBe(GRAPH_SVG_NODE_STROKE_WIDTH);
    expect(barrel.GRAPH_SVG_NODE_FONT_SIZE).toBe(GRAPH_SVG_NODE_FONT_SIZE);
    expect(barrel.GRAPH_SVG_EDGE_STROKE_WIDTH).toBe(GRAPH_SVG_EDGE_STROKE_WIDTH);
    expect(barrel.GRAPH_SVG_EDGE_FONT_SIZE).toBe(GRAPH_SVG_EDGE_FONT_SIZE);
    expect(barrel.GRAPH_SVG_FONT_FAMILY).toBe(GRAPH_SVG_FONT_FAMILY);
    expect(barrel.GRAPH_SVG_NAMESPACE).toBe(GRAPH_SVG_NAMESPACE);
    expect([
      barrel.GRAPH_SVG_NODE_RADIUS,
      barrel.GRAPH_SVG_NODE_STROKE_WIDTH,
      barrel.GRAPH_SVG_NODE_FONT_SIZE,
      barrel.GRAPH_SVG_EDGE_STROKE_WIDTH,
      barrel.GRAPH_SVG_EDGE_FONT_SIZE,
    ]).toEqual([4, 1, 10, 1.5, 12]);
    expect(barrel.GRAPH_SVG_FONT_FAMILY).toBe("system-ui, sans-serif");
    expect(barrel.GRAPH_SVG_NAMESPACE).toBe("http://www.w3.org/2000/svg");
  });

  it("serializes a graph through the same function a consumer calls", () => {
    const svg = barrel.exportGraphSvg({
      nodes: [{ id: "a", x: 0, y: 0, w: 100, h: 40, label: "A" }],
      edges: [],
      camera: { x: 0, y: 0, k: 2 },
      viewport: { w: 800, h: 600 },
      theme: {
        nodeFill: "#ffffff",
        nodeStroke: "#336699",
        nodeInk: "#111111",
        edgeStroke: "#888888",
        edgeInk: "#888888",
      },
    });
    expect(svg.startsWith(`<svg xmlns="${GRAPH_SVG_NAMESPACE}" width="800" height="600"`)).toBe(
      true,
    );
    expect(barrel.graphSvgViewBox({ x: 0, y: 0, k: 2 }, { w: 800, h: 600 })).toEqual({
      x: 0,
      y: 0,
      w: 400,
      h: 300,
    });
  });
});
