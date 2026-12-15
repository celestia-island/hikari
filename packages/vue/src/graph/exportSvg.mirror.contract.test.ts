/**
 * exportSvg.mirror.contract.test.ts — the exporter's routes ARE the board's.
 *
 * `exportSvg.ts` cannot call HkBoard's edge pass (it is not exported), so the
 * anchor / tangent / style pass there is a MIRROR of `HkBoard.tsx`'s own
 * `edgePaths` computed. A mirror nobody compares drifts silently: the probe
 * behind this file changed ONE line of that pass —
 * `unitToward(a, viaCenters[0] ?? b)` became `unitToward(a, b)` — and every
 * unit test in this slice stayed green while the exported curve moved.
 *
 * So this file mounts the real board and compares the two strings, model by
 * model — plus the caption anchor each route carries, which derives from the
 * very same control points, in edge order (one row carries two captions so the
 * ORDER is pinned as well as the numbers). It is the only place that can say "the export
 * draws what the board draws": each row names one routing feature, and a
 * feature that stops being mirrored fails its own row.
 *
 * The tangent pass has TWO halves: `leave` (what the route exits its source
 * along) and `arrive` (what it enters its target along). Both are only
 * consulted when an anchor sits on a CORNER — an interior border point names
 * its side unambiguously — so the table needs a corner anchor on the source
 * side AND one on the target side, each with a via in the route.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import HkBoard from "../components/HkBoard";
import {
  exportGraphSvg,
  type GraphSvgEdge,
  type GraphSvgNode,
  type GraphSvgTheme,
} from "./exportSvg";

const VIEW_W = 800;
const VIEW_H = 600;

/** The five colors a document cannot inherit — irrelevant to a `d`, required
 *  by the exporter. */
const THEME: GraphSvgTheme = {
  nodeFill: "#ffffff",
  nodeStroke: "#336699",
  nodeInk: "#111111",
  edgeStroke: "#888888",
  edgeInk: "#888888",
};

interface MirrorModel {
  /** What routing feature this row pins. */
  name: string;
  nodes: GraphSvgNode[];
  edges: GraphSvgEdge[];
}

/**
 * The routing surface, one row per feature: the four styles, the default
 * style, both anchor families (border picks and the fan spread), a route
 * through a hidden junction, a route through two junctions on a bezier, and
 * the rectangle geometry every anchor is computed from.
 */
