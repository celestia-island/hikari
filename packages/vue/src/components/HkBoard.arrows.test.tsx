import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import HkBoard, { type BoardEdgeInput, type BoardNodeInput } from "./HkBoard";
import { EDGE_LABEL_GAP_PAD } from "../mermaid/layout";

/**
 * HkBoard — what a diagram needs from the board beyond "it draws".
 *
 * Three contracts, each first seen on the docs site (2026-11-27):
 *
 *  1. HIDDEN JUNCTIONS ARE CONTENT. A sequence diagram's message rows sit on
 *     zero-size junction nodes; the fit used to take the bbox of the visible
 *     boxes only, framed the participant headers and left 7 of 9 messages
 *     outside the card.
 *  2. A FITTED BOARD CAN BE DRAGGABLE. With the default pan clamp, content
 *     smaller than the viewport re-centers on every frame — the reader
 *     dragged, nothing moved, and read the view as "cannot be dragged".
 *  3. ARROWS ARRIVE HEAD-ON. An `orient="auto"` arrowhead rotates to the
 *     path's end tangent; the bezier must end along the border normal.
 */

const VIEW_W = 800;
const VIEW_H = 600;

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

interface Camera {
  tx: number;
  ty: number;
  k: number;
}

interface Mounted {
  container: HTMLElement;
  cam: () => Camera;
  unmount: () => void;
}

function mountBoard(props: Record<string, unknown>): Mounted {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp(defineComponent({ setup: () => () => h(HkBoard, props) }));
  app.mount(container);
  const cam = (): Camera => {
    const t = container.querySelector<HTMLElement>(".hk-board-world")!.style.transform;
    const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\) scale\((-?[\d.]+)\)/.exec(t);
    if (!m) throw new Error(`unreadable camera transform: ${t}`);
    return { tx: Number(m[1]), ty: Number(m[2]), k: Number(m[3]) };
  };
  return { container, cam, unmount: () => app.unmount() };
}

/** The mount fit ANIMATES (~170ms): wait it out, as a browser would. */
async function settleFit(): Promise<void> {
  await nextTick();
  await new Promise((r) => setTimeout(r, 260));
  await nextTick();
}

function pointer(type: string, x: number, y: number): Event {
  const Ctor = (globalThis as { PointerEvent?: typeof MouseEvent }).PointerEvent ?? MouseEvent;
  const ev = new Ctor(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
  (ev as { pointerId?: number }).pointerId = 1;
  return ev;
}

/** A left-button drag on the board surface (not on a node). */
function drag(container: HTMLElement, sx: number, sy: number, ex: number, ey: number): void {
  const root = container.querySelector<HTMLElement>(".hk-board")!;
  root.dispatchEvent(pointer("pointerdown", sx, sy));
  root.dispatchEvent(pointer("pointermove", (sx + ex) / 2, (sy + ey) / 2));
  root.dispatchEvent(pointer("pointermove", ex, ey));
  root.dispatchEvent(pointer("pointerup", ex, ey));
}

/** `[c2x, c2y, ex, ey]` of the LAST cubic of a path: its second control
 *  point and its end point. */
function lastCubic(path: Element): [number, number, number, number] {
  const d = path.getAttribute("d") ?? "";
  const legs = d.match(/C [^C]+/g);
  if (!legs) throw new Error(`no cubic in ${d}`);
  const nums = legs[legs.length - 1]!.slice(2).replace(/,/g, "").trim().split(/\s+/).map(Number);
  return [nums[2], nums[3], nums[4], nums[5]];
}

const loneNode: BoardNodeInput = { id: "a", x: 0, y: 0, w: 100, h: 40, label: "A" };

beforeEach(() => {
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = FakeResizeObserver;
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => box.w });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => box.h });
  // happy-dom has no pointer capture; the board calls it on every press.
  if (!Element.prototype.setPointerCapture) {
    Object.defineProperty(Element.prototype, "setPointerCapture", { configurable: true, value: () => {} });
  }
  observers = [];
  box.w = VIEW_W;
  box.h = VIEW_H;
});

afterEach(() => {
  document.body.innerHTML = "";
  observers = [];
  delete (globalThis as unknown as Record<string, unknown>).ResizeObserver;
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientWidth;
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientHeight;
});

