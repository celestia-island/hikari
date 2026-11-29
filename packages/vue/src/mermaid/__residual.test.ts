// @vitest-environment happy-dom
// R-measurement: do caption chips actually intersect node boxes today?
import { describe, expect, it } from "vitest";
import { buildBoardModel, EDGE_LABEL_FONT, EDGE_LABEL_MAX_W, heuristicTextWidth, type MeasureText } from "./layout";
import { wasmMermaidEngine, mermaidReady } from "./wasmEngine";

const measure: MeasureText = (text, size, opts) => heuristicTextWidth(text, size, opts);

/** The chip box a caption paints: labelW (capped) + chip chrome 18px wide,
 *  centered on the band midpoint; 18px tall. */
function chipBox(midX: number, midY: number, labelW: number): { x: number; y: number; w: number; h: number } {
  const w = Math.min(labelW, EDGE_LABEL_MAX_W) + 2 * (8 + 1);
  return { x: midX - w / 2, y: midY - 9, w, h: 18 };
}

function overlap(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

describe("residual measurement", () => {
  it("TD: measures chip vs same-rank sibling boxes", async () => {
    await mermaidReady;
    const long = "a fairly long caption that exceeds the default rank gap easily";
    const doc = wasmMermaidEngine.parse(`graph TD
    C[client] -->|${long}| S[server]
    C --> L[a moderately long label node]`)!;
    const model = buildBoardModel(doc, measure);
    const nodes = model.nodes.filter((n) => n.kind === "shape").map((n) => ({ id: n.id, x: n.x, y: n.y, w: n.w, h: n.h }));
    const c = nodes.find((n) => n.id === "n:C")!;
    const s = nodes.find((n) => n.id === "n:S")!;
    const l = nodes.find((n) => n.id === "n:L")!;
    const edges = model.edges.filter((e) => e.label);
    const chipMid = { x: (c.x + c.w / 2 + s.x + s.w / 2) / 2, y: (c.y + c.h + s.y) / 2 };
    const chip = chipBox(chipMid.x, chipMid.y, Math.min(measure(long, EDGE_LABEL_FONT), EDGE_LABEL_MAX_W));
    const hits = nodes.filter((n) => overlap(chip, n)).map((n) => n.id);
    console.log("TD chip:", JSON.stringify({ chip: { x: Math.round(chip.x), y: Math.round(chip.y), w: Math.round(chip.w), h: chip.h }, C: { x: c.x, y: c.y, w: c.w, h: c.h }, S: { x: s.x, y: s.y }, L: { x: l.x, y: l.y, w: l.w, h: l.h }, hits, labeledEdges: edges.length }));
    expect(true).toBe(true);
  });

  it("LR ring: measures the back edge caption's chip vs boxes", async () => {
    await mermaidReady;
    const long = "a fairly long caption that exceeds the default rank gap easily";
    const doc = wasmMermaidEngine.parse(`graph LR
    A[alpha] -->|${long}| B[beta]
    B --> A`)!;
    const model = buildBoardModel(doc, measure);
    const nodes = model.nodes.filter((n) => n.kind === "shape").map((n) => ({ id: n.id, x: n.x, y: n.y, w: n.w, h: n.h }));
    const a = nodes.find((n) => n.id === "n:A")!;
    const bb = nodes.find((n) => n.id === "n:B")!;
    const labeled = model.edges.find((e) => e.label)!;
    const chip = chipBox((a.x + a.w / 2 + bb.x + bb.w / 2) / 2, (a.y + a.h + bb.y) / 2, Math.min(measure(long, EDGE_LABEL_FONT), EDGE_LABEL_MAX_W));
    const hits = nodes.filter((n) => overlap(chip, n)).map((n) => n.id);
    console.log("LR-ring chip:", JSON.stringify({ chip: { x: Math.round(chip.x), y: Math.round(chip.y), w: Math.round(chip.w) }, A: { x: a.x, y: a.y }, B: { x: bb.x, y: bb.y }, hits }));
    expect(true).toBe(true);
  });
});