const MODELS: MirrorModel[] = [
  {
    name: "a straight route between two boxes on one row",
    nodes: [
      { id: "a", x: 0, y: 0, w: 100, h: 40 },
      { id: "b", x: 200, y: 0, w: 100, h: 40 },
    ],
    edges: [{ id: "ab", from: "a", to: "b", style: "straight" }],
  },
  {
    name: "the default style (an orthogonal elbow)",
    nodes: [
      { id: "a", x: 40, y: 20, w: 120, h: 50 },
      { id: "b", x: 300, y: 180, w: 120, h: 50 },
    ],
    edges: [{ id: "ab", from: "a", to: "b", label: "elbow" }],
  },
  {
    name: "a bezier anchored top -> bottom (the border-normal tangents)",
    nodes: [
      { id: "a", x: 0, y: 0, w: 100, h: 40 },
      { id: "b", x: 200, y: 0, w: 100, h: 40 },
    ],
    edges: [
      {
        id: "ab",
        from: "a",
        to: "b",
        style: "bezier",
        anchorFrom: "top",
        anchorTo: "bottom",
        label: "to b",
      },
    ],
  },
  {
    name: "a vertical-first spine",
    nodes: [
      { id: "a", x: 0, y: 0, w: 100, h: 40 },
      { id: "b", x: 220, y: 160, w: 100, h: 40 },
    ],
    edges: [{ id: "ab", from: "a", to: "b", style: "spine" }],
  },
  {
    name: "an orthogonal route through a hidden zero-size junction",
    nodes: [
      { id: "s", x: 0, y: 0, w: 40, h: 20 },
      { id: "j", x: 100, y: 100, w: 0, h: 0, hidden: true },
      { id: "t", x: 200, y: 200, w: 40, h: 20 },
    ],
    edges: [{ id: "st", from: "s", to: "t", via: ["j"] }],
  },
  {
    name: "a fan spread from one source over three edges",
    nodes: [
      { id: "hub", x: 0, y: 120, w: 100, h: 40 },
      { id: "n1", x: 260, y: 0, w: 80, h: 30 },
      { id: "n2", x: 260, y: 120, w: 80, h: 30 },
      { id: "n3", x: 260, y: 240, w: 80, h: 30 },
    ],
    // Two of the three carry a caption: the caption comparison below then has
    // more than one entry per model, so a swapped chip ORDER shows up too.
    edges: [
      { id: "h1", from: "hub", to: "n1", anchorFrom: "fan", label: "up" },
      { id: "h2", from: "hub", to: "n2", anchorFrom: "fan" },
      { id: "h3", from: "hub", to: "n3", anchorFrom: "fan", label: "down" },
    ],
  },
  {
    name: "nearest anchors on a diagonal pair",
    nodes: [
      { id: "a", x: 0, y: 0, w: 120, h: 60 },
      { id: "b", x: 240, y: 200, w: 120, h: 60 },
    ],
    edges: [
      { id: "ab", from: "a", to: "b", style: "straight", anchorFrom: "nearest", anchorTo: "nearest" },
    ],
  },
  {
    name: "center anchors on a vertical pair (the degenerate-ray branch)",
    nodes: [
      { id: "a", x: 0, y: 0, w: 100, h: 40 },
      { id: "b", x: 0, y: 200, w: 100, h: 40 },
    ],
    edges: [{ id: "ab", from: "a", to: "b", style: "bezier" }],
  },
  {
    // The ONE case where the leave tangent depends on a via: a corner anchor
    // sits on two borders at once, and `outward` (the direction of the first
    // leg) breaks the tie. A pass that reaches for the TARGET instead of the
    // first junction picks the other border and draws a different curve.
    name: "a bezier leaving a corner anchor (the tie-breaking tangent)",
    nodes: [
      { id: "a", x: 0, y: 0, w: 80, h: 40 },
      { id: "j", x: 0, y: 160, w: 0, h: 0, hidden: true },
      { id: "b", x: 240, y: 100, w: 80, h: 40 },
    ],
    edges: [
      {
        id: "ab",
        from: "a",
        to: "b",
        via: ["j"],
        style: "bezier",
        anchorFrom: "top-left",
        label: "turn",
      },
    ],
  },
  {
    // The ARRIVE half of the tangent pass: a corner anchor on the TARGET.
    // `arrive` decides which border the route lands on, and only a corner
    // leaves that choice open (two borders sit within tolerance), so the
    // leave-side rows above cannot see this line at all.
    name: "a bezier arriving at a corner anchor through a via",
    nodes: [
      { id: "a", x: 400, y: 80, w: 80, h: 40 },
      { id: "j", x: 200, y: 200, w: 0, h: 0, hidden: true },
      { id: "b", x: 200, y: 100, w: 80, h: 40 },
    ],
    edges: [
      {
        id: "ab",
        from: "a",
        to: "b",
        via: ["j"],
        style: "bezier",
        anchorTo: "top-left",
        label: "back",
      },
    ],
  },
  {
    name: "a bezier that bends through two junctions",
    nodes: [
      { id: "a", x: 0, y: 0, w: 80, h: 40 },
      { id: "j1", x: 120, y: 0, w: 0, h: 0, hidden: true },
      { id: "j2", x: 120, y: 160, w: 0, h: 0, hidden: true },
      { id: "b", x: 200, y: 220, w: 80, h: 40 },
    ],
    edges: [{ id: "ab", from: "a", to: "b", via: ["j1", "j2"], style: "bezier" }],
  },
];

/** happy-dom lays nothing out; the box is whatever these getters say. */
const box = { w: 0, h: 0 };
let observers: Array<() => void> = [];

class FakeResizeObserver {
  constructor(private readonly cb: () => void) {}
  observe(): void {
    observers.push(this.cb);
    this.cb();
  }
  disconnect(): void {
    observers = observers.filter((cb) => cb !== this.cb);
  }
  unobserve(): void {}
}

interface MountedBoard {
  container: HTMLElement;
  unmount: () => void;
}

function mountBoard(model: MirrorModel): MountedBoard {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp(
    defineComponent({ setup: () => () => h(HkBoard, { nodes: model.nodes, edges: model.edges }) }),
  );
  app.mount(container);
  return { container, unmount: () => app.unmount() };
}

/**
 * Wait for the routes to be there and to STOP changing, rather than for a
 * fixed wall-clock delay: the mount fit animates (~170ms of rAF), and a fixed
 * sleep is a bet on the scheduler. Three identical readings in a row is the
 * readiness condition; the deadline is a ceiling for a board that somehow
 * stays unsettled.
 */