describe("HkBoard — hidden junctions are content", () => {
  it("the fit keeps a far-away junction on screen", async () => {
    const junction: BoardNodeInput = { id: "j", x: 50, y: 500, w: 0, h: 0, hidden: true };
    const edges: BoardEdgeInput[] = [{ id: "e", from: "a", to: "j" }];
    const board = mountBoard({ nodes: [loneNode, junction], edges });
    await settleFit();
    const { k, ty } = board.cam();
    // Content = node ∪ junction plus the 20px bbox margin: 140 × 540 world.
    // Framing the visible box alone would cap at k = 1.25 and push the
    // junction to screen y ≈ 900 — 300px below the viewport.
    expect(k).toBeLessThan(1.1);
    const junctionScreenY = ty + 500 * k;
    expect(junctionScreenY).toBeLessThanOrEqual(VIEW_H);
    expect(junctionScreenY).toBeGreaterThan(VIEW_H - 80);
    board.unmount();
  });
});

describe("HkBoard — pan mode", () => {
  it("pan='float' lets a fitted board be dragged; the default re-centers it", async () => {
    const floating = mountBoard({ nodes: [loneNode], edges: [], pan: "float" });
    const pinned = mountBoard({ nodes: [loneNode], edges: [] });
    await settleFit();
    const before = floating.cam();
    const pinnedBefore = pinned.cam();
    // Both fitted the same way: a single 100×40 box centred at k = 1.25.
    expect(before.k).toBeCloseTo(1.25, 3);
    expect(pinnedBefore.k).toBeCloseTo(1.25, 3);

    drag(floating.container, 400, 300, 300, 250);
    await nextTick();
    const after = floating.cam();
    expect(after.tx).toBeCloseTo(before.tx - 100, 1);
    expect(after.ty).toBeCloseTo(before.ty - 50, 1);
    expect(after.k).toBeCloseTo(before.k, 6);

    drag(pinned.container, 400, 300, 300, 250);
    await nextTick();
    const pinnedAfter = pinned.cam();
    expect(pinnedAfter.tx).toBeCloseTo(pinnedBefore.tx, 3);
    expect(pinnedAfter.ty).toBeCloseTo(pinnedBefore.ty, 3);
    floating.unmount();
    pinned.unmount();
  });

  it("'float' still never lets the content leave the viewport entirely", async () => {
    const board = mountBoard({ nodes: [loneNode], edges: [], pan: "float" });
    await settleFit();
    const before = board.cam();
    // A drag ten viewports to the right.
    drag(board.container, 400, 300, 8400, 300);
    await nextTick();
    const after = board.cam();
    expect(after.tx).toBeGreaterThan(before.tx);
    // It follows the gesture only until HALF the node has left the screen
    // (the node is 100 wide; its left half is still on screen)…
    expect(after.tx + (100 * after.k) / 2).toBeLessThanOrEqual(VIEW_W + 0.5);
    // …and has hit that bound: the same drag again moves nothing.
    drag(board.container, 400, 300, 8400, 300);
    await nextTick();
    expect(board.cam().tx).toBeCloseTo(after.tx, 3);
    board.unmount();
  });
});

describe("HkBoard — a sequence-shaped board frames its message rows", () => {
  it("the fit reaches the junctions BELOW the last visible box (points: true)", async () => {
    // The mermaid sequence lane hands HkBoard message rows as zero-size
    // junctions far below the participant headers; the content bbox must
    // count them or the fit frames the headers alone and 7 of 9 messages
    // fall outside the card (docs.celestia.world 2026-11-27).
    const nodes: BoardNodeInput[] = [
      { id: "pa", x: 0, y: 0, w: 96, h: 40, label: "A" },
      { id: "pb", x: 240, y: 0, w: 96, h: 40, label: "B" },
      ...Array.from({ length: 9 }, (_, i) => ({
        id: `j:${i}`,
        x: 168,
        y: 96 + i * 44,
        w: 0,
        h: 0,
        hidden: true,
      })),
    ];
    const board = mountBoard({ nodes, edges: [] });
    await settleFit();
    const { k, ty } = board.cam();
    // Content = headers + rows (down to y=448) + margins: ~530px world.
    // Framing the two boxes alone would cap at k = 1.25.
    expect(k).toBeLessThan(1.1);
    const lastRowScreenY = ty + 448 * k;
    expect(lastRowScreenY).toBeLessThanOrEqual(VIEW_H);
    board.unmount();
  });
});

