// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
import { describe, expect, it } from "vitest";
import { createApp, defineComponent, h, ref } from "vue";

import HkNodeCanvas from "./HkNodeCanvas";
import type { EdgeRouting, NodeCanvasCamera, NodeCanvasEdge } from "./nodeCanvasTypes";

/** The slice of the canvas API these cases drive. */
interface CanvasHandle {
  edgeAt(
    point: { x: number; y: number },
    hiddenKinds?: ReadonlySet<string>,
  ): NodeCanvasEdge | null;
  edgeHitAt(
    point: { x: number; y: number },
    hiddenKinds?: ReadonlySet<string>,
  ): { edge: NodeCanvasEdge; dist: number } | null;
}

/**
 * Mount a canvas with a fixed roster and camera, and hand back the exposed
 * API. `edgeAt` reads the live camera, so the camera is a prop here (the
 * component's own framing is off: `fitOnLoad` is false and there are no
 * content bounds to frame).
 */
function mountCanvas(
  edges: NodeCanvasEdge[],
  options: {
    camera?: NodeCanvasCamera;
    edgeRouting?: EdgeRouting;
    pointerScale?: () => { x: number; y: number };
  } = {},
): CanvasHandle {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const canvas = ref<CanvasHandle | null>(null);
  const Root = defineComponent({
    setup() {
      return () =>
        h(
          HkNodeCanvas,
          {
            ref: canvas,
            edges,
            camera: options.camera,
            edgeRouting: options.edgeRouting,
            pointerScale: options.pointerScale,
            fitOnLoad: false,
            minimap: false,
          },
          { default: () => h("div", "nodes") },
        );
    },
  });
  createApp(Root).mount(el);
  const api = (): CanvasHandle => {
    if (canvas.value === null) throw new Error("HkNodeCanvas exposed no hit test");
    return canvas.value;
  };
  return {
    edgeAt: (point, hiddenKinds) => api().edgeAt(point, hiddenKinds),
    edgeHitAt: (point, hiddenKinds) => api().edgeHitAt(point, hiddenKinds),
  };
}

const wire = (id: string, y: number, width?: number): NodeCanvasEdge => ({
  id,
  from: { x: 0, y },
  to: { x: 200, y },
  width,
});

/**
 * HkNodeCanvas geometric edge hit-testing — the pointer answer a surface gets
 * without a DOM hit stroke. Contract under test:
 *
 *  1. a screen point on a wire resolves to that edge, through the camera;
 *  2. the radius is the hit stroke's own radius, per edge and per zoom;
 *  3. the geometry is the drawn route (elbows, curve bulge), not its chord;
 *  4. an edge that carries explicit subpaths is outside the answer;
 *  5. a hidden kind is skipped, and untyped edges survive the hidden set.
 */