async function settleBoard(
  container: HTMLElement,
): Promise<{ paths: string[]; captions: Caption[] }> {
  const deadline = Date.now() + 2000;
  let previous = "";
  let stable = 0;
  while (Date.now() < deadline) {
    await nextTick();
    const paths = boardPaths(container);
    const captions = boardCaptions(container);
    // Ready = the routes are there and every chip that exists has a placed
    // position: a chip without `left` / `top` yet reads as NaN, which is
    // exactly the reading a fixed sleep used to race against.
    const placed = captions.every(
      (caption) => Number.isFinite(caption[0]) && Number.isFinite(caption[1]),
    );
    const key = `${paths.join("|")}#${captions.map((c) => c.join(",")).join(";")}`;
    stable = paths.length > 0 && placed && key === previous ? stable + 1 : 0;
    previous = key;
    if (stable >= 3) break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  await nextTick();
  return { paths: boardPaths(container), captions: boardCaptions(container) };
}

/** Every `d` the board painted, in edge order. */
function boardPaths(container: HTMLElement): string[] {
  return [...container.querySelectorAll("path.hk-board-edge")].map(
    (path) => path.getAttribute("d") ?? "",
  );
}

/** The document the export writes for one model. */
function exportedSvg(model: MirrorModel): string {
  return exportGraphSvg({
    nodes: model.nodes,
    edges: model.edges,
    camera: { x: 0, y: 0, k: 1 },
    viewport: { w: VIEW_W, h: VIEW_H },
    theme: THEME,
  });
}

/** Every `d` the export wrote, in edge order. */
function exportedPaths(svg: string): string[] {
  return [...svg.matchAll(/<path d="([^"]*)"/g)].map((found) => found[1]);
}

/**
 * The caption of every labelled edge, in edge order: position AND text. The
 * exporter writes `<text data-edge-id x y>text</text>` above the boxes; the
 * board writes an HTML chip positioned by `left` / `top`. Both positions come
 * from `boardEdgeMidpoint`, so they are the same number up to the exporter's
 * two-decimal rounding — and the TEXT is compared because a swap between two
 * captions would keep every coordinate intact.
 */
type Caption = [number, number, string];

function exportedCaptions(svg: string): Caption[] {
  return [...svg.matchAll(/<text data-edge-id="[^"]*" x="([^"]*)" y="([^"]*)"[^>]*>([^<]*)<\/text>/g)].map(
    (found) => [Number(found[1]), Number(found[2]), found[3]],
  );
}

function boardCaptions(container: HTMLElement): Caption[] {
  const captions: Caption[] = [];
  for (const chip of container.querySelectorAll(".hk-board-edge-label")) {
    if (chip instanceof HTMLElement) {
      captions.push([
        Number.parseFloat(chip.style.left),
        Number.parseFloat(chip.style.top),
        chip.textContent ?? "",
      ]);
    }
  }
  return captions;
}

/** The exporter rounds to two decimals, the board writes the raw number. */
function roundCaption(caption: Caption): Caption {
  return [Math.round(caption[0] * 100) / 100, Math.round(caption[1] * 100) / 100, caption[2]];
}

beforeEach(() => {
  // `Object.defineProperty` / `Reflect.deleteProperty` rather than the
  // `as unknown as` dance the older board tests use: this file contributes
  // nothing to the type-escape ratchet.
  Object.defineProperty(globalThis, "ResizeObserver", {
    configurable: true,
    value: FakeResizeObserver,
  });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get: () => box.w,
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get: () => box.h,
  });
  observers = [];
  box.w = VIEW_W;
  box.h = VIEW_H;
});

afterEach(() => {
  document.body.innerHTML = "";
  observers = [];
  Reflect.deleteProperty(globalThis, "ResizeObserver");
  Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
  Reflect.deleteProperty(HTMLElement.prototype, "clientHeight");
});

describe("the exporter's routes are the board's own", () => {
  for (const model of MODELS) {
    it(`matches the board edge for edge: ${model.name}`, async () => {
      const board = mountBoard(model);
      // Both readings happen before the app goes away: unmounting empties the
      // container it rendered into.
      const settled = await settleBoard(board.container);
      const fromBoard = settled.paths;
      const boardCaps = settled.captions.map(roundCaption);
      board.unmount();
      const svg = exportedSvg(model);
      // One line of HkBoard.tsx's tangent pass changed, which no unit test in
      // this slice can see: the leave half, the arrive half, or (on the
      // export side) either half's copy.
      // MUT:mirror-diverged
      // MUT:mirror-arrive-dropped
      // MUT:exporter-arrive-dropped
      expect(fromBoard).toHaveLength(model.edges.length);
      expect(exportedPaths(svg)).toEqual(fromBoard);
      // The caption comparison needs its own floor: with no chip and no
      // caption on either side, `[]` would equal `[]`.
      expect(boardCaps).toHaveLength(
        model.edges.filter((edge) => (edge.label ?? "") !== "").length,
      );
      // And the caption (position + text), which derives from the same control
      // points: MUT:caption-text-swapped would keep every coordinate and still
      // red this line.
      expect(exportedCaptions(svg).map(roundCaption)).toEqual(boardCaps);
    });
  }
});