describe("HkBoard — arrows arrive head-on", () => {
  it("an arrow between stacked nodes ends along the vertical border normal", async () => {
    const nodes: BoardNodeInput[] = [
      { id: "a", x: 0, y: 0, w: 100, h: 40, label: "A" },
      { id: "b", x: 0, y: 120, w: 100, h: 40, label: "B" },
    ];
    const edges: BoardEdgeInput[] = [{ id: "e", from: "a", to: "b", style: "bezier", arrow: "solid", label: "go" }];
    const board = mountBoard({ nodes, edges });
    await nextTick();
    const path = board.container.querySelector(".hk-board-edge")!;
    const [c2x, c2y, ex, ey] = lastCubic(path);
    // The end point is the top-border midpoint of the target.
    expect([ex, ey]).toEqual([50, 120]);
    // The last control point sits straight ABOVE it: the end tangent is
    // (0, +k) — never zero, never sideways. MUT: reverting the bezier to
    // horizontal handles puts c2x at 10 and this pin catches it.
    expect(c2x).toBe(ex);
    expect(c2y).toBeLessThan(ey);
    expect(path.getAttribute("marker-end")).toMatch(/^url\(#hk-board-ah-/);
    // The caption rides the curve's own midpoint.
    const label = board.container.querySelector<HTMLElement>(".hk-board-edge-label")!;
    expect(label.textContent).toBe("go");
    // The caption is an HTML chip now (SVG text cannot be width-clamped):
    // its position reads off the world-coord left/top, centered by the
    // stylesheet's translate(-50%, -50%).
    const chipAt = (el: HTMLElement): [number, number] => [
      Number.parseFloat(el.style.left),
      Number.parseFloat(el.style.top),
    ];
    expect(chipAt(label)).toEqual([50, 80]);
    board.unmount();
  });

  it("an edge ending on a hidden junction (no border normal to read) still travels toward it", async () => {
    const nodes: BoardNodeInput[] = [
      { id: "a", x: 0, y: 0, w: 100, h: 40, label: "A" },
      { id: "j", x: 30, y: 300, w: 0, h: 0, hidden: true },
    ];
    const edges: BoardEdgeInput[] = [{ id: "e", from: "a", to: "j", style: "bezier", anchorFrom: "bottom" }];
    const board = mountBoard({ nodes, edges });
    await nextTick();
    const [c2x, c2y, ex, ey] = lastCubic(board.container.querySelector(".hk-board-edge")!);
    expect([ex, ey]).toEqual([30, 300]);
    // Falls back to the route's travel axis, in the direction of travel:
    // the route arrives from ABOVE, heading down.
    expect(c2x).toBe(ex);
    expect(c2y).toBeLessThan(ey);
    board.unmount();
  });

  it("an edge routed through via junctions keeps a non-zero end tangent", async () => {
    const nodes: BoardNodeInput[] = [
      { id: "a", x: 0, y: 0, w: 100, h: 40, label: "A" },
      { id: "b", x: 0, y: 300, w: 100, h: 40, label: "B" },
      { id: "v1", x: 40, y: 113, w: 0, h: 0, hidden: true },
      { id: "v2", x: 40, y: 227, w: 0, h: 0, hidden: true },
    ];
    const edges: BoardEdgeInput[] = [
      { id: "e", from: "a", to: "b", style: "bezier", anchorFrom: "bottom", anchorTo: "top", via: ["v1", "v2"], arrow: "solid", label: "far" },
    ];
    const board = mountBoard({ nodes, edges });
    await nextTick();
    const path = board.container.querySelector(".hk-board-edge")!;
    const legs = path.getAttribute("d")!.match(/C [^C]+/g)!;
    expect(legs).toHaveLength(3);
    const [c2x, c2y, ex, ey] = lastCubic(path);
    expect([ex, ey]).toEqual([50, 300]);
    expect(c2x).toBe(ex);
    expect(c2y).toBeLessThan(ey);
    // the middle via is the caption anchor
    const label = board.container.querySelector<HTMLElement>(".hk-board-edge-label")!;
    expect([
      Number.parseFloat(label.style.left),
      Number.parseFloat(label.style.top),
    ]).toEqual([40, 113]);
    board.unmount();
  });

  it("keeps the board's own subdued scene ink by default", async () => {
    const nodes: BoardNodeInput[] = [
      { id: "a", x: 0, y: 0, w: 100, h: 40, label: "A" },
      { id: "b", x: 0, y: 120, w: 100, h: 40, label: "B" },
    ];
    const board = mountBoard({ nodes, edges: [{ id: "e", from: "a", to: "b" }] });
    await nextTick();
    expect(board.container.querySelector(".hk-board-edge")!.getAttribute("stroke")).toBe("rgb(var(--color-primary) / 38%)");
    board.unmount();
  });

  it("a side-docked edge (right → left) ends along the horizontal border normal", async () => {
    const nodes: BoardNodeInput[] = [
      { id: "a", x: 0, y: 0, w: 100, h: 40, label: "A" },
      { id: "b", x: 240, y: 0, w: 100, h: 40, label: "B" },
    ];
    const edges: BoardEdgeInput[] = [{ id: "e", from: "a", to: "b", anchorFrom: "right", anchorTo: "left", style: "bezier", arrow: "solid" }];
    const board = mountBoard({ nodes, edges });
    await nextTick();
    const [c2x, c2y, ex, ey] = lastCubic(board.container.querySelector(".hk-board-edge")!);
    expect([ex, ey]).toEqual([240, 20]);
    expect(c2y).toBe(ey);
    expect(c2x).toBeLessThan(ex);
    board.unmount();
  });

  /// `--o` / `--x` / `<-->`: a ring or a cross is DRAWN at the named end, and
  /// `<-->` puts an arrowhead at BOTH ends. The glyph must not become a node
  /// name (the parser side pins that) and must not be silently dropped here
  /// (this side).
  ///
  /// MUT: removing the marker definitions or the `marker-start` binding
  /// never passes — the corresponding assertion cannot find its marker.
  it("draws a ring, a cross and a two-ended arrow", async () => {
    const c = document.createElement("div");
    document.body.appendChild(c);
    createApp({
      render: () => (
        <HkBoard
          nodes={[
            { id: "a", x: 0, y: 0, w: 80, h: 40, label: "A" },
            { id: "b", x: 0, y: 200, w: 80, h: 40, label: "B" },
            { id: "c", x: 0, y: 400, w: 80, h: 40, label: "C" },
          ]}
          edges={[
            { id: "e1", from: "a", to: "b", headEnd: "circle" },
            { id: "e2", from: "b", to: "c", headEnd: "cross" },
            { id: "e3", from: "c", to: "a", arrow: "solid", headStart: "arrow" },
          ]}
        />
      ),
    }).mount(c);
    await new Promise((r) => setTimeout(r, 60));
    // A ring marker exists and is CIRCULAR (a marker whose child is a circle).
    const markers = [...c.querySelectorAll("marker")];
    const ring = markers.find((m) => m.querySelector("circle") !== null);
    expect(ring, "a ring marker").toBeTruthy();
    // A cross marker exists: two strokes crossing.
    const cross = markers.find((m) => (m.querySelector("path")?.getAttribute("d") ?? "").includes("M1.5,1.5"));
    expect(cross, "a cross marker").toBeTruthy();
    // The ring is centred ON the line end (a trailing ring reads as a dot).
    expect(ring!.getAttribute("refX")).toBe("5");
    const paths = [...c.querySelectorAll<SVGPathElement>(".hk-board-edge")];
    expect(paths.length).toBe(3);
    // The two adornments landed on their edges…
    expect(paths[0].getAttribute("marker-end")).toContain(ring!.id);
    expect(paths[1].getAttribute("marker-end")).toContain(cross!.id);
    // …and the bidirectional edge has a head at BOTH ends.
    expect(paths[2].getAttribute("marker-end")).toBeTruthy();
    expect(paths[2].getAttribute("marker-start")).toContain("hk-board-ah-");
    expect(paths[0].getAttribute("marker-start")).toBeNull();
    c.remove();
  });
});

// MUT:board-edge-caption-chips — captions are HTML chips, not SVG text:
// an SVG caption cannot be width-clamped, so a long one sprawled across
// the neighbouring rank and painted UNDER the node boxes (the chest docs
// defect). The chip carries the full text in `title` (family hover
// bridge → house bubble, touch bridge → long-press bar, bare host →
// native tooltip) and clamps via the CSS-var max-width whose fallback is
// the layout's own cap constant — reservation and ellipsis must agree.
describe("HkBoard — edge caption chips", () => {
  it("renders the caption as a clamped, titled chip above the node layer", async () => {
    const nodes: BoardNodeInput[] = [
      { id: "a", x: 0, y: 0, w: 100, h: 40, label: "A" },
      { id: "b", x: 400, y: 0, w: 100, h: 40, label: "B" },
    ];
    const edges: BoardEdgeInput[] = [{ id: "e", from: "a", to: "b", label: "models and keys" }];
    const board = mountBoard({ nodes, edges });
    const c = board.container;
    const chip = c.querySelector<HTMLElement>(".hk-board-edge-label")!;
    expect(chip, "the caption chip").toBeTruthy();
    expect(chip.tagName).toBe("DIV");
    expect(chip.textContent).toBe("models and keys");
    // The full text rides `title` for the tooltip bridges — EVERY caption
    // gets one, truncated or not (the user direction: 全部都带 tooltip).
    expect(chip.getAttribute("title")).toBe("models and keys");
    // The clamp is the CSS var whose fallback IS the layout's reservation
    // constant: retuning the var retunes the chip without code changes.
    expect(chip.style.maxWidth).toBe("var(--hk-board-edge-label-max-w, 180px)");
    // The chip layer paints AFTER the nodes (DOM order = paint order):
    // a caption must never again lose a hiding contest with a box.
    const world = c.querySelector(".hk-board-world")!;
    const firstNode = world.querySelector(".hk-board-node")!;
    const layer = chip.parentElement!;
    expect(layer.className).toBe("hk-board-labels");
    expect(
      firstNode.compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_FOLLOWING,
      "the label layer follows the nodes in DOM order",
    ).toBeTruthy();
    board.unmount();
  });

  it("renders end captions (class multiplicities) as titled chips too", async () => {
    const nodes: BoardNodeInput[] = [
      { id: "a", x: 0, y: 0, w: 100, h: 40, label: "A" },
      { id: "b", x: 400, y: 0, w: 100, h: 40, label: "B" },
    ];
    const edges: BoardEdgeInput[] = [
      { id: "e", from: "a", to: "b", labelFrom: "1..*", labelTo: "0..1" },
    ];
    const board = mountBoard({ nodes, edges });
    const c = board.container;
    const from = c.querySelector<HTMLElement>(".hk-board-edge-endlabel")!;
    expect(from).toBeTruthy();
    expect(from.getAttribute("title")).toBe("1..*");
    const all = [...c.querySelectorAll<HTMLElement>(".hk-board-edge-endlabel")];
    expect(all.map((el) => el.getAttribute("title")).sort()).toEqual(["0..1", "1..*"]);
    // Each end chip clamps on ITS OWN var (default 120), not the caption's
    // (180): a host retuning the caption width must not resize the
    // multiplicities, and a code-only regression that reuses the caption
    // var here turns this red (R1 S3-1).
    for (const chip of all) {
      expect(chip.style.maxWidth).toBe("var(--hk-board-edge-endlabel-max-w, 120px)");
    }
    board.unmount();
  });
});

// MUT:board-caption-sheet — the chip's chrome arithmetic backs the
// layout's band reservation (EDGE_LABEL_GAP_PAD 24 per side clears the
// 9px half-chrome with air): the sheet must keep the chip's horizontal
// padding/border at that size, and the two max-width vars stay separate
// so tuning one caption kind cannot resize the other (R1 S3-1).
const captionSheet = (await import("node:fs")).readFileSync(
  (await import("node:path")).resolve(__dirname, "./HkBoard.scss"),
  "utf8",
);

describe("HkBoard — caption chip sheet contract", () => {
  const sheet = captionSheet;
  const stripped = sheet.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");
  const ruleBody = (selector: string): string | null => {
    const at = stripped.indexOf(selector);
    if (at < 0) return null;
    const open = stripped.indexOf("{", at);
    const close = stripped.indexOf("}", open);
    return close > open ? stripped.slice(open + 1, close) : null;
  };
  it("keeps the chip chrome inside the reservation budget", () => {
    const body = ruleBody(".hk-board-edge-label {")!;
    expect(body).toMatch(/padding:\s*2px 8px/);
    expect(body).toMatch(/border:\s*1px solid/);
    expect(body).toMatch(/max-width:\s*var\(--hk-board-edge-label-max-w/);
    // 9 (half chrome: 8px padding + 1px border, per side) must stay under
    // the layout's per-side clearance, or a capped chip pokes into the
    // neighbouring rank again (R1 measured the 9px poke at the cap).
    expect(EDGE_LABEL_GAP_PAD).toBeGreaterThan(9);
  });
  it("endlabels carry their own width var, not the caption's", () => {
    const body = ruleBody(".hk-board-edge-endlabel {")!;
    expect(body).toMatch(/max-width:\s*var\(--hk-board-edge-endlabel-max-w,\s*120px\)/);
  });
});