describe("HkNodeCanvas edge hit-testing", () => {
  it("resolves the edge under a screen point", () => {
    const api = mountCanvas([wire("a", 0)], { edgeRouting: "direct" });
    expect(api.edgeAt({ x: 50, y: 2 })?.id).toBe("a");
    // A point far from every wire resolves to nothing.
    expect(api.edgeAt({ x: 50, y: 4000 })).toBeNull();
  });

  it("reads the radius as the hit stroke's radius at the camera's zoom", () => {
    // Same 10 world units under the pointer at both zooms: at 1:1 the radius
    // is 5 world units, while at 0.1x the screen-pixel floor has grown it to
    // 50. (screen y 10 at k=1 and screen y 1 at k=0.1 are both 10 world units
    // above the wire.)
    const near = mountCanvas([wire("a", 0)], {
      edgeRouting: "direct",
      camera: { k: 1, x: 0, y: 0 },
    });
    expect(near.edgeAt({ x: 50, y: 10 })).toBeNull();
    const out = mountCanvas([wire("a", 0)], {
      edgeRouting: "direct",
      camera: { k: 0.1, x: 0, y: 0 },
    });
    expect(out.edgeAt({ x: 5, y: 1 })?.id).toBe("a");
  });

  it("takes the radius from the edge's own stroke width", () => {
    // MUT:edge-at-single-radius — one fixed radius for every edge reds
    // both assertions below: the fat wire loses the radius its own stroke
    // asks for, and the thin one gains a radius it was not drawn with.
    const fat = wire("fat", 0, 10);
    const thin = wire("thin", 100, 1.5);
    const api = mountCanvas([fat, thin], { edgeRouting: "direct" });
    // 10 world units off the fat wire: inside its 12.5-unit radius, outside
    // the 5-unit radius a default stroke would have.
    expect(api.edgeAt({ x: 50, y: 10 })?.id).toBe("fat");
    // 6 world units off the thin wire: outside its own radius.
    expect(api.edgeAt({ x: 50, y: 94 })).toBeNull();
  });

  it("follows the drawn elbows rather than the chord", () => {
    // MUT:edge-at-chord-instead-of-curve — hit-testing the straight chord
    // reds both assertions below: the middle of the corner reads as wire.
    const elbow: NodeCanvasEdge = { id: "elbow", from: { x: 0, y: 0 }, to: { x: 200, y: 100 } };
    const api = mountCanvas([elbow], { edgeRouting: "orthogonal" });
    // The run is (0,0) → (100,0) → (100,100) → (200,100).
    expect(api.edgeAt({ x: 100, y: 0 })?.id).toBe("elbow");
    expect(api.edgeAt({ x: 100, y: 100 })?.id).toBe("elbow");
    // (40, 20) sits on the straight chord ([0,0]→[200,100]) and 20 world
    // units off the elbow run itself.
    expect(api.edgeAt({ x: 40, y: 20 })).toBeNull();
  });

  it("follows a bezier's bulge rather than its chord", () => {
    // MUT:edge-at-chord-instead-of-curve — the same chord mutation reds
    // this case too: its middle sits ~23 world units off the drawn bulge.
    const curve: NodeCanvasEdge = { id: "curve", from: { x: 0, y: 0 }, to: { x: 200, y: 200 } };
    // Default bezier: handles 80 units along each anchor's normal.
    const api = mountCanvas([curve]);
    // (53.75, 31.25) is on the curve at t=0.25, ~16 world units off the chord.
    expect(api.edgeAt({ x: 54, y: 31 })?.id).toBe("curve");
    // A point ON the chord (54, 54) is ~23 world units off the curve.
    expect(api.edgeAt({ x: 54, y: 54 })).toBeNull();
  });

  it("lets an edge's own routing override the canvas default", () => {
    // MUT:edge-at-ignores-edge-routing — reading `props.edgeRouting` for
    // every edge reds this: the edge asks for the elbow under a bezier mount.
    const elbow: NodeCanvasEdge = {
      id: "own",
      from: { x: 0, y: 0 },
      to: { x: 200, y: 100 },
      routing: "orthogonal",
    };
    const api = mountCanvas([elbow], { edgeRouting: "bezier" });
    // The elbow run is (0,0) → (100,0) → (100,100) → (200,100); a bezier
    // between the same ends bulges off both corner points, so a hit there
    // can only come from the edge's own routing.
    expect(api.edgeAt({ x: 100, y: 0 })?.id).toBe("own");
    expect(api.edgeAt({ x: 100, y: 100 })?.id).toBe("own");
  });

  it("sizes the walk against the radius it will be judged by, not the world constant", () => {
    // MUT:edge-at-budget-constant — passing ROUTE_CURVE_ERROR (0.25) instead of
    // `radius / 4` reds this case. A 0.1-wide stroke at k=100 has a radius of
    // 0.125 and so a budget of 0.03125; the constant-sized walk is ~0.22 off the
    // cubic near this point, outside the radius that judges it. Only the wiring
    // can be asked this: the polyline case passes its budget in explicitly, so
    // it cannot see what the component passes. The point is near the endpoint
    // (t = 0.045), where the two walks part; at the midpoint they agree within
    // the radius and the cut survives (a first draft used t = 0.25 and was green
    // under the mutation).
    const span = 2000;
    const curve: NodeCanvasEdge = { id: "hair", from: { x: 0, y: 0 }, to: { x: span, y: span }, width: 0.1 };
    const k = 100;
    const api = mountCanvas([curve], { camera: { k, x: 0, y: 0 } });
    const t = 0.045;
    const u = 1 - t;
    const extent = Math.max(span * 0.4, 40);
    const world = {
      x: 3 * u * u * t * extent + 3 * u * t * t * (span - extent) + t * t * t * span,
      y: 3 * u * t * t * span + t * t * t * span,
    };
    expect(api.edgeAt({ x: world.x * k, y: world.y * k })?.id).toBe("hair");
  });

  it("leaves an edge with explicit subpaths to the surface that authored it", () => {
    // MUT:edge-at-includes-subpaths — hit-testing the anchor route anyway
    // reds the second assertion below: the bus resolves at a point its
    // authored run does not cover.
    const bus: NodeCanvasEdge = {
      id: "bus",
      from: { x: 0, y: 0 },
      to: { x: 200, y: 0 },
      subpaths: [{ d: "M 0 20 L 200 20", width: 5 }],
    };
    const api = mountCanvas([bus], { edgeRouting: "direct" });
    // Neither the authored run (y=20) nor the anchor route (y=0) resolves:
    // the exclusion belongs to the edge, not to the point.
    expect(api.edgeAt({ x: 100, y: 20 })).toBeNull();
    expect(api.edgeAt({ x: 100, y: 0 })).toBeNull();
  });

  it("answers overlapping edges by distance, and says which one won", () => {
    // MUT:edge-at-tie-order
    // Two wires 2 units apart, both inside the fat one's 12.5-unit radius:
    // the point below is 0.5 from the thin wire and 1.5 from the fat one, so
    // the answer is the NEARER — not the topmost, which is what the SVG hit
    // strokes report when they overlap.
    const thin = wire("thin", 0, 1.5);
    const fat = wire("fat", 2, 10);
    const api = mountCanvas([thin, fat], { edgeRouting: "direct" });
    expect(api.edgeAt({ x: 50, y: 0.5 })?.id).toBe("thin");
    // The winning distance is reported, so a host can order candidates by it
    // instead of by paint order.
    expect(api.edgeHitAt({ x: 50, y: 0.5 })?.dist).toBeCloseTo(0.5);
    expect(api.edgeHitAt({ x: 50, y: 0.5 })?.edge.id).toBe("thin");
    // …and the other side of the fat wire reverses the answer, which is what
    // makes this distance rather than roster order.
    expect(api.edgeAt({ x: 50, y: 2.5 })?.id).toBe("fat");
    // Ties within one bucket go to the earlier edge in the roster, so the
    // answer is stable (across buckets it is the earlier bucket — see the
    // strict `<` in edgeHitAt).
    const a = wire("a", 0);
    const b = wire("b", 0);
    const ties = mountCanvas([a, b], { edgeRouting: "direct" });
    expect(ties.edgeAt({ x: 50, y: 0 })?.id).toBe("a");
  });

  it("keeps a point ON a long curve resolvable at a high zoom", () => {
    // MUT:route-polyline-fixed-steps
    // The case a fixed chord count loses: a 3000-unit curve at k=4 has a hit
    // radius of 1.875 world units, and a 16-chord walk misses the drawn cubic
    // by up to 8.4 of them. The point below is ON the cubic at t=0.031.
    const curve: NodeCanvasEdge = { id: "long", from: { x: 0, y: 0 }, to: { x: 3000, y: 3000 } };
    const api = mountCanvas([curve], { camera: { k: 4, x: 0, y: 0 } });
    const t = 0.031;
    const u = 1 - t;
    const extent = Math.max(3000 * 0.4, 40);
    const x = 3 * u * u * t * extent + 3 * u * t * t * (3000 - extent) + t * t * t * 3000;
    const y = 3 * u * t * t * 3000 + t * t * t * 3000;
    // Screen space: world * k, the camera translation being zero.
    expect(api.edgeAt({ x: x * 4, y: y * 4 })?.id).toBe("long");
  });

  it("still resolves a point on an extreme-span curve at a high zoom", () => {
    // MUT:route-polyline-fixed-steps
    // At this span a 16-chord walk is ~280 units off the cubic, so the point
    // below resolves to nothing; the shipped adaptive walk stays inside the
    // clamped degradation and the pointer on the drawn line still lands.
    const span = 100000;
    const curve: NodeCanvasEdge = { id: "huge", from: { x: 0, y: 0 }, to: { x: span, y: span } };
    const api = mountCanvas([curve], { camera: { k: 4, x: 0, y: 0 } });
    const t = 0.031;
    const u = 1 - t;
    const extent = Math.max(span * 0.4, 40);
    const x = 3 * u * u * t * extent + 3 * u * t * t * (span - extent) + t * t * t * span;
    const y = 3 * u * t * t * span + t * t * t * span;
    expect(api.edgeAt({ x: x * 4, y: y * 4 })?.id).toBe("huge");
  });

  it("resolves every sampled point of a long curve, across spans, zooms and widths", () => {
    // MUT:route-polyline-fixed-steps — this is the table form of the long-curve
    // case: a partial fix that only helped one span would red the rest of it.
    // Each combination walks the drawn cubic at 21 values of t and asks the
    // component; every one of them has to answer with the edge.
    const tAt = (span: number, t: number) => {
      const u = 1 - t;
      const extent = Math.max(span * 0.4, 40);
      const cp1 = { x: extent, y: 0 };
      const cp2 = { x: span - extent, y: span };
      return {
        x: 3 * u * u * t * cp1.x + 3 * u * t * t * cp2.x + t * t * t * span,
        y: 3 * u * t * t * span + t * t * t * span,
      };
    };
    let checked = 0;
    for (const span of [1200, 3000, 10000]) {
      for (const k of [1, 2, 4]) {
        for (const width of [1.5, 3]) {
          const curve: NodeCanvasEdge = {
            id: `c-${span}-${k}-${width}`.replace(/\./g, "_"),
            from: { x: 0, y: 0 },
            to: { x: span, y: span },
            width,
          };
          const api = mountCanvas([curve], { camera: { k, x: 0, y: 0 } });
          for (let i = 0; i <= 20; i++) {
            const t = i / 20;
            const world = tAt(span, t);
            expect(api.edgeAt({ x: world.x * k, y: world.y * k })?.id).toBe(curve.id);
            checked += 1;
          }
        }
      }
    }
    // 3 spans x 3 zooms x 2 widths x 21 samples.
    expect(checked).toBe(378);
  });

  it("misses just outside the radius and hits just inside it", () => {
    // MUT:edge-at-radius-slack — the negative control the sweep needs. Without
    // it a walk that is far too coarse, or a radius blown up, still passes the
    // sweep: an answer that is too generous never misses anything.
    //
    // The construction is exact rather than approximate. At the cubic's
    // midpoint the analytic tangent gives the normal, and the walk is known to
    // sit at most `radius / 4` off the curve (the budget `edgeAt` passes). So
    // a point `radius - budget - 0.05` out along that normal is guaranteed
    // inside the radius even after the walk's own error, and one
    // `radius + budget + 0.05` out is guaranteed outside it.
    const span = 3000;
    const curve: NodeCanvasEdge = { id: "curve", from: { x: 0, y: 0 }, to: { x: span, y: span } };
    const k = 4;
    const api = mountCanvas([curve], { camera: { k, x: 0, y: 0 } });
    const extent = Math.max(span * 0.4, 40);
    const p0 = { x: 0, y: 0 };
    const c1 = { x: extent, y: 0 };
    const c2 = { x: span - extent, y: span };
    const p3 = { x: span, y: span };
    // B(0.5) and B'(0.5) for this cubic.
    const mid = { x: (p0.x + 3 * c1.x + 3 * c2.x + p3.x) / 8, y: (p0.y + 3 * c1.y + 3 * c2.y + p3.y) / 8 };
    const tangent = {
      x: (3 / 4) * ((c1.x - p0.x) + 2 * (c2.x - c1.x) + (p3.x - c2.x)),
      y: (3 / 4) * ((c1.y - p0.y) + 2 * (c2.y - c1.y) + (p3.y - c2.y)),
    };
    const norm = Math.hypot(tangent.x, tangent.y);
    const normal = { x: -tangent.y / norm, y: tangent.x / norm };
    // The radius `edgeAt` uses for a default 1.5 stroke at k=4, and the budget
    // it sizes the walk against.
    const radius = (1.5 * 2.5) / 2;
    const budget = radius / 4;
    const off = (d: number) => ({
      x: (mid.x + normal.x * d) * k,
      y: (mid.y + normal.y * d) * k,
    });
    // Inside: the walk can eat at most `budget` of the remaining room.
    expect(api.edgeAt(off(radius - budget - 0.05))?.id).toBe("curve");
    // Outside: the same room, spent the other way, keeps it out.
    expect(api.edgeAt(off(radius + budget + 0.05))).toBeNull();
  });

  it("divides the point by `pointerScale` before mapping it to world", () => {
    // MUT:edge-at-ignores-pointer-scale — inside a CSS-scaled container the
    // reported pixels are not the canvas's own, and the two spaces differ by
    // the whole factor: the points below land on the wire only after the fold.
    const wire1 = wire("a", 0);
    const scaled = mountCanvas([wire1], {
      edgeRouting: "direct",
      camera: { k: 1, x: 0, y: 0 },
      pointerScale: () => ({ x: 2, y: 2 }),
    });
    // (0, 6) is 3 canvas pixels above the wire — inside the 5-unit radius — but
    // 6 reported pixels, which is outside it: only the fold makes this a hit.
    expect(scaled.edgeAt({ x: 0, y: 6 })?.id).toBe("a");
    // …and the mirror case, 16 reported pixels = 8 canvas pixels: a miss both
    // ways, so a wrongly LARGE radius cannot pass by accident.
    expect(scaled.edgeAt({ x: 0, y: 16 })).toBeNull();
  });

  it("skips the hidden kinds it is given, and keeps untyped edges", () => {
    // MUT:edge-at-ignores-hidden-kinds — answering without the hidden set
    // reds the first assertion below: a kind the caller switched off still
    // wins the hit.
    const pipe: NodeCanvasEdge = { id: "pipe", from: { x: 0, y: 0 }, to: { x: 200, y: 0 }, type: "pipe" };
    const plain = wire("plain", 100);
    const api = mountCanvas([pipe, plain], { edgeRouting: "direct" });
    const hidden = new Set(["pipe"]);
    expect(api.edgeAt({ x: 50, y: 0 }, hidden)).toBeNull();
    expect(api.edgeAt({ x: 50, y: 0 })?.id).toBe("pipe");
    // An edge with no `type` belongs to no hidden kind.
    expect(api.edgeAt({ x: 50, y: 100 }, hidden)?.id).toBe("plain");
  });
});
